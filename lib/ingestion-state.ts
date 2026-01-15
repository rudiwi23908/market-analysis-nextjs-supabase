/**
 * Global ingestion state management
 * Tracks the status of continuous ingestion across requests
 */

export interface IngestionProgress {
  symbol: string;
  status: "pending" | "running" | "completed" | "error";
  message: string;
  candles_count: number;
  timeframes_progress: Record<string, { status: string; count: number; last_fetch?: string }>;
}

export interface IngestionState {
  status: "idle" | "running" | "completed";
  message: string;
  symbols: string[];
  timeframes: string[];
  started_at: string;
  active_jobs: number;
  completed: number;
  errors: number;
  total_candles: number;
  elapsed_seconds: number;
  progress: Record<string, IngestionProgress>;
  last_updated: string;
}

// Global state (in-memory)
let currentState: IngestionState | null = null;

export const ingestionState = {
  initialize(symbols: string[], timeframes: string[]) {
    const now = new Date();
    currentState = {
      status: "running",
      message: `Ingesting ${symbols.length} pair(s)...`,
      symbols,
      timeframes,
      started_at: now.toISOString(),
      active_jobs: symbols.length,
      completed: 0,
      errors: 0,
      total_candles: 0,
      elapsed_seconds: 0,
      progress: {},
      last_updated: now.toISOString(),
    };

    // Initialize progress for each symbol
    symbols.forEach((symbol) => {
      currentState!.progress[symbol] = {
        symbol,
        status: "pending",
        message: "Waiting...",
        candles_count: 0,
        timeframes_progress: {},
      };
    });

    return currentState;
  },

  updateSymbolProgress(
    symbol: string,
    status: "pending" | "running" | "completed" | "error",
    message: string,
    candles_count: number,
    timeframes_progress?: Record<string, { status: string; count: number; last_fetch?: string }>
  ) {
    if (!currentState) return null;

    const now = new Date();
    const elapsed = Math.floor(
      (now.getTime() - new Date(currentState.started_at).getTime()) / 1000
    );

    currentState.progress[symbol] = {
      symbol,
      status,
      message,
      candles_count,
      timeframes_progress: timeframes_progress || {},
    };

    // Update overall state
    const completedCount = Object.values(currentState.progress).filter(
      (p) => p.status === "completed"
    ).length;
    const errorCount = Object.values(currentState.progress).filter(
      (p) => p.status === "error"
    ).length;
    const activeCount = Object.values(currentState.progress).filter(
      (p) => p.status === "running" || p.status === "pending"
    ).length;

    currentState.completed = completedCount;
    currentState.errors = errorCount;
    currentState.active_jobs = activeCount;
    currentState.total_candles = Object.values(currentState.progress).reduce(
      (sum, p) => sum + p.candles_count,
      0
    );
    currentState.elapsed_seconds = elapsed;
    currentState.last_updated = now.toISOString();

    // Update overall status
    if (completedCount === currentState.symbols.length) {
      currentState.status = "completed";
      currentState.message = `✅ Ingestion completed for ${currentState.symbols.length} pair(s)`;
    } else if (activeCount > 0) {
      currentState.status = "running";
    }

    return currentState;
  },

  updateTotalCandles(total: number) {
    if (currentState) {
      currentState.total_candles = total;
      currentState.last_updated = new Date().toISOString();
    }
    return currentState;
  },

  getState(): IngestionState | null {
    if (!currentState) return null;

    // Update elapsed time on every get
    const now = new Date();
    const elapsed = Math.floor(
      (now.getTime() - new Date(currentState.started_at).getTime()) / 1000
    );
    currentState.elapsed_seconds = elapsed;
    currentState.last_updated = now.toISOString();

    return currentState;
  },

  reset() {
    currentState = null;
  },

  isRunning(): boolean {
    return currentState?.status === "running" || false;
  },
};
