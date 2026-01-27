"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  formatPrice,
  formatDate,
  getTrendLabel,
  getTrendClass,
  getRegimeExplanation,
  getADXClass,
  getADXLabel,
} from "@/lib/utils";
import styles from "./MarketAnalysis.module.css";

const API_BASE_URL = "";

interface AnalysisData {
  symbol?: string;
  timeframe?: string;
  timestamp?: string;
  data_start_time?: string;
  data_end_time?: string;
  data_candles_count?: number;
  data_quality?: {
    has_gaps: boolean;
    gap_count: number;
    largest_gap_minutes: number;
    continuity_percent: number;
    is_sufficient: boolean;
  };
  current_price?: number;
  trend?: number;
  regime?: string;
  adx?: number;
  adx_positive?: number;
  adx_negative?: number;
  rsi?: number;
  macd_value?: number;
  macd_signal?: number;
  macd_histogram?: number;
  bollinger_upper?: number;
  bollinger_middle?: number;
  bollinger_lower?: number;
  sma_20?: number;
  sma_50?: number;
  swing_high?: number;
  swing_low?: number;
  highest_high?: number;
  lowest_low?: number;
  volume?: number;
  avg_volume?: number;
  relative_volume?: number;
  volume_spike?: boolean;
  atr?: number;
  short_entry?: number;
  stop_loss_2atr?: number;
  tp1_2atr?: number;
  tp2_3atr?: number;
  bos_bull?: boolean;
  bos_bear?: boolean;
  choch_bull?: boolean;
  choch_bear?: boolean;
  demand_zone?: number;
  supply_zone?: number;
  in_demand_zone?: boolean;
  in_supply_zone?: boolean;
  taker_buy_volume?: number;
  taker_buy_ratio?: number;
  rolling_volume_mean?: number;
  rolling_volume_std?: number;
  real_pressure_signal?: boolean;
}

interface MarketAnalysisPageProps {
  onClose?: () => void;
}

