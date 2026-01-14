import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ingestionState } from "@/lib/ingestion-state";
import { workerIntervals } from "@/lib/worker-intervals";

/**
 * POST /api/continuous/stop - Stop continuous ingestion
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { symbol } = body;

    // Stop specific worker or all workers
    if (symbol) {
      const intervalId = workerIntervals.get(symbol);
      if (intervalId) {
        clearInterval(intervalId);
        workerIntervals.delete(symbol);
        console.log(`[${new Date().toISOString()}] 🛑 Stopped worker for ${symbol}`);
      }

      // Mark specific job as stopped in DB
      await supabase
        .from("continuous_ingestion_jobs")
        .update({ status: "stopped", stopped_at: new Date().toISOString() })
        .eq("symbol", symbol)
        .eq("status", "active");
    } else {
      // Stop all workers
      for (const [workerId, intervalId] of workerIntervals.entries()) {
        clearInterval(intervalId);
        console.log(`[${new Date().toISOString()}] 🛑 Stopped worker for ${workerId}`);
      }
      workerIntervals.clear();

      // Mark all jobs as stopped in DB
      await supabase
        .from("continuous_ingestion_jobs")
        .update({ status: "stopped", stopped_at: new Date().toISOString() })
        .eq("status", "active");
    }

    // Reset in-memory state
    ingestionState.reset();

    return NextResponse.json({
      status: "success",
      message: symbol 
        ? `Continuous ingestion stopped for ${symbol}`
        : "All continuous ingestion stopped",
      symbol: symbol || "all",
    });
  } catch (error: any) {
    console.error("Error stopping continuous ingestion:", error);
    return NextResponse.json(
      { error: error.message || "Failed to stop continuous ingestion" },
      { status: 500 }
    );
  }
}
