import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { calculateAllIndicators } from "@/lib/technical-analysis";

function parseTimeframeToMinutes(timeframe: string): number {
  const map: Record<string, number> = {
    "1m": 1,
    "5m": 5,
    "15m": 15,
    "30m": 30,
    "1h": 60,
    "4h": 240,
    "1d": 1440,
  };
  return map[timeframe] || 1;
}

function detectDataGaps(
  candles: any[],
  timeframe: string,
): {
  hasGaps: boolean;
  continuityPercent: number;
} {
  if (candles.length < 2) {
    return { hasGaps: false, continuityPercent: 100 };
  }

  const tfMinutes = parseTimeframeToMinutes(timeframe);
  const expectedDiffMs = tfMinutes * 60 * 1000;
  const tolerance = 1.5;

  let gapCount = 0;

  for (let i = 1; i < candles.length; i++) {
    const actualDiffMs = candles[i].open_time - candles[i - 1].open_time;
    if (actualDiffMs > expectedDiffMs * tolerance) {
      gapCount++;
    }
  }

  const timeRangeMs =
    candles[candles.length - 1].close_time - candles[0].open_time;
  const expectedCandles = Math.floor(timeRangeMs / expectedDiffMs);
  const continuityPercent =
    expectedCandles > 0
      ? Math.round((candles.length / expectedCandles) * 100)
      : 100;

  return {
    hasGaps: gapCount > 0,
    continuityPercent: Math.min(continuityPercent, 100),
  };
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> },
) {
  const { symbol: symbolParam } = await params;
  try {
    const { searchParams } = new URL(request.url);
    const symbol = symbolParam.toUpperCase();
    const timeframe = searchParams.get("timeframe") || "1m";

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

    const { data: candlesRaw, error } = await supabase
      .from("candles")
      .select("*")
      .eq("symbol", symbol)
      .eq("timeframe", timeframe)
      .order("open_time", { ascending: false })
      .limit(limit);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    const candles = candlesRaw ? [...candlesRaw].reverse() : [];

    if (!candles || candles.length < 50) {
      return NextResponse.json(
        {
          error: `Insufficient data for ${symbol} ${timeframe}. Need at least 50 candles, got ${candles?.length || 0}.`,
        },
        { status: 404 },
      );
    }

    const analysis = calculateAllIndicators(candles);
    const gapInfo = detectDataGaps(candles, timeframe);

    return NextResponse.json({
      symbol,
      timeframe,
      data_start_time: new Date(candles[0].open_time).toISOString(),
      data_end_time: new Date(
        candles[candles.length - 1].close_time,
      ).toISOString(),
      data_candles_count: candles.length,
      data_quality: {
        is_sufficient: candles.length >= 50 && gapInfo.continuityPercent >= 70,
        continuity_percent: gapInfo.continuityPercent,
      },
      ...analysis,
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || "Failed to fetch market analysis" },
      { status: 500 },
    );
  }
}
