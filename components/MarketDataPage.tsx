"use client";

import React, { useState, useEffect } from "react";
import { getOrderBook, getOpenInterest } from "@/lib/api";
import { formatNumber, formatPrice, formatDate } from "@/lib/utils";
import styles from "./MarketData.module.css";

interface OrderBookData {
  bid_price_1?: number;
  bid_volume_1?: number;
  ask_price_1?: number;
  ask_volume_1?: number;
  bid_price_2?: number;
  bid_volume_2?: number;
  ask_price_2?: number;
  ask_volume_2?: number;
  bid_price_3?: number;
  bid_volume_3?: number;
  ask_price_3?: number;
  ask_volume_3?: number;
  bid_price_4?: number;
  bid_volume_4?: number;
  ask_price_4?: number;
  ask_volume_4?: number;
  bid_price_5?: number;
  bid_volume_5?: number;
  ask_price_5?: number;
  ask_volume_5?: number;
  total_bid_volume?: number;
  total_ask_volume?: number;
  imbalance_ratio?: number;
  spread?: number;
}

interface OpenInterestData {
  open_interest?: number;
  open_interest_value?: number;
  timestamp?: string;
}

interface MarketDataPageProps {
  onClose?: () => void;
}

export function MarketDataPage({ onClose }: MarketDataPageProps) {
  const [symbol] = useState<string>("BEATUSDT");
  const [orderBook, setOrderBook] = useState<OrderBookData | null>(null);
  const [openInterest, setOpenInterest] = useState<OpenInterestData | null>(
    null
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");

  useEffect(() => {
    loadMarketData();
  }, [symbol]);

  const loadMarketData = async () => {
    setLoading(true);
    setError("");

    try {
      const [obData, oiData] = await Promise.all([
        getOrderBook(symbol),
        getOpenInterest(symbol),
      ]);
      setOrderBook(obData.data || obData);
      setOpenInterest(oiData.data || oiData);
    } catch (err: any) {
      setError(err.message || "Failed to load market data");
    } finally {
      setLoading(false);
    }
  };

  const getImbalanceClass = (): string => {
    if (!orderBook?.imbalance_ratio) return "";
    return orderBook.imbalance_ratio > 1 ? styles.bullish : styles.bearish;
  };

  const getImbalanceText = (): string => {
    if (!orderBook?.imbalance_ratio) return "";
    return orderBook.imbalance_ratio > 1
      ? "More buy pressure"
      : "More sell pressure";
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.loading}>
          <div className={styles.spinner}></div>
          <div className={styles.loadingText}>Loading market data...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.container}>
        <div className={styles.errorCard}>
          <h3>⚠️ Error</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>📈 Market Data</h2>
        <p className={styles.breadcrumb}>Dashboard / Market Data</p>
      </div>

      {/* Open Interest */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitle}>⚖️ Open Interest</div>
        </div>
        {openInterest ? (
          <div className={styles.statsGrid}>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Open Interest</div>
              <div className={styles.statValue}>
                {formatNumber(openInterest.open_interest)}
              </div>
              <div className={styles.statSubtitle}>contracts</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>OI Value</div>
              <div className={styles.statValue}>
                ${formatNumber(openInterest.open_interest_value)}
              </div>
              <div className={styles.statSubtitle}>USD</div>
            </div>
            <div className={styles.statCard}>
              <div className={styles.statLabel}>Last Update</div>
              <div className={styles.statValue + " " + styles.small}>
                {formatDate(openInterest.timestamp || new Date().toISOString())}
              </div>
            </div>
          </div>
        ) : (
          <div className={styles.empty}>No open interest data available</div>
        )}
      </div>

      {/* Order Book */}
      <div className={styles.card}>
        <div className={styles.cardHeader}>
          <div className={styles.cardTitle}>📖 Order Book Snapshot</div>
        </div>
        {orderBook ? (
          <>
            <div className={styles.statsGrid}>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Bid/Ask Imbalance</div>
                <div className={`${styles.statValue} ${getImbalanceClass()}`}>
                  {((orderBook.imbalance_ratio || 0) * 100).toFixed(2)}%
                </div>
                <div className={styles.statSubtitle}>{getImbalanceText()}</div>
              </div>
              <div className={styles.statCard}>
                <div className={styles.statLabel}>Spread</div>
                <div className={styles.statValue}>
                  {formatPrice(orderBook.spread)}
                </div>
              </div>
              <div className={`${styles.statCard} ${styles.positive}`}>
                <div className={styles.statLabel}>Total Bid Volume</div>
                <div className={styles.statValue}>
                  {formatNumber(orderBook.total_bid_volume)}
                </div>
              </div>
              <div className={`${styles.statCard} ${styles.negative}`}>
                <div className={styles.statLabel}>Total Ask Volume</div>
                <div className={styles.statValue}>
                  {formatNumber(orderBook.total_ask_volume)}
                </div>
              </div>
            </div>

            <div className={styles.orderBookLevels}>
              <div className={styles.bookSide}>
                <h4 className={styles.bidsTitle}>⬆️ Bids</h4>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Price</th>
                      <th>Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <tr key={`bid-${i}`}>
                        <td className={styles.positive}>
                          {formatPrice(
                            orderBook[`bid_price_${i}` as keyof OrderBookData]
                          )}
                        </td>
                        <td className={styles.positive}>
                          {formatNumber(
                            orderBook[`bid_volume_${i}` as keyof OrderBookData]
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className={styles.bookSide}>
                <h4 className={styles.asksTitle}>⬇️ Asks</h4>
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Price</th>
                      <th>Volume</th>
                    </tr>
                  </thead>
                  <tbody>
                    {[1, 2, 3, 4, 5].map((i) => (
                      <tr key={`ask-${i}`}>
                        <td className={styles.negative}>
                          {formatPrice(
                            orderBook[`ask_price_${i}` as keyof OrderBookData]
                          )}
                        </td>
                        <td className={styles.negative}>
                          {formatNumber(
                            orderBook[`ask_volume_${i}` as keyof OrderBookData]
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        ) : (
          <div className={styles.empty}>No order book data available</div>
        )}
      </div>

      {/* Refresh Button */}
      <div
        className={styles.card}
        style={{ textAlign: "center", paddingTop: 20 }}
      >
        <button onClick={loadMarketData} className={styles.refreshButton}>
          🔄 Refresh Data
        </button>
      </div>
    </div>
  );
}
