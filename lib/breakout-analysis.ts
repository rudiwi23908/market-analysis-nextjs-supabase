import { calculateATR } from './technical-analysis';

export interface BreakoutEvent {
  timestamp: number;
  direction: 'up' | 'down';
  breakoutPrice: number;
  rangeHigh: number;
  rangeLow: number;
  isFalse: boolean;
  retracementPercent: number;
  sustainCandles: number;
  atr: number;
  session: 'asia' | 'london' | 'new_york';
  marketRegime: 'trending' | 'ranging';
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

// Helper function to get UTC hour
function getUTCHour(timestamp: number): number {
  return new Date(timestamp).getUTCHours();
}

// Helper function to determine trading session
function getTradingSession(timestamp: number): 'asia' | 'london' | 'new_york' {
  const hour = getUTCHour(timestamp);

  // Asia: 00:00-08:59 UTC (Tokyo/Singapore/Hong Kong)
  if (hour >= 0 && hour < 9) return 'asia';

  // London: 09:00-16:59 UTC
  if (hour >= 9 && hour < 17) return 'london';

  // New York: 17:00-23:59 UTC
  return 'new_york';
}

// Helper function to determine market regime using ADX-like logic
function getMarketRegime(candles: CandleData[], currentIndex: number, lookback: number = 14): 'trending' | 'ranging' {
  if (currentIndex < lookback) return 'ranging';

  const recentCandles = candles.slice(currentIndex - lookback, currentIndex + 1);

  // Simple trend strength calculation (similar to ADX)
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
  const trendStrength = Math.abs(upMoves - downMoves) / totalMoves;

  // If trend strength > 0.6, consider it trending
  return trendStrength > 0.6 ? 'trending' : 'ranging';
}

// Calculate highest high and lowest low over lookback period
function calculateRange(candles: CandleData[], startIndex: number, lookback: number) {
  let highestHigh = -Infinity;
  let lowestLow = Infinity;

  for (let i = Math.max(0, startIndex - lookback); i < startIndex; i++) {
    highestHigh = Math.max(highestHigh, candles[i].high);
    lowestLow = Math.min(lowestLow, candles[i].low);
  }

  return { highestHigh, lowestLow };
}

// Check if breakout is false based on sustain window
function isFalseBreakout(
  candles: CandleData[],
  breakoutIndex: number,
  direction: 'up' | 'down',
  rangeHigh: number,
  rangeLow: number,
  sustainWindow: number,
  breakoutPrice: number
): { isFalse: boolean; retracementPercent: number; sustainCandles: number } {
  let sustainCandles = 0;
  let maxRetracement = 0;

  // Check sustain window
  for (let i = breakoutIndex + 1; i <= breakoutIndex + sustainWindow && i < candles.length; i++) {
    const candle = candles[i];
    sustainCandles++;

    // Calculate retracement from breakout price
    let retracement;
    if (direction === 'up') {
      retracement = (breakoutPrice - candle.low) / (breakoutPrice - rangeLow);
    } else {
      retracement = (candle.high - breakoutPrice) / (rangeHigh - breakoutPrice);
    }

    maxRetracement = Math.max(maxRetracement, retracement);

    // If price returns to within range, it's a false breakout
    if (direction === 'up' && candle.close <= rangeHigh) {
      return { isFalse: true, retracementPercent: maxRetracement * 100, sustainCandles };
    } else if (direction === 'down' && candle.close >= rangeLow) {
      return { isFalse: true, retracementPercent: maxRetracement * 100, sustainCandles };
    }
  }

  // If we get through the sustain window without returning to range, it's valid
  return { isFalse: false, retracementPercent: maxRetracement * 100, sustainCandles };
}

export function analyzeBreakoutSuccess(candles: CandleData[], timeframe: string): BreakoutAnalysis {
  const lookback = 20; // 20 candle lookback for range
  const sustainWindow = timeframe === '15m' ? 4 : 3; // 4 candles for 15m, 3 for 1h

  const breakouts: BreakoutEvent[] = [];
  const atrPeriod = 14;

  // Calculate ATR for volatility context
  const atrValues: number[] = [];
  for (let i = atrPeriod; i < candles.length; i++) {
    const atr = calculateATR(candles.slice(i - atrPeriod, i + 1), atrPeriod);
    atrValues.push(atr);
  }

  // Detect breakout events
  for (let i = lookback; i < candles.length - sustainWindow; i++) {
    const candle = candles[i];
    const { highestHigh, lowestLow } = calculateRange(candles, i, lookback);

    let breakoutDirection: 'up' | 'down' | null = null;
    let breakoutPrice = candle.close;

    if (candle.close > highestHigh) {
      breakoutDirection = 'up';
    } else if (candle.close < lowestLow) {
      breakoutDirection = 'down';
    }

    if (breakoutDirection) {
      const marketRegime = getMarketRegime(candles, i);
      const session = getTradingSession(candle.open_time);
      const atr = i >= atrPeriod ? atrValues[i - atrPeriod] : 0;

      const { isFalse, retracementPercent, sustainCandles } = isFalseBreakout(
        candles,
        i,
        breakoutDirection,
        highestHigh,
        lowestLow,
        sustainWindow,
        breakoutPrice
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
        marketRegime
      });
    }
  }

