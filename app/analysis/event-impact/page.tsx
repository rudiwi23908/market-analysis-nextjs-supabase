"use client";

import React from "react";
import { useRouter } from "next/navigation";
import styles from "./page.module.css";

export default function EventImpactPage() {
  const router = useRouter();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          ← Back
        </button>
        <h1>📰 Event Impact Analysis</h1>
      </div>

      <div className={styles.content}>
        <div className={styles.placeholder}>
          <p>📊 Event impact analysis page coming soon...</p>
          <p>Track market reactions to major events and announcements</p>
        </div>
      </div>
    </div>
  );
}
