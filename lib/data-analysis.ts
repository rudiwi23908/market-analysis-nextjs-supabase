/**
 * Data Analysis Library
 * Historical pattern analysis & statistical insights
 */

import { calculateADX, calculateATR, calculateEMA, calculateRSI } from './technical-analysis';

export interface CandleData {
  open_time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface TrendAnalysis {
  period_days: number;
  total_candles: number;
  trending_candles: number;
  ranging_candles: number;
  trending_percent: number;
  ranging_percent: number;
  avg_trend_duration_hours: number;
}

export interface BreakoutAnalysis {
  timeframe: string;
  total_breakouts: number;
  valid_breakouts: number;
  false_breakouts: number;
  success_rate: number;
  false_rate: number;
}

export interface SessionVolatility {
  session_name: string;
  start_hour: number;
  end_hour: number;
  avg_atr: number;
  avg_volume: number;
  candle_count: number;
  volatility_rank: number; // 1-3 (1=highest)
}

export interface EventImpact {
  event_type: string; // 'FOMC' | 'CPI' | 'NFP'
  event_date: string;
  before_atr: number;
  after_atr: number;
  atr_change_percent: number;
  before_volume: number;
  after_volume: number;
  volume_change_percent: number;
}

export type RegimeClass = "trending" | "transitional" | "ranging" | "insufficient";

export interface RegimeAssessment {
  horizon: string;           // e.g., "30d_1h"
  window_days: number;       // 30 | 60 | 90
  timeframe: string;         // 1h | 4h | 1d
  classification: RegimeClass;
  score: number;             // 0-1 normalized
  swing_trend: "uptrend" | "downtrend" | "range";
  swing_confidence: number;  // 0-1
  range_containment_percent: number;
  adx: number;
  ema_slope: number;
  net_move_atr: number;
  efficiency_ratio: number;
  notes: string[];
}

export interface DataAnalysisResult {
  symbol: string;
  analysis_time: string;
  period_days: number;
  
  // 1. Trend Analysis
  trend_analysis: {
    day_30: TrendAnalysis;
    day_60: TrendAnalysis;
    day_90: TrendAnalysis;
  };
  
  // 2. Breakout Analysis
  breakout_analysis: {
    timeframe_15m: BreakoutAnalysis;
    timeframe_1h: BreakoutAnalysis;
    comparison_note: string;
  };
  
  // 3. Session Volatility
  session_volatility: {
    asia: SessionVolatility;
    london: SessionVolatility;
    new_york: SessionVolatility;
    highest_volatility_session: string;
  };
  
  // 4. Event Impact (if available)
  event_impact?: EventImpact[];

