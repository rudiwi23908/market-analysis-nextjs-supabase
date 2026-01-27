import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * Fetch candles from Binance API
 */
async function fetchBinanceKlines(
  symbol: string,
  interval: string,
  limit: number = 1500
) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Binance API error: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * POST /api/ingest/[symbol] - Fetch data from Binance and store to Supabase
 */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const specificTimeframe = searchParams.get("timeframe");

    const symbol = symbolParam.toUpperCase();
    // If timeframe param is present, only ingest that one. Otherwise, ingest all (parallel).
    const timeframes = specificTimeframe 
      ? [specificTimeframe] 
      : ["1m", "5m", "15m", "30m", "1h", "4h", "1d"];

    // Check if symbol exists in trading_pairs
    const { data: pair } = await supabase
      .from("trading_pairs")
      .select("symbol")
      .eq("symbol", symbol)
      .single();

    if (!pair) {
      return NextResponse.json(
        { error: `Symbol ${symbol} not found in trading pairs` },
        { status: 404 }
      );
    }

    let totalInserted = 0;
    const results: any = {};

    // Parallelize processing for all timeframes
    await Promise.all(
      timeframes.map(async (tf) => {
        try {
          // Get required count for this timeframe
          const requiredCounts: Record<string, number> = {
            "1m": 500,
            "5m": 300,
            "15m": 200,
            "30m": 150,
            // Long timeframes - 90 days minimum
            "1h": 2150,   // ~90 days (Binance historical limit)
            "4h": 540,    // 90 days / 4
            "1d": 90,     // 90 days
          };

          const required = requiredCounts[tf] || 100;

          // Fetch from Binance - fetch strictly required count
          const klines = await fetchBinanceKlines(symbol, tf, required);

          // Transform to our format
          const candles = klines.map((k: any) => ({
            symbol,
            timeframe: tf,
            open_time: k[0],
            close_time: k[6],
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3]),
            close: parseFloat(k[4]),
            volume: parseFloat(k[5]),
            quote_asset_volume: parseFloat(k[7]),
            number_of_trades: k[8],
            taker_buy_base_asset_volume: parseFloat(k[9]),
            taker_buy_quote_asset_volume: parseFloat(k[10]),
          }));

          if (candles.length > 0) {
            // 1. Upsert new candles
            const { error: upsertError } = await supabase
              .from("candles")
              .upsert(candles, {
                onConflict: "symbol,timeframe,open_time",
                ignoreDuplicates: false,
              });

            if (upsertError) {
              console.error(`Error inserting ${tf} candles:`, upsertError);
              results[tf] = {
                success: false,
                error: upsertError.message,
                count: 0,
              };
              return;
            }

            // 2. Cleanup old candles (Keep only the latest 'required' set)
            const oldestKeptTime = candles[0].open_time;

            const { error: deleteError } = await supabase
              .from("candles")
              .delete()
              .eq("symbol", symbol)
              .eq("timeframe", tf)
              .lt("open_time", oldestKeptTime);

            if (deleteError) {
              console.error(
                `Error cleaning up old ${tf} candles:`,
                deleteError
              );
            }

            totalInserted += candles.length;
            results[tf] = {
              success: true,
              count: candles.length,
              trimmed: true,
            };
          } else {
            results[tf] = {
              success: true,
              count: 0,
              message: "No data returned from Binance",
            };
          }
        } catch (err: any) {
          console.error(`Error fetching ${tf} data:`, err);
          results[tf] = { success: false, error: err.message, count: 0 };
        }
      })
    );

    return NextResponse.json({
      status: "success",
      message: `Fetched and stored ${totalInserted} candles for ${symbol}`,
      symbol,
      timeframes: results,
    });
  } catch (error: any) {
    console.error("Error starting ingestion:", error);
    return NextResponse.json(
      { error: error.message || "Failed to start ingestion" },
      { status: 500 }
    );
  }
}
