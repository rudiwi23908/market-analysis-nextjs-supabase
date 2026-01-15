import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/data-status/[symbol] - Get candle data statistics for a symbol
 */
export async function GET(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const symbol = symbolParam.toUpperCase();
    const timeframes = ["1m", "5m", "15m", "30m"];

    // Required counts per timeframe for analysis
    const requiredCounts: Record<string, number> = {
      "1m": 500,
      "5m": 300,
      "15m": 200,
      "30m": 150,
    };

    const timeframeStats: Record<string, any> = {};

    // Query candle counts for each timeframe
    for (const tf of timeframes) {
      const required = requiredCounts[tf];
      
      const { count, error } = await supabase
        .from("candles")
        .select("*", { count: "exact" })
        .eq("symbol", symbol)
        .eq("timeframe", tf);

      if (error) {
        console.error(`Error querying ${symbol} ${tf}:`, error);
      }

      let candleCount = count || 0;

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
        progress_percent: Math.round(progressPercent),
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
