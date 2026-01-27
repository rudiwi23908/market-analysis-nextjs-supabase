"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { BreakoutAnalysis } from "@/components/BreakoutAnalysis";
import styles from "./page.module.css";

export default function BreakoutRatePage() {
  const router = useRouter();

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <button onClick={() => router.back()} className={styles.backButton}>
          ← Back
        </button>
        <h1>🚀 Breakout Success Rate</h1>
      </div>

      <div className={styles.content}>
        <BreakoutAnalysis />
      </div>
    </div>
  );
}
