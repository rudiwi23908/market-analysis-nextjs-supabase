# Supabase + NextJS Setup Checklist

## Pre-Setup

- [ ] Node.js 18+ installed
- [ ] npm or yarn available
- [ ] Terminal/Command prompt ready
- [ ] Text editor or IDE ready

## 1. Project Setup

- [ ] Navigate to project directory:

  ```bash
  cd market-analysis-nextjs-supabase
  ```

- [ ] Dependencies installed:

  ```bash
  npm install
  ```

- [ ] Check `.env.local` file created (from `.env.local.example`)

## 2. Choose Data Source Strategy

Choose ONE of these:

### Option A: API Only (Recommended for beginners)

- [ ] Backend Python API sudah running di `http://localhost:8000`
- [ ] Set `NEXT_PUBLIC_DATA_SOURCE_MODE=api` di `.env.local`
- [ ] Set `NEXT_PUBLIC_API_URL=http://localhost:8000` di `.env.local`

### Option B: Supabase Only (Recommended for new projects)

- [ ] Supabase account created at https://supabase.com
- [ ] Supabase project created
- [ ] Set `NEXT_PUBLIC_DATA_SOURCE_MODE=supabase` di `.env.local`
- [ ] Supabase credentials copied:
  - [ ] `NEXT_PUBLIC_SUPABASE_URL`
  - [ ] `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- [ ] SQL tables created (see Step 3 dibawah)

### Option C: Hybrid (Recommended for production)

- [ ] Backend Python API ready
- [ ] Supabase project created
- [ ] Set `NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid` di `.env.local`
- [ ] Semua env vars di atas dikonfigurasi
- [ ] Backend sync logic implemented

## 3. Supabase Setup (jika memilih B atau C)

- [ ] Login ke Supabase Dashboard: https://supabase.com/dashboard

- [ ] Buka SQL Editor dari project

- [ ] Run migration untuk create tables:

```sql
-- Create Candles Table
CREATE TABLE IF NOT EXISTS candles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  timeframe VARCHAR(10) NOT NULL,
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
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(symbol, timeframe, open_time)
);

-- Create Market Analysis Table
CREATE TABLE IF NOT EXISTS market_analysis (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  timeframe VARCHAR(10) NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  current_price NUMERIC,
  trend INTEGER,
  regime VARCHAR(50),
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
  sma_200 NUMERIC,
  swing_high NUMERIC,
  swing_low NUMERIC,
  highest_high NUMERIC,
  lowest_low NUMERIC,
  structure_points INTEGER,
  market_phase VARCHAR(50),
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(symbol, timeframe, timestamp)
);

