import { calculateATR } from "./technical-analysis";

export interface BreakoutEvent {
  timestamp: number;
  direction: "up" | "down";
  breakoutPrice: number;
  rangeHigh: number;
  rangeLow: number;
  isFalse: boolean;
  retracementPercent: number;
  sustainCandles: number;
  atr: number;
  session: "asia" | "london" | "new_york";
  marketRegime: "trending" | "ranging";
}

export interface BreakoutAnalysis {
  timeframe: string;
  totalBreakouts: number;
  falseBreakouts: number;
  validBreakouts: number;
  falseBreakoutRate: number;
  averageRetracement: number;
  averageSustainCandles: number;
  byDirection: {
    up: { total: number; false: number; rate: number };
    down: { total: number; false: number; rate: number };
  };
  byRegime: {
    trending: { total: number; false: number; rate: number };
    ranging: { total: number; false: number; rate: number };
  };
  bySession: {
    asia: { total: number; false: number; rate: number };
    london: { total: number; false: number; rate: number };
    new_york: { total: number; false: number; rate: number };
  };
  insights: string[];
}

export interface CandleData {
  open_time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  quote_asset_volume: number;
  number_of_trades: number;
  taker_buy_base_asset_volume: number;
  taker_buy_quote_asset_volume: number;
}

function getUTCHour(timestamp: number): number {
  return new Date(timestamp).getUTCHours();
}

function getTradingSession(timestamp: number): "asia" | "london" | "new_york" {
  const hour = getUTCHour(timestamp);
  if (hour >= 0 && hour < 9) return "asia";
  if (hour >= 9 && hour < 17) return "london";
  return "new_york";
}

function getMarketRegime(
  candles: CandleData[],
  currentIndex: number,
  lookback: number = 14,
): "trending" | "ranging" {
  if (currentIndex < lookback) return "ranging";

  const recentCandles = candles.slice(
    currentIndex - lookback,
    currentIndex + 1,
  );
  let upMoves = 0;
  let downMoves = 0;

  for (let i = 1; i < recentCandles.length; i++) {
    const current = recentCandles[i];
    const previous = recentCandles[i - 1];

    if (current.close > previous.close) {
      upMoves += Math.abs(current.close - previous.close);
    } else {
      downMoves += Math.abs(previous.close - current.close);
    }
  }

  const totalMoves = upMoves + downMoves;
  const trendStrength =
    totalMoves > 0 ? Math.abs(upMoves - downMoves) / totalMoves : 0;
  return trendStrength > 0.6 ? "trending" : "ranging";
}

function calculateRange(
  candles: CandleData[],
  startIndex: number,
  lookback: number,
) {
  let highestHigh = -Infinity;
  let lowestLow = Infinity;

  for (let i = Math.max(0, startIndex - lookback); i < startIndex; i++) {
    highestHigh = Math.max(highestHigh, candles[i].high);
    lowestLow = Math.min(lowestLow, candles[i].low);
  }

  return { highestHigh, lowestLow };
}

function isFalseBreakout(
  candles: CandleData[],
  breakoutIndex: number,
  direction: "up" | "down",
  rangeHigh: number,
  rangeLow: number,
  sustainWindow: number,
  breakoutPrice: number,
): { isFalse: boolean; retracementPercent: number; sustainCandles: number } {
  let sustainCandles = 0;
  let maxRetracement = 0;

  for (
    let i = breakoutIndex + 1;
    i <= breakoutIndex + sustainWindow && i < candles.length;
    i++
  ) {
    const candle = candles[i];
    sustainCandles++;

    let retracement;
    if (direction === "up") {
      retracement = (breakoutPrice - candle.low) / (breakoutPrice - rangeLow);
    } else {
      retracement = (candle.high - breakoutPrice) / (rangeHigh - breakoutPrice);
    }

    maxRetracement = Math.max(maxRetracement, retracement);

    if (direction === "up" && candle.close <= rangeHigh) {
      return {
        isFalse: true,
        retracementPercent: maxRetracement * 100,
        sustainCandles,
      };
    } else if (direction === "down" && candle.close >= rangeLow) {
      return {
        isFalse: true,
        retracementPercent: maxRetracement * 100,
        sustainCandles,
      };
    }
  }

  return {
    isFalse: false,
    retracementPercent: maxRetracement * 100,
    sustainCandles,
  };
}

