import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * GET /api/pairs - Get all trading pairs
 */
export async function GET() {
  try {
    const { data, error } = await supabase
      .from("trading_pairs")
      .select("*")
      .order("symbol", { ascending: true });

    if (error) {
      console.error("Supabase error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Return just symbols array for compatibility
    const symbols = data?.map((pair) => pair.symbol) || [];
    return NextResponse.json({ symbols, data });
  } catch (error: any) {
    console.error("Error fetching pairs:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch pairs" },
      { status: 500 }
    );
  }
}

/**
 * POST /api/pairs - Add a new trading pair
 */
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { symbol } = body;

    if (!symbol) {
      return NextResponse.json(
        { error: "Symbol is required" },
        { status: 400 }
      );
    }

    const upperSymbol = symbol.toUpperCase().trim();

    // Validate symbol format
    if (!upperSymbol.endsWith("USDT")) {
      return NextResponse.json(
        { error: "Symbol must end with USDT" },
        { status: 400 }
      );
    }

    // Check if symbol already exists
    const { data: existing } = await supabase
      .from("trading_pairs")
      .select("symbol")
      .eq("symbol", upperSymbol)
      .single();

    if (existing) {
      return NextResponse.json(
        { error: `Symbol ${upperSymbol} already exists` },
        { status: 400 }
      );
    }

    // Insert new pair
    const { data, error } = await supabase
      .from("trading_pairs")
      .insert([
        {
          symbol: upperSymbol,
          is_active: true,
          added_at: new Date().toISOString(),
        },
      ])
      .select();

    if (error) {
      console.error("Supabase insert error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      status: "success",
      symbol: upperSymbol,
      data: data?.[0],
    });
  } catch (error: any) {
    console.error("Error adding pair:", error);
    return NextResponse.json(
      { error: error.message || "Failed to add pair" },
      { status: 500 }
    );
  }
}
