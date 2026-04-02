import { NextRequest, NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import {
  analyzeSessionVolatility,
  SessionVolatilityResult,
} from "@/lib/session-analysis";

export const dynamic = "force-dynamic";

/**
 * GET /api/session-analysis/[symbol]
 *
 * Analyze session volatility for a symbol (Asia, London, New York)
 * Useful for determining best trading hours
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { symbol: string } },
) {
  const { symbol } = params;

  try {
    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get("timeframe") || "1h";
    const days = parseInt(searchParams.get("days") || "30");

    // Calculate cutoff date
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffMs = cutoffDate.getTime();

    // Fetch candles for analysis
    const { data: candles, error } = await supabase
      .from("candles")
      .select("open_time, open, high, low, close, volume")
      .eq("symbol", symbol)
      .eq("timeframe", timeframe)
      .gte("open_time", cutoffMs)
      .order("open_time", { ascending: true });

    if (error) {
      console.error("[SESSION-ANALYSIS] Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (!candles || candles.length < 50) {
      return NextResponse.json(
        {
          error: "Insufficient data",
          message: `Need at least 50 candles for ${symbol} ${timeframe}, got ${candles?.length || 0}`,
          required_days: days,
          current_candles: candles?.length || 0,
        },
        { status: 404 },
      );
    }

    // Format candles for analysis
    const formattedCandles = candles.map((c: any) => ({
      open_time: c.open_time,
      open: Number(c.open),
      high: Number(c.high),
      low: Number(c.low),
      close: Number(c.close),
      volume: Number(c.volume),
    }));

    // Analyze session volatility
    const analysis = analyzeSessionVolatility(formattedCandles);

    // Generate insights
    const insights = generateInsights(analysis);

    return NextResponse.json({
      symbol,
      timeframe,
      analysis_period_days: days,
      analysis_time: new Date().toISOString(),
      candle_count: formattedCandles.length,
      ...analysis,
      insights,
      recommendations: generateRecommendations(analysis),
    });
  } catch (error: any) {
    console.error("[SESSION-ANALYSIS] Error:", error);
    return NextResponse.json(
      {
        error: "Analysis failed",
        message: error.message,
      },
      { status: 500 },
    );
  }
}

function generateInsights(analysis: SessionVolatilityResult): string[] {
  const insights: string[] = [];
  const { asia, london, new_york, highest_volatility_session } = analysis;

  // Highest volatility insight
  insights.push(
    `🔥 Highest volatility: ${highest_volatility_session} session (ATR: ${getHighestATR(analysis).toFixed(2)})`,
  );

  // Volume comparison
  if (london.avg_volume > new_york.avg_volume * 1.2) {
    insights.push(
      `📊 London session has ${((london.avg_volume / new_york.avg_volume) * 100).toFixed(0)}% more volume than New York`,
    );
  } else if (new_york.avg_volume > london.avg_volume * 1.2) {
    insights.push(
      `📊 New York session has ${((new_york.avg_volume / london.avg_volume) * 100).toFixed(0)}% more volume than London`,
    );
  }

  // Low volatility warning
  if (asia.avg_atr < london.avg_atr * 0.5) {
    insights.push(
      `⚠️ Asia session has very low volatility (${((asia.avg_atr / london.avg_atr) * 100).toFixed(0)}% of London) - avoid breakout strategies`,
    );
  }

  // Best trading session
  const bestSession = getBestTradingSession(analysis);
  insights.push(`✅ Best for directional trading: ${bestSession} session`);

  return insights;
}

function generateRecommendations(analysis: SessionVolatilityResult): string[] {
  const recommendations: string[] = [];
  const { asia, london, new_york, highest_volatility_session } = analysis;

  // Session-specific recommendations
  if (highest_volatility_session === "london") {
    recommendations.push(
      "Focus trading during London open (08:00-10:00 UTC) for best volatility",
    );
    recommendations.push(
      "Reduce position sizing during Asia session due to low volatility",
    );
  } else if (highest_volatility_session === "new_york") {
    recommendations.push(
      "Focus trading during NY open (16:00-18:00 UTC) for best volatility",
    );
    recommendations.push(
      "Watch for London-NY overlap (16:00-17:00 UTC) for high-volume moves",
    );
  }

  // Volume-based recommendations
  if (london.avg_volume > new_york.avg_volume) {
    recommendations.push(
      "London session provides best liquidity - prioritize entries during this time",
    );
  } else {
    recommendations.push(
      "New York session provides best liquidity - prioritize entries during this time",
    );
  }

  // ATR-based stop loss recommendations
  const avgATR = (asia.avg_atr + london.avg_atr + new_york.avg_atr) / 3;
  recommendations.push(
    `Use ATR-based stops: 2x ATR (${(avgATR * 2).toFixed(2)}) for normal conditions, 3x ATR for high-impact news`,
  );

  return recommendations;
}

function getHighestATR(analysis: SessionVolatilityResult): number {
  return Math.max(
    analysis.asia.avg_atr,
    analysis.london.avg_atr,
    analysis.new_york.avg_atr,
  );
}

function getBestTradingSession(analysis: SessionVolatilityResult): string {
  const { asia, london, new_york } = analysis;

  // Score each session (volatility * volume)
  const asiaScore = asia.avg_atr * asia.avg_volume;
  const londonScore = london.avg_atr * london.avg_volume;
  const newYorkScore = new_york.avg_atr * new_york.avg_volume;

  if (londonScore >= newYorkScore && londonScore >= asiaScore) return "London";
  if (newYorkScore >= londonScore && newYorkScore >= asiaScore)
    return "New York";
  return "Asia";
}
