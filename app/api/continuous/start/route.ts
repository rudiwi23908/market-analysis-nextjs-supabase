import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ingestionState } from "@/lib/ingestion-state";
import { workerIntervals } from "@/lib/worker-intervals";

/**
 * Fetch and store candles for a symbol and timeframe
 */
async function fetchAndStoreCandles(
  symbol: string,
  interval: string,
  limit: number = 1000
) {
  try {
    // 1. Determine strict required count
    // Use the same limits as single-symbol ingestion
    const requiredCounts: Record<string, number> = {
      "1m": 500,
      "5m": 300,
      "15m": 200,
      "30m": 150,
      "1h": 100,
      "4h": 100,
      "1d": 100
    };
    
    // Default to limit param if not in map, but prefer strict limit
    const required = requiredCounts[interval] || limit;
    
    // Fetch from Binance - fetch strictly required count
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${required}`;
    const response = await fetch(url);
    
    if (!response.ok) {
      throw new Error(`Binance API error: ${response.statusText}`);
    }
    
    const klines = await response.json();
    
    // Transform and upsert to Supabase
    const candles = klines.map((k: any) => ({
      symbol,
      timeframe: interval,  // Database uses 'timeframe' not 'interval'
      open_time: parseInt(k[0]),
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
      close_time: parseInt(k[6]),
      quote_volume: parseFloat(k[7]),
      trades: parseInt(k[8]),
      taker_buy_base: parseFloat(k[9]),
      taker_buy_quote: parseFloat(k[10]),
    }));

    if (candles.length > 0) {
      // 1. Upsert new candles
      const { error } = await supabase.from("candles").upsert(candles, {
        onConflict: "symbol,timeframe,open_time",
        ignoreDuplicates: false,
      });

      if (error) throw error;
      
      // 2. Prune old data (Rolling Window)
      // Delete anything older than the oldest candle we just fetched
      const oldestKeptTime = candles[0].open_time;
      
      const { error: pruneError } = await supabase
        .from("candles")
        .delete()
        .eq("symbol", symbol)
        .eq("timeframe", interval)
        .lt("open_time", oldestKeptTime);
        
      if (pruneError) {
        console.error(`Error pruning excess data for ${symbol} ${interval}:`, pruneError);
      }
    }

    // Update in-memory state
    const currentState = ingestionState.getState();
    // Force initialize state if null (happens on server restart/cold start if works persist but state lost)
    if (!currentState) {
       // Only logs, state will be refreshed on next start API call
       console.log("No active ingestion state found, skipping UI update"); 
    } else if (currentState.progress[symbol]) {
      const existingCount = currentState.progress[symbol].candles_count || 0;
      const existingTfProgress = currentState.progress[symbol].timeframes_progress || {};
      
      ingestionState.updateSymbolProgress(
        symbol,
        "running",
        `Running - ${interval} updated`, // Clearer status message
        existingCount + candles.length,
        {
          ...existingTfProgress,
          [interval]: { status: "fetched", count: candles.length, last_fetch: new Date().toISOString() }
        }
      );
    }
    
    // Try to update DB job if table exists (optional)
    try {
      const { data: jobData } = await supabase
        .from("continuous_ingestion_jobs")
        .select("candles_fetched")
        .eq("symbol", symbol)
        .eq("status", "active")
        .maybeSingle();
      
      if (jobData) {
        const newTotal = (jobData.candles_fetched || 0) + candles.length;
        
        await supabase
          .from("continuous_ingestion_jobs")
          .update({
            last_fetch_at: new Date().toISOString(),
            candles_fetched: newTotal,
          })
          .eq("symbol", symbol)
          .eq("status", "active");
        
        console.log(`[${new Date().toISOString()}] ✅ ${symbol} ${interval}: +${candles.length} (DB total: ${newTotal})`);
      } else {
        console.log(`[${new Date().toISOString()}] ✅ ${symbol} ${interval}: +${candles.length} (in-memory only)`);
      }
    } catch (dbErr) {
      // DB table doesn't exist or error - not critical, continue
      console.log(`[${new Date().toISOString()}] ✅ ${symbol} ${interval}: +${candles.length}`);
    }
    
    return candles.length;
  } catch (error) {
    console.error(`Error fetching ${symbol} ${interval}:`, error);
    return 0;
  }
}

/**
 * Get optimal fetch interval in milliseconds for a timeframe
 */
function getFetchInterval(timeframe: string): number {
  const intervals: Record<string, number> = {
    '1m': 2 * 60 * 1000,      // Every 2 minutes
    '5m': 5 * 60 * 1000,      // Every 5 minutes
    '15m': 15 * 60 * 1000,    // Every 15 minutes
    '30m': 30 * 60 * 1000,    // Every 30 minutes
    '1h': 60 * 60 * 1000,     // Every hour
    '4h': 4 * 60 * 60 * 1000, // Every 4 hours
    '1d': 24 * 60 * 60 * 1000 // Every day
  };
  return intervals[timeframe] || 60 * 1000; // Default 1 minute
}

/**
 * Get fetch limit for continuous updates (smaller for frequent updates)
 */
function getContinuousFetchLimit(timeframe: string): number {
  const limits: Record<string, number> = {
    '1m': 10,   // Fetch 10 newest candles every 2 min
    '5m': 10,   // Fetch 10 newest candles every 5 min
    '15m': 20,  // Fetch 20 newest candles every 15 min
    '30m': 20,  // Fetch 20 newest candles every 30 min
    '1h': 50,   // Fetch 50 newest candles every hour
    '4h': 50,   // Fetch 50 newest candles every 4 hours
    '1d': 50    // Fetch 50 newest candles every day
  };
  return limits[timeframe] || 50;
}

/**
 * Start background worker for a symbol+timeframe pair
 */
function startWorker(symbol: string, timeframe: string) {
  const workerId = `${symbol}_${timeframe}`;
  
  // Stop existing worker if any
  if (workerIntervals.has(workerId)) {
    clearInterval(workerIntervals.get(workerId)!);
  }

  // Initial backfill: Fetch 1000 candles for historical data
  console.log(`[${new Date().toISOString()}] 🔄 Initial backfill for ${symbol} ${timeframe} (1000 candles)...`);
  fetchAndStoreCandles(symbol, timeframe, 1000);

  // Get optimal interval for this timeframe
  const fetchIntervalMs = getFetchInterval(timeframe);
  const continuousLimit = getContinuousFetchLimit(timeframe);

  // Then fetch continuously at optimal interval
  const intervalId = setInterval(() => {
    fetchAndStoreCandles(symbol, timeframe, continuousLimit);
  }, fetchIntervalMs);

  workerIntervals.set(workerId, intervalId);
  console.log(
    `[${new Date().toISOString()}] 🚀 Started worker for ${symbol} ${timeframe} ` +
    `(fetch ${continuousLimit} candles every ${fetchIntervalMs / 1000}s)`
  );
}

/**
 * POST /api/continuous/start - Start continuous real-time ingestion
 * Uses Next.js background intervals (no Python needed)
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { symbols, timeframes } = body;

    if (!symbols || !Array.isArray(symbols) || symbols.length === 0) {
      return NextResponse.json(
        { error: "Symbols array is required" },
        { status: 400 }
      );
    }

    const tfList = timeframes || ["1m", "5m", "15m", "30m"];

    // Initialize global ingestion state
    const initialState = ingestionState.initialize(symbols, tfList);

    // Try to persist jobs to Supabase (optional - continues even if fails)
    for (const symbol of symbols) {
      try {
        // Delete existing jobs
        await supabase
          .from("continuous_ingestion_jobs")
          .delete()
          .eq("symbol", symbol);

        // Insert new job
        await supabase
          .from("continuous_ingestion_jobs")
          .insert({
            symbol: symbol,
            timeframes: tfList,
            status: "active",
            started_at: new Date().toISOString(),
            candles_fetched: 0,
          });

        console.log(`✅ Persisted job to DB for ${symbol}`);
      } catch (dbErr: any) {
        console.log(`Note: Could not persist ${symbol} to DB (table may not exist): ${dbErr.message}`);
        // Continue anyway - workers will still run with in-memory state
      }
    }

    // Start background workers for each symbol+timeframe combination
    let totalWorkers = 0;
    for (const symbol of symbols) {
      for (const tf of tfList) {
        startWorker(symbol, tf);
        totalWorkers++;
      }
    }

    console.log(
      `[${new Date().toISOString()}] 🎯 Started continuous ingestion: ${symbols.length} symbol(s) × ${tfList.length} timeframes = ${totalWorkers} workers`
    );

    return NextResponse.json({
      status: "started",
      message: `✅ Continuous ingestion started for ${symbols.length} symbol(s) with ${tfList.length} timeframe(s)`,
      symbols,
      timeframes: tfList,
      total_workers: totalWorkers,
      data: initialState,
      note: "Background workers running with optimized intervals per timeframe. Initial backfill of 1000 candles in progress.",
    });
  } catch (error: any) {
    console.error("Error starting continuous ingestion:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start continuous ingestion" },
      { status: 500 }
    );
  }
}
