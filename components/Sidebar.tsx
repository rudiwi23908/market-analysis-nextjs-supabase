import React from "react";
import styles from "./Sidebar.module.css";

interface SidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
}

export function Sidebar({ currentPage, onPageChange }: SidebarProps) {
  const pages = [
    { id: "candles", label: "📊 Candles Data", icon: "📊" },
    { id: "analysis", label: "🔍 Market Analysis", icon: "🔍" },
    { id: "data-analysis", label: "📈 Data Analysis", icon: "📈" },
    { id: "data-management", label: "⚙️ Data Management", icon: "⚙️" },
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.header}>
        <h1 className={styles.title}>Market Analysis</h1>
        <p className={styles.subtitle}>NextJS + Supabase</p>
      </div>

      <nav className={styles.nav}>
        {pages.map((page) => (
          <button
            key={page.id}
            onClick={() => onPageChange(page.id)}
            className={`${styles.navItem} ${
              currentPage === page.id ? styles.active : ""
            }`}
          >
            <span className={styles.icon}>{page.icon}</span>
            <span className={styles.label}>{page.label}</span>
          </button>
        ))}
      </nav>

      <div className={styles.footer}>
        <p className={styles.version}>v1.0.0</p>
        <p className={styles.status}>🟢 Connected</p>
      </div>
    </aside>
  );
}
