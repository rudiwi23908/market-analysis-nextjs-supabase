import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

/**
 * GET /api/data-status/[symbol] - Get candle data statistics for a symbol
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      throw new Error("Supabase credentials missing for data-status route");
    }

    const supabase = createClient(supabaseUrl, serviceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const symbol = symbolParam.toUpperCase();
    const timeframes = ["1m", "5m", "15m", "30m", "1h", "4h", "1d"];

    // Required counts per timeframe for analysis
    const requiredCounts: Record<string, number> = {
      "1m": 500,
      "5m": 300,
      "15m": 200,
      "30m": 150,
      // Long timeframes - 90 days minimum
      "1h": 2150,   // ~90 days (Binance historical limit)
      "4h": 540,    // 90 days / 4
      "1d": 90,     // 90 days
    };

    const timeframeStats: Record<string, any> = {};

    // Query candle counts for each timeframe
    for (const tf of timeframes) {
      const required = requiredCounts[tf];
      
      // Use count-only query - simpler and faster
      const { count, error } = await supabase
        .from("candles")
        .select("id", { count: "exact", head: true })
        .eq("symbol", symbol)
        .eq("timeframe", tf);

      if (error) {
        console.error(`[data-status] Error querying ${symbol} ${tf}:`, error);
      }

      let candleCount = count ?? 0;
      console.log(`[data-status] ${symbol} ${tf}: count=${candleCount}, error=${error?.message || 'none'}`);

      // SELF-HEALING: If data exceeds required count significantly (>10% excess), prune it automatically
      // This ensures displayed data matches requirements and fixes any ingestion overflows
      if (candleCount > required * 1.05) {
         try {
           // Find the cutoff time (open_time of the Nth candle)
           const { data: limitCandle } = await supabase
             .from("candles")
             .select("open_time")
             .eq("symbol", symbol)
             .eq("timeframe", tf)
             .order("open_time", { ascending: false })
             .range(required - 1, required - 1)
             .single();
             
           if (limitCandle) {
             const { error: deleteError } = await supabase
               .from("candles")
               .delete()
               .eq("symbol", symbol)
               .eq("timeframe", tf)
               .lt("open_time", limitCandle.open_time);
               
             if (!deleteError) {
               console.log(`[Auto-Fix] Pruned excess data for ${symbol} ${tf}. Old: ${candleCount}, New: ${required}`);
               candleCount = required; // Update count for response
             }
           }
         } catch (fixErr) {
           console.error(`Error auto-fixing data for ${symbol} ${tf}:`, fixErr);
         }
      }

      const progressPercent = Math.min((candleCount / required) * 100, 100);

      timeframeStats[tf] = {
        candle_count: candleCount,
        required_count: required,
        progress_percent: parseFloat(progressPercent.toFixed(1)),
        is_sufficient: candleCount >= required,
      };
    }

    return NextResponse.json({
      symbol,
      timeframes: timeframeStats,
    });
  } catch (error: any) {
    console.error("Error fetching data status:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch data status" },
      { status: 500 }
    );
  }
}
