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
}

/**
 * Analyze volatility by trading session
 *
 * Sessions (UTC):
 * - Asia: 00:00 - 08:00 UTC
 * - London: 08:00 - 16:00 UTC
 * - New York: 16:00 - 00:00 UTC
 *
 * London-NY Overlap: 16:00 - 17:00 UTC (highest liquidity)
 */
export function analyzeSessionVolatility(
  candles: CandleData[],
): SessionVolatilityResult {
  const sessions = {
    asia: {
      name: "Asia",
      start: 0,
      end: 8,
      candles: [] as CandleData[],
      hourlyData: new Map<
        number,
        { atr: number; volume: number; count: number }
      >(),
    },
    london: {
      name: "London",
      start: 8,
      end: 16,
      candles: [] as CandleData[],
      hourlyData: new Map<
        number,
        { atr: number; volume: number; count: number }
      >(),
    },
    new_york: {
      name: "New York",
      start: 16,
      end: 24,
      candles: [] as CandleData[],
      hourlyData: new Map<
        number,
        { atr: number; volume: number; count: number }
      >(),
    },
  };

  // Group candles by session and hour
  candles.forEach((candle) => {
    const timestamp =
      typeof candle.open_time === "string"
        ? new Date(candle.open_time).getTime()
        : candle.open_time;
    const hour = new Date(timestamp).getUTCHours();

    if (hour >= sessions.asia.start && hour < sessions.asia.end) {
      sessions.asia.candles.push(candle);
      trackHourlyData(sessions.asia.hourlyData, hour, candle);
    } else if (hour >= sessions.london.start && hour < sessions.london.end) {
      sessions.london.candles.push(candle);
      trackHourlyData(sessions.london.hourlyData, hour, candle);
    } else if (
      hour >= sessions.new_york.start &&
      hour < sessions.new_york.end
    ) {
      sessions.new_york.candles.push(candle);
      trackHourlyData(sessions.new_york.hourlyData, hour, candle);
    }
  });

  // Calculate metrics for each session
  const results: SessionVolatility[] = [];

  for (const [key, session] of Object.entries(sessions)) {
    if (session.candles.length < 14) {
      results.push({
        session_name: session.name,
        start_hour: session.start,
        end_hour: session.end,
        avg_atr: 0,
        avg_volume: 0,
        candle_count: session.candles.length,
        volatility_rank: 0,
      });
      continue;
    }

    // Calculate average ATR for the session
    let atrSum = 0;
    let atrCount = 0;

    for (let i = 14; i < session.candles.length; i++) {
      const windowCandles = session.candles.slice(i - 14, i);
      const highs = windowCandles.map((c) => c.high);
      const lows = windowCandles.map((c) => c.low);
      const closes = windowCandles.map((c) => c.close);
      const atr = calculateATR(highs, lows, closes, 14);
      atrSum += atr;
      atrCount++;
    }

    const avgATR = atrCount > 0 ? atrSum / atrCount : 0;
    const avgVolume =
      session.candles.reduce((sum, c) => sum + c.volume, 0) /
      session.candles.length;

    // Find best hour within session
    const bestHour = findBestHour(session.hourlyData);

    results.push({
      session_name: session.name,
      start_hour: session.start,
      end_hour: session.end,
      avg_atr: avgATR,
      avg_volume: avgVolume,
      candle_count: session.candles.length,
      volatility_rank: 0,
      best_hour_start: bestHour.start,
      best_hour_end: bestHour.end,
    });
  }

  // Rank by ATR (1 = highest volatility)
  results.sort((a, b) => b.avg_atr - a.avg_atr);
  results.forEach((r, idx) => {
    r.volatility_rank = idx + 1;
  });

  // Find highest volatility session
  const highest = results.reduce((prev, curr) =>
    curr.avg_atr > prev.avg_atr ? curr : prev,
  );

  // Calculate London-NY overlap volatility (16:00-17:00 UTC)
  const overlapATR = calculateOverlapVolatility(candles);

  // Determine most liquid session (highest volume)
  const mostLiquid = results.reduce((prev, curr) =>
    curr.avg_volume > prev.avg_volume ? curr : prev,
  );

  // Determine least volatile
  const leastVolatile = results.reduce((prev, curr) =>
    curr.avg_atr < prev.avg_atr ? curr : prev,
  );

  return {
    asia: results.find((r) => r.session_name === "Asia")!,
    london: results.find((r) => r.session_name === "London")!,
    new_york: results.find((r) => r.session_name === "New York")!,
    highest_volatility_session: highest.session_name,
    summary: {
      most_liquid_session: mostLiquid.session_name,
      most_volatile_session: highest.session_name,
      least_volatile_session: leastVolatile.session_name,
      london_ny_overlap_volatility: overlapATR,
    },
  };
}

function trackHourlyData(
  hourlyMap: Map<number, { atr: number; volume: number; count: number }>,
  hour: number,
  candle: CandleData,
) {
  const existing = hourlyMap.get(hour);
  if (existing) {
    existing.volume += candle.volume;
    existing.count++;
  } else {
    hourlyMap.set(hour, { atr: 0, volume: candle.volume, count: 1 });
  }
}

function findBestHour(
  hourlyData: Map<number, { atr: number; volume: number; count: number }>,
): { start: number; end: number } {
  let bestHour = 0;
  let bestVolume = 0;

  for (const [hour, data] of hourlyData) {
    if (data.volume > bestVolume) {
      bestVolume = data.volume;
      bestHour = hour;
    }
  }

  return { start: bestHour, end: bestHour + 1 };
}

function calculateOverlapVolatility(candles: CandleData[]): number {
  // Filter candles during London-NY overlap (16:00-17:00 UTC)
  const overlapCandles = candles.filter((candle) => {
    const timestamp =
      typeof candle.open_time === "string"
        ? new Date(candle.open_time).getTime()
        : candle.open_time;
    const hour = new Date(timestamp).getUTCHours();
    return hour >= 16 && hour < 17;
  });

  if (overlapCandles.length < 14) return 0;

  let atrSum = 0;
  for (let i = 14; i < overlapCandles.length; i++) {
    const windowCandles = overlapCandles.slice(i - 14, i);
    const highs = windowCandles.map((c) => c.high);
    const lows = windowCandles.map((c) => c.low);
    const closes = windowCandles.map((c) => c.close);
    atrSum += calculateATR(highs, lows, closes, 14);
  }

  return atrSum / (overlapCandles.length - 13);
}
