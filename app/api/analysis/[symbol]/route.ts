import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { calculateAllIndicators } from "@/lib/technical-analysis";

/**
 * GET /api/analysis/[symbol] - Get market analysis with technical indicators
 */
export async function GET(
  request: Request,
  { params }: { params: { symbol: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const symbol = params.symbol.toUpperCase();
    const timeframe = searchParams.get("timeframe") || "1m";

    // Fetch ALL candles for the timeframe (so data range is full)
    const { data: candles, error } = await supabase
      .from("candles")
      .select("*")
      .eq("symbol", symbol)
      .eq("timeframe", timeframe)
      .order("open_time", { ascending: true }); // ASC for correct calculation order

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    if (!candles || candles.length < 50) {
      return NextResponse.json(
        {
          error: `Insufficient data for ${symbol} ${timeframe}. Need at least 50 candles, got ${candles?.length || 0}.`,
        },
        { status: 404 }
      );
    }

    // Calculate indicators using robust library
    const analysis = calculateAllIndicators(candles);

    if (!analysis) {
      return NextResponse.json(
        { error: "Failed to calculate indicators" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      symbol,
      timeframe,
      timestamp: new Date(candles[candles.length - 1].close_time).toISOString(),
      data_start_time: new Date(candles[0].open_time).toISOString(),
      data_end_time: new Date(candles[candles.length - 1].close_time).toISOString(),
      data_candles_count: candles.length,
      ...analysis,
    });
  } catch (error: any) {
    console.error("Error in market analysis:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch market analysis" },
      { status: 500 }
    );
  }
}
