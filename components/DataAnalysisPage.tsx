"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import styles from "./DataAnalysis.module.css";

const API_BASE_URL = "";

interface DataAnalysisPageProps {
  onClose?: () => void;
}

export function DataAnalysisPage({ onClose }: DataAnalysisPageProps) {
  const router = useRouter();
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTCUSDT");
  const [availableSymbols, setAvailableSymbols] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  // Fetch available symbols on mount
  useEffect(() => {
    const fetchSymbols = async () => {
      try {
        const response = await axios.get(`${API_BASE_URL}/api/pairs`);
        console.log("Pairs response:", response.data);
        
        // API returns { symbols, data } format
        let symbols: string[] = [];
        if (Array.isArray(response.data)) {
          symbols = response.data;
        } else if (response.data?.symbols && Array.isArray(response.data.symbols)) {
          symbols = response.data.symbols;
        } else if (response.data?.data && Array.isArray(response.data.data)) {
          symbols = response.data.data.map((p: any) => p.symbol);
        }
        
        if (symbols.length > 0) {
          setAvailableSymbols(symbols);
          setSelectedSymbol(symbols[0]);
        } else {
          console.warn("No symbols found in response");
          setAvailableSymbols([]);
        }
      } catch (err) {
        console.error("Failed to fetch symbols:", err);
        setAvailableSymbols([]);
      } finally {
        setLoading(false);
      }
    };

    fetchSymbols();
  }, []);

  const analysisOptions = [
    {
      id: "trend-ranging",
      title: "📈 Trend vs Ranging Behavior",
      description: "Apakah market sedang trending atau ranging dalam 30/60/90 hari terakhir?",
      icon: "📈",
      color: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)",
      path: "/analysis/trend-ranging",
    },
    {
      id: "breakout-rate",
      title: "💥 Breakout Success Rate",
      description: "Seberapa sering terjadi breakout palsu di timeframe 15m vs 1H?",
      icon: "💥",
      color: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)",
      path: "/analysis/breakout-rate",
    },
    {
      id: "event-impact",
      title: "📅 Event Impact Analysis",
      description: "Bagaimana struktur market sebelum dan sesudah event besar (FOMC, CPI)?",
      icon: "📅",
      color: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)",
      path: "/analysis/event-impact",
    },
    {
      id: "session-volatility",
      title: "⏰ Session Volatility",
      description: "Apakah volatilitas ETH meningkat saat Asia / London / New York session?",
      icon: "⏰",
      color: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)",
      path: "/analysis/session-volatility",
    },
  ];

  const handleAnalysisSelect = (path: string) => {
    // Always have a valid symbol by now
    const symbolToUse = selectedSymbol || availableSymbols[0] || "BTCUSDT";
    if (!symbolToUse) {
      alert("No symbols available. Please add symbols first in Data Management.");
      return;
    }
    router.push(`${path}?symbol=${symbolToUse}`);
  };

  // Render different views
  const renderMenuView = () => (
    <div className={styles.menuGrid}>
      {analysisOptions.map((option) => (
        <div
          key={option.id}
          className={styles.analysisCard}
          onClick={() => handleAnalysisSelect(option.path)}
          style={{ background: option.color }}
        >
          <div className={styles.analysisIcon}>{option.icon}</div>
          <h3 className={styles.analysisTitle}>{option.title}</h3>
          <p className={styles.analysisDescription}>{option.description}</p>
          <div className={styles.analysisCTA}>
            Explore Analysis →
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>📊 Data Analysis</h1>
        </div>
        <div className={styles.controls}>
          {availableSymbols.length > 0 ? (
            <>
              <label style={{ color: "#fff", fontWeight: 500 }}>Symbol:</label>
              <select
                className={styles.select}
                value={selectedSymbol}
                onChange={(e) => setSelectedSymbol(e.target.value)}
              >
                {availableSymbols.map((symbol) => (
                  <option key={symbol} value={symbol}>
                    {symbol}
                  </option>
                ))}
              </select>
            </>
          ) : (
            <p style={{ color: "#f87171" }}>⚠️ No symbols available</p>
          )}
        </div>
      </div>

      {renderMenuView()}
    </div>
  );
}
