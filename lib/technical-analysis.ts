/**
 * Technical Analysis Indicators Library - Simplified for 1-minute timeframe
 * Only includes essential indicators: RSI, ADX, ATR, Volume Analysis, Order Flow
 */

export interface IndicatorResult {
  // Core price & trend
  current_price: number;
  trend: "uptrend" | "downtrend" | "sideways";
  adx: number;
  rsi: number;

  // Volume & Order Flow (PENTING untuk TF 1 menit)
  volume: number;
  relative_volume: number;
  taker_buy_ratio: number;
  real_pressure_signal: boolean;

  // Volatility untuk SL/TP
  atr: number;

  // Trading levels
  action: "LONG" | "SHORT" | "WAIT";
  entry_price: number;
  stop_loss: number;
  take_profit_1: number;
  take_profit_2: number;

  // Structure (ringkas)
  structure_break: "BOS" | "CHOCH" | "none";
  structure_direction: "bull" | "bear" | "none";

  // Supply/Demand
  supply_zone: number;
  demand_zone: number;
  in_supply_zone: boolean;
  in_demand_zone: boolean;

  // Support/Resistance sederhana
  resistance: number;
  support: number;
}

// ============================================================================
// CORE CALCULATIONS
// ============================================================================

/**
 * Calculate Simple Moving Average (SMA)
 */
export function calculateSMA(values: number[], period: number): number {
  if (values.length < period) return values[values.length - 1];
  const sum = values.slice(-period).reduce((a, b) => a + b, 0);
  return sum / period;
}

/**
 * Calculate RSI (Relative Strength Index) using Wilder's Smoothing
 */
export function calculateRSI(closes: number[], period: number = 14): number {
  if (closes.length < period + 1) return 50;

  let gains = 0;
  let losses = 0;

  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  for (let i = period + 1; i < closes.length; i++) {
    const change = closes[i] - closes[i - 1];
    const currentGain = change > 0 ? change : 0;
    const currentLoss = change < 0 ? Math.abs(change) : 0;

    avgGain = (avgGain * (period - 1) + currentGain) / period;
    avgLoss = (avgLoss * (period - 1) + currentLoss) / period;
  }

  if (avgLoss === 0) return 100;
  const rs = avgGain / avgLoss;
  return 100 - 100 / (1 + rs);
}

/**
 * Calculate ADX (Average Directional Index)
 */
export function calculateADX(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number = 14,
): { adx: number; plusDI: number; minusDI: number } {
  if (highs.length < period * 2) return { adx: 0, plusDI: 0, minusDI: 0 };

  const trs: number[] = [];
  const plusDMs: number[] = [];
  const minusDMs: number[] = [];

  for (let i = 1; i < highs.length; i++) {
    const highDiff = highs[i] - highs[i - 1];
    const lowDiff = lows[i - 1] - lows[i];

    const plusDM = highDiff > lowDiff && highDiff > 0 ? highDiff : 0;
    const minusDM = lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0;

    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1]),
    );

    trs.push(tr);
    plusDMs.push(plusDM);
    minusDMs.push(minusDM);
  }

  let smoothTR = 0;
  let smoothPlusDM = 0;
  let smoothMinusDM = 0;

  for (let i = 0; i < period; i++) {
    smoothTR += trs[i];
    smoothPlusDM += plusDMs[i];
    smoothMinusDM += minusDMs[i];
  }

  const calcDX = (pDM: number, mDM: number, sTR: number) => {
    if (sTR === 0) return 0;
    const pDI = (pDM / sTR) * 100;
    const mDI = (mDM / sTR) * 100;
    if (pDI + mDI === 0) return 0;
    return (Math.abs(pDI - mDI) / (pDI + mDI)) * 100;
  };

  let dxList: number[] = [calcDX(smoothPlusDM, smoothMinusDM, smoothTR)];

  for (let i = period; i < trs.length; i++) {
    smoothTR = smoothTR - smoothTR / period + trs[i];
    smoothPlusDM = smoothPlusDM - smoothPlusDM / period + plusDMs[i];
    smoothMinusDM = smoothMinusDM - smoothMinusDM / period + minusDMs[i];
    dxList.push(calcDX(smoothPlusDM, smoothMinusDM, smoothTR));
  }

  if (dxList.length < period) {
    const lastIdx = dxList.length - 1;
    return {
      adx: dxList[lastIdx],
      plusDI: (smoothPlusDM / smoothTR) * 100,
      minusDI: (smoothMinusDM / smoothTR) * 100,
    };
  }

  let adx = dxList.slice(0, period).reduce((a, b) => a + b, 0) / period;

  for (let i = period; i < dxList.length; i++) {
    adx = (adx * (period - 1) + dxList[i]) / period;
  }

  return {
    adx,
    plusDI: (smoothPlusDM / smoothTR) * 100,
    minusDI: (smoothMinusDM / smoothTR) * 100,
  };
}

