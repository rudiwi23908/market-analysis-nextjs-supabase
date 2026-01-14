import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/data-status/[symbol] - Get candle data statistics for a symbol
 */
export async function GET(
  request: Request,
  { params }: { params: { symbol: string } }
) {
  try {
    const symbol = params.symbol.toUpperCase();
    const timeframes = ["1m", "5m", "15m", "30m"];

    // Required counts per timeframe for analysis
    const requiredCounts: Record<string, number> = {
      "1m": 500,
      "5m": 300,
      "15m": 200,
      "30m": 150,
    };

    const timeframeStats: Record<string, any> = {};

    // Query candle counts for each timeframe
    for (const tf of timeframes) {
      const { count, error } = await supabase
        .from("candles")
        .select("*", { count: "exact" })
        .eq("symbol", symbol)
        .eq("timeframe", tf);

      if (error) {
        console.error(`Error querying ${symbol} ${tf}:`, error);
      }

      const candleCount = count || 0;
      const required = requiredCounts[tf];
      const progressPercent = Math.min((candleCount / required) * 100, 100);

      timeframeStats[tf] = {
        candle_count: candleCount,
        required_count: required,
        progress_percent: Math.round(progressPercent),
        is_sufficient: candleCount >= required,
      };
    }

    return NextResponse.json({
      symbol,
      timeframes: timeframeStats,
    });
  } catch (error: any) {
    console.error("Error fetching data status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch data status" },
      { status: 500 }
    );
  }
}
