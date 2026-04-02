"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { CandlesPage } from "@/components/CandlesPage";
import { MarketAnalysisPage } from "@/components/MarketAnalysisPage";
import { SessionAnalysisPage } from "@/components/SessionAnalysisPage";
import { DataManagementPage } from "@/components/DataManagementPage";
import "./page.css";

export default function Home() {
  const [currentPage, setCurrentPage] = useState<string>("analysis");

  const renderPage = () => {
    switch (currentPage) {
      case "candles":
        return <CandlesPage />;
      case "analysis":
        return <MarketAnalysisPage />;
      case "session-analysis":
        return <SessionAnalysisPage />;
      case "data-management":
        return <DataManagementPage />;
      default:
        return <MarketAnalysisPage />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      <main className="main-content">{renderPage()}</main>
    </div>
  );
}
