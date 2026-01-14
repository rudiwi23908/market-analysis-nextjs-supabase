# Supabase Setup Guide

## 1. Create Supabase Account & Project

### Step 1: Go to Supabase

- Visit: https://supabase.com
- Sign up or log in
- Create a new project

### Step 2: Get Your Credentials

Once project is created, go to **Settings > API**:

- Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
- Copy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Setup Environment Variables

Create `.env.local` file in project root:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
NEXT_PUBLIC_API_URL=http://localhost:8000
```

## 3. Create Tables in Supabase

Go to **SQL Editor** in Supabase dashboard and run these queries:

### Create Candles Table

```sql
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

CREATE INDEX idx_candles_symbol_timeframe ON candles(symbol, timeframe);
CREATE INDEX idx_candles_open_time ON candles(open_time DESC);
```

### Create Market Analysis Table

```sql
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

CREATE INDEX idx_analysis_symbol_timeframe ON market_analysis(symbol, timeframe);
```

### Create Order Book Table

```sql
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

CREATE INDEX idx_orderbook_symbol_timestamp ON order_book(symbol, timestamp DESC);
```

### Create Open Interest Table

```sql
CREATE TABLE IF NOT EXISTS open_interest (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  symbol VARCHAR(20) NOT NULL,
  timestamp TIMESTAMP DEFAULT NOW(),
  open_interest NUMERIC,
  open_interest_value NUMERIC,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(symbol, timestamp)
);

CREATE INDEX idx_oi_symbol_timestamp ON open_interest(symbol, timestamp DESC);
```

## 4. Configure Row Level Security (RLS)

For development, you can disable RLS or allow anonymous reads:

Go to **Authentication > Policies** and create:

```sql
-- Allow anonymous read access
CREATE POLICY "Allow anonymous read" ON candles
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON market_analysis
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON order_book
  FOR SELECT USING (true);

CREATE POLICY "Allow anonymous read" ON open_interest
  FOR SELECT USING (true);
```

Or disable RLS entirely for tables (not recommended for production):

- Go to each table in Supabase Dashboard
- Click "Authentication" tab
- Toggle "Enable RLS" off

## 5. Test Connection

Run this in your app to test:

```typescript
import { supabase } from "@/lib/supabase";

const testConnection = async () => {
  const { data, error } = await supabase.from("candles").select("*").limit(1);

  if (error) {
    console.error("Connection failed:", error);
  } else {
    console.log("Connected successfully:", data);
  }
};

testConnection();
```

## 6. Integration Options

### Option 1: Use Backend API (Recommended)

- Backend Python API handles Supabase queries
- Frontend calls REST API endpoints
- Better security and data validation
- Current setup uses this approach

### Option 2: Direct Frontend Connection

- Frontend directly queries Supabase
- Simpler for small apps
- Less secure, exposes database structure

### Option 3: Hybrid Approach

- Use backend for writes and complex queries
- Frontend reads cached data from Supabase
- Real-time subscriptions for live updates

## 7. Enable Real-time (Optional)

To get real-time updates:

1. Go to **Replication** tab in Supabase Dashboard
2. Enable replication for tables you want to watch
3. Use Supabase realtime subscriptions:

```typescript
supabase
  .from("candles")
  .on("*", (payload) => {
    console.log("Change received!", payload);
  })
  .subscribe();
```

## 8. Common Issues

### "Missing Supabase URL or key"

- Check `.env.local` file exists
- Verify keys are not empty
- Restart dev server: `npm run dev`

### "Anonymous access denied"

- Enable RLS policies or disable RLS for development
- Check table permissions in Supabase Dashboard

### Connection timeout

- Check internet connection
- Verify Supabase project is active
- Check if Supabase region is appropriate for your location

## 9. Production Deployment

For Vercel/production:

1. Go to Vercel project settings
2. Add environment variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
3. Deploy: `vercel deploy`

## Useful Resources

- [Supabase Docs](https://supabase.com/docs)
- [Supabase JS Client](https://supabase.com/docs/reference/javascript/introduction)
- [Supabase SQL Examples](https://supabase.com/docs/guides/database/sql-debugging)