  // 5. Market Regime Summary
  regime_summary: RegimeAssessment[];
}

// ============================================================================
// 1. TRENDING vs RANGING ANALYSIS
// ============================================================================

/**
 * Analyze trending vs ranging behavior over a period
 * Uses ADX as main metric: >25 = trending, <20 = ranging
 */
export function analyzeTrendBehavior(
  candles: CandleData[],
  periodDays: number
): TrendAnalysis {
  // Filter candles for the period
  const periodMs = periodDays * 24 * 60 * 60 * 1000;
  const cutoffTime = Date.now() - periodMs;
  const periodCandles = candles.filter(
    c => new Date(c.open_time).getTime() >= cutoffTime
  );

  if (periodCandles.length < 50) {
    return {
      period_days: periodDays,
      total_candles: periodCandles.length,
      trending_candles: 0,
      ranging_candles: 0,
      trending_percent: 0,
      ranging_percent: 0,
      avg_trend_duration_hours: 0,
    };
  }

  // Calculate ADX for each point
  let trendingCount = 0;
  let rangingCount = 0;
  let trendStreaks: number[] = [];
  let currentStreak = 0;

  for (let i = 14; i < periodCandles.length; i++) {
    const window = periodCandles.slice(Math.max(0, i - 50), i + 1);
    const highs = window.map(c => c.high);
    const lows = window.map(c => c.low);
    const closes = window.map(c => c.close);

    const adxResult = calculateADX(highs, lows, closes, 14);
    const adx = adxResult.adx;

    if (adx > 25) {
      trendingCount++;
      currentStreak++;
    } else if (adx < 20) {
      rangingCount++;
      if (currentStreak > 0) {
        trendStreaks.push(currentStreak);
        currentStreak = 0;
      }
    }
  }

  if (currentStreak > 0) {
    trendStreaks.push(currentStreak);
  }

  const totalAnalyzed = trendingCount + rangingCount;
  const avgTrendDuration = trendStreaks.length > 0
    ? trendStreaks.reduce((a, b) => a + b, 0) / trendStreaks.length
    : 0;

  // Assume 1m candles, convert to hours
  const avgTrendDurationHours = avgTrendDuration / 60;

  return {
    period_days: periodDays,
    total_candles: periodCandles.length,
    trending_candles: trendingCount,
    ranging_candles: rangingCount,
    trending_percent: totalAnalyzed > 0 ? (trendingCount / totalAnalyzed) * 100 : 0,
    ranging_percent: totalAnalyzed > 0 ? (rangingCount / totalAnalyzed) * 100 : 0,
    avg_trend_duration_hours: avgTrendDurationHours,
  };
}

// ============================================================================
// REGIME CLASSIFICATION HELPERS (Structure + Directional Strength + Efficiency)
// ============================================================================

function segmentByDays(candles: CandleData[], days: number): CandleData[] {
  const cutoff = Date.now() - days * 24 * 60 * 60 * 1000;
  return candles.filter(c => Number(new Date(c.open_time).getTime()) >= cutoff);
}

function detectSwings(candles: CandleData[], left: number = 2, right: number = 2) {
  const swings: { idx: number; type: 'H' | 'L'; price: number }[] = [];
  for (let i = left; i < candles.length - right; i++) {
    const curr = candles[i];
    let isHigh = true;
    let isLow = true;
    for (let j = i - left; j <= i + right; j++) {
      if (candles[j].high > curr.high) isHigh = false;
      if (candles[j].low < curr.low) isLow = false;
      if (!isHigh && !isLow) break;
    }
    if (isHigh) swings.push({ idx: i, type: 'H', price: curr.high });
    if (isLow) swings.push({ idx: i, type: 'L', price: curr.low });
  }
  // Sort by index to preserve sequence
  swings.sort((a, b) => a.idx - b.idx);
  return swings;
}

function calcEfficiencyRatio(candles: CandleData[]): number {
  if (candles.length < 2) return 0;
  const closes = candles.map(c => c.close);
  const net = Math.abs(closes[closes.length - 1] - closes[0]);
  let sum = 0;
  for (let i = 1; i < closes.length; i++) {
    sum += Math.abs(closes[i] - closes[i - 1]);
  }
  if (sum === 0) return 0;
  return net / sum;
}

function averageATR(candles: CandleData[], period: number = 14): number {
  if (candles.length < period + 1) return 0;
  const highs = candles.map(c => c.high);
  const lows = candles.map(c => c.low);
  const closes = candles.map(c => c.close);
  // Use rolling ATR and average last N readings
  const atrValues: number[] = [];
  for (let i = period; i < candles.length; i++) {
    const windowHighs = highs.slice(i - period, i + 1);
    const windowLows = lows.slice(i - period, i + 1);
    const windowCloses = closes.slice(i - period, i + 1);
    atrValues.push(calculateATR(windowHighs, windowLows, windowCloses, period));
  }
  if (atrValues.length === 0) return 0;
  return atrValues.reduce((a, b) => a + b, 0) / atrValues.length;
}

function classifyRegime(
  candles: CandleData[],
  windowDays: number,
  timeframe: string,
  horizon: string
): RegimeAssessment {
  const windowCandles = segmentByDays(candles, windowDays);
  if (windowCandles.length < 30) {
    return {
      horizon,
      window_days: windowDays,
      timeframe,
      classification: 'insufficient',
      score: 0,
      swing_trend: 'range',
      swing_confidence: 0,
      range_containment_percent: 0,
      adx: 0,
      ema_slope: 0,
      net_move_atr: 0,
      efficiency_ratio: 0,
      notes: ['Insufficient candles for analysis'],
    };
  }

  const swings = detectSwings(windowCandles, 2, 2);
  const swingHighs = swings.filter(s => s.type === 'H');
  const swingLows = swings.filter(s => s.type === 'L');

  const upHighRatio = swingHighs.length > 1
    ? swingHighs.slice(1).filter((s, idx) => s.price > swingHighs[idx].price).length / (swingHighs.length - 1)
    : 0;
  const upLowRatio = swingLows.length > 1
    ? swingLows.slice(1).filter((s, idx) => s.price > swingLows[idx].price).length / (swingLows.length - 1)
    : 0;

  const downHighRatio = swingHighs.length > 1
    ? swingHighs.slice(1).filter((s, idx) => s.price < swingHighs[idx].price).length / (swingHighs.length - 1)
    : 0;
  const downLowRatio = swingLows.length > 1
    ? swingLows.slice(1).filter((s, idx) => s.price < swingLows[idx].price).length / (swingLows.length - 1)
    : 0;

  const upScore = (upHighRatio + upLowRatio) / 2;
  const downScore = (downHighRatio + downLowRatio) / 2;
  let swingTrend: 'uptrend' | 'downtrend' | 'range' = 'range';
  let swingConfidence = Math.max(upScore, downScore);
  if (upScore >= 0.6) swingTrend = 'uptrend';
  else if (downScore >= 0.6) swingTrend = 'downtrend';

  // Range containment: percentage of closes within 20%-80% band of full range
  const highs = windowCandles.map(c => c.high);
  const lows = windowCandles.map(c => c.low);
  const closes = windowCandles.map(c => c.close);
  const fullHigh = Math.max(...highs);
  const fullLow = Math.min(...lows);
  const bandLow = fullLow + (fullHigh - fullLow) * 0.2;
  const bandHigh = fullLow + (fullHigh - fullLow) * 0.8;
  const insideCount = windowCandles.filter(c => c.close >= bandLow && c.close <= bandHigh).length;
  const rangeContainPct = (insideCount / windowCandles.length) * 100;

  // Directional strength
  const { adx } = calculateADX(highs, lows, closes, 14);
  const ema20 = calculateEMA(closes, 20);
  const slopeWindow = Math.min(5, ema20.length - 1);
  const emaSlope = ema20.length > slopeWindow ? (ema20[ema20.length - 1] - ema20[ema20.length - 1 - slopeWindow]) / slopeWindow : 0;
  const emaSlopePct = closes.length > 0 ? emaSlope / closes[closes.length - 1] : 0;
  const atrAvg = averageATR(windowCandles, 14);
  const netMove = closes[closes.length - 1] - closes[0];
  const netMoveAtr = atrAvg > 0 ? netMove / atrAvg : 0;

  // Efficiency
  const er = calcEfficiencyRatio(windowCandles);

  // Scoring
  let structureScore = 0;
  if (swingTrend !== 'range' && swingConfidence >= 0.6) structureScore = 0.4;
  else if (swingConfidence >= 0.5) structureScore = 0.28;
  else structureScore = 0.18;
  if (rangeContainPct >= 70 && swingTrend === 'range') structureScore = 0.4;

  let directionalScore = 0;
  if (adx >= 25) directionalScore += 0.45;
  else if (adx >= 20) directionalScore += 0.32;
  else directionalScore += 0.15;

  if (Math.abs(emaSlopePct) >= 0.0015) directionalScore += 0.2;
  else if (Math.abs(emaSlopePct) >= 0.0005) directionalScore += 0.12;
  else directionalScore += 0.05;

  if (Math.abs(netMoveAtr) >= 1.5) directionalScore += 0.25;
  else if (Math.abs(netMoveAtr) >= 1.0) directionalScore += 0.15;
  else directionalScore += 0.05;

  let efficiencyScore = 0;
  if (er >= 0.4) efficiencyScore = 0.35;
  else if (er >= 0.3) efficiencyScore = 0.22;
  else efficiencyScore = 0.1;

  let score = Math.min(structureScore + directionalScore + efficiencyScore, 1);

  let classification: RegimeClass = 'transitional';
  if (score >= 0.65 && er >= 0.35 && adx >= 22) classification = 'trending';
  else if (score <= 0.4 && er <= 0.3 && adx < 20) classification = 'ranging';

  const notes: string[] = [];
  notes.push(`Swing trend: ${swingTrend} (conf ${swingConfidence.toFixed(2)})`);
  notes.push(`Range containment: ${rangeContainPct.toFixed(1)}% inside band`);
  notes.push(`ADX ${adx.toFixed(1)}, EMA slope ${(emaSlopePct * 100).toFixed(2)}%, NetMove/ATR ${netMoveAtr.toFixed(2)}`);
  notes.push(`Efficiency Ratio ${er.toFixed(2)}`);

  return {
    horizon,
    window_days: windowDays,
    timeframe,
    classification,
    score: Number(score.toFixed(2)),
    swing_trend: swingTrend,
    swing_confidence: Number(swingConfidence.toFixed(2)),
    range_containment_percent: Number(rangeContainPct.toFixed(1)),
    adx: Number(adx.toFixed(2)),
    ema_slope: Number((emaSlopePct * 100).toFixed(3)), // % per bar
    net_move_atr: Number(netMoveAtr.toFixed(2)),
    efficiency_ratio: Number(er.toFixed(2)),
    notes,
  };
}

// ============================================================================
// 2. BREAKOUT ANALYSIS
// ============================================================================

/**
 * Detect breakouts and calculate false breakout rate
 * Breakout = price breaks swing high/low
 * False = price returns within 5 candles
 */
export function analyzeBreakouts(
  candles: CandleData[],
  timeframe: string,
  lookbackPeriod: number = 20,
  falseBreakoutCandles: number = 5
): BreakoutAnalysis {
  if (candles.length < lookbackPeriod + falseBreakoutCandles) {
    return {
      timeframe,
      total_breakouts: 0,
      valid_breakouts: 0,
      false_breakouts: 0,
      success_rate: 0,
      false_rate: 0,
    };
  }

  let totalBreakouts = 0;
  let falseBreakouts = 0;

  for (let i = lookbackPeriod; i < candles.length - falseBreakoutCandles; i++) {
    const lookback = candles.slice(i - lookbackPeriod, i);
    const swingHigh = Math.max(...lookback.map(c => c.high));
    const swingLow = Math.min(...lookback.map(c => c.low));

    const current = candles[i];
    const next5 = candles.slice(i + 1, i + 1 + falseBreakoutCandles);

    // Bullish breakout
    if (current.close > swingHigh) {
      totalBreakouts++;
      
      // Check if it's false (price falls back below swing high)
      const fellBack = next5.some(c => c.close < swingHigh);
      if (fellBack) {
        falseBreakouts++;
      }
    }

    // Bearish breakout
    if (current.close < swingLow) {
      totalBreakouts++;
      
      // Check if it's false (price rises back above swing low)
      const roseBack = next5.some(c => c.close > swingLow);
      if (roseBack) {
        falseBreakouts++;
      }
    }
  }

  const validBreakouts = totalBreakouts - falseBreakouts;

  return {
    timeframe,
    total_breakouts: totalBreakouts,
    valid_breakouts: validBreakouts,
    false_breakouts: falseBreakouts,
    success_rate: totalBreakouts > 0 ? (validBreakouts / totalBreakouts) * 100 : 0,
    false_rate: totalBreakouts > 0 ? (falseBreakouts / totalBreakouts) * 100 : 0,
  };
}

// ============================================================================
// 3. SESSION VOLATILITY ANALYSIS
// ============================================================================

/**
 * Analyze volatility by trading session
 * Asia: 00:00-08:00 UTC
 * London: 08:00-16:00 UTC
 * New York: 16:00-24:00 UTC
 */
export function analyzeSessionVolatility(
  candles: CandleData[]
): {
  asia: SessionVolatility;
  london: SessionVolatility;
  new_york: SessionVolatility;
  highest_volatility_session: string;
} {
  const sessions = {
    asia: { name: 'Asia', start: 0, end: 8, candles: [] as CandleData[] },
    london: { name: 'London', start: 8, end: 16, candles: [] as CandleData[] },
    new_york: { name: 'New York', start: 16, end: 24, candles: [] as CandleData[] },
  };

  // Group candles by session
  candles.forEach(candle => {
    const hour = new Date(candle.open_time).getUTCHours();
    
    if (hour >= sessions.asia.start && hour < sessions.asia.end) {
      sessions.asia.candles.push(candle);
    } else if (hour >= sessions.london.start && hour < sessions.london.end) {
      sessions.london.candles.push(candle);
    } else if (hour >= sessions.new_york.start && hour < sessions.new_york.end) {
      sessions.new_york.candles.push(candle);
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

    // Calculate ATR
    const highs = session.candles.map(c => c.high);
    const lows = session.candles.map(c => c.low);
    const closes = session.candles.map(c => c.close);
    
    let atrSum = 0;
    let atrCount = 0;

    for (let i = 14; i < session.candles.length; i++) {
      const window = session.candles.slice(i - 14, i);
      const atr = calculateATR(
        window.map(c => c.high),
        window.map(c => c.low),
        window.map(c => c.close),
        14
      );
      atrSum += atr;
      atrCount++;
    }

    const avgATR = atrCount > 0 ? atrSum / atrCount : 0;
    const avgVolume = session.candles.reduce((sum, c) => sum + c.volume, 0) / session.candles.length;

    results.push({
      session_name: session.name,
      start_hour: session.start,
      end_hour: session.end,
      avg_atr: avgATR,
      avg_volume: avgVolume,
      candle_count: session.candles.length,
      volatility_rank: 0, // Will be assigned after sorting
    });
  }

  // Rank by ATR
  results.sort((a, b) => b.avg_atr - a.avg_atr);
  results.forEach((r, idx) => {
    r.volatility_rank = idx + 1;
  });

  const highest = results[0]?.session_name || 'Unknown';

  return {
    asia: results.find(r => r.session_name === 'Asia')!,
    london: results.find(r => r.session_name === 'London')!,
    new_york: results.find(r => r.session_name === 'New York')!,
    highest_volatility_session: highest,
  };
}

// ============================================================================
// 4. EVENT IMPACT ANALYSIS (PLACEHOLDER)
// ============================================================================

/**
 * Analyze market behavior before/after major events
 * NOTE: Requires event calendar data - this is a placeholder
 */
export function analyzeEventImpact(
  candles: CandleData[],
  events: { type: string; date: string }[]
): EventImpact[] {
  // TODO: Implement when we have event calendar
  // For now, return empty array
  return [];
}

// ============================================================================
// MAIN ANALYSIS FUNCTION
// ============================================================================

/**
 * Generate complete data analysis report
 */
export async function generateDataAnalysis(
  candleMap: Record<string, CandleData[]>,
  symbol: string
): Promise<DataAnalysisResult> {
  const candles1h = candleMap['1h'] || [];
  const candles4h = candleMap['4h'] || [];
  const candles1d = candleMap['1d'] || [];
  // Fallback to any available timeframe for legacy features
  const fallbackCandles = candles1h.length ? candles1h : candles4h.length ? candles4h : candles1d;

  // 1. Trend Analysis (using fallback candles to preserve previous UI behavior)
  const trend30 = analyzeTrendBehavior(fallbackCandles, 30);
  const trend60 = analyzeTrendBehavior(fallbackCandles, 60);
  const trend90 = analyzeTrendBehavior(fallbackCandles, 90);

  // 2. Breakout Analysis (still basic placeholder)
  const breakout15m = analyzeBreakouts(fallbackCandles, '15m', 20, 5);
  const breakout1h = analyzeBreakouts(fallbackCandles, '1h', 20, 5);

  const comparisonNote = breakout1h.success_rate > breakout15m.success_rate
    ? `1H timeframe has ${(breakout1h.success_rate - breakout15m.success_rate).toFixed(1)}% higher success rate`
    : `15m timeframe has ${(breakout15m.success_rate - breakout1h.success_rate).toFixed(1)}% higher success rate`;

  // 3. Session Volatility (fallback timeframe)
  const sessionVol = analyzeSessionVolatility(fallbackCandles);

  // 4. Event Impact (placeholder for now)
  const eventImpact = analyzeEventImpact(fallbackCandles, []);

  // 5. Market Regime (multi-timeframe, segmented windows)
  const regimeSummary: RegimeAssessment[] = [];
  regimeSummary.push(classifyRegime(candles1h, 30, '1h', '30d_1h'));
  regimeSummary.push(classifyRegime(candles4h, 60, '4h', '60d_4h'));
  regimeSummary.push(classifyRegime(candles1d, 90, '1d', '90d_1d'));

  return {
    symbol,
    analysis_time: new Date().toISOString(),
    period_days: 90,
    
    trend_analysis: {
      day_30: trend30,
      day_60: trend60,
      day_90: trend90,
    },
    
    breakout_analysis: {
      timeframe_15m: breakout15m,
      timeframe_1h: breakout1h,
      comparison_note: comparisonNote,
    },
    
    session_volatility: sessionVol,
    
    event_impact: eventImpact.length > 0 ? eventImpact : undefined,

    regime_summary: regimeSummary,
  };
}
