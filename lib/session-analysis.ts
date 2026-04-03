import { calculateATR } from "./technical-analysis";

export interface CandleData {
  open_time: string | number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface SessionVolatility {
  session_name: string;
  start_hour: number;
  end_hour: number;
  avg_atr: number;
  avg_volume: number;
  candle_count: number;
  volatility_rank: number;
  best_hour_start?: number;
  best_hour_end?: number;
}

export interface SessionVolatilityResult {
  asia: SessionVolatility;
  london: SessionVolatility;
  new_york: SessionVolatility;
  highest_volatility_session: string;
  summary: {
    most_liquid_session: string;
    most_volatile_session: string;
    least_volatile_session: string;
    london_ny_overlap_volatility: number;
  };
  insights: string[];
  recommendations: string[];
}

/**
 * Calculate ATR for a set of candles (wrapper with error handling)
 */
function calculateSessionATR(candles: CandleData[]): number {
  if (candles.length < 15) {
    console.log(`Not enough candles for ATR: ${candles.length}`);
    return 0;
  }

  const highs = candles.map((c) => Number(c.high));
  const lows = candles.map((c) => Number(c.low));
  const closes = candles.map((c) => Number(c.close));

  // Calculate True Ranges
  const trueRanges: number[] = [];
  for (let i = 1; i < highs.length; i++) {
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1]),
    );
    trueRanges.push(tr);
  }

  if (trueRanges.length < 14) return 0;

  // Initial ATR = average of first 14 true ranges
  let atr = trueRanges.slice(0, 14).reduce((a, b) => a + b, 0) / 14;

  // Wilder's Smoothing
  for (let i = 14; i < trueRanges.length; i++) {
    atr = (atr * 13 + trueRanges[i]) / 14;
  }

  return atr;
}

