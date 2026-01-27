"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import styles from "./TrendRangingAnalysis.module.css";

const API_BASE_URL = "";

interface TrendAnalysis {
  period_days: number;
  total_candles: number;
  trending_candles: number;
  ranging_candles: number;
  trending_percent: number;
  ranging_percent: number;
  avg_trend_duration_hours: number;
}

interface TrendAnalysisResult {
  symbol: string;
  analysis_time: string;
  period_days: number;
  trend_analysis: {
    day_30: TrendAnalysis;
    day_60: TrendAnalysis;
    day_90: TrendAnalysis;
  };
  regime_summary?: RegimeAssessment[];
}

interface RegimeAssessment {
  horizon: string;
  window_days: number;
  timeframe: string;
  classification: string;
  score: number;
  swing_trend: string;
  swing_confidence: number;
  range_containment_percent: number;
  adx: number;
  ema_slope: number;
  net_move_atr: number;
  efficiency_ratio: number;
  notes: string[];
}

export function TrendRangingAnalysis() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTCUSDT");
  const [selectedPeriod, setSelectedPeriod] = useState<30 | 60 | 90>(30);
  const [selectedTimeframe, setSelectedTimeframe] = useState<string>("1h");
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [analysis, setAnalysis] = useState<TrendAnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // Fetch available symbols
  useEffect(() => {
    const fetchSymbols = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/pairs`);
        let symbols: string[] = [];
        if (Array.isArray(response.data)) symbols = response.data;
        else if (response.data?.symbols) symbols = response.data.symbols;
        else if (response.data?.data) symbols = response.data.data.map((p: any) => p.symbol);

        setAvailableSymbols(symbols);
        if (symbols.length > 0) setSelectedSymbol(symbols[0]);
      } catch (err) {
        console.error("Failed to fetch symbols:", err);
        setAvailableSymbols([]);
      }
    };

    fetchSymbols();
  }, []);

  const fetchAnalysis = async () => {
    if (!selectedSymbol) {
      setError("Please select a symbol");
      return;
    }

    setLoading(true);
    setError("");
    setAnalysis(null);

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/data-analysis/${selectedSymbol}?timeframe=${selectedTimeframe}`
      );
      setAnalysis(response.data);
    } catch (err: any) {
      console.error("Analysis failed:", err);
      setError(
        err.response?.data?.message ||
          err.response?.data?.error ||
          "Failed to generate analysis. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  const getCurrentTrendData = (): TrendAnalysis | null => {
    if (!analysis) return null;

    switch (selectedPeriod) {
      case 30:
        return analysis.trend_analysis.day_30;
      case 60:
        return analysis.trend_analysis.day_60;
      case 90:
        return analysis.trend_analysis.day_90;
      default:
        return analysis.trend_analysis.day_30;
    }
  };

  const formatNumber = (num: number, decimals: number = 2): string => {
    return num.toFixed(decimals);
  };

  const formatDuration = (hours: number): string => {
    if (hours < 1) {
      return `${Math.round(hours * 60)}m`;
    } else if (hours < 24) {
      return `${hours.toFixed(1)}h`;
    } else {
      const days = Math.floor(hours / 24);
      const remainingHours = Math.round(hours % 24);
      return remainingHours > 0 ? `${days}d ${remainingHours}h` : `${days}d`;
    }
  };

  const trendData = getCurrentTrendData();

  const renderRegimeSummary = () => {
    if (!analysis?.regime_summary || analysis.regime_summary.length === 0) return null;
    return (
      <div className={styles.regimeSection}>
        <h3 className={styles.regimeTitle}>🎯 Market Regime Classification</h3>
        <p className={styles.regimeSubtitle}>Multi-timeframe analysis using structure, directional strength, and efficiency</p>
        
        <div className={styles.regimeGrid}>
          {analysis.regime_summary.map((r) => (
            <div key={r.horizon} className={styles.regimeCard}>
              {/* Header */}
              <div className={styles.regimeCardHeader}>
                <div>
                  <h4 className={styles.regimeCardHorizon}>{r.window_days}D • {r.timeframe.toUpperCase()}</h4>
                  <p className={styles.regimeCardDates}>{r.window_days}-day window</p>
                </div>
                <span className={
                  r.classification === "trending"
                    ? styles.badgeTrending
                    : r.classification === "ranging"
                    ? styles.badgeRange
                    : styles.badgeNeutral
                }>
                  {r.classification.toUpperCase()}
                </span>
              </div>

              {/* Score & Key Metrics */}
              <div className={styles.regimeMetrics}>
                <div className={styles.metricItem}>
                  <div className={styles.metricLabel}>Confidence</div>
                  <div className={styles.metricValue}>{(r.score * 100).toFixed(0)}%</div>
                  <div className={styles.metricBar}>
                    <div className={styles.metricFill} style={{ width: `${r.score * 100}%` }}></div>
                  </div>
                </div>

                <div className={styles.metricsRow}>
                  <div className={styles.metricSmall}>
                    <span className={styles.metricSmallLabel}>ADX</span>
                    <span className={styles.metricSmallValue}>{r.adx.toFixed(1)}</span>
                  </div>
                  <div className={styles.metricSmall}>
                    <span className={styles.metricSmallLabel}>ER</span>
                    <span className={styles.metricSmallValue}>{r.efficiency_ratio.toFixed(2)}</span>
                  </div>
                  <div className={styles.metricSmall}>
                    <span className={styles.metricSmallLabel}>Net/ATR</span>
                    <span className={styles.metricSmallValue}>{r.net_move_atr.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Analysis Notes */}
              <div className={styles.regimeNotes}>
                {r.notes.map((note, idx) => (
                  <div key={idx} className={styles.regimeNote}>
                    <span className={styles.noteDot}>•</span>
                    <span>{note}</span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>📈 Trend vs Ranging Behavior</h1>
          <p className={styles.subtitle}>
            Analyze market trending and ranging patterns over time
          </p>
        </div>
      </div>

      {/* Controls */}
      <div className={styles.controls}>
        <div className={styles.controlGroup}>
          <label className={styles.label}>Symbol</label>
          <select
            className={styles.select}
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

        <div className={styles.controlGroup}>
          <label className={styles.label}>Timeframe</label>
          <select
            className={styles.select}
            value={selectedTimeframe}
            onChange={(e) => setSelectedTimeframe(e.target.value)}
          >
            <option value="1h">1 Hour</option>
            <option value="4h">4 Hours</option>
            <option value="1d">1 Day</option>
          </select>
        </div>

        <button
          className={styles.button}
          onClick={fetchAnalysis}
          disabled={loading || !selectedSymbol}
        >
          {loading ? "Analyzing..." : "Generate Analysis"}
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <div>Analyzing market data...</div>
          <div className={styles.loadingSubtext}>
            Processing {selectedSymbol} historical patterns
          </div>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className={styles.error}>
          <strong>⚠️ Error:</strong> {error}
        </div>
      )}

      {/* Results */}
      {!loading && !error && analysis && (
        <div className={styles.results}>
          {/* Period Selector */}
          <div className={styles.periodSelector}>
            <button
              className={`${styles.periodButton} ${
                selectedPeriod === 30 ? styles.active : ""
              }`}
              onClick={() => setSelectedPeriod(30)}
            >
              30 Days
            </button>
            <button
              className={`${styles.periodButton} ${
                selectedPeriod === 60 ? styles.active : ""
              }`}
              onClick={() => setSelectedPeriod(60)}
            >
              60 Days
            </button>
            <button
              className={`${styles.periodButton} ${
                selectedPeriod === 90 ? styles.active : ""
              }`}
              onClick={() => setSelectedPeriod(90)}
            >
              90 Days
            </button>
          </div>

          {trendData && (
            <>
              {/* Summary Cards */}
              <div className={styles.summaryGrid}>
                <div className={styles.summaryCard}>
                  <div className={styles.summaryLabel}>Trending Time</div>
                  <div className={styles.summaryValue}>
                    {formatNumber(trendData.trending_percent, 1)}%
                  </div>
                  <div className={styles.summarySubtext}>
                    {trendData.trending_candles.toLocaleString()} candles
                  </div>
                </div>

                <div className={styles.summaryCard}>
                  <div className={styles.summaryLabel}>Ranging Time</div>
                  <div className={styles.summaryValue}>
                    {formatNumber(trendData.ranging_percent, 1)}%
                  </div>
                  <div className={styles.summarySubtext}>
                    {trendData.ranging_candles.toLocaleString()} candles
                  </div>
                </div>

                <div className={styles.summaryCard}>
                  <div className={styles.summaryLabel}>Avg Trend Duration</div>
                  <div className={styles.summaryValue}>
                    {formatDuration(trendData.avg_trend_duration_hours)}
                  </div>
                  <div className={styles.summarySubtext}>
                    Per trending phase
                  </div>
                </div>

                <div className={styles.summaryCard}>
                  <div className={styles.summaryLabel}>Total Data Points</div>
                  <div className={styles.summaryValue}>
                    {trendData.total_candles.toLocaleString()}
                  </div>
                  <div className={styles.summarySubtext}>
                    {selectedPeriod} days analyzed
                  </div>
                </div>
              </div>

              {/* Visual Breakdown */}
              <div className={styles.visualCard}>
                <h3 className={styles.cardTitle}>Market Behavior Breakdown</h3>
                
                {/* Trending Bar */}
                <div className={styles.behaviorRow}>
                  <div className={styles.behaviorLabel}>
                    <span className={styles.behaviorIcon}>📈</span>
                    <span>Trending</span>
                  </div>
                  <div className={styles.behaviorBarWrapper}>
                    <div
                      className={`${styles.behaviorBar} ${styles.trending}`}
                      style={{ width: `${trendData.trending_percent}%` }}
                    >
                      <span className={styles.behaviorPercentage}>
                        {formatNumber(trendData.trending_percent, 1)}%
                      </span>
                    </div>
                  </div>
                </div>

                {/* Ranging Bar */}
                <div className={styles.behaviorRow}>
                  <div className={styles.behaviorLabel}>
                    <span className={styles.behaviorIcon}>↔️</span>
                    <span>Ranging</span>
                  </div>
                  <div className={styles.behaviorBarWrapper}>
                    <div
                      className={`${styles.behaviorBar} ${styles.ranging}`}
                      style={{ width: `${trendData.ranging_percent}%` }}
                    >
                      <span className={styles.behaviorPercentage}>
                        {formatNumber(trendData.ranging_percent, 1)}%
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Insights */}
              <div className={styles.insightsCard}>
                <h3 className={styles.cardTitle}>💡 Key Insights</h3>
                <div className={styles.insightsList}>
                  {trendData.trending_percent > 60 && (
                    <div className={styles.insight}>
                      <span className={styles.insightBadge}>Strong Trend</span>
                      <span>
                        Market is predominantly trending ({formatNumber(trendData.trending_percent, 1)}%) - 
                        ideal for trend-following strategies
                      </span>
                    </div>
                  )}
                  
                  {trendData.ranging_percent > 60 && (
                    <div className={styles.insight}>
                      <span className={styles.insightBadge}>Strong Range</span>
                      <span>
                        Market is predominantly ranging ({formatNumber(trendData.ranging_percent, 1)}%) - 
                        consider mean-reversion strategies
                      </span>
                    </div>
                  )}

                  {trendData.trending_percent >= 40 && trendData.trending_percent <= 60 && (
                    <div className={styles.insight}>
                      <span className={styles.insightBadge}>Mixed</span>
                      <span>
                        Market shows balanced behavior - use adaptive strategies
                      </span>
                    </div>
                  )}

                  {trendData.avg_trend_duration_hours > 24 && (
                    <div className={styles.insight}>
                      <span className={styles.insightBadge}>Long Trends</span>
                      <span>
                        Average trend lasts {formatDuration(trendData.avg_trend_duration_hours)} - 
                        good for swing trading
                      </span>
                    </div>
                  )}

                  {trendData.avg_trend_duration_hours < 4 && (
                    <div className={styles.insight}>
                      <span className={styles.insightBadge}>Short Trends</span>
                      <span>
                        Trends are short-lived ({formatDuration(trendData.avg_trend_duration_hours)}) - 
                        favor scalping strategies
                      </span>
                    </div>
                  )}
                </div>
              </div>

              {/* Comparison Across Periods */}
              <div className={styles.comparisonCard}>
                <h3 className={styles.cardTitle}>📊 Period Comparison</h3>
                <div className={styles.comparisonTable}>
                  <div className={styles.tableRow}>
                    <div className={styles.tableHeader}>Period</div>
                    <div className={styles.tableHeader}>Trending</div>
                    <div className={styles.tableHeader}>Ranging</div>
                    <div className={styles.tableHeader}>Avg Duration</div>
                  </div>
                  <div className={styles.tableRow}>
                    <div className={styles.tableCell}>30 Days</div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_30.trending_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_30.ranging_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatDuration(analysis.trend_analysis.day_30.avg_trend_duration_hours)}
                    </div>
                  </div>
                  <div className={styles.tableRow}>
                    <div className={styles.tableCell}>60 Days</div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_60.trending_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_60.ranging_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatDuration(analysis.trend_analysis.day_60.avg_trend_duration_hours)}
                    </div>
                  </div>
                  <div className={styles.tableRow}>
                    <div className={styles.tableCell}>90 Days</div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_90.trending_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatNumber(analysis.trend_analysis.day_90.ranging_percent, 1)}%
                    </div>
                    <div className={styles.tableCell}>
                      {formatDuration(analysis.trend_analysis.day_90.avg_trend_duration_hours)}
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !analysis && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📊</div>
          <h3>Ready to Analyze</h3>
          <p>Select a symbol and click "Generate Analysis" to get started</p>
        </div>
      )}
    </div>
  );
}
