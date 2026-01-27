"use client";

import React, { useState } from "react";
import { Sidebar } from "@/components/Sidebar";
import { CandlesPage } from "@/components/CandlesPage";
import { MarketAnalysisPage } from "@/components/MarketAnalysisPage";
import { DataAnalysisPage } from "@/components/DataAnalysisPage";
import { MarketDataPage } from "@/components/MarketDataPage";
import { DataManagementPage } from "@/components/DataManagementPage";
import "./page.css";

export default function Home() {
  const [currentPage, setCurrentPage] = useState<string>("candles");

  const renderPage = () => {
    switch (currentPage) {
      case "candles":
        return <CandlesPage />;
      case "analysis":
        return <MarketAnalysisPage />;
      case "data-analysis":
        return <DataAnalysisPage />;
      case "market-data":
        return <MarketDataPage />;
      case "data-management":
        return <DataManagementPage />;
      default:
        return <CandlesPage />;
    }
  };

  return (
    <div className="app-layout">
      <Sidebar currentPage={currentPage} onPageChange={setCurrentPage} />
      <main className="main-content">{renderPage()}</main>
    </div>
  );
}
