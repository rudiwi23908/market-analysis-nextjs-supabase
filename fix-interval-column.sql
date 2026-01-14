-- FIX: Add missing columns to existing candles table
-- Run this in Supabase Dashboard → SQL Editor
-- NOTE: Database uses 'timeframe' column (not 'interval')

-- 1. Check current columns
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'candles' 
ORDER BY ordinal_position;

-- 2. Add missing columns one by one (safe - won't error if exists)
DO $$ 
BEGIN
    -- Add timeframe column if missing (renamed from interval)
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='timeframe') THEN
        ALTER TABLE candles ADD COLUMN timeframe TEXT NOT NULL DEFAULT '1m';
    END IF;
    
    -- Add quote_volume column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='quote_volume') THEN
        ALTER TABLE candles ADD COLUMN quote_volume NUMERIC NOT NULL DEFAULT 0;
    END IF;
    
    -- Add trades column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='trades') THEN
        ALTER TABLE candles ADD COLUMN trades INTEGER NOT NULL DEFAULT 0;
    END IF;
    
    -- Add taker_buy_base column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='taker_buy_base') THEN
        ALTER TABLE candles ADD COLUMN taker_buy_base NUMERIC NOT NULL DEFAULT 0;
    END IF;
    
    -- Add taker_buy_quote column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='taker_buy_quote') THEN
        ALTER TABLE candles ADD COLUMN taker_buy_quote NUMERIC NOT NULL DEFAULT 0;
    END IF;
    
    -- Add close_time column if missing
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns 
                   WHERE table_name='candles' AND column_name='close_time') THEN
        ALTER TABLE candles ADD COLUMN close_time BIGINT NOT NULL DEFAULT 0;
    END IF;
END $$;

-- 3. Remove duplicates BEFORE adding UNIQUE constraint
-- Keep only the latest record for each (symbol, timeframe, open_time)
DELETE FROM candles a USING (
    SELECT MIN(ctid) as ctid, symbol, timeframe, open_time
    FROM candles 
    GROUP BY symbol, timeframe, open_time 
    HAVING COUNT(*) > 1
) b
WHERE a.symbol = b.symbol 
  AND a.timeframe = b.timeframe 
  AND a.open_time = b.open_time 
  AND a.ctid <> b.ctid;

-- Check how many duplicates were removed
SELECT 'Duplicates removed' as status;

-- 4. Add UNIQUE constraint for upsert (CRITICAL!)
-- Drop existing constraint if any (might have wrong name)
DO $$ 
BEGIN
    -- Try to drop old constraint if exists
    ALTER TABLE candles DROP CONSTRAINT IF EXISTS candles_symbol_timeframe_open_time_key;
    ALTER TABLE candles DROP CONSTRAINT IF EXISTS candles_symbol_interval_open_time_key;
    ALTER TABLE candles DROP CONSTRAINT IF EXISTS candles_pkey;
END $$;

-- Create new UNIQUE constraint for upsert
ALTER TABLE candles 
ADD CONSTRAINT candles_symbol_timeframe_open_time_key 
UNIQUE (symbol, timeframe, open_time);

-- 5. Create missing indexes
CREATE INDEX IF NOT EXISTS idx_candles_symbol ON candles(symbol);
CREATE INDEX IF NOT EXISTS idx_candles_timeframe ON candles(timeframe);
CREATE INDEX IF NOT EXISTS idx_candles_open_time ON candles(open_time);
CREATE INDEX IF NOT EXISTS idx_candles_symbol_timeframe ON candles(symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_candles_symbol_timeframe_time ON candles(symbol, timeframe, open_time DESC);

-- 6. Ensure RLS is enabled
ALTER TABLE candles ENABLE ROW LEVEL SECURITY;

-- 7. Create or replace policy
DROP POLICY IF EXISTS "Allow all operations on candles" ON candles;
CREATE POLICY "Allow all operations on candles"
ON candles
FOR ALL
TO anon, authenticated
USING (true)
WITH CHECK (true);

-- 8. Reload schema cache (IMPORTANT!)
NOTIFY pgrst, 'reload schema';

-- 9. Verify all columns now exist
SELECT 
    column_name, 
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns 
WHERE table_name = 'candles' 
ORDER BY ordinal_position;

-- 10. Verify UNIQUE constraint exists
SELECT
    conname as constraint_name,
    contype as constraint_type,
    pg_get_constraintdef(oid) as definition
FROM pg_constraint
WHERE conrelid = 'candles'::regclass;

-- 11. Check sample data (now with all columns)
SELECT 
    symbol, 
    timeframe, 
    open_time, 
    close, 
    volume,
    quote_volume,
    trades
FROM candles 
ORDER BY open_time DESC
LIMIT 5;
