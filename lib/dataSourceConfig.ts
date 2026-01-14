/**
 * Data Source Configuration
 * Control whether to use API, Supabase, or hybrid approach
 */

export type DataSource = "api" | "supabase" | "hybrid";

export interface DataSourceConfig {
  // Primary data source
  source: DataSource;

  // For 'hybrid' mode: use Supabase cache
  useCaching: boolean;

  // Cache duration in minutes
  cacheDurationMinutes: number;

  // API fallback enabled
  apiFallback: boolean;

  // Real-time subscriptions enabled
  enableRealtime: boolean;

  // Debug mode
  debug: boolean;
}

// Default configuration
export const defaultConfig: DataSourceConfig = {
  source: (process.env.NEXT_PUBLIC_DATA_SOURCE as DataSource) || "api",
  useCaching: process.env.NEXT_PUBLIC_USE_CACHING !== "false",
  cacheDurationMinutes: 5,
  apiFallback: true,
  enableRealtime: false,
  debug: process.env.NODE_ENV === "development",
};

/**
 * Configuration Strategies
 */

// Strategy 1: Pure API (Recommended for development with existing backend)
export const API_ONLY_CONFIG: DataSourceConfig = {
  source: "api",
  useCaching: false,
  cacheDurationMinutes: 5,
  apiFallback: false,
  enableRealtime: false,
  debug: true,
};

// Strategy 2: Pure Supabase (Recommended for serverless/new projects)
export const SUPABASE_ONLY_CONFIG: DataSourceConfig = {
  source: "supabase",
  useCaching: false,
  cacheDurationMinutes: 5,
  apiFallback: false,
  enableRealtime: true,
  debug: true,
};

// Strategy 3: Hybrid (API primary + Supabase cache)
export const HYBRID_CONFIG: DataSourceConfig = {
  source: "hybrid",
  useCaching: true,
  cacheDurationMinutes: 5,
  apiFallback: true,
  enableRealtime: false,
  debug: true,
};

/**
 * Get configuration based on environment
 */
export function getDataSourceConfig(): DataSourceConfig {
  const env = process.env.NEXT_PUBLIC_DATA_SOURCE_MODE || "api";

  switch (env) {
    case "supabase":
      return SUPABASE_ONLY_CONFIG;
    case "hybrid":
      return HYBRID_CONFIG;
    case "api":
    default:
      return API_ONLY_CONFIG;
  }
}