export function analyzeSessionVolatility(
  candles: CandleData[],
): SessionVolatilityResult {
  const sessions = {
    asia: {
      name: "Asia",
      start: 0,
      end: 8,
      candles: [] as CandleData[],
    },
    london: {
      name: "London",
      start: 8,
      end: 16,
      candles: [] as CandleData[],
    },
    new_york: {
      name: "New York",
      start: 16,
      end: 24,
      candles: [] as CandleData[],
    },
  };

  // Group candles by session
  candles.forEach((candle) => {
    const timestamp =
      typeof candle.open_time === "string"
        ? new Date(candle.open_time).getTime()
        : candle.open_time;
    const hour = new Date(timestamp).getUTCHours();

    if (hour >= sessions.asia.start && hour < sessions.asia.end) {
      sessions.asia.candles.push(candle);
    } else if (hour >= sessions.london.start && hour < sessions.london.end) {
      sessions.london.candles.push(candle);
    } else if (
      hour >= sessions.new_york.start &&
      hour < sessions.new_york.end
    ) {
      sessions.new_york.candles.push(candle);
    }
  });

  // Calculate metrics for each session
  const results: SessionVolatility[] = [];

  for (const [key, session] of Object.entries(sessions)) {
    const candleCount = session.candles.length;

    // Calculate ATR
    const avgATR = calculateSessionATR(session.candles);

    // Calculate average volume
    const avgVolume =
      candleCount > 0
        ? session.candles.reduce((sum, c) => sum + Number(c.volume), 0) /
          candleCount
        : 0;

    // Find best hour (highest volume)
    let bestHourStart = 0;
    let bestHourEnd = 1;
    let maxVolume = 0;

    const hourlyVolume: Map<number, number> = new Map();
    for (const candle of session.candles) {
      const ts =
        typeof candle.open_time === "string"
          ? new Date(candle.open_time).getTime()
          : candle.open_time;
      const hour = new Date(ts).getUTCHours();
      const vol = Number(candle.volume);
      hourlyVolume.set(hour, (hourlyVolume.get(hour) || 0) + vol);
    }

    for (const [hour, vol] of hourlyVolume) {
      if (vol > maxVolume) {
        maxVolume = vol;
        bestHourStart = hour;
        bestHourEnd = hour + 1;
      }
    }

    results.push({
      session_name: session.name,
      start_hour: session.start,
      end_hour: session.end,
      avg_atr: avgATR,
      avg_volume: avgVolume,
      candle_count: candleCount,
      volatility_rank: 0,
      best_hour_start: bestHourStart,
      best_hour_end: bestHourEnd,
    });
  }

  // Rank by ATR (1 = highest volatility) - only sessions with ATR > 0
  const sessionsWithATR = results.filter((r) => r.avg_atr > 0);
  if (sessionsWithATR.length > 0) {
    sessionsWithATR.sort((a, b) => b.avg_atr - a.avg_atr);
    sessionsWithATR.forEach((r, idx) => {
      r.volatility_rank = idx + 1;
    });
  }

  // For sessions with ATR = 0, assign rank based on volume
  const sessionsWithVolume = results.filter((r) => r.avg_volume > 0);
  if (sessionsWithVolume.length > 0 && sessionsWithATR.length === 0) {
    sessionsWithVolume.sort((a, b) => b.avg_volume - a.avg_volume);
    sessionsWithVolume.forEach((r, idx) => {
      r.volatility_rank = idx + 1;
    });
  }

  // Calculate London-NY overlap volatility (16:00-17:00 UTC)
  const overlapCandles = candles.filter((candle) => {
    const timestamp =
      typeof candle.open_time === "string"
        ? new Date(candle.open_time).getTime()
        : candle.open_time;
    const hour = new Date(timestamp).getUTCHours();
    return hour >= 16 && hour < 17;
  });
  const overlapATR = calculateSessionATR(overlapCandles);

  // Determine most liquid session (highest volume)
  const mostLiquid = results.reduce((prev, curr) =>
    curr.avg_volume > prev.avg_volume ? curr : prev,
  );

  // Determine most volatile (highest ATR) - fallback to volume if all ATR=0
  let mostVolatile = results[0];
  let leastVolatile = results[0];

  if (sessionsWithATR.length > 0) {
    mostVolatile = sessionsWithATR[0];
    leastVolatile = sessionsWithATR[sessionsWithATR.length - 1];
  } else {
    // If all ATR=0, rank by volume
    const sortedByVolume = [...results].sort(
      (a, b) => b.avg_volume - a.avg_volume,
    );
    mostVolatile = sortedByVolume[0];
    leastVolatile = sortedByVolume[sortedByVolume.length - 1];
  }

  // Generate insights
  const insights: string[] = [];
  if (overlapATR > 0) {
    insights.push(
      `🔥 London-NY overlap (16:00-17:00 UTC) has ATR: ${overlapATR.toFixed(2)}`,
    );
  }
  if (mostLiquid.avg_volume > 0) {
    insights.push(
      `📊 Most liquid: ${mostLiquid.session_name} session (${mostLiquid.avg_volume.toFixed(0)} avg volume)`,
    );
  }
  if (mostVolatile.avg_atr > 0) {
    insights.push(
      `✅ Best for directional trading: ${mostVolatile.session_name} session`,
    );
  } else {
    insights.push(`⚠️ ATR data unavailable - check candle data quality`);
  }

  // Generate recommendations
  const recommendations: string[] = [];
  if (mostLiquid.avg_volume > 0) {
    recommendations.push(
      `${mostLiquid.session_name} session provides best liquidity - prioritize entries during this time`,
    );
  }
  if (mostVolatile.avg_atr > 0) {
    recommendations.push(
      `Use ATR-based stops: 2x ATR (${(mostVolatile.avg_atr * 2).toFixed(2)}) for normal conditions`,
    );
  } else {
    recommendations.push(
      `⚠️ Unable to calculate ATR - please ensure data has high/low/close values`,
    );
  }

  return {
    asia: results.find((r) => r.session_name === "Asia")!,
    london: results.find((r) => r.session_name === "London")!,
    new_york: results.find((r) => r.session_name === "New York")!,
    highest_volatility_session: mostVolatile.session_name,
    summary: {
      most_liquid_session: mostLiquid.session_name,
      most_volatile_session: mostVolatile.session_name,
      least_volatile_session: leastVolatile.session_name,
      london_ny_overlap_volatility: overlapATR,
    },
    insights,
    recommendations,
  };
}
