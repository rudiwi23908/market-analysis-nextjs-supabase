/**
 * Unified Data Fetching Layer
 * Abstracts between API and Supabase data sources
 */

import {
  getCandles as getApiCandles,
  getMarketAnalysis as getApiAnalysis,
} from "./api";
import {
  getSupabaseCandles,
  getLatestAnalysis,
  getCandlesWithFallback,
} from "./supabaseHelpers";
import { getDataSourceConfig } from "./dataSourceConfig";

const config = getDataSourceConfig();

// ============= CANDLES =============

export async function fetchCandles(
  symbol: string,
  timeframe: string = "1m",
  limit: number = 100
) {
  if (config.debug) {
    console.log(`[DataFetcher] Fetching candles from ${config.source}:`, {
      symbol,
      timeframe,
      limit,
    });
  }

  switch (config.source) {
    case "api":
      return await getApiCandles(symbol, timeframe, limit);

    case "supabase":
      return await getSupabaseCandles(symbol, timeframe, limit);

    case "hybrid":
      return await getCandlesWithFallback(
        symbol,
        timeframe,
        limit,
        (sym, tf, lim) => getApiCandles(sym, tf, lim)
      );

    default:
      return await getApiCandles(symbol, timeframe, limit);
  }
}

// ============= MARKET ANALYSIS =============

export async function fetchMarketAnalysis(
  symbol: string,
  timeframe: string = "1m"
) {
  if (config.debug) {
    console.log(`[DataFetcher] Fetching analysis from ${config.source}:`, {
      symbol,
      timeframe,
    });
  }

  switch (config.source) {
    case "api":
      return await getApiAnalysis(symbol, timeframe);

    case "supabase":
      const analysis = await getLatestAnalysis(symbol, timeframe);
      return analysis
        ? { data: analysis }
        : { data: null, error: "No analysis data available" };

    case "hybrid":
      // Try Supabase first, fallback to API
      try {
        const supabaseData = await getLatestAnalysis(symbol, timeframe);
        if (supabaseData) {
          if (config.debug)
            console.log("[DataFetcher] Using Supabase cached data");
          return { data: supabaseData };
        }
      } catch (err) {
        if (config.debug)
          console.warn("[DataFetcher] Supabase query failed, using API:", err);
      }
      return await getApiAnalysis(symbol, timeframe);

    default:
      return await getApiAnalysis(symbol, timeframe);
  }
}

/**
 * Check data source health
 */
export async function checkDataSourceHealth() {
  const health = {
    api: false,
    supabase: false,
    timestamp: new Date().toISOString(),
  };

  // Check API
  try {
    const apiResponse = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/`);
    health.api = apiResponse.ok;
  } catch (err) {
    if (config.debug) console.warn("[HealthCheck] API unavailable:", err);
  }

  // Check Supabase
  if (process.env.NEXT_PUBLIC_SUPABASE_URL) {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/?apikey=${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
      );
      health.supabase = response.ok;
    } catch (err) {
      if (config.debug)
        console.warn("[HealthCheck] Supabase unavailable:", err);
    }
  }

  return health;
}

export function getDataSourceInfo() {
  return {
    currentSource: config.source,
    config,
    timestamp: new Date().toISOString(),
  };
}
