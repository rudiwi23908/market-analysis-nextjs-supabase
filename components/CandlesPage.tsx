"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import { supabase } from "@/lib/supabase";
import {
  formatDate,
  formatPrice,
  getPriceChangeClass,
  getPriceChange,
} from "@/lib/utils";
import styles from "./Candles.module.css";

const API_BASE_URL = "";

interface CandleData {
  open_time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  number_of_trades?: number;
  quote_asset_volume?: number;
}

interface CandlesPageProps {
  onClose?: () => void;
}

export function CandlesPage({ onClose }: CandlesPageProps) {
  const [selectedSymbol, setSelectedSymbol] = useState<string>("");
  const [interval, setInterval] = useState<string>("1m");
  const [limit, setLimit] = useState<number>(1000);
  const [candles, setCandles] = useState<CandleData[]>([]);
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  // Load available symbols on mount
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

  // Load data when symbol/interval/limit changes and auto-refresh
  useEffect(() => {
    if (!selectedSymbol) return;

    // initial load
    loadData();

    // auto-refresh every 15s using window.setInterval to avoid name clash with interval state
    const timer: number = window.setInterval(() => {
      loadData();
    }, 15000);

    return () => window.clearInterval(timer);
  }, [selectedSymbol, interval, limit]);

  const loadData = async () => {
    if (!selectedSymbol) {
      setError("Please select a symbol");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const { data: candles, error } = await supabase
        .from("candles")
        .select("*")
        .eq("symbol", selectedSymbol)
        .eq("timeframe", interval)
        .order("open_time", { ascending: false })
        .limit(limit);

      if (error) throw error;

      setCandles(candles || []);
    } catch (err: any) {
      setError(err.message || "Failed to load candles");
      setCandles([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>📊 Candlestick Data</h1>
        <p className={styles.subtitle}>
          Real-time OHLCV candlestick data from Binance
        </p>
      </div>

      {/* Control Bar Card */}
      <div className={styles.card}>
        <h2>🎯 Trading Pair & Timeframe</h2>
        <div className={styles.controlBar}>
          <div className={styles.selector}>
            <label>Trading Pair:</label>
            <select
              value={selectedSymbol}
              onChange={(e) => setSelectedSymbol(e.target.value)}
            >
              <option value="">-- Select Symbol --</option>
              {availableSymbols.map((sym) => (
                <option key={sym} value={sym}>
                  {sym}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.selector}>
            <label>Timeframe:</label>
            <select
              value={interval}
              onChange={(e) => setInterval(e.target.value)}
            >
              <option value="1m">1 Minute</option>
              <option value="5m">5 Minutes</option>
              <option value="15m">15 Minutes</option>
              <option value="30m">30 Minutes</option>
              <option value="1h">1 Hour</option>
              <option value="4h">4 Hours</option>
              <option value="1d">1 Day</option>
            </select>
          </div>

          <div className={styles.selector}>
            <label>📊 Limit:</label>
            <input
              type="number"
              value={limit}
              onChange={(e) => setLimit(parseInt(e.target.value))}
              min={10}
              max={1000}
              placeholder="Number of candles"
            />
          </div>

          <button
            onClick={loadData}
            disabled={!selectedSymbol || loading}
            className={styles.buttonPrimary}
          >
            {loading ? "⏳ Loading..." : "🔍 Analyze"}
          </button>
        </div>
      </div>

      {/* Loading State */}
      {loading && (
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <p>Fetching candlestick data...</p>
        </div>
      )}

      {/* Error State */}
      {error && (
        <div className={styles.errorCard}>
          <h3>⚠️ Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Info State */}
      {!selectedSymbol && !loading && !error && (
        <div className={styles.infoCard}>
          <h3>📊 Getting Started</h3>
          <p>
            Select a trading pair and timeframe above to view candlestick data.
            You can analyze up to 1000 historical candles.
          </p>
        </div>
      )}

      {/* Data Table */}
      {selectedSymbol && !loading && !error && candles.length > 0 && (
        <div className={styles.card}>
          <div className={styles.dataHeader}>
            <div>
              <h2>
                📈 {selectedSymbol} - {interval}
              </h2>
              <p className={styles.dataSubtitle}>
                {candles.length} candles (all available for {interval})
                {candles.length > 0 && (() => {
                  const times = candles.map((c) => c.open_time);
                  const start = Math.min(...times);
                  const end = Math.max(...times);
                  return ` • ${formatDate(start)} - ${formatDate(end)}`;
                })()}
              </p>
            </div>
          </div>
          <div className={styles.tableContainer}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>⏰ Open Time</th>
                  <th>📊 Open</th>
                  <th>📈 High</th>
                  <th>📉 Low</th>
                  <th>💰 Close</th>
                  <th>📊 Change %</th>
                  <th>📦 Volume</th>
                  <th>🔢 Trades</th>
                </tr>
              </thead>
              <tbody>
                {candles.map((candle, index) => (
                  <tr key={index}>
                    <td className={styles.timestamp}>
                      {formatDate(candle.open_time)}
                    </td>
                    <td>{formatPrice(candle.open)}</td>
                    <td className={styles.positive}>
                      {formatPrice(candle.high)}
                    </td>
                    <td className={styles.negative}>
                      {formatPrice(candle.low)}
                    </td>
                    <td
                      className={
                        candle.close >= candle.open
                          ? styles.positive
                          : styles.negative
                      }
                    >
                      {formatPrice(candle.close)}
                    </td>
                    <td
                      className={`${styles.change} ${getPriceChangeClass(
                        candle
                      )}`}
                    >
                      {getPriceChange(candle).toFixed(2)}%
                    </td>
                    <td>{Number(candle.volume).toFixed(2)}</td>
                    <td>{candle.number_of_trades || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Empty State */}
      {selectedSymbol && !loading && !error && candles.length === 0 && (
        <div className={styles.infoCard}>
          <h3>📭 No Data</h3>
          <p>No candle data available for the selected symbol and timeframe.</p>
        </div>
      )}
    </div>
  );
}
