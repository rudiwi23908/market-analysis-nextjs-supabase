"use client";

import React, { useState, useEffect } from "react";
import axios from "axios";
import styles from "./DataManagement.module.css";

// Use Next.js API routes (independent from Python backend)
const API_BASE_URL = "";

interface DataStats {
  timeframes: {
    [key: string]: {
      candle_count: number;
      required_count: number;
      progress_percent: number;
      is_sufficient: boolean;
    };
  };
}

interface DataManagementPageProps {
  onClose?: () => void;
}

interface IngestionStatus {
  active_jobs: number;
  jobs: any[];
  total_symbols?: number;
  status?: string;
  message?: string;
  summary?: {
    active?: number;
    completed?: number;
  };
  completed?: number;
  total_candles?: number;
  total_candles_fetched?: number;
  elapsed_seconds?: number;
  progress?: Record<string, any>;
  last_updated?: string;
  timestamp?: string;
}

export function DataManagementPage({ onClose }: DataManagementPageProps) {
  const [pairs, setPairs] = useState<string[]>([]);
  const [newPair, setNewPair] = useState("");
  const [selectedSymbol, setSelectedSymbol] = useState("");
  const [pairToDelete, setPairToDelete] = useState("");
  const [dataStats, setDataStats] = useState<DataStats | null>(null);
  const [ingestionStatus, setIngestionStatus] =
    useState<IngestionStatus | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isIngesting, setIsIngesting] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadPairs();
    loadIngestionStatus();
  }, []);

  const loadPairs = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/pairs`);
      // Extract symbols from response
      const symbols = response.data?.symbols || [];
      setPairs(symbols);
    } catch (err: any) {
      console.error("Failed to load pairs:", err);
      setError("Failed to load trading pairs");
    }
  };

  const addPair = async () => {
    if (!newPair.trim()) return;

    setIsProcessing(true);
    setError("");
    setSuccess("");

    try {
      const response = await axios.post(`${API_BASE_URL}/api/pairs`, {
        symbol: newPair.toUpperCase().trim(),
      });
      setSuccess(`✅ Successfully added ${newPair.toUpperCase()}`);
      setNewPair("");
      await loadPairs();
    } catch (err: any) {
      const errorMsg =
        err.response?.data?.error ||
        err.response?.data?.detail ||
        "Failed to add pair";
      setError(errorMsg);
    } finally {
      setIsProcessing(false);
    }
  };

  const deletePair = async () => {
    if (!pairToDelete) return;

    if (
      !confirm(
        `Are you sure you want to delete ${pairToDelete}? This will remove all associated data.`
      )
    ) {
      return;
    }

    setIsProcessing(true);
    setError("");
    setSuccess("");

    try {
      await axios.delete(`${API_BASE_URL}/api/pairs/${pairToDelete}`);
      setSuccess(`✅ Successfully deleted ${pairToDelete}`);
      setPairToDelete("");
      setSelectedSymbol("");
      setDataStats(null);
      await loadPairs();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to delete pair");
    } finally {
      setIsProcessing(false);
    }
  };

  const loadDataStats = async () => {
    if (!selectedSymbol) return;

    setIsProcessing(true);
    setError("");

    try {
      const response = await axios.get(
        `${API_BASE_URL}/api/data-status/${selectedSymbol}`
      );
      setDataStats(response.data);
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to load data stats");
      setDataStats(null);
    } finally {
      setIsProcessing(false);
    }
  };

  const startIngestion = async () => {
    if (!selectedSymbol) return;

    setIsIngesting(true);
    setError("");
    setSuccess("");
    
    // Split ingestion into sequential requests per timeframe to avoid Vercel 10s timeout
    const timeframes = ["1m", "5m", "15m", "30m"];
    let anySuccess = false;

    try {
      for (const tf of timeframes) {
        try {
          // Tell user what we are doing
          setSuccess(`⏳ Ingesting ${selectedSymbol} (${tf})...`);
          
          await axios.post(`${API_BASE_URL}/api/ingest/${selectedSymbol}?timeframe=${tf}`);
          anySuccess = true;
        } catch (tfErr) {
          console.error(`Failed to ingest ${tf}:`, tfErr);
          // Continue to next timeframe even if one fails
        }
      }
      
      if (anySuccess) {
        setSuccess(`✅ Ingestion completed for ${selectedSymbol}`);
        setTimeout(() => loadDataStats(), 500);
      } else {
         setError("Failed to ingest any data. Check connection.");
      }
    } catch (err: any) {
      setError(err.response?.data?.detail || "Failed to start ingestion");
    } finally {
      setIsIngesting(false);
    }
  };

  const deleteData = async () => {
    if (!selectedSymbol) return;

    if (
      !confirm(
        `Are you sure you want to delete ALL candle data for ${selectedSymbol}?`
      )
    ) {
      return;
    }

    setIsProcessing(true);
    setError("");
    setSuccess("");

    try {
      await axios.delete(`${API_BASE_URL}/api/candles/${selectedSymbol}`);
      setSuccess(`✅ All data deleted for ${selectedSymbol}`);
      await loadDataStats();
    } catch (err: any) {
      setError(
        err.response?.data?.error ||
          err.response?.data?.detail ||
          "Failed to delete data"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const loadIngestionStatus = async () => {
    try {
      const response = await axios.get(`${API_BASE_URL}/api/continuous/status`);
      const fresh = response.data;

      // Check cached status to keep running state across navigation if API briefly returns idle
      let cached: { data: any; timestamp: number } | null = null;
      if (typeof window !== "undefined") {
        const raw = localStorage.getItem("ingestion_status");
        if (raw) {
          try {
            cached = JSON.parse(raw);
          } catch (e) {}
        }
      }

      // If API says idle but cached was running in last 60s, keep cached
      const now = Date.now();
      const withinGrace = cached && now - cached.timestamp < 60000;
      const useCachedRunning =
        fresh?.status === "idle" && cached?.data?.status === "running" && withinGrace;

      const finalStatus = useCachedRunning ? cached!.data : fresh;
      setIngestionStatus(finalStatus);

      // Save fresh status with timestamp
      if (typeof window !== "undefined") {
        localStorage.setItem(
          "ingestion_status",
          JSON.stringify({ data: finalStatus, timestamp: Date.now() })
        );
      }

      console.log("📊 Ingestion Status Updated:", {
        status: finalStatus.status,
        active_jobs: finalStatus.active_jobs,
        total_candles: finalStatus.total_candles,
      });
    } catch (err: any) {
      console.error("Failed to load ingestion status:", err);

      // Try to load from localStorage as fallback
      if (typeof window !== "undefined") {
        const cached = localStorage.getItem("ingestion_status");
        if (cached) {
          try {
            const parsed = JSON.parse(cached);
            setIngestionStatus(parsed.data || parsed);
          } catch (e) {}
        }
      }
    }
  };

  // Load initial status from localStorage and API
  useEffect(() => {
    // Load cached status immediately
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem("ingestion_status");
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          setIngestionStatus(parsed.data || parsed);
        } catch (e) {}
      }
    }

    // Then load fresh data
    loadIngestionStatus();
  }, []);

  // Refresh status every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      loadIngestionStatus();
    }, 5000); // Poll every 5 seconds

    return () => {
      clearInterval(interval);
    };
  }, []);

  const startContinuousIngestion = async () => {
    if (pairs.length === 0) {
      setError("No pairs available to start ingestion");
      return;
    }

    setIsProcessing(true);
    setError("");
    setSuccess("");

    try {
      const response = await axios.post(
        `${API_BASE_URL}/api/continuous/start`,
        {
          symbols: pairs,
          timeframes: ["1m", "5m", "15m", "30m", "1h", "4h", "1d"],
        }
      );
      setSuccess(`✅ Continuous ingestion started for ${pairs.length} pairs`);
      await loadIngestionStatus();
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Failed to start continuous ingestion"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const stopContinuousIngestion = async () => {
    setIsProcessing(true);
    setError("");
    setSuccess("");

    try {
      await axios.post(`${API_BASE_URL}/api/continuous/stop`, {
        symbols: null,
        timeframes: null,
      });
      setSuccess("✅ Continuous ingestion stopped");
      await loadIngestionStatus();
    } catch (err: any) {
      setError(
        err.response?.data?.error || "Failed to stop continuous ingestion"
      );
    } finally {
      setIsProcessing(false);
    }
  };

  const formatNumber = (num: number) => {
    return num?.toLocaleString() || "0";
  };

  const allSufficient =
    dataStats &&
    Object.values(dataStats.timeframes).every((tf) => tf.is_sufficient);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1>📊 Data Management</h1>
        <p className={styles.subtitle}>
          Manage trading pairs and monitor data ingestion status
        </p>
      </div>

      {/* Success/Error Messages */}
      {success && (
        <div className={styles.successCard}>
          <p>{success}</p>
        </div>
      )}
      {error && (
        <div className={styles.errorCard}>
          <h3>⚠️ Error</h3>
          <p>{error}</p>
        </div>
      )}

      {/* Add Pair Section */}
      <div className={styles.card}>
        <h2>➕ Add Trading Pair</h2>
        <div className={styles.addPairForm}>
          <input
            type="text"
            value={newPair}
            onChange={(e) => setNewPair(e.target.value.toUpperCase())}
            onKeyPress={(e) => e.key === "Enter" && addPair()}
            placeholder="Enter symbol (e.g., BTCUSDT)"
            disabled={isProcessing}
            className={styles.input}
          />
          <button
            onClick={addPair}
            disabled={isProcessing || !newPair.trim()}
            className={styles.buttonPrimary}
          >
            {isProcessing ? "⏳ Adding..." : "➕ Add Pair"}
          </button>
        </div>

        <div className={styles.currentPairs}>
          <h3>Current Pairs ({pairs.length})</h3>
          <div className={styles.pairTags}>
            {pairs.map((symbol) => (
              <span key={symbol} className={styles.pairTag}>
                {symbol}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Delete Pair Section */}
      <div className={styles.card}>
        <h2>🗑️ Delete Trading Pair</h2>
        <p className={styles.description}>
          Remove a trading pair from configuration. This will delete all
          associated candle data.
        </p>
        <div className={styles.deletePairForm}>
          <select
            value={pairToDelete}
            onChange={(e) => setPairToDelete(e.target.value)}
            disabled={isProcessing || pairs.length === 0}
            className={styles.select}
          >
            <option value="">-- Select a pair --</option>
            {pairs.map((symbol) => (
              <option key={symbol} value={symbol}>
                {symbol}
              </option>
            ))}
          </select>
          <button
            onClick={deletePair}
            disabled={isProcessing || !pairToDelete}
            className={styles.buttonDanger}
          >
            {isProcessing ? "⏳ Deleting..." : "🗑️ Delete Pair"}
          </button>
        </div>
      </div>

      {/* Data Status Section */}
      <div className={styles.card}>
        <h2>📊 Data Status</h2>
        <div className={styles.symbolSelector}>
          <label>Select Symbol:</label>
          <select
            value={selectedSymbol}
            onChange={(e) => {
              setSelectedSymbol(e.target.value);
              setDataStats(null);
            }}
            className={styles.select}
          >
            <option value="">-- Select a symbol --</option>
            {pairs.map((symbol) => (
              <option key={symbol} value={symbol}>
                {symbol}
              </option>
            ))}
          </select>
          <button
            onClick={loadDataStats}
            disabled={!selectedSymbol || isProcessing}
            className={styles.buttonSecondary}
          >
            {isProcessing ? "⏳ Loading..." : "📊 Check Data"}
          </button>
        </div>

        {dataStats && (
          <div className={styles.dataStats}>
            <h3>{selectedSymbol} - Data Overview</h3>

            {/* Short Timeframes Section */}
            <div className={styles.timeframeSection}>
              <h4 className={styles.sectionTitle}>
                ⚡ Short Timeframes (Scalping/Day Trading)
              </h4>
              <p className={styles.sectionDesc}>
                High-frequency data for intraday analysis
              </p>
              <div className={styles.tableWrapper}>
                <table className={styles.statsTable}>
                  <thead>
                    <tr>
                      <th>Timeframe</th>
                      <th>Candles</th>
                      <th>Required</th>
                      <th>Progress</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(dataStats.timeframes)
                      .filter(([tf]) => ["1m", "5m", "15m", "30m"].includes(tf))
                      .map(([tf, stat]) => (
                        <tr key={tf}>
                          <td>
                            <strong>{tf}</strong>
                          </td>
                          <td>{formatNumber(stat.candle_count)}</td>
                          <td>{formatNumber(stat.required_count)}</td>
                          <td>
                            <div className={styles.progressBar}>
                              <div
                                className={`${styles.progressFill} ${
                                  stat.is_sufficient ? styles.complete : ""
                                }`}
                                style={{
                                  width: `${Math.min(stat.progress_percent, 100)}%`,
                                }}
                              ></div>
                              <span className={styles.progressText}>
                                {stat.progress_percent.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles.statusBadge} ${
                                stat.is_sufficient ? styles.sufficient : ""
                              }`}
                            >
                              {stat.is_sufficient
                                ? "✅ Sufficient"
                                : "⏳ Insufficient"}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Long Timeframes Section */}
            <div className={styles.timeframeSection}>
              <h4 className={styles.sectionTitle}>
                📊 Long Timeframes (Swing/Position Trading)
              </h4>
              <p className={styles.sectionDesc}>
                90-day historical data for trend analysis
              </p>
              <div className={styles.tableWrapper}>
                <table className={styles.statsTable}>
                  <thead>
                    <tr>
                      <th>Timeframe</th>
                      <th>Candles</th>
                      <th>Required (90d)</th>
                      <th>Progress</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(dataStats.timeframes)
                      .filter(([tf]) => ["1h", "4h", "1d"].includes(tf))
                      .map(([tf, stat]) => (
                        <tr key={tf}>
                          <td>
                            <strong>{tf}</strong>
                          </td>
                          <td>{formatNumber(stat.candle_count)}</td>
                          <td>{formatNumber(stat.required_count)}</td>
                          <td>
                            <div className={styles.progressBar}>
                              <div
                                className={`${styles.progressFill} ${
                                  stat.is_sufficient ? styles.complete : ""
                                }`}
                                style={{
                                  width: `${Math.min(stat.progress_percent, 100)}%`,
                                }}
                              ></div>
                              <span className={styles.progressText}>
                                {stat.progress_percent.toFixed(1)}%
                              </span>
                            </div>
                          </td>
                          <td>
                            <span
                              className={`${styles.statusBadge} ${
                                stat.is_sufficient ? styles.sufficient : ""
                              }`}
                            >
                              {stat.is_sufficient
                                ? "✅ Sufficient"
                                : "⏳ Insufficient"}
                            </span>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        )}
      </div>

      {/* Continuous Ingestion Control */}
      <div className={styles.card}>
        <h2>🔄 Continuous Real-Time Ingestion</h2>
        <p className={styles.description}>
          Automatically fetch and update candle data for all pairs in real-time.
        </p>

        {ingestionStatus && (
          <div className={styles.ingestionStatus}>
            <div className={styles.statusHeader}>
              <h3>
                {ingestionStatus.status === "running" ||
                ingestionStatus.active_jobs > 0
                  ? "🟢 Running"
                  : "⚫ Idle"}
              </h3>
              <p>{ingestionStatus.message}</p>
            </div>

            <div className={styles.statusGrid}>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Status:</span>
                <span className={styles.statusValue}>
                  {ingestionStatus.status || "idle"}
                </span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Active Jobs:</span>
                <span className={styles.statusValue}>
                  {ingestionStatus.active_jobs ||
                    ingestionStatus.summary?.active ||
                    0}
                </span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Completed:</span>
                <span className={styles.statusValue}>
                  {ingestionStatus.completed ||
                    ingestionStatus.summary?.completed ||
                    0}
                </span>
              </div>
              <div className={styles.statusItem}>
                <span className={styles.statusLabel}>Total Candles:</span>
                <span className={styles.statusValue}>
                  {(
                    ingestionStatus.total_candles ||
                    ingestionStatus.total_candles_fetched ||
                    0
                  ).toLocaleString()}
                </span>
              </div>
              {ingestionStatus.elapsed_seconds !== undefined && (
                <div className={styles.statusItem}>
                  <span className={styles.statusLabel}>Elapsed:</span>
                  <span className={styles.statusValue}>
                    {`${Math.floor(
                      ingestionStatus.elapsed_seconds / 3600
                    )}h ${Math.floor(
                      (ingestionStatus.elapsed_seconds % 3600) / 60
                    )}m ${ingestionStatus.elapsed_seconds % 60}s`}
                  </span>
                </div>
              )}
            </div>

            {ingestionStatus.progress &&
              Object.keys(ingestionStatus.progress).length > 0 && (
                <div className={styles.statusDetails}>
                  <h4>📊 Progress by Symbol:</h4>
                  {Object.entries(ingestionStatus.progress).map(
                    ([symbol, progress]: any) => (
                      <div key={symbol} className={styles.jobItem}>
                        <div className={styles.jobHeader}>
                          <span className={styles.symbol}>
                            {symbol}
                            <span
                              className={styles.statusBadge}
                              style={{ marginLeft: "8px" }}
                            >
                              {progress.status === "completed"
                                ? "✅"
                                : progress.status === "running"
                                ? "⏳"
                                : progress.status === "error"
                                ? "❌"
                                : "⚪"}{" "}
                              {progress.status}
                            </span>
                          </span>
                          <span className={styles.candleCount}>
                            {progress.candles_count.toLocaleString()} candles
                          </span>
                        </div>
                        {progress.message && (
                          <div style={{display: "flex", flexDirection: "column", gap: "5px"}}>
                            <p className={styles.message}>{progress.message}</p>
                            {/* Display visual indicators for running timeframes */}
                             {progress.timeframes_progress &&
                              Object.keys(progress.timeframes_progress).length > 0 && (
                                <div className={styles.timeframesProgress} style={{display:'flex', gap:'5px', flexWrap:'wrap'}}>
                                  {Object.entries(progress.timeframes_progress).map(
                                    ([tf, tfData]: any) => (
                                      <span key={tf} className={styles.tfBadge} style={{
                                          fontSize:'0.75rem', 
                                          padding:'2px 6px', 
                                          borderRadius:'4px',
                                          backgroundColor: tfData.count > 0 ? '#dcfce7' : '#f3f4f6',
                                          color: tfData.count > 0 ? '#166534' : '#6b7280',
                                          border: '1px solid',
                                          borderColor: tfData.count > 0 ? '#bbf7d0' : '#e5e7eb'
                                      }}>
                                        {tf}: {tfData.count > 0 ? `+${tfData.count}` : 'wait'}
                                      </span>
                                    )
                                  )}
                                </div>
                              )}
                          </div>
                        )}
                      </div>
                    )
                  )}
                </div>
              )}

            <p className={styles.timestamp}>
              Last updated:{" "}
              {new Date(
                ingestionStatus.last_updated || ingestionStatus.timestamp
              ).toLocaleTimeString()}
            </p>
          </div>
        )}

        <div className={styles.ingestionActions}>
          <button
            onClick={startContinuousIngestion}
            disabled={isProcessing || pairs.length === 0}
            className={styles.buttonPrimary}
          >
            {isProcessing ? "⏳ Starting..." : "🚀 Start Continuous Ingestion"}
          </button>

          <button
            onClick={stopContinuousIngestion}
            disabled={isProcessing}
            className={styles.buttonDanger}
          >
            🛑 Stop All Ingestion
          </button>

          <button
            onClick={loadIngestionStatus}
            disabled={isProcessing}
            className={styles.buttonSecondary}
          >
            🔄 Refresh Status
          </button>
        </div>

        <div className={styles.note}>
          <strong>Note:</strong> Data is fetched directly from Binance API and stored in Supabase.
        </div>
      </div>
    </div>
  );
}
