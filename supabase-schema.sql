-- ============================================================================
-- TRADING PAIRS TABLE
-- ============================================================================
-- Table untuk menyimpan daftar trading pairs yang di-watch
-- Digunakan oleh Next.js frontend untuk manage pairs

CREATE TABLE IF NOT EXISTS trading_pairs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol TEXT NOT NULL UNIQUE,
    is_active BOOLEAN DEFAULT true,
    added_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    notes TEXT,
    CONSTRAINT symbol_format CHECK (symbol ~ '^[A-Z]+USDT$')
);

-- Index untuk query cepat
CREATE INDEX IF NOT EXISTS idx_trading_pairs_symbol ON trading_pairs(symbol);
CREATE INDEX IF NOT EXISTS idx_trading_pairs_active ON trading_pairs(is_active);

-- Function untuk auto-update updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Trigger untuk auto-update updated_at
DROP TRIGGER IF EXISTS update_trading_pairs_updated_at ON trading_pairs;
CREATE TRIGGER update_trading_pairs_updated_at
    BEFORE UPDATE ON trading_pairs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Insert sample data (optional)
INSERT INTO trading_pairs (symbol, is_active, notes) VALUES
    ('BTCUSDT', true, 'Bitcoin'),
    ('ETHUSDT', true, 'Ethereum'),
    ('BNBUSDT', true, 'Binance Coin')
ON CONFLICT (symbol) DO NOTHING;

-- Grant permissions (adjust based on your Supabase RLS policies)
-- ALTER TABLE trading_pairs ENABLE ROW LEVEL SECURITY;

COMMENT ON TABLE trading_pairs IS 'Daftar trading pairs yang di-watch untuk analisis market';
COMMENT ON COLUMN trading_pairs.symbol IS 'Symbol trading pair (harus berakhiran USDT)';
COMMENT ON COLUMN trading_pairs.is_active IS 'Status aktif/nonaktif pair';
COMMENT ON COLUMN trading_pairs.added_at IS 'Waktu pair ditambahkan';

-- ============================================================================
-- CANDLES TABLE (OHLCV Data)
-- ============================================================================
CREATE TABLE IF NOT EXISTS candles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol TEXT NOT NULL,
    timeframe TEXT NOT NULL,
    open_time BIGINT NOT NULL,
    close_time BIGINT NOT NULL,
    open NUMERIC NOT NULL,
    high NUMERIC NOT NULL,
    low NUMERIC NOT NULL,
    close NUMERIC NOT NULL,
    volume NUMERIC NOT NULL,
    quote_asset_volume NUMERIC,
    number_of_trades INTEGER,
    taker_buy_base_asset_volume NUMERIC,
    taker_buy_quote_asset_volume NUMERIC,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(symbol, timeframe, open_time)
);

CREATE INDEX IF NOT EXISTS idx_candles_symbol_timeframe ON candles(symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_candles_open_time ON candles(open_time DESC);
CREATE INDEX IF NOT EXISTS idx_candles_lookup ON candles(symbol, timeframe, open_time);

COMMENT ON TABLE candles IS 'OHLCV candle data untuk berbagai timeframe';

-- ============================================================================
-- MARKET ANALYSIS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS market_analysis (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    symbol TEXT NOT NULL,
    timeframe TEXT NOT NULL,
    timestamp TIMESTAMPTZ NOT NULL,
    current_price NUMERIC NOT NULL,
    trend NUMERIC,
    regime TEXT,
    adx NUMERIC,
    adx_positive NUMERIC,
    adx_negative NUMERIC,
    rsi NUMERIC,
    macd_value NUMERIC,
    macd_signal NUMERIC,
    macd_histogram NUMERIC,
    bollinger_upper NUMERIC,
    bollinger_middle NUMERIC,
    bollinger_lower NUMERIC,
    sma_20 NUMERIC,
    sma_50 NUMERIC,
    ema_12 NUMERIC,
    ema_26 NUMERIC,
    volume_ma NUMERIC,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(symbol, timeframe, timestamp)
);

CREATE INDEX IF NOT EXISTS idx_analysis_symbol_timeframe ON market_analysis(symbol, timeframe);
CREATE INDEX IF NOT EXISTS idx_analysis_timestamp ON market_analysis(timestamp DESC);

COMMENT ON TABLE market_analysis IS 'Technical analysis indicators untuk market';

-- ============================================================================
-- CONTINUOUS INGESTION JOBS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS continuous_ingestion_jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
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

-- Trigger untuk auto-update updated_at
DROP TRIGGER IF EXISTS update_continuous_ingestion_jobs_updated_at ON continuous_ingestion_jobs;
CREATE TRIGGER update_continuous_ingestion_jobs_updated_at
    BEFORE UPDATE ON continuous_ingestion_jobs
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

COMMENT ON TABLE continuous_ingestion_jobs IS 'Background jobs untuk continuous data ingestion';
