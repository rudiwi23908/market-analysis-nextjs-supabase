import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { calculateAllIndicators } from "@/lib/technical-analysis";

/**
 * Parse timeframe to minutes
 */
function parseTimeframeToMinutes(timeframe: string): number {
  const map: Record<string, number> = {
    '1m': 1, '5m': 5, '15m': 15, '30m': 30,
    '1h': 60, '4h': 240, '1d': 1440
  };
  return map[timeframe] || 1;
}

/**
 * Detect gaps in candle data
 */
function detectDataGaps(candles: any[], timeframe: string): { 
  hasGaps: boolean; 
  gapCount: number;
  largestGapMinutes: number;
  continuityPercent: number;
} {
  if (candles.length < 2) {
    return { hasGaps: false, gapCount: 0, largestGapMinutes: 0, continuityPercent: 100 };
  }

  const tfMinutes = parseTimeframeToMinutes(timeframe);
  const expectedDiffMs = tfMinutes * 60 * 1000;
  const tolerance = 1.5; // Allow 50% tolerance
  
  let gapCount = 0;
  let largestGapMinutes = 0;
  
  for (let i = 1; i < candles.length; i++) {
    const actualDiffMs = candles[i].open_time - candles[i - 1].open_time;
    
    if (actualDiffMs > expectedDiffMs * tolerance) {
      gapCount++;
      const gapMinutes = Math.floor(actualDiffMs / 60000);
      if (gapMinutes > largestGapMinutes) {
        largestGapMinutes = gapMinutes;
      }
    }
  }
  
  // Calculate continuity: actual candles vs expected candles
  const timeRangeMs = candles[candles.length - 1].close_time - candles[0].open_time;
  const expectedCandles = Math.floor(timeRangeMs / expectedDiffMs);
  const continuityPercent = expectedCandles > 0 
    ? Math.round((candles.length / expectedCandles) * 100) 
    : 100;
  
  return {
    hasGaps: gapCount > 0,
    gapCount,
    largestGapMinutes,
    continuityPercent: Math.min(continuityPercent, 100)
  };
}

/**
 * GET /api/analysis/[symbol] - Get market analysis with technical indicators
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const symbol = symbolParam.toUpperCase();
    const timeframe = searchParams.get("timeframe") || "1m";

    // Required counts for analysis (matching ingestion requirements)
    const requiredCounts: Record<string, number> = {
      "1m": 500,
      "5m": 300,
      "15m": 200,
      "30m": 150,
      "1h": 100,
      "4h": 100,
      "1d": 100,
    };
    const limit = requiredCounts[timeframe] || 500;

    // Fetch candles limited to required count
    const { data: candlesRaw, error } = await supabase
      .from("candles")
      .select("*")
      .eq("symbol", symbol)
      .eq("timeframe", timeframe)
      .order("open_time", { ascending: false }) // Get latest first
      .limit(limit);

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    // Sort ascending for analysis
    const candles = candlesRaw ? [...candlesRaw].reverse() : [];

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

    // Detect data gaps
    const gapInfo = detectDataGaps(candles, timeframe);

    return NextResponse.json({
      symbol,
      timeframe,
      timestamp: new Date(candles[candles.length - 1].close_time).toISOString(),
      data_start_time: new Date(candles[0].open_time).toISOString(),
      data_end_time: new Date(candles[candles.length - 1].close_time).toISOString(),
      data_candles_count: candles.length,
      data_quality: {
        has_gaps: gapInfo.hasGaps,
        gap_count: gapInfo.gapCount,
        largest_gap_minutes: gapInfo.largestGapMinutes,
        continuity_percent: gapInfo.continuityPercent,
        is_sufficient: candles.length >= 50 && gapInfo.continuityPercent >= 70
      },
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