/**
 * Calculate ATR (Average True Range)
 */
// ✅ KODE BENAR - Menggunakan Wilder's Smoothing
export function calculateATR(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number = 14,
): number {
  if (highs.length < period + 1) return 0;

  // Hitung True Range untuk setiap candle
  const trueRanges: number[] = [];
  for (let i = 1; i < highs.length; i++) {
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1]),
    );
    trueRanges.push(tr);
  }

  // Initial ATR = average of first 'period' true ranges
  let atr = trueRanges.slice(0, period).reduce((a, b) => a + b, 0) / period;

  // Wilder's Smoothing for the rest
  for (let i = period; i < trueRanges.length; i++) {
    atr = (atr * (period - 1) + trueRanges[i]) / period;
  }

  return atr;
}

/**
 * Detect Market Structure (BOS & CHOCH) - Simplified
 */
export function detectStructureBreaks(
  highs: number[],
  lows: number[],
  closes: number[],
  lookback: number = 20,
): { break: "BOS" | "CHOCH" | "none"; direction: "bull" | "bear" | "none" } {
  if (highs.length < lookback + 2) {
    return { break: "none", direction: "none" };
  }

  const checkHighs = highs.slice(-(lookback + 1), -1);
  const checkLows = lows.slice(-(lookback + 1), -1);

  const highestHigh = Math.max(...checkHighs);
  const lowestLow = Math.min(...checkLows);

  const currentPrice = closes[closes.length - 1];
  const prevPrice = closes[closes.length - 2];

  // BOS (Break of Structure)
  const bosBull = currentPrice > highestHigh && prevPrice <= highestHigh;
  const bosBear = currentPrice < lowestLow && prevPrice >= lowestLow;

  // CHOCH (Change of Character)
  const midLevel = (highestHigh + lowestLow) / 2;
  const chochBull = currentPrice > midLevel && prevPrice <= midLevel;
  const chochBear = currentPrice < midLevel && prevPrice >= midLevel;

  if (bosBull || chochBull) {
    return { break: bosBull ? "BOS" : "CHOCH", direction: "bull" };
  }
  if (bosBear || chochBear) {
    return { break: bosBear ? "BOS" : "CHOCH", direction: "bear" };
  }

  return { break: "none", direction: "none" };
}

/**
 * Detect Supply and Demand Zones - Simplified
 */
export function detectSupplyDemandZones(
  highs: number[],
  lows: number[],
  currentPrice: number,
): {
  supply_zone: number;
  demand_zone: number;
  in_supply_zone: boolean;
  in_demand_zone: boolean;
  resistance: number;
  support: number;
} {
  const recentHighs = highs.slice(-50);
  const recentLows = lows.slice(-50);

  const supply_zone = Math.max(...recentHighs);
  const demand_zone = Math.min(...recentLows);

  // Support/Resistance sederhana (swing terdekat)
  const resistance =
    recentHighs.slice(-20).sort((a, b) => b - a)[1] || supply_zone;
  const support = recentLows.slice(-20).sort((a, b) => a - b)[1] || demand_zone;

  const distToSupply = ((supply_zone - currentPrice) / currentPrice) * 100;
  const distToDemand = ((currentPrice - demand_zone) / currentPrice) * 100;

  return {
    supply_zone,
    demand_zone,
    in_supply_zone: distToSupply < 0.5,
    in_demand_zone: distToDemand < 0.5,
    resistance,
    support,
  };
}

/**
 * MAIN FUNCTION - Simplified untuk TF 1 menit
 */