export function MarketAnalysisPage({ onClose }: MarketAnalysisPageProps) {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("");
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("1m");
  const [analysis, setAnalysis] = useState<AnalysisData | null>(null);
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // Load symbols on mount
  useEffect(() => {
    const loadSymbols = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/pairs`);
        const symbolList = response.data?.symbols || [];
        setAvailableSymbols(symbolList);
        if (symbolList.length > 0) {
          setSelectedSymbol(symbolList[0]);
        }
      } catch (err) {
        console.error("Failed to load symbols:", err);
        setAvailableSymbols([]);
      }
    };
    loadSymbols();
  }, []);

  const loadAnalysis = async () => {
    if (!selectedSymbol) {
      setError("Please select a symbol");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/analysis/${selectedSymbol}?timeframe=${selectedTimeframe}`
      );
      setAnalysis(response.data);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || "Failed to load market analysis");
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>📊 Market Analysis</h1>
        <p className={styles.subtitle}>
          Smart Money Concepts & Technical Analysis
        </p>
      </div>

      {/* Symbol Selector */}
      <div className={styles.card}>
        <div className={styles.controlBar}>
          <div className={styles.selector}>
            <label>Trading Pair:</label>
            <select
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
            >
              <option value="">Select Symbol</option>
              {availableSymbols.map((symbol) => (
                <option key={symbol} value={symbol}>
                  {symbol}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selector}>
            <label>Timeframe:</label>
            <select
              value={selectedTimeframe}
              onChange={(e) => setSelectedTimeframe(e.target.value)}
            >
              <option value="1m">1 Minute</option>
              <option value="5m">5 Minutes</option>
              <option value="15m">15 Minutes</option>
              <option value="30m">30 Minutes</option>
              <option value="1h">1 Hour</option>
            </select>
          </div>

          <button
            onClick={loadAnalysis}
            disabled={loading || !selectedSymbol}
            className={styles.buttonPrimary}
          >
            {loading ? "⏳ Analyzing..." : "🔍 Analyze"}
          </button>

          {analysis && (
            <button
              onClick={loadAnalysis}
              disabled={loading}
              className={styles.buttonSecondary}
            >
              {loading ? "⏳ Refreshing..." : "🔄 Refresh"}
            </button>
          )}
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Analyzing market structure...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className={styles.errorCard}>
          <h3>❌ Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Analysis Results */}
      {analysis && !loading && (
        <div className={styles.analysisGrid}>
          {/* Data Quality Warnings */}
          {analysis.data_quality && (
            <>
              {!analysis.data_quality.is_sufficient && (
                <div className={styles.warningBanner}>
                  <strong>⚠️ Data Quality Warning</strong>
                  <p>
                    Analysis may not be accurate due to insufficient or incomplete data.
                    {analysis.data_candles_count && analysis.data_candles_count < 500 && (
                      <> Only {analysis.data_candles_count} candles available (recommended: 500+).</>
                    )}
                  </p>
                </div>
              )}
              
              {analysis.data_quality.has_gaps && analysis.data_quality.continuity_percent < 90 && (
                <div className={styles.warningBanner}>
                  <strong>⚠️ Data Gaps Detected</strong>
                  <p>
                    Found {analysis.data_quality.gap_count} gap(s) in the data. 
                    Data continuity: {analysis.data_quality.continuity_percent}%.
                    {analysis.data_quality.largest_gap_minutes > 60 && (
                      <> Largest gap: {Math.floor(analysis.data_quality.largest_gap_minutes / 60)}h {analysis.data_quality.largest_gap_minutes % 60}m.</>
                    )}
                    {analysis.data_quality.largest_gap_minutes <= 60 && (
                      <> Largest gap: {analysis.data_quality.largest_gap_minutes}m.</>
                    )}
                  </p>
                  <p className={styles.warningHint}>
                    💡 Try stopping and restarting continuous ingestion to fetch fresh data.
                  </p>
                </div>
              )}
            </>
          )}

          {/* Market Overview */}
          <div className={styles.card}>
            <h2>🎯 Market Overview</h2>
            <div className={styles.overviewStats}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Current Price</span>
                <span className={styles.statValue}>
                  ${analysis.current_price?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Market Trend</span>
                <span
                  className={`${styles.statValue} ${getTrendClass(
                    analysis.trend || null
                  )}`}
                >
                  {getTrendLabel(analysis.trend || null)}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Market Regime</span>
                <span className={styles.statValue}>
                  {analysis.regime || "N/A"}
                </span>
                <p className={styles.statHint}>
                  {analysis.regime === "trending"
                    ? "Strong trend with clear direction"
                    : "Sideways / Ranging market"}
                </p>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Trend Strength (ADX)</span>
                <span
                  className={`${styles.statValue} ${getADXClass(
                    analysis.adx || null
                  )}`}
                >
                  {(analysis.adx || 0).toFixed(2)}
                </span>
                <p className={styles.statHint}>
                  {(analysis.adx || 0) > 25
                    ? "✅ Strong Trend (>25)"
                    : "⭕ Weak Trend (<25)"}
                </p>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Volatility (ATR)</span>
                <span className={styles.statValue}>
                  {analysis.atr?.toFixed(6) || "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Order Flow & Volume Dominance Card */}
          <div className={styles.card}>
            <h2>🥇 Order Flow & Volume Dominance</h2>
            <div className={styles.volumeStatsGrid}>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Volume</div>
                <div className={styles.volValue}>{(analysis.volume || 0).toLocaleString()}</div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Rolling Mean</div>
                <div className={styles.volValue}>{analysis.rolling_volume_mean?.toLocaleString(undefined, {maximumFractionDigits: 2})}</div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Rolling Std</div>
                <div className={styles.volValue}>{analysis.rolling_volume_std?.toLocaleString(undefined, {maximumFractionDigits: 2})}</div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Taker Buy Vol</div>
                <div className={styles.volValue}>{(analysis.taker_buy_volume || 0).toLocaleString()}</div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Taker Buy Ratio</div>
                <div className={styles.volValue}>{analysis.taker_buy_ratio !== undefined ? (analysis.taker_buy_ratio * 100).toFixed(1) + "%" : "-"}</div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Signal</div>
                <div className={styles.volStatusBadge}>
                  {analysis.real_pressure_signal ? (
                    <span className={styles.spikeAlert}>✅ TEKANAN NYATA</span>
                  ) : (
                    <span className={styles.normalVol}>Normal/Noise</span>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.orderFlowInsight}>
              <strong>Checklist Sinyal Tekanan Nyata:</strong>
              <ul style={{listStyle: 'none', paddingLeft: 0, margin: '8px 0'}}>
                <li>
                  {analysis.volume !== undefined && analysis.rolling_volume_mean !== undefined && analysis.rolling_volume_std !== undefined &&
                    (analysis.volume > (analysis.rolling_volume_mean + 1.5 * analysis.rolling_volume_std) ?
                      <span style={{color: 'green'}}>✔</span> : <span style={{color: 'red'}}>✗</span>)}
                  &nbsp;Volume &gt; mean + 1.5σ
                </li>
                <li>
                  {analysis.taker_buy_ratio !== undefined &&
                    (analysis.taker_buy_ratio > 0.58 ?
                      <span style={{color: 'green'}}>✔</span> :
                      analysis.taker_buy_ratio < 0.42 ?
                        <span style={{color: 'green'}}>✔</span> :
                        <span style={{color: 'red'}}>✗</span>)}
                  &nbsp;Taker Buy Ratio &gt; 58% (Long) atau &lt; 42% (Short)
                </li>
              </ul>
              <span style={{fontSize: '0.95em', color: '#888'}}>Dominasi taker (market order) menandakan tekanan nyata, mengurangi entry di chop/ranging dan meningkatkan probabilitas follow-through candle berikutnya.</span>
            </div>
          </div>

          {/* ATR-Based Trading Levels */}
          <div className={styles.card}>
            <h2>📍 ATR-Based Trading Levels</h2>
            <div className={styles.tradingLevels}>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>Direction</span>
                <span className={`${styles.levelValue} ${analysis.trend === 1 ? styles.success : analysis.trend === -1 ? styles.danger : ''}`}>
                  {analysis.trend === 1 ? '🚀 LONG' : analysis.trend === -1 ? '🔻 SHORT' : '⚖️ NEUTRAL'}
                </span>
              </div>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>Entry Price</span>
                <span className={styles.levelValue}>
                  ${analysis.short_entry?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>🛑 Stop Loss</span>
                <span className={styles.levelValue}>
                  ${analysis.stop_loss_2atr?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>🎯 Take Profit 1</span>
                <span className={styles.levelValue}>
                  ${analysis.tp1_2atr?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>🎯 Take Profit 2</span>
                <span className={styles.levelValue}>
                  ${analysis.tp2_3atr?.toFixed(6) || "N/A"}
                </span>
              </div>
            </div>
            <p className={styles.riskReward}>
              Risk:Reward = 1:2 (TP1) atau 1:3 (TP2)
            </p>
          </div>

          {/* Data Range Information */}
          <div className={styles.card}>
            <h2>📅 Data Range</h2>
            <div className={styles.dataRangeGrid}>
              <div className={styles.rangeItem}>
                 <span className={styles.rangeLabel}>Start Time</span>
                 <span className={styles.rangeValue}>
                    {analysis.data_start_time ? formatDate(analysis.data_start_time) : "N/A"}
                 </span>
              </div>
              <div className={styles.rangeItem}>
                 <span className={styles.rangeLabel}>End Time</span>
                 <span className={styles.rangeValue}>
                    {analysis.data_end_time ? formatDate(analysis.data_end_time) : "N/A"}
                 </span>
              </div>
              <div className={styles.rangeItem}>
                 <span className={styles.rangeLabel}>Candle Count</span>
                 <span className={styles.rangeValue}>
                    {analysis.data_candles_count || 0}
                 </span>
              </div>
            </div>
            {analysis.data_quality && (
               <div className={styles.qualityBadge}>
                  {analysis.data_quality.is_sufficient ? (
                     <span className={styles.success}>✅ High Quality Data ({analysis.data_quality.continuity_percent}%)</span>
                  ) : (
                     <span className={styles.warning}>⚠️ Data Gaps Detected (Continuity: {analysis.data_quality.continuity_percent}%)</span>
                  )}
               </div>
            )}
          </div>

          {/* Market Structure - Improved UI */}
          <div className={styles.card}>
            <h2>🏗️ Market Structure</h2>
            <div className={styles.structureGridNew}>
              {/* Swing Points */}
              <div className={styles.swingSection}>
                  <div className={styles.subHeader}>Swing Points</div>
                  <div className={styles.swingRow}>
                    <div className={styles.swingLabel}>High</div>
                    <div className={styles.swingValue}>${analysis.swing_high?.toFixed(2) || "N/A"}</div>
                  </div>
                  <div className={styles.swingRow}>
                    <div className={styles.swingLabel}>Low</div>
                    <div className={styles.swingValue}>${analysis.swing_low?.toFixed(2) || "N/A"}</div>
                  </div>
              </div>

               {/* BOS / CHOCH Matrix */}
               <div className={styles.breaksSection}>
                  <div className={styles.subHeader}>Structure Breaks</div>
                  <div className={styles.breakMatrix}>
                      <div className={`${styles.breakBadge} ${analysis.bos_bull ? styles.activeBull : styles.inactive}`}>
                        {analysis.bos_bull ? "🚀 BULL BOS" : "Bull BOS"}
                      </div>
                      <div className={`${styles.breakBadge} ${analysis.bos_bear ? styles.activeBear : styles.inactive}`}>
                        {analysis.bos_bear ? "🔻 BEAR BOS" : "Bear BOS"}
                      </div>
                      <div className={`${styles.breakBadge} ${analysis.choch_bull ? styles.activeBull : styles.inactive}`}>
                        {analysis.choch_bull ? "🔄 BULL CHOCH" : "Bull CHoCH"}
                      </div>
                      <div className={`${styles.breakBadge} ${analysis.choch_bear ? styles.activeBear : styles.inactive}`}>
                        {analysis.choch_bear ? "🔄 BEAR CHOCH" : "Bear CHoCH"}
                      </div>
                  </div>
               </div>
            </div>
          </div>

          {/* Supply-Demand Zones - Improved UI */}
          <div className={styles.card}>
            <h2>🎯 Supply-Demand Zones</h2>
            <div className={styles.sdGrid}>
               {/* Supply (Resistance) */}
              <div className={`${styles.sdCard} ${styles.supplyCard}`}>
                 <div className={styles.sdHeader}>
                    <span className={styles.sdIcon}>🟥</span> Supply Zone
                 </div>
                 <div className={styles.sdPrice}>${analysis.supply_zone?.toFixed(2) || "N/A"}</div>
                 <div className={`${styles.sdStatus} ${analysis.in_supply_zone ? styles.active : ''}`}>
                    {analysis.in_supply_zone ? "🔥 PRICE IN ZONE" : "Waiting for test"}
                 </div>
              </div>

               {/* Demand (Support) */}
              <div className={`${styles.sdCard} ${styles.demandCard}`}>
                 <div className={styles.sdHeader}>
                    <span className={styles.sdIcon}>🟦</span> Demand Zone
                 </div>
                 <div className={styles.sdPrice}>${analysis.demand_zone?.toFixed(2) || "N/A"}</div>
                 <div className={`${styles.sdStatus} ${analysis.in_demand_zone ? styles.active : ''}`}>
                    {analysis.in_demand_zone ? "🔥 PRICE IN ZONE" : "Waiting for test"}
                 </div>
              </div>
            </div>
          </div>

          {/* Volume Analysis - Improved UI */}
          <div className={styles.card}>
            <h2>📊 Volume Analysis</h2>
            <div className={styles.volumeStatsGrid}>
               <div className={styles.volumeStat}>
                  <div className={styles.volLabel}>Current</div>
                  <div className={styles.volValue}>{(analysis.volume || 0).toLocaleString()}</div>
               </div>
               <div className={styles.volumeStat}>
                  <div className={styles.volLabel}>Relative Vol</div>
                  <div className={`${styles.volValue} ${analysis.relative_volume && analysis.relative_volume > 1 ? styles.highVol : ''}`}>
                     {analysis.relative_volume?.toFixed(2)}x
                  </div>
               </div>
               <div className={styles.volumeStat}>
                  <div className={styles.volLabel}>Status</div>
                  <div className={styles.volStatusBadge}>
                     {analysis.volume_spike ? (
                        <span className={styles.spikeAlert}>⚠️ SPIKE</span>
                     ) : (
                        <span className={styles.normalVol}>Normal</span>
                     )}
                  </div>
               </div>
            </div>
          </div>

          {/* Momentum Indicators */}
          <div className={styles.card}>
            <h2>⚡ Technical Indicators</h2>
            <div className={styles.indicatorGrid}>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>RSI(14)</span>
                <span className={styles.value}>
                  {(analysis.rsi || 0).toFixed(2)}
                </span>
                <div className={styles.rsiMeter}>
                  <div
                    className={styles.rsiBar}
                    style={{
                      width: `${Math.max(
                        0,
                        Math.min(100, analysis.rsi || 0)
                      )}%`,
                    }}
                  ></div>
                </div>
              </div>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>MACD</span>
                <span className={styles.value}>
                  {(analysis.macd_value || 0).toFixed(6)}
                </span>
              </div>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>Bollinger Upper</span>
                <span className={styles.value}>
                  ${analysis.bollinger_upper?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>Bollinger Lower</span>
                <span className={styles.value}>
                  ${analysis.bollinger_lower?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>SMA(20)</span>
                <span className={styles.value}>
                  ${analysis.sma_20?.toFixed(6) || "N/A"}
                </span>
              </div>
              <div className={styles.indicatorItem}>
                <span className={styles.label}>SMA(50)</span>
                <span className={styles.value}>
                  ${analysis.sma_50?.toFixed(6) || "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Action Plan */}
          <div className={`${styles.card} ${styles.actionPlan}`}>
            <h2>🧭 Rencana Aksi</h2>
            
            <div className={styles.planSection}>
              <h3>📍 Situasi Market</h3>
              <p>
                Trend: <strong>{analysis.trend === 1 ? "📈 Bullish" : analysis.trend === -1 ? "📉 Bearish" : "↔️ Sideways"}</strong>
                {" | "}
                Regime: <strong>{analysis.regime === "trending" ? "Trending" : "Ranging"}</strong>
                {" | "}
                ADX: <strong>{analysis.adx?.toFixed(1)}</strong>
                {(analysis.adx || 0) > 25 ? " ✅" : " ⭕"}
              </p>
              
              <div className={styles.keyLevels}>
                <p><strong>Resistance:</strong> ${analysis.swing_high?.toFixed(6)}</p>
                <p><strong>Support:</strong> ${analysis.swing_low?.toFixed(6)}</p>
                {analysis.in_demand_zone && <p className={styles.highlight}>✅ Price In Demand Zone</p>}
                {analysis.in_supply_zone && <p className={styles.highlight}>✅ Price In Supply Zone</p>}
              </div>
            </div>

            <div className={styles.planSection}>
              <h3>💡 Trading Bias</h3>
              <p>
                <strong>Direction:</strong>{" "}
                {analysis.trend === 1 ? "LONG (Buy)" : analysis.trend === -1 ? "SHORT (Sell)" : "Wait"} 
              </p>
              <p>
                <strong>Entry Zone:</strong> ${analysis.current_price?.toFixed(6)}
              </p>
              <p className={styles.reasons}>
                {analysis.trend === 1 && "✓ Uptrend active"}
                {analysis.trend === -1 && "✓ Downtrend active"}
                {analysis.bos_bull && " | ✓ Bullish BOS"}
                {analysis.bos_bear && " | ✓ Bearish BOS"}
                {analysis.in_demand_zone && " | ✓ Demand zone"}
                {analysis.in_supply_zone && " | ✓ Supply zone"}
              </p>
            </div>

            <div className={styles.planSection}>
              <h3>🛑 Invalidation</h3>
              <p>
                Stop if price closes {analysis.trend === 1 ? "below" : "above"} ${" "}
                {analysis.trend === 1 
                  ? analysis.swing_low?.toFixed(6) 
                  : analysis.swing_high?.toFixed(6)}
                {" "}or {analysis.trend === 1 ? "bearish" : "bullish"} CHOCH appears.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {!loading && !analysis && !error && (
        <div className={styles.infoCard}>
          <h3>ℹ️ Select a Symbol</h3>
          <p>
            Please select a trading pair and timeframe, then click &quot;Analyze&quot; to
            view market analysis.
          </p>
        </div>
      )}
    </div>
  );
}
