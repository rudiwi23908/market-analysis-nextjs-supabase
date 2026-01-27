"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { TrendRangingAnalysis } from "@/components/TrendRangingAnalysis";
import styles from "./page.module.css";

export default function TrendRangingPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedSymbol, setSelectedSymbol] = useState<string>("BTCUSDT");

  useEffect(() => {
    const symbol = searchParams.get("symbol");
    if (symbol) {
      setSelectedSymbol(symbol);
    }
  }, [searchParams]);

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          ← Back
        </button>
        <h1>📈 Trend vs Ranging Analysis</h1>
      </div>

      <div className={styles.content}>
        <TrendRangingAnalysis />
      </div>
    </div>
  );
}
