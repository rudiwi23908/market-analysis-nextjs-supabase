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
  limit: number = 100
) {
  try {
    // Fetch from Binance
    const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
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

    const { error } = await supabase.from("candles").upsert(candles, {
      onConflict: "symbol,timeframe,open_time",
      ignoreDuplicates: false,
    });

    if (error) throw error;

    // Update in-memory state
    const currentState = ingestionState.getState();
    if (currentState?.progress[symbol]) {
      const existingCount = currentState.progress[symbol].candles_count || 0;
      const existingTfProgress = currentState.progress[symbol].timeframes_progress || {};
      
      ingestionState.updateSymbolProgress(
        symbol,
        "running",
        `Active - fetching data`,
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
 * Start background worker for a symbol
 */
function startWorker(symbol: string, timeframes: string[]) {
  const workerId = symbol;
  
  // Stop existing worker if any
  if (workerIntervals.has(workerId)) {
    clearInterval(workerIntervals.get(workerId)!);
  }

  // Fetch immediately
  Promise.all(
    timeframes.map((tf) => fetchAndStoreCandles(symbol, tf, 50))
  );

  // Then fetch every 60 seconds
  const intervalId = setInterval(() => {
    Promise.all(
      timeframes.map((tf) => fetchAndStoreCandles(symbol, tf, 50))
    );
  }, 60000); // 60 seconds

  workerIntervals.set(workerId, intervalId);
  console.log(`[${new Date().toISOString()}] 🚀 Started worker for ${symbol}`);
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

    // Start background workers for each symbol
    for (const symbol of symbols) {
      startWorker(symbol, tfList);
    }

    console.log(
      `[${new Date().toISOString()}] 🎯 Started continuous ingestion for ${symbols.length} symbol(s)`
    );

    return NextResponse.json({
      status: "started",
      message: `✅ Continuous ingestion started for ${symbols.length} symbol${
        symbols.length > 1 ? "s" : ""
      }`,
      symbols,
      timeframes: tfList,
      data: initialState,
      note: "Background workers will fetch data every 60 seconds",
    });
  } catch (error: any) {
    console.error("Error starting continuous ingestion:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start continuous ingestion" },
      { status: 500 }
    );
  }
}