-- Create Order Book Table
CREATE TABLE IF NOT EXISTS order_book (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  bid_price_1 NUMERIC,
  bid_volume_1 NUMERIC,
  ask_price_1 NUMERIC,
  ask_volume_1 NUMERIC,
  bid_price_2 NUMERIC,
  bid_volume_2 NUMERIC,
  ask_price_2 NUMERIC,
  ask_volume_2 NUMERIC,
  bid_price_3 NUMERIC,
  bid_volume_3 NUMERIC,
  ask_price_3 NUMERIC,
  ask_volume_3 NUMERIC,
  bid_price_4 NUMERIC,
  bid_volume_4 NUMERIC,
  ask_price_4 NUMERIC,
  ask_volume_4 NUMERIC,
  bid_price_5 NUMERIC,
  bid_volume_5 NUMERIC,
  ask_price_5 NUMERIC,
  ask_volume_5 NUMERIC,
  total_bid_volume NUMERIC,
  total_ask_volume NUMERIC,
  imbalance_ratio NUMERIC,
  spread NUMERIC,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Create Open Interest Table
CREATE TABLE IF NOT EXISTS open_interest (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  open_interest NUMERIC,
  open_interest_value NUMERIC,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(symbol, timestamp)
);

-- Create Indexes for Performance
CREATE INDEX idx_candles_symbol_timeframe ON candles(symbol, timeframe);
CREATE INDEX idx_candles_open_time ON candles(open_time DESC);
CREATE INDEX idx_analysis_symbol_timeframe ON market_analysis(symbol, timeframe);
CREATE INDEX idx_orderbook_symbol_timestamp ON order_book(symbol, timestamp DESC);
CREATE INDEX idx_oi_symbol_timestamp ON open_interest(symbol, timestamp DESC);
```

- [ ] Tables successfully created
- [ ] Verify tables in Tables view (left sidebar)

## 4. Configure Row Level Security (RLS)

Di Supabase Dashboard:

- [ ] Go ke **Authentication > Policies**

- [ ] Untuk EACH table, create policy untuk anonymous read:

```sql
CREATE POLICY "Allow anonymous read" ON candles
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON market_analysis
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON order_book
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON open_interest
  FOR SELECT USING (true);
```

Atau disable RLS untuk development:

- [ ] Go ke each table
- [ ] Under **Authentication** tab
- [ ] Toggle **RLS** OFF (not recommended untuk production!)

## 5. Test Connection

- [ ] Create file `test-connection.js` di root:

```javascript
// test-connection.js
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

console.log("Testing Supabase connection...");
console.log("URL:", supabaseUrl);
console.log("Key:", supabaseKey ? "OK" : "MISSING");

// Test API
const apiUrl = process.env.NEXT_PUBLIC_API_URL;
fetch(apiUrl)
  .then((r) => console.log("API: OK"))
  .catch((e) => console.log("API: FAILED -", e.message));
```

- [ ] Run test: `node test-connection.js`
- [ ] Verify both URLs accessible

## 6. Run Development Server

- [ ] Start server:

  ```bash
  npm run dev
  ```

- [ ] Open browser: `http://localhost:3000`

- [ ] Check all pages load:
  - [ ] Candles Data page
  - [ ] Market Analysis page
  - [ ] Market Data page

## 7. Load Sample Data (jika needed)

Jika menggunakan Supabase, perlu populate data terlebih dahulu:

### Option A: Dari Python Backend

```bash
# Di backend folder, jalankan sync script
python sync_to_supabase.py
```

### Option B: Manual Insert di Supabase

- [ ] Go ke SQL Editor
- [ ] Run INSERT query dengan sample data
- [ ] Verify data appears di Tables view

## 8. Troubleshooting

### Dev server won't start

```bash
# Clear cache
rm -rf .next node_modules package-lock.json

# Reinstall
npm install

# Try again
npm run dev
```

### Supabase connection failed

- [ ] Check credentials di `.env.local`
- [ ] Verify Supabase project active
- [ ] Check internet connection
- [ ] Try in Incognito window

### Data not showing

- [ ] Check data exists di Supabase Tables
- [ ] Verify API returning data (open `http://localhost:8000/api/candles/BEATUSDT`)
- [ ] Check browser console untuk errors
- [ ] Try different symbol/timeframe

### RLS blocking access

- [ ] Check RLS policies created properly
- [ ] Try disabling RLS untuk debug
- [ ] Check policy conditions

## 9. Production Deployment

Jika deploy ke Vercel:

- [ ] Add environment variables di Vercel project settings
- [ ] Verify `.env.local` not committed
- [ ] Run: `vercel deploy`

Environment variables untuk production:

- `NEXT_PUBLIC_DATA_SOURCE_MODE`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_URL` (jika mode api/hybrid)

## 10. Next Steps

- [ ] Implement real-time subscriptions (optional)
- [ ] Add data refresh timer
- [ ] Implement error boundaries
- [ ] Add loading states
- [ ] Setup monitoring/logging
- [ ] Configure backups
- [ ] Document API endpoints
- [ ] Add authentication (optional)

## Resources

- [SUPABASE_SETUP.md](./SUPABASE_SETUP.md) - Detailed Supabase setup
- [SUPABASE_INTEGRATION.md](./SUPABASE_INTEGRATION.md) - Integration strategies
- [README.md](./README.md) - Project overview
- [QUICKSTART.md](./QUICKSTART.md) - Quick start guide

## Need Help?

Check docs folder atau refer ke:

- Supabase Docs: https://supabase.com/docs
- NextJS Docs: https://nextjs.org/docs
- Project GitHub Issues (jika applicable)