export function calculateAllIndicators(candles: any[]): IndicatorResult | null {
  if (!candles || candles.length < 50) return null;

  const closes = candles.map((c) => parseFloat(c.close));
  const highs = candles.map((c) => parseFloat(c.high));
  const lows = candles.map((c) => parseFloat(c.low));
  const volumes = candles.map((c) => parseFloat(c.volume));

  const latest = candles[candles.length - 1];
  const currentPrice = parseFloat(latest.close);

  // ========== VOLUME & ORDER FLOW ==========
  const takerBuyVolume = parseFloat(latest.taker_buy_base_asset_volume || 0);
  const currentVolume = parseFloat(latest.volume);
  const takerBuyRatio = currentVolume > 0 ? takerBuyVolume / currentVolume : 0;

  // Relative volume (compare to 20-period average)
  const avgVolume = calculateSMA(volumes, 20);
  const relativeVolume = avgVolume > 0 ? currentVolume / avgVolume : 0;

  // Real Pressure Signal: Volume spike + Taker dominance
  const rollingVolumes = volumes.slice(-20);
  const rollingMean =
    rollingVolumes.reduce((a, b) => a + b, 0) / rollingVolumes.length;
  const rollingStd = Math.sqrt(
    rollingVolumes.reduce((a, b) => a + Math.pow(b - rollingMean, 2), 0) /
      rollingVolumes.length,
  );
  const volumeSpike = currentVolume > rollingMean + 1.5 * rollingStd;
  const takerPressure = takerBuyRatio > 0.58 || takerBuyRatio < 0.42;
  const realPressureSignal = volumeSpike && takerPressure;

  // ========== TREND & MOMENTUM ==========
  const rsi = calculateRSI(closes, 14);
  const { adx, plusDI, minusDI } = calculateADX(highs, lows, closes, 14);

  // Simple trend determination based on price vs SMA20 + ADX
  const sma20 = calculateSMA(closes, 20);
  let trend: "uptrend" | "downtrend" | "sideways" = "sideways";
  if (currentPrice > sma20 && plusDI > minusDI) trend = "uptrend";
  else if (currentPrice < sma20 && minusDI > plusDI) trend = "downtrend";

  // ========== VOLATILITY ==========
  const atr = calculateATR(highs, lows, closes, 14);

  // ========== STRUCTURE ==========
  const structure = detectStructureBreaks(highs, lows, closes, 20);

  // ========== SUPPLY/DEMAND ZONES ==========
  const zones = detectSupplyDemandZones(highs, lows, currentPrice);

  // ========== TRADING ACTION & LEVELS ==========
  // Logic sederhana untuk TF 1 menit:
  // - LONG: uptrend + taker_buy_ratio > 58% + tidak di supply zone
  // - SHORT: downtrend + taker_buy_ratio < 42% + tidak di demand zone
  // - WAIT: lainnya

  let action: "LONG" | "SHORT" | "WAIT" = "WAIT";
  let entry_price = currentPrice;
  let stop_loss = currentPrice;
  let take_profit_1 = currentPrice;
  let take_profit_2 = currentPrice;

  const isLongSignal =
    trend === "uptrend" && takerBuyRatio > 0.58 && !zones.in_supply_zone;
  const isShortSignal =
    trend === "downtrend" && takerBuyRatio < 0.42 && !zones.in_demand_zone;

  if (isLongSignal) {
    action = "LONG";
    stop_loss = currentPrice - atr * 2;
    take_profit_1 = currentPrice + atr * 2;
    take_profit_2 = currentPrice + atr * 3;
  } else if (isShortSignal) {
    action = "SHORT";
    stop_loss = currentPrice + atr * 2;
    take_profit_1 = currentPrice - atr * 2;
    take_profit_2 = currentPrice - atr * 3;
  }

  return {
    // Core
    current_price: currentPrice,
    trend,
    adx,
    rsi,

    // Volume & Order Flow
    volume: currentVolume,
    relative_volume: relativeVolume,
    taker_buy_ratio: takerBuyRatio,
    real_pressure_signal: realPressureSignal,

    // Volatility
    atr,

    // Trading levels
    action,
    entry_price,
    stop_loss,
    take_profit_1,
    take_profit_2,

    // Structure
    structure_break: structure.break,
    structure_direction: structure.direction,

    // Supply/Demand & S/R
    supply_zone: zones.supply_zone,
    demand_zone: zones.demand_zone,
    in_supply_zone: zones.in_supply_zone,
    in_demand_zone: zones.in_demand_zone,
    resistance: zones.resistance,
    support: zones.support,
  };
}