  // Calculate statistics
  const totalBreakouts = breakouts.length;
  const falseBreakouts = breakouts.filter(b => b.isFalse).length;
  const validBreakouts = totalBreakouts - falseBreakouts;
  const falseBreakoutRate = totalBreakouts > 0 ? (falseBreakouts / totalBreakouts) * 100 : 0;

  const averageRetracement = breakouts.length > 0
    ? breakouts.reduce((sum, b) => sum + b.retracementPercent, 0) / breakouts.length
    : 0;

  const averageSustainCandles = breakouts.length > 0
    ? breakouts.reduce((sum, b) => sum + b.sustainCandles, 0) / breakouts.length
    : 0;

  // By direction
  const upBreakouts = breakouts.filter(b => b.direction === 'up');
  const downBreakouts = breakouts.filter(b => b.direction === 'down');

  const byDirection = {
    up: {
      total: upBreakouts.length,
      false: upBreakouts.filter(b => b.isFalse).length,
      rate: upBreakouts.length > 0 ? (upBreakouts.filter(b => b.isFalse).length / upBreakouts.length) * 100 : 0
    },
    down: {
      total: downBreakouts.length,
      false: downBreakouts.filter(b => b.isFalse).length,
      rate: downBreakouts.length > 0 ? (downBreakouts.filter(b => b.isFalse).length / downBreakouts.length) * 100 : 0
    }
  };

  // By regime
  const trendingBreakouts = breakouts.filter(b => b.marketRegime === 'trending');
  const rangingBreakouts = breakouts.filter(b => b.marketRegime === 'ranging');

  const byRegime = {
    trending: {
      total: trendingBreakouts.length,
      false: trendingBreakouts.filter(b => b.isFalse).length,
      rate: trendingBreakouts.length > 0 ? (trendingBreakouts.filter(b => b.isFalse).length / trendingBreakouts.length) * 100 : 0
    },
    ranging: {
      total: rangingBreakouts.length,
      false: rangingBreakouts.filter(b => b.isFalse).length,
      rate: rangingBreakouts.length > 0 ? (rangingBreakouts.filter(b => b.isFalse).length / rangingBreakouts.length) * 100 : 0
    }
  };

  // By session
  const asiaBreakouts = breakouts.filter(b => b.session === 'asia');
  const londonBreakouts = breakouts.filter(b => b.session === 'london');
  const nyBreakouts = breakouts.filter(b => b.session === 'new_york');

