/**
 * Technical Analysis Indicators Library
 * Provides robust implementations of standard technical indicators
 * (RSI, MACD, ADX, Bollinger Bands, ATR, etc.)
 */

export interface MarketStructure {
  bosBull: boolean;
  bosBear: boolean;
  chochBull: boolean;
  chochBear: boolean;
}

export interface SupplyDemand {
  supplyZone: number;
  demandZone: number;
  distToSupply: number;
  distToDemand: number;
  inSupplyZone: boolean;
  inDemandZone: boolean;
}

export interface IndicatorResult {
  current_price: number;
  trend: number;
  regime: string;
  adx: number;
  adx_positive: number;
  adx_negative: number;
  rsi: number;
  macd_value: number;
  macd_signal: number;
  macd_histogram: number;
  bollinger_upper: number;
  bollinger_middle: number;
  bollinger_lower: number;
  sma_20: number;
  sma_50: number;
  swing_high: number;
  swing_low: number;
  volume: number;
  avg_volume: number;
  relative_volume: number;
  volume_spike: boolean;
  highest_high: number;
  lowest_low: number;
  atr: number;
  short_entry: number;
  stop_loss_2atr: number;
  tp1_2atr: number;
  tp2_3atr: number;
  bos_bull: boolean;
  bos_bear: boolean;
  choch_bull: boolean;
  choch_bear: boolean;
  demand_zone: number;
  supply_zone: number;
  in_demand_zone: boolean;
  in_supply_zone: boolean;
  taker_buy_volume: number;
  taker_buy_ratio: number;
  rolling_volume_mean: number;
  rolling_volume_std: number;
  real_pressure_signal: boolean;
}

// ============================================================================
// CORE CALCULATIONS
// ============================================================================

/**
 * Calculate Exponential Moving Average (EMA)
 */
export function calculateEMA(values: number[], period: number): number[] {
  if (values.length === 0) return [];
  
  const k = 2 / (period + 1);
  const emaValues: number[] = new Array(values.length);
  
  // Initialize with SMA or first value
  let ema = values[0];
  emaValues[0] = ema;
  
  for (let i = 1; i < values.length; i++) {
    ema = (values[i] - ema) * k + ema;
    emaValues[i] = ema;
  }
  
  return emaValues;
}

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

  // Initial SMA for first period
  let gains = 0;
  let losses = 0;
  
  for (let i = 1; i <= period; i++) {
    const change = closes[i] - closes[i - 1];
    if (change > 0) gains += change;
    else losses += Math.abs(change);
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;

  // Wilder's Smoothing for subsequent periods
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
 * Calculate MACD with full series history for accurate Signal Line
 */
export function calculateMACD(
  closes: number[],
  fastPeriod: number = 12,
  slowPeriod: number = 26,
  signalPeriod: number = 9
) {
  // Use last 300 candles for sufficient history stability
  const limit = 300;
  const data = closes.length > limit ? closes.slice(-limit) : closes;
  
  if (data.length < slowPeriod) return { macd: 0, signal: 0, histogram: 0 };

  const emaFast = calculateEMA(data, fastPeriod);
  const emaSlow = calculateEMA(data, slowPeriod);
  
  const macdLine: number[] = [];
  for(let i=0; i < data.length; i++) {
      macdLine.push(emaFast[i] - emaSlow[i]);
  }
  
  const signalLine = calculateEMA(macdLine, signalPeriod);
  
  const currentMACD = macdLine[macdLine.length - 1];
  const currentSignal = signalLine[signalLine.length - 1];
  const currentHist = currentMACD - currentSignal;

  return { macd: currentMACD, signal: currentSignal, histogram: currentHist };
}

/**
 * Calculate ADX (Average Directional Index) with proper Wilder's Smoothing
 */
export function calculateADX(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number = 14
) {
  if (highs.length < period * 2) return { adx: 0, plusDI: 0, minusDI: 0 };

  const trs: number[] = [];
  const plusDMs: number[] = [];
  const minusDMs: number[] = [];

  // 1. Calculate TR, +DM, -DM
  for (let i = 1; i < highs.length; i++) {
    const highDiff = highs[i] - highs[i - 1];
    const lowDiff = lows[i - 1] - lows[i];

    const plusDM = highDiff > lowDiff && highDiff > 0 ? highDiff : 0;
    const minusDM = lowDiff > highDiff && lowDiff > 0 ? lowDiff : 0;
    
    const tr = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    );

    trs.push(tr);
    plusDMs.push(plusDM);
    minusDMs.push(minusDM);
  }

  // 2. Initial Smoothing (Sum of first 'period')
  let smoothTR = 0;
  let smoothPlusDM = 0;
  let smoothMinusDM = 0;
  
  for (let i=0; i<period; i++) {
      smoothTR += trs[i];
      smoothPlusDM += plusDMs[i];
      smoothMinusDM += minusDMs[i];
  }

  // Calculate DX
  const calcDX = (pDM: number, mDM: number, sTR: number) => {
      if (sTR === 0) return 0;
      const pDI = (pDM / sTR) * 100;
      const mDI = (mDM / sTR) * 100;
      if (pDI + mDI === 0) return 0;
      return (Math.abs(pDI - mDI) / (pDI + mDI)) * 100;
  };

  let dxList: number[] = [calcDX(smoothPlusDM, smoothMinusDM, smoothTR)];

  // 3. Wilder's Smoothing for the rest
  for (let i = period; i < trs.length; i++) {
      smoothTR = smoothTR - (smoothTR / period) + trs[i];
      smoothPlusDM = smoothPlusDM - (smoothPlusDM / period) + plusDMs[i];
      smoothMinusDM = smoothMinusDM - (smoothMinusDM / period) + minusDMs[i];
      
      dxList.push(calcDX(smoothPlusDM, smoothMinusDM, smoothTR));
  }

  // 4. Calculate ADX (Smoothed DX)
  if (dxList.length < period) {
    const lastIdx = dxList.length - 1;
    return { 
       adx: dxList[lastIdx], 
       plusDI: (smoothPlusDM/smoothTR)*100, 
       minusDI: (smoothMinusDM/smoothTR)*100 
    };
  }
  
  // Initial ADX
  let adx = dxList.slice(0, period).reduce((a,b) => a+b, 0) / period;
  
  // Smoothing ADX
  for (let i=period; i<dxList.length; i++) {
      adx = (adx * (period - 1) + dxList[i]) / period;
  }

  const finalPlusDI = (smoothPlusDM / smoothTR) * 100;
  const finalMinusDI = (smoothMinusDM / smoothTR) * 100;

  return { adx, plusDI: finalPlusDI, minusDI: finalMinusDI };
}

