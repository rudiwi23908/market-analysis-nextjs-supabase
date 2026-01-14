import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * POST /api/setup-db - Create missing database tables
 */
export async function POST() {
  try {
    const results = {
      continuous_jobs_created: false,
      errors: [] as string[],
    };

    // Create continuous_ingestion_jobs table
    const createTableSQL = `
      CREATE TABLE IF NOT EXISTS continuous_ingestion_jobs (
        id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
        symbol TEXT NOT NULL,
        timeframes TEXT[] NOT NULL,
        status TEXT NOT NULL DEFAULT 'active',
        started_at TIMESTAMPTZ DEFAULT NOW(),
        stopped_at TIMESTAMPTZ,
        last_fetch_at TIMESTAMPTZ,
        candles_fetched INTEGER DEFAULT 0,
        last_error TEXT,
        created_at TIMESTAMPTZ DEFAULT NOW(),
        updated_at TIMESTAMPTZ DEFAULT NOW()
      );

      CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_symbol ON continuous_ingestion_jobs(symbol);
      CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_status ON continuous_ingestion_jobs(status);
    `;

    try {
      const { error } = await supabase.rpc('exec_sql', { sql_query: createTableSQL });
      
      if (error) {
        // Try alternative method - direct table creation might not work via RPC
        // Instead, try to use admin API or notify user to run SQL manually
        results.errors.push(`Could not create table via RPC: ${error.message}`);
        results.continuous_jobs_created = false;
      } else {
        results.continuous_jobs_created = true;
      }
    } catch (e: any) {
      results.errors.push(`Table creation failed: ${e.message}`);
    }

    if (!results.continuous_jobs_created) {
      return NextResponse.json({
        status: "manual_action_required",
        message: "Please run the SQL schema manually in Supabase Dashboard",
        instructions: [
          "1. Go to Supabase Dashboard → SQL Editor",
          "2. Run the schema file: supabase-schema.sql",
          "3. Or copy the CREATE TABLE statement for continuous_ingestion_jobs",
        ],
        sql: createTableSQL,
        results,
      });
    }

    return NextResponse.json({
      status: "success",
      message: "Database tables created successfully",
      results,
    });
  } catch (error: any) {
    return NextResponse.json(
      {
        status: "error",
        message: error.message || "Setup failed",
        error: error.toString(),
      },
      { status: 500 }
    );
  }
}
