import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * DELETE /api/candles/[symbol] - Delete all candle data for a symbol
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const symbol = symbolParam.toUpperCase();

    // Delete all candles for this symbol
    const { error } = await supabase
      .from("candles")
      .delete()
      .eq("symbol", symbol);

    if (error) {
      console.error("Supabase delete error:", error);
      return NextResponse.json(
        { error: error.message },
        { status: 500 }
      );
    }

    return NextResponse.json({
      status: "success",
      message: `All candle data deleted for ${symbol}`,
    });
  } catch (error: any) {
    console.error("Error deleting candles:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete candles" },
      { status: 500 }
    );
  }
}