/**
 * Calculate Bollinger Bands
 */
export function calculateBollingerBands(
  closes: number[],
  period: number = 20,
  stdDev: number = 2
) {
  const slice = closes.slice(-period);
  const middle = slice.reduce((a, b) => a + b, 0) / slice.length;

  const variance =
    slice.reduce((sum, val) => sum + Math.pow(val - middle, 2), 0) /
    slice.length;
  const std = Math.sqrt(variance);

  return {
    upper: middle + stdDev * std,
    middle: middle,
    lower: middle - stdDev * std,
  };
}

/**
 * Calculate ATR (Average True Range)
 */
export function calculateATR(
  highs: number[],
  lows: number[],
  closes: number[],
  period: number = 14
): number {
  if (highs.length < period + 1) return 0;

  let trSum = 0;
  for (let i = highs.length - period; i < highs.length; i++) {
    const trueRange = Math.max(
      highs[i] - lows[i],
      Math.abs(highs[i] - closes[i - 1]),
      Math.abs(lows[i] - closes[i - 1])
    );
    trSum += trueRange;
  }

  return trSum / period;
}

/**
 * Detect Market Structure (BOS & CHOCH)
 */
export function detectStructureBreaks(
  highs: number[],
  lows: number[],
  closes: number[],
  lookback: number = 20
): MarketStructure {
  if (highs.length < lookback + 2) 
    return { bosBull: false, bosBear: false, chochBull: false, chochBear: false };

  // Exclude current developing candle
  const checkHighs = highs.slice(-(lookback + 1), -1);
  const checkLows = lows.slice(-(lookback + 1), -1);

  const highestHigh = Math.max(...checkHighs);
  const lowestLow = Math.min(...checkLows);
  
  const currentPrice = closes[closes.length - 1];
  const prevPrice = closes[closes.length - 2]; 

  // BOS (Break of Structure)
  const bosBull = currentPrice > highestHigh && prevPrice <= highestHigh;
  const bosBear = currentPrice < lowestLow && prevPrice >= lowestLow;

  // CHOCH (Change of Character) - Crossing mid-range of recent structure
  const midLevel = (highestHigh + lowestLow) / 2;
  const chochBull = currentPrice > midLevel && prevPrice <= midLevel;
  const chochBear = currentPrice < midLevel && prevPrice >= midLevel;

  return { bosBull, bosBear, chochBull, chochBear };
}

/**
 * Detect Supply and Demand Zones
 */
export function detectSupplyDemandZones(
  highs: number[],
  lows: number[],
  closes: number[],
  currentPrice: number
): SupplyDemand {
  const recentHighs = highs.slice(-50);
  const recentLows = lows.slice(-50);

  const supplyZone = Math.max(...recentHighs);
  const demandZone = Math.min(...recentLows);

  const distToSupply = ((supplyZone - currentPrice) / currentPrice) * 100;
  const distToDemand = ((currentPrice - demandZone) / currentPrice) * 100;

  const inSupplyZone = distToSupply < 0.5;
  const inDemandZone = distToDemand < 0.5;

  return {
    supplyZone,
    demandZone,
    distToSupply,
    distToDemand,
    inSupplyZone,
    inDemandZone,
  };
}

/**
 * Main function to calculate all indicators
 */
