"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import {
  formatDate,
  getTrendLabel,
  getTrendClass,
  getADXClass,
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
    is_sufficient: boolean;
    continuity_percent: number;
  };
  current_price?: number;
  is_live?: boolean;
  realtime_timestamp?: string;
  trend?: "uptrend" | "downtrend" | "sideways";
  adx?: number;
  rsi?: number;
  volume?: number;
  relative_volume?: number;
  taker_buy_ratio?: number;
  real_pressure_signal?: boolean;
  atr?: number;
  action?: "LONG" | "SHORT" | "WAIT";
  entry_price?: number;
  stop_loss?: number;
  take_profit_1?: number;
  take_profit_2?: number;
  structure_break?: "BOS" | "CHOCH" | "none";
  structure_direction?: "bull" | "bear" | "none";
  supply_zone?: number;
  demand_zone?: number;
  in_supply_zone?: boolean;
  in_demand_zone?: boolean;
  resistance?: number;
  support?: number;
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
        `${API_BASE_URL}/api/analysis/${selectedSymbol}?timeframe=${selectedTimeframe}`,
      );
      setAnalysis(response.data);
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          err.message ||
          "Failed to load market analysis",
      );
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = () => {
    if (analysis?.action === "LONG") return styles.actionLong;
    if (analysis?.action === "SHORT") return styles.actionShort;
    return styles.actionWait;
  };

  const getTrendDisplay = () => {
    if (analysis?.trend === "uptrend")
      return { label: "📈 Uptrend", class: styles.bullish };
    if (analysis?.trend === "downtrend")
      return { label: "📉 Downtrend", class: styles.bearish };
    return { label: "➡️ Sideways", class: styles.neutral };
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
          {analysis.data_quality && !analysis.data_quality.is_sufficient && (
            <div className={styles.warningBanner}>
              <strong>⚠️ Data Quality Warning</strong>
              <p>
                Analysis may not be accurate due to insufficient or incomplete
                data. Data continuity:{" "}
                {analysis.data_quality.continuity_percent}%.
              </p>
            </div>
          )}

          {/* Market Overview */}
          <div className={styles.card}>
            <h2>🎯 Market Overview</h2>
            <div className={styles.overviewStats}>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>
                  Current Price
                  {analysis.is_live && (
                    <span className={styles.liveBadge}>🔴 LIVE</span>
                  )}
                </span>
                <span className={styles.statValue}>
                  ${analysis.current_price?.toFixed(4) || "N/A"}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Market Trend</span>
                <span
                  className={`${styles.statValue} ${getTrendDisplay().class}`}
                >
                  {getTrendDisplay().label}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Trend Strength (ADX)</span>
                <span
                  className={`${styles.statValue} ${getADXClass(analysis.adx || null)}`}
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
                <span className={styles.statLabel}>RSI(14)</span>
                <span className={styles.statValue}>
                  {(analysis.rsi || 0).toFixed(2)}
                </span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statLabel}>Volatility (ATR)</span>
                <span className={styles.statValue}>
                  {analysis.atr?.toFixed(4) || "N/A"}
                </span>
              </div>
            </div>
          </div>

          {/* Order Flow & Volume Dominance */}
          <div className={styles.card}>
            <h2>🥇 Order Flow & Volume Dominance</h2>
            <div className={styles.volumeStatsGrid}>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Volume</div>
                <div className={styles.volValue}>
                  {(analysis.volume || 0).toLocaleString()}
                </div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Relative Vol</div>
                <div
                  className={`${styles.volValue} ${(analysis.relative_volume || 0) > 1.5 ? styles.highVol : ""}`}
                >
                  {(analysis.relative_volume || 0).toFixed(2)}x
                </div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Taker Buy Ratio</div>
                <div
                  className={`${styles.volValue} ${(analysis.taker_buy_ratio || 0) > 0.58 ? styles.bullish : (analysis.taker_buy_ratio || 0) < 0.42 ? styles.bearish : ""}`}
                >
                  {analysis.taker_buy_ratio !== undefined
                    ? (analysis.taker_buy_ratio * 100).toFixed(1) + "%"
                    : "-"}
                </div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Real Pressure Signal</div>
                <div className={styles.volStatusBadge}>
                  {analysis.real_pressure_signal ? (
                    <span className={styles.spikeAlert}>✅ ACTIVE</span>
                  ) : (
                    <span className={styles.normalVol}>⭕ Normal/Noise</span>
                  )}
                </div>
              </div>
            </div>
            <div className={styles.orderFlowInsight}>
              <strong>Checklist Sinyal Tekanan Nyata:</strong>
              <ul
                style={{ listStyle: "none", paddingLeft: 0, margin: "8px 0" }}
              >
                <li>
                  {(analysis.relative_volume || 0) > 1.5 ? (
                    <span style={{ color: "green" }}>✔</span>
                  ) : (
                    <span style={{ color: "red" }}>✗</span>
                  )}
                  &nbsp;Volume &gt; mean + 1.5σ (Relative Vol &gt; 1.5x)
                </li>
                <li>
                  {(analysis.taker_buy_ratio || 0) > 0.58 ? (
                    <span style={{ color: "green" }}>✔</span>
                  ) : (analysis.taker_buy_ratio || 0) < 0.42 ? (
                    <span style={{ color: "green" }}>✔</span>
                  ) : (
                    <span style={{ color: "red" }}>✗</span>
                  )}
                  &nbsp;Taker Buy Ratio &gt; 58% (Long) atau &lt; 42% (Short)
                </li>
              </ul>
              <span style={{ fontSize: "0.95em", color: "#888" }}>
                Dominasi taker (market order) menandakan tekanan nyata,
                mengurangi entry di chop/ranging dan meningkatkan probabilitas
                follow-through candle berikutnya.
              </span>
            </div>
          </div>

          {/* Trading Signal Card */}
          <div className={`${styles.card} ${getActionColor()}`}>
            <h2>📍 Trading Signal</h2>
            <div className={styles.tradingLevels}>
              <div className={styles.levelItem}>
                <span className={styles.levelLabel}>Direction</span>
                <span
                  className={`${styles.levelValue} ${analysis.action === "LONG" ? styles.success : analysis.action === "SHORT" ? styles.danger : ""}`}
                >
                  {analysis.action === "LONG"
                    ? "🚀 LONG"
                    : analysis.action === "SHORT"
                      ? "🔻 SHORT"
                      : "⏳ WAIT"}
                </span>
              </div>
              {analysis.action !== "WAIT" && (
                <>
                  <div className={styles.levelItem}>
                    <span className={styles.levelLabel}>Entry Price</span>
                    <span className={styles.levelValue}>
                      ${analysis.entry_price?.toFixed(4) || "N/A"}
                    </span>
                  </div>
                  <div className={styles.levelItem}>
                    <span className={styles.levelLabel}>🛑 Stop Loss</span>
                    <span className={styles.levelValue}>
                      ${analysis.stop_loss?.toFixed(4) || "N/A"}
                    </span>
                  </div>
                  <div className={styles.levelItem}>
                    <span className={styles.levelLabel}>🎯 Take Profit 1</span>
                    <span className={styles.levelValue}>
                      ${analysis.take_profit_1?.toFixed(4) || "N/A"}
                    </span>
                  </div>
                  <div className={styles.levelItem}>
                    <span className={styles.levelLabel}>🎯 Take Profit 2</span>
                    <span className={styles.levelValue}>
                      ${analysis.take_profit_2?.toFixed(4) || "N/A"}
                    </span>
                  </div>
                </>
              )}
            </div>
            {analysis.action !== "WAIT" && (
              <p className={styles.riskReward}>
                Risk:Reward = 1:2 (TP1) atau 1:3 (TP2)
              </p>
            )}
            {analysis.action === "WAIT" && (
              <div>
                <p className={styles.waitMessage}>
                  ⏳ No clear signal. Wait for setup confirmation.
                </p>
                {(analysis.in_supply_zone ||
                  analysis.in_demand_zone ||
                  (analysis.adx && analysis.adx < 25)) && (
                  <div className={styles.waitReasons}>
                    <p className={styles.waitReasonTitle}>📋 Reasons:</p>
                    <ul className={styles.waitReasonList}>
                      {analysis.in_supply_zone && (
                        <li>
                          📍 Price is in <strong>Supply Zone</strong>{" "}
                          (resistance at ${analysis.supply_zone?.toFixed(4)}).
                          Wait for breakout above or rejection signal.
                        </li>
                      )}
                      {analysis.in_demand_zone && (
                        <li>
                          📍 Price is in <strong>Demand Zone</strong> (support
                          at ${analysis.demand_zone?.toFixed(4)}). Wait for
                          breakout below or rejection signal.
                        </li>
                      )}
                      {analysis.adx && analysis.adx < 25 && (
                        <li>
                          📉 <strong>Weak trend</strong> (ADX:{" "}
                          {analysis.adx.toFixed(1)} &lt; 25). Wait for trend
                          confirmation.
                        </li>
                      )}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Data Range */}
          <div className={styles.card}>
            <h2>📅 Data Range</h2>
            <div className={styles.dataRangeGrid}>
              <div className={styles.rangeItem}>
                <span className={styles.rangeLabel}>Start Time</span>
                <span className={styles.rangeValue}>
                  {analysis.data_start_time
                    ? formatDate(analysis.data_start_time)
                    : "N/A"}
                </span>
              </div>
              <div className={styles.rangeItem}>
                <span className={styles.rangeLabel}>End Time</span>
                <span className={styles.rangeValue}>
                  {analysis.data_end_time
                    ? formatDate(analysis.data_end_time)
                    : "N/A"}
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
                  <span className={styles.success}>
                    ✅ High Quality Data (
                    {analysis.data_quality.continuity_percent}%)
                  </span>
                ) : (
                  <span className={styles.warning}>
                    ⚠️ Low Quality Data (
                    {analysis.data_quality.continuity_percent}%)
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Market Structure */}
          <div className={styles.card}>
            <h2>🏗️ Market Structure</h2>
            <div className={styles.structureGridNew}>
              <div className={styles.swingSection}>
                <div className={styles.subHeader}>Key Levels</div>
                <div className={styles.swingRow}>
                  <div className={styles.swingLabel}>Resistance</div>
                  <div className={styles.swingValue}>
                    ${analysis.resistance?.toFixed(4) || "N/A"}
                  </div>
                </div>
                <div className={styles.swingRow}>
                  <div className={styles.swingLabel}>Support</div>
                  <div className={styles.swingValue}>
                    ${analysis.support?.toFixed(4) || "N/A"}
                  </div>
                </div>
              </div>

              <div className={styles.breaksSection}>
                <div className={styles.subHeader}>Structure Break</div>
                <div className={styles.breakMatrix}>
                  <div
                    className={`${styles.breakBadge} ${analysis.structure_break === "BOS" && analysis.structure_direction === "bull" ? styles.activeBull : analysis.structure_break === "BOS" && analysis.structure_direction === "bear" ? styles.activeBear : styles.inactive}`}
                  >
                    {analysis.structure_break === "BOS"
                      ? `🚀 BOS ${analysis.structure_direction === "bull" ? "BULL" : "BEAR"}`
                      : "BOS"}
                  </div>
                  <div
                    className={`${styles.breakBadge} ${analysis.structure_break === "CHOCH" && analysis.structure_direction === "bull" ? styles.activeBull : analysis.structure_break === "CHOCH" && analysis.structure_direction === "bear" ? styles.activeBear : styles.inactive}`}
                  >
                    {analysis.structure_break === "CHOCH"
                      ? `🔄 CHOCH ${analysis.structure_direction === "bull" ? "BULL" : "BEAR"}`
                      : "CHOCH"}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Supply-Demand Zones */}
          <div className={styles.card}>
            <h2>🎯 Supply-Demand Zones</h2>
            <div className={styles.sdGrid}>
              <div className={`${styles.sdCard} ${styles.supplyCard}`}>
                <div className={styles.sdHeader}>
                  <span className={styles.sdIcon}>🟥</span> Supply Zone
                </div>
                <div className={styles.sdPrice}>
                  ${analysis.supply_zone?.toFixed(4) || "N/A"}
                </div>
                <div
                  className={`${styles.sdStatus} ${analysis.in_supply_zone ? styles.active : ""}`}
                >
                  {analysis.in_supply_zone
                    ? "🔥 PRICE IN ZONE"
                    : "Waiting for test"}
                </div>
              </div>

              <div className={`${styles.sdCard} ${styles.demandCard}`}>
                <div className={styles.sdHeader}>
                  <span className={styles.sdIcon}>🟦</span> Demand Zone
                </div>
                <div className={styles.sdPrice}>
                  ${analysis.demand_zone?.toFixed(4) || "N/A"}
                </div>
                <div
                  className={`${styles.sdStatus} ${analysis.in_demand_zone ? styles.active : ""}`}
                >
                  {analysis.in_demand_zone
                    ? "🔥 PRICE IN ZONE"
                    : "Waiting for test"}
                </div>
              </div>
            </div>
          </div>

          {/* Volume Analysis Summary */}
          <div className={styles.card}>
            <h2>📊 Volume Analysis</h2>
            <div className={styles.volumeStatsGrid}>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Current Volume</div>
                <div className={styles.volValue}>
                  {(analysis.volume || 0).toLocaleString()}
                </div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Relative Volume</div>
                <div
                  className={`${styles.volValue} ${(analysis.relative_volume || 0) > 1.5 ? styles.highVol : ""}`}
                >
                  {(analysis.relative_volume || 0).toFixed(2)}x
                </div>
              </div>
              <div className={styles.volumeStat}>
                <div className={styles.volLabel}>Taker Buy Ratio</div>
                <div
                  className={`${styles.volValue} ${(analysis.taker_buy_ratio || 0) > 0.58 ? styles.bullish : (analysis.taker_buy_ratio || 0) < 0.42 ? styles.bearish : ""}`}
                >
                  {analysis.taker_buy_ratio !== undefined
                    ? (analysis.taker_buy_ratio * 100).toFixed(1) + "%"
                    : "-"}
                </div>
              </div>
            </div>
          </div>

          {/* Action Plan */}
          <div className={`${styles.card} ${styles.actionPlan}`}>
            <h2>🧭 Rencana Aksi</h2>

            <div className={styles.planSection}>
              <h3>📍 Situasi Market</h3>
              <p>
                Trend: <strong>{getTrendDisplay().label}</strong>
                {" | "}
                ADX: <strong>{analysis.adx?.toFixed(1)}</strong>
                {(analysis.adx || 0) > 25 ? " ✅ Strong" : " ⭕ Weak"}
              </p>

              <div className={styles.keyLevels}>
                <p>
                  <strong>Resistance:</strong> $
                  {analysis.resistance?.toFixed(4) || "N/A"}
                </p>
                <p>
                  <strong>Support:</strong> $
                  {analysis.support?.toFixed(4) || "N/A"}
                </p>
                {analysis.in_supply_zone && (
                  <p className={styles.highlight}>✅ Price In Supply Zone</p>
                )}
                {analysis.in_demand_zone && (
                  <p className={styles.highlight}>✅ Price In Demand Zone</p>
                )}
              </div>
            </div>

            <div className={styles.planSection}>
              <h3>💡 Trading Bias</h3>
              <p>
                <strong>Direction:</strong>{" "}
                {analysis.action === "LONG"
                  ? "LONG (Buy)"
                  : analysis.action === "SHORT"
                    ? "SHORT (Sell)"
                    : "WAIT"}
              </p>
              {analysis.action !== "WAIT" && (
                <>
                  <p>
                    <strong>Entry Zone:</strong> $
                    {analysis.entry_price?.toFixed(4)}
                  </p>
                  <p className={styles.reasons}>
                    {analysis.trend === "uptrend" && "✓ Uptrend active"}
                    {analysis.trend === "downtrend" && "✓ Downtrend active"}
                    {analysis.in_supply_zone && " | ✓ Supply zone"}
                    {analysis.in_demand_zone && " | ✓ Demand zone"}
                    {(analysis.taker_buy_ratio || 0) > 0.58 &&
                      " | ✓ Taker dominance"}
                  </p>
                </>
              )}
            </div>

            <div className={styles.planSection}>
              <h3>🛑 Invalidation</h3>
              <p>
                Stop if price closes below{" "}
                <strong>${analysis.support?.toFixed(4)}</strong> or bearish
                CHOCH appears.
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
            Please select a trading pair and timeframe, then click "Analyze" to
            view market analysis.
          </p>
        </div>
      )}
    </div>
  );
}
