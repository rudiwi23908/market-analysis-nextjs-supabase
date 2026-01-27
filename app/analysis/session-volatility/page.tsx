"use client";

import React from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

export default function SessionVolatilityPage() {
  const router = useRouter();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          ← Back
        </button>
        <h1>⏰ Session Volatility Analysis</h1>
      </div>

      <div className={styles.content}>
        <div className={styles.placeholder}>
          <p>📊 Session volatility analysis page coming soon...</p>
          <p>Compare volatility across Asia, London, and New York sessions</p>
        </div>
      </div>
    </div>
  );
}
