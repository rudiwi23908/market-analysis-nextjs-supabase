/**
 * Shared storage for background worker intervals
 * Used by continuous ingestion start/stop routes
 */
export const workerIntervals = new Map<string, NodeJS.Timeout>();
