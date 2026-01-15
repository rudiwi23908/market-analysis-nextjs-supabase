import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

/**
 * DELETE /api/pairs/[symbol] - Delete a trading pair
 */
export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ symbol: string }> }
) {
  const { symbol: symbolParam } = await params;
  try {
    const symbol = symbolParam.toUpperCase();

    // Delete the pair
    const { error } = await supabase
      .from("trading_pairs")
      .delete()
      .eq("symbol", symbol);

    if (error) {
      console.error("Supabase delete error:", error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      status: "success",
      message: `Successfully deleted ${symbol}`,
    });
  } catch (error: any) {
    console.error("Error deleting pair:", error);
    return NextResponse.json(
      { error: error.message || "Failed to delete pair" },
      { status: 500 }
    );
  }
}
