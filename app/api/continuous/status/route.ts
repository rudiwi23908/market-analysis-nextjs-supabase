import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";
import { ingestionState } from "@/lib/ingestion-state";

/**
 * GET /api/continuous/status - Get continuous ingestion status
 * Uses in-memory state since DB table might not exist yet
 */
export async function GET() {
  try {
    // Try to get from in-memory state first
    const state = ingestionState.getState();
    
    if (state && state.status !== "idle") {
      // In-memory state exists and is active
      return NextResponse.json(state);
    }

    // Fallback: Try DB if table exists
    try {
      const { data: jobs, error } = await supabase
        .from("continuous_ingestion_jobs")
        .select("*")
        .eq("status", "active")
        .order("started_at", { ascending: false })
        .limit(20);

      if (!error && jobs && jobs.length > 0) {
        // Build response from DB
        const progress: Record<string, any> = {};
        let totalCandles = 0;
        
        for (const job of jobs) {
          totalCandles += job.candles_fetched || 0;
          progress[job.symbol] = {
            symbol: job.symbol,
            status: "running",
            message: `Fetched ${job.candles_fetched || 0} candles`,
            candles_count: job.candles_fetched || 0,
            timeframes_progress: {},
          };
        }

        const firstJob = jobs[0];
        const elapsed = firstJob.started_at
          ? Math.floor((Date.now() - new Date(firstJob.started_at).getTime()) / 1000)
          : 0;

        return NextResponse.json({
          status: "running",
          message: `Ingesting ${jobs.length} pair(s)...`,
          symbols: jobs.map((j) => j.symbol),
          timeframes: firstJob.timeframes || [],
          started_at: firstJob.started_at || "",
          active_jobs: jobs.length,
          completed: 0,
          errors: 0,
          total_candles: totalCandles,
          elapsed_seconds: elapsed,
          progress,
          last_updated: new Date().toISOString(),
          overallStatus: "running",
          jobs: jobs.map((j) => ({
            symbol: j.symbol,
            timeframes: j.timeframes,
            status: j.status,
            started_at: j.started_at,
            last_fetch_at: j.last_fetch_at,
            candles_fetched: j.candles_fetched,
          })),
        });
      }
    } catch (dbError) {
      // DB table doesn't exist or other error - continue with idle response
      console.log("Note: Could not query DB for jobs, table might not exist yet");
    }

    // Return idle state
    return NextResponse.json({
      status: "idle",
      message: "No continuous ingestion jobs running",
      symbols: [],
      timeframes: [],
      started_at: "",
      active_jobs: 0,
      completed: 0,
      errors: 0,
      total_candles: 0,
      elapsed_seconds: 0,
      progress: {},
      last_updated: new Date().toISOString(),
      overallStatus: "idle",
      jobs: [],
    });
  } catch (error: any) {
    console.error("Error getting continuous status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to get status" },
      { status: 500 }
    );
  }
}
