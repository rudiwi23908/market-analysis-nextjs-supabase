import {
  supabase,
  Candle,
  MarketAnalysis,
  OrderBook,
  OpenInterest,
} from "./supabase";

/**
 * Supabase Query Helpers
 * Functions untuk interact dengan Supabase tables
 */

// ============= CANDLES =============

export async function getSupabaseCandles(
  symbol: string,
  timeframe: string = "1m",
  limit: number = 100
): Promise<Candle[]> {
  const { data, error } = await supabase
    .from("candles")
    .select("*")
    .eq("symbol", symbol)
    .eq("timeframe", timeframe)
    .order("open_time", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function insertCandles(candles: Candle[]): Promise<void> {
  const { error } = await supabase.from("candles").insert(candles, {
    onConflict: "symbol,timeframe,open_time",
  });

  if (error) throw new Error(error.message);
}

export async function deleteOldCandles(
  symbol: string,
  timeframe: string,
  hoursOld: number = 24
) {
  const cutoffTime = Date.now() - hoursOld * 3600 * 1000;
  const { error } = await supabase
    .from("candles")
    .delete()
    .eq("symbol", symbol)
    .eq("timeframe", timeframe)
    .lt("open_time", cutoffTime);

  if (error) throw new Error(error.message);
}

// ============= MARKET ANALYSIS =============

export async function getSupabaseAnalysis(
  symbol: string,
  timeframe: string = "1m",
  limit: number = 100
): Promise<MarketAnalysis[]> {
  const { data, error } = await supabase
    .from("market_analysis")
    .select("*")
    .eq("symbol", symbol)
    .eq("timeframe", timeframe)
    .order("timestamp", { ascending: false })
    .limit(limit);

  if (error) throw new Error(error.message);
  return data || [];
}

export async function getLatestAnalysis(
  symbol: string,
  timeframe: string = "1m"
): Promise<MarketAnalysis | null> {
  const { data, error } = await supabase
    .from("market_analysis")
    .select("*")
    .eq("symbol", symbol)
    .eq("timeframe", timeframe)
    .order("timestamp", { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(error.message);
  }
  return data || null;
}

export async function insertAnalysis(
  analysis: MarketAnalysis[]
): Promise<void> {
  const { error } = await supabase.from("market_analysis").insert(analysis, {
    onConflict: "symbol,timeframe,timestamp",
  });

  if (error) throw new Error(error.message);
}

// ============= ORDER BOOK =============

export async function getSupabaseOrderBook(
  symbol: string
): Promise<OrderBook | null> {
  const { data, error } = await supabase
    .from("order_book")
    .select("*")
    .eq("symbol", symbol)
    .order("timestamp", { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(error.message);
  }
  return data || null;
}

export async function insertOrderBook(orderBook: OrderBook): Promise<void> {
  const { error } = await supabase.from("order_book").insert([orderBook]);

  if (error) throw new Error(error.message);
}

export async function cleanupOldOrderBooks(
  hoursOld: number = 24
): Promise<void> {
  const cutoffTime = new Date(
    Date.now() - hoursOld * 3600 * 1000
  ).toISOString();
  const { error } = await supabase
    .from("order_book")
    .delete()
    .lt("timestamp", cutoffTime);

  if (error) throw new Error(error.message);
}

// ============= OPEN INTEREST =============

export async function getSupabaseOpenInterest(
  symbol: string
): Promise<OpenInterest | null> {
  const { data, error } = await supabase
    .from("open_interest")
    .select("*")
    .eq("symbol", symbol)
    .order("timestamp", { ascending: false })
    .limit(1)
    .single();

  if (error && error.code !== "PGRST116") {
    throw new Error(error.message);
  }
  return data || null;
}

export async function insertOpenInterest(oi: OpenInterest): Promise<void> {
  const { error } = await supabase.from("open_interest").insert([oi]);

  if (error) throw new Error(error.message);
}

// ============= SUBSCRIPTIONS (Real-time) =============

/**
 * Subscribe to real-time candle updates
 */
export function subscribeToCandles(
  symbol: string,
  timeframe: string,
  callback: (candle: Candle) => void
) {
  return supabase
    .from(`candles:symbol=eq.${symbol} AND timeframe=eq.${timeframe}`)
    .on("*", (payload) => {
      if (payload.new) {
        callback(payload.new as Candle);
      }
    })
    .subscribe();
}

/**
 * Subscribe to real-time analysis updates
 */
export function subscribeToAnalysis(
  symbol: string,
  timeframe: string,
  callback: (analysis: MarketAnalysis) => void
) {
  return supabase
    .from(`market_analysis:symbol=eq.${symbol} AND timeframe=eq.${timeframe}`)
    .on("*", (payload) => {
      if (payload.new) {
        callback(payload.new as MarketAnalysis);
      }
    })
    .subscribe();
}

/**
 * Subscribe to real-time order book updates
 */
export function subscribeToOrderBook(
  symbol: string,
  callback: (book: OrderBook) => void
) {
  return supabase
    .from(`order_book:symbol=eq.${symbol}`)
    .on("*", (payload) => {
      if (payload.new) {
        callback(payload.new as OrderBook);
      }
    })
    .subscribe();
}

// ============= SYNC HELPERS =============

/**
 * Sync data from backend API to Supabase
 * Use this if backend provides fresh data
 */
export async function syncCandlesFromAPI(
  symbol: string,
  timeframe: string,
  apiData: Candle[]
): Promise<void> {
  // Clean old data first
  await deleteOldCandles(symbol, timeframe, 7 * 24); // Keep 7 days
  // Insert new data
  await insertCandles(apiData);
}

/**
 * Get data from Supabase, fallback to API
 */
export async function getCandlesWithFallback(
  symbol: string,
  timeframe: string,
  limit: number,
  apiFunction: (
    symbol: string,
    timeframe: string,
    limit: number
  ) => Promise<any>
): Promise<Candle[]> {
  try {
    // Try Supabase first
    const supabaseData = await getSupabaseCandles(symbol, timeframe, limit);
    if (supabaseData.length > 0) {
      return supabaseData;
    }
  } catch (err) {
    console.warn("Supabase query failed, falling back to API:", err);
  }

  // Fallback to API
  try {
    const apiData = await apiFunction(symbol, timeframe, limit);
    // Sync to Supabase for next time
    if (apiData && apiData.length > 0) {
      await syncCandlesFromAPI(symbol, timeframe, apiData).catch((err) =>
        console.warn("Failed to sync to Supabase:", err)
      );
    }
    return apiData;
  } catch (err) {
    console.error("Both Supabase and API failed:", err);
    return [];
  }
}
