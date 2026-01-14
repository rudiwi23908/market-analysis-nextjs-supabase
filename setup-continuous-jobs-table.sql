-- Quick setup for missing continuous_ingestion_jobs table
-- Run this in Supabase Dashboard → SQL Editor

CREATE TABLE IF NOT EXISTS continuous_ingestion_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    symbol TEXT NOT NULL,
    timeframes TEXT[] NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    started_at TIMESTAMPTZ DEFAULT NOW(),
    stopped_at TIMESTAMPTZ,
    last_fetch_at TIMESTAMPTZ,
    candles_fetched INTEGER DEFAULT 0,
    last_error TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_symbol ON continuous_ingestion_jobs(symbol);
CREATE INDEX IF NOT EXISTS idx_ingestion_jobs_status ON continuous_ingestion_jobs(status);

-- Enable RLS (Row Level Security)
ALTER TABLE continuous_ingestion_jobs ENABLE ROW LEVEL SECURITY;

-- Create policy to allow all operations (adjust as needed for production)
CREATE POLICY "Allow all operations on continuous_ingestion_jobs"
ON continuous_ingestion_jobs
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- Verify table was created
SELECT COUNT(*) as table_check FROM information_schema.tables 
WHERE table_schema = 'public' AND table_name = 'continuous_ingestion_jobs';