export function analyzeBreakoutSuccess(
  candles: CandleData[],
  timeframe: string,
): BreakoutAnalysis {
  const lookback = 20;
  const sustainWindow = timeframe === "15m" ? 4 : 3;

  const breakouts: BreakoutEvent[] = [];
  const atrPeriod = 14;

  for (let i = lookback; i < candles.length - sustainWindow; i++) {
    const candle = candles[i];
    const { highestHigh, lowestLow } = calculateRange(candles, i, lookback);

    let breakoutDirection: "up" | "down" | null = null;
    let breakoutPrice = candle.close;

    if (candle.close > highestHigh) {
      breakoutDirection = "up";
    } else if (candle.close < lowestLow) {
      breakoutDirection = "down";
    }

    if (breakoutDirection) {
      const marketRegime = getMarketRegime(candles, i);
      const session = getTradingSession(candle.open_time);

      // ✅ FIX: Calculate ATR with proper parameters
      let atr = 0;
      if (i >= atrPeriod) {
        const slice = candles.slice(i - atrPeriod, i + 1);
        const highs = slice.map((c) => c.high);
        const lows = slice.map((c) => c.low);
        const closes = slice.map((c) => c.close);
        atr = calculateATR(highs, lows, closes, atrPeriod);
      }

      const { isFalse, retracementPercent, sustainCandles } = isFalseBreakout(
        candles,
        i,
        breakoutDirection,
        highestHigh,
        lowestLow,
        sustainWindow,
        breakoutPrice,
      );

      breakouts.push({
        timestamp: candle.open_time,
        direction: breakoutDirection,
        breakoutPrice,
        rangeHigh: highestHigh,
        rangeLow: lowestLow,
        isFalse,
        retracementPercent,
        sustainCandles,
        atr,
        session,
        marketRegime,
      });
    }
  }

  const totalBreakouts = breakouts.length;
  const falseBreakouts = breakouts.filter((b) => b.isFalse).length;
  const falseBreakoutRate =
    totalBreakouts > 0 ? (falseBreakouts / totalBreakouts) * 100 : 0;

  const averageRetracement =
    breakouts.length > 0
      ? breakouts.reduce((sum, b) => sum + b.retracementPercent, 0) /
        breakouts.length
      : 0;

  const averageSustainCandles =
    breakouts.length > 0
      ? breakouts.reduce((sum, b) => sum + b.sustainCandles, 0) /
        breakouts.length
      : 0;

  const upBreakouts = breakouts.filter((b) => b.direction === "up");
  const downBreakouts = breakouts.filter((b) => b.direction === "down");

  const byDirection = {
    up: {
      total: upBreakouts.length,
      false: upBreakouts.filter((b) => b.isFalse).length,
      rate:
        upBreakouts.length > 0
          ? (upBreakouts.filter((b) => b.isFalse).length / upBreakouts.length) *
            100
          : 0,
    },
    down: {
      total: downBreakouts.length,
      false: downBreakouts.filter((b) => b.isFalse).length,
      rate:
        downBreakouts.length > 0
          ? (downBreakouts.filter((b) => b.isFalse).length /
              downBreakouts.length) *
            100
          : 0,
    },
  };

  const trendingBreakouts = breakouts.filter(
    (b) => b.marketRegime === "trending",
  );
  const rangingBreakouts = breakouts.filter(
    (b) => b.marketRegime === "ranging",
  );

  const byRegime = {
    trending: {
      total: trendingBreakouts.length,
      false: trendingBreakouts.filter((b) => b.isFalse).length,
      rate:
        trendingBreakouts.length > 0
          ? (trendingBreakouts.filter((b) => b.isFalse).length /
              trendingBreakouts.length) *
            100
          : 0,
    },
    ranging: {
      total: rangingBreakouts.length,
      false: rangingBreakouts.filter((b) => b.isFalse).length,
      rate:
        rangingBreakouts.length > 0
          ? (rangingBreakouts.filter((b) => b.isFalse).length /
              rangingBreakouts.length) *
            100
          : 0,
    },
  };

  const asiaBreakouts = breakouts.filter((b) => b.session === "asia");
  const londonBreakouts = breakouts.filter((b) => b.session === "london");
  const nyBreakouts = breakouts.filter((b) => b.session === "new_york");

  const bySession = {
    asia: {
      total: asiaBreakouts.length,
      false: asiaBreakouts.filter((b) => b.isFalse).length,
      rate:
        asiaBreakouts.length > 0
          ? (asiaBreakouts.filter((b) => b.isFalse).length /
              asiaBreakouts.length) *
            100
          : 0,
    },
    london: {
      total: londonBreakouts.length,
      false: londonBreakouts.filter((b) => b.isFalse).length,
      rate:
        londonBreakouts.length > 0
          ? (londonBreakouts.filter((b) => b.isFalse).length /
              londonBreakouts.length) *
            100
          : 0,
    },
    new_york: {
      total: nyBreakouts.length,
      false: nyBreakouts.filter((b) => b.isFalse).length,
      rate:
        nyBreakouts.length > 0
          ? (nyBreakouts.filter((b) => b.isFalse).length / nyBreakouts.length) *
            100
          : 0,
    },
  };

  const insights: string[] = [];

  if (falseBreakoutRate > 60) {
    insights.push(
      `🚨 Extremely high false breakout rate (${falseBreakoutRate.toFixed(1)}%) - ${timeframe} breakouts are highly unreliable`,
    );
  } else if (falseBreakoutRate > 40) {
    insights.push(
      `⚠️ Moderate false breakout rate (${falseBreakoutRate.toFixed(1)}%) - Use with caution and additional filters`,
    );
  } else {
    insights.push(
      `✅ Relatively reliable breakout signals (${falseBreakoutRate.toFixed(1)}% false rate)`,
    );
  }

  if (byRegime.ranging.rate > byRegime.trending.rate + 10) {
    insights.push(
      `📊 False breakouts much more common in ranging markets (${byRegime.ranging.rate.toFixed(1)}% vs ${byRegime.trending.rate.toFixed(1)}%)`,
    );
  }

  if (
    bySession.asia.rate > bySession.london.rate + 15 ||
    bySession.asia.rate > bySession.new_york.rate + 15
  ) {
    insights.push(
      `🌏 Asia session has highest false breakout rate (${bySession.asia.rate.toFixed(1)}%) - avoid trading breakouts during this time`,
    );
  }

  if (Math.abs(byDirection.up.rate - byDirection.down.rate) > 15) {
    const higherDirection =
      byDirection.up.rate > byDirection.down.rate ? "up" : "down";
    const higherRate = Math.max(byDirection.up.rate, byDirection.down.rate);
    insights.push(
      `📈 ${higherDirection.toUpperCase()} breakouts are more likely to fail (${higherRate.toFixed(1)}%)`,
    );
  }

  return {
    timeframe,
    totalBreakouts,
    falseBreakouts,
    validBreakouts: totalBreakouts - falseBreakouts,
    falseBreakoutRate,
    averageRetracement,
    averageSustainCandles,
    byDirection,
    byRegime,
    bySession,
    insights,
  };
}

export function compareBreakoutAnalysis(
  analysis15m: BreakoutAnalysis,
  analysis1h: BreakoutAnalysis,
) {
  return {
    timeframeComparison: {
      "15m": {
        falseRate: analysis15m.falseBreakoutRate,
        totalBreakouts: analysis15m.totalBreakouts,
        reliability:
          analysis15m.falseBreakoutRate < 50 ? "reliable" : "unreliable",
      },
      "1h": {
        falseRate: analysis1h.falseBreakoutRate,
        totalBreakouts: analysis1h.totalBreakouts,
        reliability:
          analysis1h.falseBreakoutRate < 50 ? "reliable" : "unreliable",
      },
    },
    keyInsights: [
      `${(analysis15m.falseBreakoutRate - analysis1h.falseBreakoutRate).toFixed(1)}% higher false breakout rate on 15m than 1h`,
      analysis15m.falseBreakoutRate > 60
        ? "15m breakouts are extremely noisy - avoid without HTF confirmation"
        : "15m breakouts show moderate reliability",
      analysis1h.falseBreakoutRate < 50
        ? "1h breakouts are relatively reliable for trading"
        : "1h breakouts still have significant false signals",
    ],
  };
}
