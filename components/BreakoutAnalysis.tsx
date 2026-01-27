"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import styles from "./BreakoutAnalysis.module.css";
import { analyzeBreakoutSuccess, compareBreakoutAnalysis, BreakoutAnalysis } from "../lib/breakout-analysis";

const API_BASE_URL = "";

export function BreakoutAnalysis() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTCUSDT");
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [analysis15m, setAnalysis15m] = useState<BreakoutAnalysis | null>(null);
  const [analysis1h, setAnalysis1h] = useState<BreakoutAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Fetch available symbols
  useEffect(() => {
    const fetchSymbols = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/pairs`);
        const symbols = response.data.symbols || response.data.data || response.data || [];
        setAvailableSymbols(Array.isArray(symbols) ? symbols : []);
      } catch (err) {
        console.error("Failed to fetch symbols:", err);
        setAvailableSymbols(["BTCUSDT", "ETHUSDT", "ADAUSDT", "SOLUSDT"]);
      }
    };

    fetchSymbols();
  }, []);

  const fetchBreakoutAnalysis = async () => {
    if (!selectedSymbol) return;

    setLoading(true);
    setError(null);

    try {
      // Fetch data for both timeframes
      const [response15m, response1h] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/candles/${selectedSymbol}?timeframe=15m&limit=1000`),
        axios.get(`${API_BASE_URL}/api/candles/${selectedSymbol}?timeframe=1h&limit=1000`)
      ]);

      const candles15m = response15m.data.candles || response15m.data || [];
      const candles1h = response1h.data.candles || response1h.data || [];

      if (!Array.isArray(candles15m) || !Array.isArray(candles1h)) {
        throw new Error("Invalid candle data format");
      }

      // Analyze breakouts
      const analysis15mResult = analyzeBreakoutSuccess(candles15m, "15m");
      const analysis1hResult = analyzeBreakoutSuccess(candles1h, "1h");

      setAnalysis15m(analysis15mResult);
      setAnalysis1h(analysis1hResult);

    } catch (err) {
      console.error("Failed to analyze breakouts:", err);
      setError(err instanceof Error ? err.message : "Failed to analyze breakout data");
    } finally {
      setLoading(false);
    }
  };

  const renderMainComparison = () => {
    if (!analysis15m || !analysis1h) return null;

    const comparison = compareBreakoutAnalysis(analysis15m, analysis1h);

    return (
      <div className={styles.comparisonSection}>
        <div className={styles.comparisonHeader}>
          <h2>🎯 Breakout Success Rate Comparison</h2>
          <p className={styles.comparisonSubtitle}>
            False breakout frequency: 15m vs 1H timeframes
          </p>
        </div>

        <div className={styles.comparisonGrid}>
          <div className={styles.comparisonCard}>
            <div className={styles.timeframeBadge}>15m</div>
            <div className={styles.falseRate}>
              {analysis15m.falseBreakoutRate.toFixed(1)}%
            </div>
            <div className={styles.rateLabel}>False Breakouts</div>
            <div className={styles.breakoutStats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis15m.totalBreakouts}</span>
                <span className={styles.statLabel}>Total</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis15m.falseBreakouts}</span>
                <span className={styles.statLabel}>False</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis15m.validBreakouts}</span>
                <span className={styles.statLabel}>Valid</span>
              </div>
            </div>
            <div className={styles.reliabilityIndicator}>
              {analysis15m.falseBreakoutRate > 60 ? "🚨 Unreliable" :
               analysis15m.falseBreakoutRate > 40 ? "⚠️ Moderate" : "✅ Reliable"}
            </div>
          </div>

          <div className={styles.comparisonCard}>
            <div className={styles.timeframeBadge}>1H</div>
            <div className={styles.falseRate}>
              {analysis1h.falseBreakoutRate.toFixed(1)}%
            </div>
            <div className={styles.rateLabel}>False Breakouts</div>
            <div className={styles.breakoutStats}>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis1h.totalBreakouts}</span>
                <span className={styles.statLabel}>Total</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis1h.falseBreakouts}</span>
                <span className={styles.statLabel}>False</span>
              </div>
              <div className={styles.stat}>
                <span className={styles.statValue}>{analysis1h.validBreakouts}</span>
                <span className={styles.statLabel}>Valid</span>
              </div>
            </div>
            <div className={styles.reliabilityIndicator}>
              {analysis1h.falseBreakoutRate > 60 ? "🚨 Unreliable" :
               analysis1h.falseBreakoutRate > 40 ? "⚠️ Moderate" : "✅ Reliable"}
            </div>
          </div>
        </div>

        <div className={styles.keyInsights}>
          <h3>🔑 Key Insights</h3>
          <div className={styles.insightsList}>
            {comparison.keyInsights.map((insight, index) => (
              <div key={index} className={styles.insight}>
                <span className={styles.insightDot}>•</span>
                <span>{insight}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderDetailedAnalysis = (analysis: BreakoutAnalysis, title: string) => {
    return (
      <div className={styles.analysisSection}>
        <div className={styles.sectionHeader}>
          <h3>{title} Detailed Analysis</h3>
        </div>

        <div className={styles.analysisGrid}>
          {/* Direction Analysis */}
          <div className={styles.analysisCard}>
            <h4>📈 By Direction</h4>
            <div className={styles.directionStats}>
              <div className={styles.directionItem}>
                <span className={styles.directionLabel}>UP Breakouts</span>
                <span className={styles.directionRate}>{analysis.byDirection.up.rate.toFixed(1)}% false</span>
                <span className={styles.directionCount}>
                  {analysis.byDirection.up.false}/{analysis.byDirection.up.total}
                </span>
              </div>
              <div className={styles.directionItem}>
                <span className={styles.directionLabel}>DOWN Breakouts</span>
                <span className={styles.directionRate}>{analysis.byDirection.down.rate.toFixed(1)}% false</span>
                <span className={styles.directionCount}>
                  {analysis.byDirection.down.false}/{analysis.byDirection.down.total}
                </span>
              </div>
            </div>
          </div>

          {/* Market Regime Analysis */}
          <div className={styles.analysisCard}>
            <h4>📊 By Market Regime</h4>
            <div className={styles.regimeStats}>
              <div className={styles.regimeItem}>
                <span className={styles.regimeLabel}>Trending Markets</span>
                <span className={styles.regimeRate}>{analysis.byRegime.trending.rate.toFixed(1)}% false</span>
                <span className={styles.regimeCount}>
                  {analysis.byRegime.trending.false}/{analysis.byRegime.trending.total}
                </span>
              </div>
              <div className={styles.regimeItem}>
                <span className={styles.regimeLabel}>Ranging Markets</span>
                <span className={styles.regimeRate}>{analysis.byRegime.ranging.rate.toFixed(1)}% false</span>
                <span className={styles.regimeCount}>
                  {analysis.byRegime.ranging.false}/{analysis.byRegime.ranging.total}
                </span>
              </div>
            </div>
          </div>

          {/* Session Analysis */}
          <div className={styles.analysisCard}>
            <h4>🌏 By Trading Session</h4>
            <div className={styles.sessionStats}>
              <div className={styles.sessionItem}>
                <span className={styles.sessionLabel}>Asia Session</span>
                <span className={styles.sessionRate}>{analysis.bySession.asia.rate.toFixed(1)}% false</span>
                <span className={styles.sessionCount}>
                  {analysis.bySession.asia.false}/{analysis.bySession.asia.total}
                </span>
              </div>
              <div className={styles.sessionItem}>
                <span className={styles.sessionLabel}>London Session</span>
                <span className={styles.sessionRate}>{analysis.bySession.london.rate.toFixed(1)}% false</span>
                <span className={styles.sessionCount}>
                  {analysis.bySession.london.false}/{analysis.bySession.london.total}
                </span>
              </div>
              <div className={styles.sessionItem}>
                <span className={styles.sessionLabel}>New York Session</span>
                <span className={styles.sessionRate}>{analysis.bySession.new_york.rate.toFixed(1)}% false</span>
                <span className={styles.sessionCount}>
                  {analysis.bySession.new_york.false}/{analysis.bySession.new_york.total}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Insights */}
        <div className={styles.insightsSection}>
          <h4>💡 Behavior Insights</h4>
          <div className={styles.insightsList}>
            {analysis.insights.map((insight, index) => (
              <div key={index} className={styles.insight}>
                <span className={styles.insightDot}>•</span>
                <span>{insight}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>🚀 Breakout Success Rate Analysis</h1>
          <p className={styles.subtitle}>
            Quantitatively measure false breakout frequency across timeframes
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

        <button
          className={styles.button}
          onClick={fetchBreakoutAnalysis}
          disabled={loading || !selectedSymbol}
        >
          {loading ? "Analyzing..." : "Analyze Breakouts"}
        </button>
      </div>

      {/* Loading State */}
      {loading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <div>Analyzing breakout patterns...</div>
          <div className={styles.loadingSubtext}>
            Processing {selectedSymbol} historical data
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
      {!loading && !error && analysis15m && analysis1h && (
        <div className={styles.results}>
          {renderMainComparison()}
          {renderDetailedAnalysis(analysis15m, "15m Timeframe")}
          {renderDetailedAnalysis(analysis1h, "1H Timeframe")}
        </div>
      )}

      {/* Empty State */}
      {!loading && !error && !analysis15m && (
        <div className={styles.emptyState}>
          <div className={styles.emptyIcon}>📊</div>
          <h3>Ready to Analyze Breakout Success Rates</h3>
          <p>Select a symbol and click "Analyze Breakouts" to get started</p>
        </div>
      )}
    </div>
  );
}