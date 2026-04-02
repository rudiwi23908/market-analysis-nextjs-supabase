"use client";

import React from "react";
import "./Sidebar.css";

interface SidebarProps {
  currentPage: string;
  onPageChange: (page: string) => void;
}

export function Sidebar({ currentPage, onPageChange }: SidebarProps) {
  const menuItems = [
    { id: "analysis", label: "Market Analysis", icon: "📊" },
    { id: "candles", label: "Candles Data", icon: "📈" },
    { id: "session-analysis", label: "Session Analysis", icon: "🌍" },
    { id: "data-management", label: "Data Management", icon: "⚙️" },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <h2>📈 Trading Dashboard</h2>
        <p className="version">v1.0.0</p>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => (
          <button
            key={item.id}
            className={`sidebar-item ${currentPage === item.id ? "active" : ""}`}
            onClick={() => onPageChange(item.id)}
          >
            <span className="sidebar-icon">{item.icon}</span>
            <span className="sidebar-label">{item.label}</span>
          </button>
        ))}
      </nav>

      <div className="sidebar-footer">
        <div className="connection-status">
          <span className="status-dot green"></span>
          <span>Connected</span>
        </div>
      </div>
    </aside>
  );
}