export function calculateAllIndicators(candles: any[]): IndicatorResult | null {
  if (!candles || candles.length < 50) return null;

  const closes = candles.map((c) => parseFloat(c.close));
  const highs = candles.map((c) => parseFloat(c.high));
  const lows = candles.map((c) => parseFloat(c.low));
  const volumes = candles.map((c) => parseFloat(c.volume));
  const takerBuyVolumes = candles.map((c) => parseFloat(c.taker_buy_base_asset_volume || 0));
  
  const latest = candles[candles.length - 1];
  const currentPrice = parseFloat(latest.close);

  // Taker Buy Volume & Ratio
  const takerBuyVolume = parseFloat(latest.taker_buy_base_asset_volume || 0);
  const takerBuyRatio = (latest.volume && latest.volume > 0) ? takerBuyVolume / parseFloat(latest.volume) : 0;

  // Rolling mean & std volume (last 20)
  const rollingWindow = 20;
  const rollingVolumes = volumes.slice(-rollingWindow);
  const rollingMean = rollingVolumes.reduce((a, b) => a + b, 0) / rollingVolumes.length;
  const rollingStd = Math.sqrt(rollingVolumes.reduce((a, b) => a + Math.pow(b - rollingMean, 2), 0) / rollingVolumes.length);

  // Real Pressure Signal
  // Volume > mean + 1.5*std AND takerBuyRatio > 0.58 (long) or < 0.42 (short)
  const volumePressure = (parseFloat(latest.volume) > (rollingMean + 1.5 * rollingStd));
  const takerBuyPressure = (takerBuyRatio > 0.58) || (takerBuyRatio < 0.42);
  const realPressureSignal = volumePressure && takerBuyPressure;

  // 1. Moving Averages
  const sma20 = calculateSMA(closes, 20);
  const sma50 = calculateSMA(closes, 50);

  // 2. Momentum Indicators
  const rsi = calculateRSI(closes, 14);
  const { macd, signal, histogram } = calculateMACD(closes, 12, 26, 9);
  const { adx, plusDI, minusDI } = calculateADX(highs, lows, closes, 14);

  // 3. Volatility
  const { upper, middle, lower } = calculateBollingerBands(closes, 20, 2);
  const atr = calculateATR(highs, lows, closes, 14);

  // 4. Trend & Structure
  const trend = currentPrice > sma50 ? 1 : currentPrice < sma50 ? -1 : 0;
  const regime = adx > 25 ? "trending" : "ranging";
  
  const structure = detectStructureBreaks(highs, lows, closes, 20);
  const zones = detectSupplyDemandZones(highs, lows, closes, currentPrice);

  // 5. Volume Analysis
  const avgVolume = calculateSMA(volumes, 20);
  const currentVolume = parseFloat(latest.volume);
  const relativeVolume = avgVolume > 0 ? currentVolume / avgVolume : 0;
  const volumeSpike = relativeVolume > 1.5;

  // 6. Trading Levels
  const swingHigh = Math.max(...highs.slice(-20));
  const swingLow = Math.min(...lows.slice(-20));
  
  // Calculate Levels based on Trend Direction
  let stopLoss, tp1, tp2;
  
  if (trend === 1) {
    // LONG Setup
    stopLoss = currentPrice - 2 * atr;
    tp1 = currentPrice + 2 * atr;
    tp2 = currentPrice + 3 * atr;
  } else {
    // SHORT Setup (Default if sideways/bearish for safety, or strictly bearish)
    stopLoss = currentPrice + 2 * atr;
    tp1 = currentPrice - 2 * atr;
    tp2 = currentPrice - 3 * atr;
  }
  
  return {
    current_price: currentPrice,
    trend,
    regime,
    adx,
    adx_positive: plusDI,
    adx_negative: minusDI,
    rsi,
    macd_value: macd,
    macd_signal: signal,
    macd_histogram: histogram,
    bollinger_upper: upper,
    bollinger_middle: middle,
    bollinger_lower: lower,
    sma_20: sma20,
    sma_50: sma50,
    swing_high: swingHigh,
    swing_low: swingLow,
    highest_high: Math.max(...highs),
    lowest_low: Math.min(...lows),
    volume: currentVolume,
    avg_volume: avgVolume,
    relative_volume: relativeVolume,
    volume_spike: volumeSpike,
    atr,
    short_entry: currentPrice,
    stop_loss_2atr: stopLoss,
    tp1_2atr: tp1,
    tp2_3atr: tp2,
    bos_bull: structure.bosBull,
    bos_bear: structure.bosBear,
    choch_bull: structure.chochBull,
    choch_bear: structure.chochBear,
    demand_zone: zones.demandZone,
    supply_zone: zones.supplyZone,
    in_demand_zone: zones.inDemandZone,
    in_supply_zone: zones.inSupplyZone
    ,taker_buy_volume: takerBuyVolume
    ,taker_buy_ratio: takerBuyRatio
    ,rolling_volume_mean: rollingMean
    ,rolling_volume_std: rollingStd
    ,real_pressure_signal: realPressureSignal
  };
}
