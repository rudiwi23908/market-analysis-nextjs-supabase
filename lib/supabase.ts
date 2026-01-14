import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error("⚠️ Supabase credentials missing!");
  console.error(
    "Please set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local"
  );
  throw new Error("Missing Supabase URL or key. Check .env.local file.");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

// Types for Supabase
export interface Candle {
  id: string;
  symbol: string;
  timeframe: string;
  open_time: number;
  close_time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  quote_asset_volume?: number;
  number_of_trades?: number;
  taker_buy_base_asset_volume?: number;
  taker_buy_quote_asset_volume?: number;
  created_at: string;
}

export interface MarketAnalysis {
  id: string;
  symbol: string;
  timeframe: string;
  timestamp: string;
  current_price: number;
  trend: number;
  regime: string;
  adx: number;
  adx_positive: number;
  adx_negative: number;
  rsi: number;
  macd_value: number;
  macd_signal: number;
  macd_histogram: number;
  bollinger_upper: number;
  bollinger_middle: number;
  bollinger_lower: number;
  sma_20: number;
  sma_50: number;
  sma_200: number;
  swing_high: number;
  swing_low: number;
  highest_high: number;
  lowest_low: number;
  structure_points: number;
  market_phase: string;
  created_at: string;
}

export interface OrderBook {
  id: string;
  symbol: string;
  timestamp: string;
  bid_price_1: number;
  bid_volume_1: number;
  ask_price_1: number;
  ask_volume_1: number;
  bid_price_2?: number;
  bid_volume_2?: number;
  ask_price_2?: number;
  ask_volume_2?: number;
  bid_price_3?: number;
  bid_volume_3?: number;
  ask_price_3?: number;
  ask_volume_3?: number;
  bid_price_4?: number;
  bid_volume_4?: number;
  ask_price_4?: number;
  ask_volume_4?: number;
  bid_price_5?: number;
  bid_volume_5?: number;
  ask_price_5?: number;
  ask_volume_5?: number;
  total_bid_volume: number;
  total_ask_volume: number;
  imbalance_ratio: number;
  spread: number;
  created_at: string;
}

export interface OpenInterest {
  id: string;
  symbol: string;
  timestamp: string;
  open_interest: number;
  open_interest_value: number;
  created_at: string;
}
