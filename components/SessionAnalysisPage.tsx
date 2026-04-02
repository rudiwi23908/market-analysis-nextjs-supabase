"use client";

import React, { useState, useEffect } from "react";
import "./SessionAnalysisPage.css";

interface SessionData {
  session_name: string;
  start_hour: number;
  end_hour: number;
  avg_atr: number;
  avg_volume: number;
  candle_count: number;
  volatility_rank: number;
}

interface AnalysisResult {
  symbol: string;
  timeframe: string;
  analysis_period_days: number;
  analysis_time: string;
  candle_count: number;
  asia: SessionData;
  london: SessionData;
  new_york: SessionData;
  highest_volatility_session: string;
  summary: {
    most_liquid_session: string;
    most_volatile_session: string;
    least_volatile_session: string;
    london_ny_overlap_volatility: number;
  };
}

export function SessionAnalysisPage() {
  const [symbol, setSymbol] = useState("BTCUSDT");
  const [days, setDays] = useState(30);
  const [data, setData] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchAnalysis = async () => {
    setLoading(true);
    setError(null);

    try {
      const res = await fetch(
        `/api/session-analysis/${symbol}?days=${days}&timeframe=1h`,
      );
      const json = await res.json();

      if (!res.ok) {
        throw new Error(json.error || json.message || "Failed to fetch");
      }

      setData(json);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnalysis();
  }, [symbol, days]);

  const getVolatilityBadge = (rank: number) => {
    if (rank === 1) return <span className="badge high">Highest</span>;
    if (rank === 2) return <span className="badge medium">Medium</span>;
    return <span className="badge low">Lowest</span>;
  };

  const formatNumber = (num: number) => {
    if (num === 0) return "N/A";
    if (num > 1000) return `${(num / 1000).toFixed(1)}k`;
    return num.toFixed(2);
  };

  const formatTimeRange = (start: number, end: number) => {
    const formatHour = (hour: number) => {
      if (hour === 0) return "00:00";
      if (hour === 24) return "00:00";
      return `${hour.toString().padStart(2, "0")}:00`;
    };
    return `${formatHour(start)} - ${formatHour(end)} UTC`;
  };

  return (
    <div className="session-analysis-page">
      <div className="page-header">
        <h1>🌍 Session Volatility Analysis</h1>
        <p className="subtitle">
          Find the best trading hours for your strategy
        </p>
      </div>

      {/* Controls */}
      <div className="controls-card">
        <div className="control-group">
          <label>Symbol:</label>
          <select value={symbol} onChange={(e) => setSymbol(e.target.value)}>
            <option value="BTCUSDT">BTCUSDT</option>
            <option value="ETHUSDT">ETHUSDT</option>
            <option value="SOLUSDT">SOLUSDT</option>
            <option value="BNBUSDT">BNBUSDT</option>
          </select>
        </div>

        <div className="control-group">
          <label>Analysis Period:</label>
          <select
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            <option value="14">14 days</option>
            <option value="30">30 days</option>
            <option value="60">60 days</option>
            <option value="90">90 days</option>
          </select>
        </div>

        <button onClick={fetchAnalysis} disabled={loading}>
          {loading ? "Analyzing..." : "🔍 Analyze"}
        </button>
      </div>

      {/* Error */}
      {error && (
        <div className="error-card">
          <span>⚠️</span>
          <p>{error}</p>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="loading-card">
          <div className="spinner"></div>
          <p>Analyzing session data...</p>
        </div>
      )}

      {/* Results */}
      {data && !loading && (
        <>
          <div className="info-bar">
            <span>📊 {data.symbol}</span>
            <span>⏱️ {data.timeframe} timeframe</span>
            <span>📅 Last {data.analysis_period_days} days</span>
            <span>🕯️ {data.candle_count} candles</span>
          </div>

          <div className="summary-grid">
            <div className="summary-card">
              <div className="summary-icon">🔥</div>
              <div className="summary-info">
                <span>Most Volatile</span>
                <strong>{data.summary.most_volatile_session}</strong>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">💧</div>
              <div className="summary-info">
                <span>Least Volatile</span>
                <strong>{data.summary.least_volatile_session}</strong>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">💰</div>
              <div className="summary-info">
                <span>Most Liquid</span>
                <strong>{data.summary.most_liquid_session}</strong>
              </div>
            </div>
            <div className="summary-card">
              <div className="summary-icon">⏰</div>
              <div className="summary-info">
                <span>London-NY Overlap ATR</span>
                <strong>
                  {data.summary.london_ny_overlap_volatility.toFixed(2)}
                </strong>
              </div>
            </div>
          </div>

          <div className="sessions-grid">
            <div className="session-card asia">
              <div className="session-header">
                <h3>🌏 Asia Session</h3>
                <span className="session-hours">
                  {formatTimeRange(data.asia.start_hour, data.asia.end_hour)}
                </span>
                {getVolatilityBadge(data.asia.volatility_rank)}
              </div>
              <div className="session-stats">
                <div className="stat">
                  <span>Avg ATR</span>
                  <strong>${data.asia.avg_atr.toFixed(2)}</strong>
                </div>
                <div className="stat">
                  <span>Avg Volume</span>
                  <strong>{formatNumber(data.asia.avg_volume)}</strong>
                </div>
                <div className="stat">
                  <span>Candles</span>
                  <strong>{data.asia.candle_count}</strong>
                </div>
              </div>
            </div>

            <div className="session-card london">
              <div className="session-header">
                <h3>🇬🇧 London Session</h3>
                <span className="session-hours">
                  {formatTimeRange(
                    data.london.start_hour,
                    data.london.end_hour,
                  )}
                </span>
                {getVolatilityBadge(data.london.volatility_rank)}
              </div>
              <div className="session-stats">
                <div className="stat">
                  <span>Avg ATR</span>
                  <strong>${data.london.avg_atr.toFixed(2)}</strong>
                </div>
                <div className="stat">
                  <span>Avg Volume</span>
                  <strong>{formatNumber(data.london.avg_volume)}</strong>
                </div>
                <div className="stat">
                  <span>Candles</span>
                  <strong>{data.london.candle_count}</strong>
                </div>
              </div>
            </div>

            <div className="session-card newyork">
              <div className="session-header">
                <h3>🗽 New York Session</h3>
                <span className="session-hours">
                  {formatTimeRange(
                    data.new_york.start_hour,
                    data.new_york.end_hour,
                  )}
                </span>
                {getVolatilityBadge(data.new_york.volatility_rank)}
              </div>
              <div className="session-stats">
                <div className="stat">
                  <span>Avg ATR</span>
                  <strong>${data.new_york.avg_atr.toFixed(2)}</strong>
                </div>
                <div className="stat">
                  <span>Avg Volume</span>
                  <strong>{formatNumber(data.new_york.avg_volume)}</strong>
                </div>
                <div className="stat">
                  <span>Candles</span>
                  <strong>{data.new_york.candle_count}</strong>
                </div>
              </div>
            </div>
          </div>

          <div className="recommendation-card">
            <h3>📋 Trading Recommendation</h3>
            <p>
              {data.summary.most_volatile_session === "London"
                ? "🇬🇧 Focus your trading during London session (08:00-16:00 UTC) for best volatility and liquidity. Avoid Asia session for breakout strategies."
                : data.summary.most_volatile_session === "New York"
                  ? "🗽 Focus your trading during New York session (16:00-00:00 UTC) for best volatility. London-NY overlap (16:00-17:00 UTC) is the most active hour."
                  : "🌏 Asia session shows highest volatility, but typically London and NY offer better liquidity. Consider both for optimal entries."}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