  const bySession = {
    asia: {
      total: asiaBreakouts.length,
      false: asiaBreakouts.filter(b => b.isFalse).length,
      rate: asiaBreakouts.length > 0 ? (asiaBreakouts.filter(b => b.isFalse).length / asiaBreakouts.length) * 100 : 0
    },
    london: {
      total: londonBreakouts.length,
      false: londonBreakouts.filter(b => b.isFalse).length,
      rate: londonBreakouts.length > 0 ? (londonBreakouts.filter(b => b.isFalse).length / londonBreakouts.length) * 100 : 0
    },
    new_york: {
      total: nyBreakouts.length,
      false: nyBreakouts.filter(b => b.isFalse).length,
      rate: nyBreakouts.length > 0 ? (nyBreakouts.filter(b => b.isFalse).length / nyBreakouts.length) * 100 : 0
    }
  };

  // Generate insights
  const insights: string[] = [];

  if (falseBreakoutRate > 60) {
    insights.push(`🚨 Extremely high false breakout rate (${falseBreakoutRate.toFixed(1)}%) - ${timeframe} breakouts are highly unreliable`);
  } else if (falseBreakoutRate > 40) {
    insights.push(`⚠️ Moderate false breakout rate (${falseBreakoutRate.toFixed(1)}%) - Use with caution and additional filters`);
  } else {
    insights.push(`✅ Relatively reliable breakout signals (${falseBreakoutRate.toFixed(1)}% false rate)`);
  }

  if (byRegime.ranging.rate > byRegime.trending.rate + 10) {
    insights.push(`📊 False breakouts much more common in ranging markets (${byRegime.ranging.rate.toFixed(1)}% vs ${byRegime.trending.rate.toFixed(1)}%)`);
  }

  if (bySession.asia.rate > bySession.london.rate + 15 || bySession.asia.rate > bySession.new_york.rate + 15) {
    insights.push(`🌏 Asia session has highest false breakout rate (${bySession.asia.rate.toFixed(1)}%) - avoid trading breakouts during this time`);
  }

  if (Math.abs(byDirection.up.rate - byDirection.down.rate) > 15) {
    const higherDirection = byDirection.up.rate > byDirection.down.rate ? 'up' : 'down';
    const lowerDirection = byDirection.up.rate > byDirection.down.rate ? 'down' : 'up';
    const higherRate = Math.max(byDirection.up.rate, byDirection.down.rate);
    const lowerRate = Math.min(byDirection.up.rate, byDirection.down.rate);
    insights.push(`📈 ${higherDirection.toUpperCase()} breakouts are more likely to fail (${higherRate.toFixed(1)}% vs ${lowerRate.toFixed(1)}%)`);
  }

  return {
    timeframe,
    totalBreakouts,
    falseBreakouts,
    validBreakouts,
    falseBreakoutRate,
    averageRetracement,
    averageSustainCandles,
    byDirection,
    byRegime,
    bySession,
    insights
  };
}

export function compareBreakoutAnalysis(analysis15m: BreakoutAnalysis, analysis1h: BreakoutAnalysis) {
  const comparison = {
    timeframeComparison: {
      '15m': {
        falseRate: analysis15m.falseBreakoutRate,
        totalBreakouts: analysis15m.totalBreakouts,
        reliability: analysis15m.falseBreakoutRate < 50 ? 'reliable' : 'unreliable'
      },
      '1h': {
        falseRate: analysis1h.falseBreakoutRate,
        totalBreakouts: analysis1h.totalBreakouts,
        reliability: analysis1h.falseBreakoutRate < 50 ? 'reliable' : 'unreliable'
      }
    },
    keyInsights: [
      `15m has ${(analysis15m.falseBreakoutRate - analysis1h.falseBreakoutRate).toFixed(1)}% higher false breakout rate than 1h`,
      analysis15m.falseBreakoutRate > 60 ? '15m breakouts are extremely noisy - avoid without HTF confirmation' : '15m breakouts show moderate reliability',
      analysis1h.falseBreakoutRate < 50 ? '1h breakouts are relatively reliable for trading' : '1h breakouts still have significant false signals',
      analysis15m.byRegime.ranging.rate > 70 ? 'Ranging markets amplify false breakouts on lower timeframes' : 'Market regime has moderate impact on breakout success'
    ]
  };

  return comparison;
}