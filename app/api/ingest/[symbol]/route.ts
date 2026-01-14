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
  { params }: { params: { symbol: string } }
) {
  try {
    const symbol = params.symbol.toUpperCase();
    const timeframes = ["1m", "5m", "15m", "30m"];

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

    // Fetch and insert candles for each timeframe
    for (const tf of timeframes) {
      try {
        // Get required count for this timeframe
        const requiredCounts: Record<string, number> = {
          "1m": 500,
          "5m": 300,
          "15m": 200,
          "30m": 150,
        };

        const required = requiredCounts[tf] || 100;

        // Fetch from Binance - fetch more than required to be safe
        const klines = await fetchBinanceKlines(
          symbol,
          tf,
          Math.min(required * 3, 1500)
        );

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

        // Upsert to Supabase (insert or update on conflict)
        const { data, error } = await supabase.from("candles").upsert(candles, {
          onConflict: "symbol,timeframe,open_time",
          ignoreDuplicates: false,
        });

        if (error) {
          console.error(`Error inserting ${tf} candles:`, error);
          results[tf] = { success: false, error: error.message, count: 0 };
        } else {
          totalInserted += candles.length;
          results[tf] = { success: true, count: candles.length };
        }
      } catch (err: any) {
        console.error(`Error fetching ${tf} data:`, err);
        results[tf] = { success: false, error: err.message, count: 0 };
      }
    }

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
