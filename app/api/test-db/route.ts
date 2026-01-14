import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/test-db - Test database connection and tables
 */
export async function GET() {
  try {
    const tests = {
      candles_table: false,
      trading_pairs_table: false,
      continuous_jobs_table: false,
      can_read_candles: false,
      can_write_candles: false,
      can_read_jobs: false,
      can_write_jobs: false,
      errors: [] as string[],
    };

    // Test 1: Check if candles table exists
    try {
      const { data, error } = await supabase
        .from("candles")
        .select("symbol")
        .limit(1);
      tests.candles_table = !error;
      tests.can_read_candles = !error;
      if (error) tests.errors.push(`Candles read error: ${error.message}`);
    } catch (e: any) {
      tests.errors.push(`Candles table test failed: ${e.message}`);
    }

    // Test 2: Check trading_pairs table
    try {
      const { data, error } = await supabase
        .from("trading_pairs")
        .select("symbol")
        .limit(1);
      tests.trading_pairs_table = !error;
      if (error) tests.errors.push(`Trading pairs error: ${error.message}`);
    } catch (e: any) {
      tests.errors.push(`Trading pairs test failed: ${e.message}`);
    }

    // Test 3: Check continuous_ingestion_jobs table
    try {
      const { data, error } = await supabase
        .from("continuous_ingestion_jobs")
        .select("*")
        .limit(1);
      tests.continuous_jobs_table = !error;
      tests.can_read_jobs = !error;
      if (error) tests.errors.push(`Jobs read error: ${error.message}`);
    } catch (e: any) {
      tests.errors.push(`Jobs table test failed: ${e.message}`);
    }

    // Test 4: Try to insert a test job
    try {
      const testSymbol = `TEST_${Date.now()}`;
      const { error: insertError } = await supabase
        .from("continuous_ingestion_jobs")
        .insert({
          symbol: testSymbol,
          timeframes: ["1m"],
          status: "test",
          candles_fetched: 0,
        });

      tests.can_write_jobs = !insertError;
      if (insertError) {
        tests.errors.push(`Jobs insert error: ${insertError.message}`);
      } else {
        // Clean up test job
        await supabase
          .from("continuous_ingestion_jobs")
          .delete()
          .eq("symbol", testSymbol);
      }
    } catch (e: any) {
      tests.errors.push(`Jobs write test failed: ${e.message}`);
    }

    // Get current active jobs count
    let activeJobsCount = 0;
    try {
      const { data, error } = await supabase
        .from("continuous_ingestion_jobs")
        .select("*", { count: "exact", head: false })
        .eq("status", "active");
      
      if (!error && data) {
        activeJobsCount = data.length;
      }
    } catch (e) {
      // ignore
    }

    return NextResponse.json({
      status: "success",
      message: "Database connection test completed",
      tests,
      activeJobsCount,
      supabaseConfigured: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      timestamp: new Date().toISOString(),
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "error",
        message: error.message || "Database test failed",
        error: error.toString(),
      },
      { status: 500 }
    );
  }
}
