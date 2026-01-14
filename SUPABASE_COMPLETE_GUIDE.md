# Supabase Integration - COMPLETE GUIDE

## 📋 Overview

Aplikasi NextJS ini sudah fully integrated dengan 3 pilihan Supabase connection:

1. **API Only** - Backend API sebagai data source
2. **Supabase Only** - Supabase langsung dari frontend
3. **Hybrid** - Backend + Supabase cache

---

## 🎯 Yang Sudah Dibuat

### 1. Supabase Files

```
lib/
├── supabase.ts          ✅ Client + TypeScript types
├── supabaseHelpers.ts   ✅ Query functions & subscriptions
├── dataSourceConfig.ts  ✅ Configuration for 3 modes
└── dataFetcher.ts       ✅ Unified fetching abstraction
```

### 2. Documentation

```
├── SUPABASE_SETUP.md          ✅ Detailed Supabase setup
├── SUPABASE_INTEGRATION.md    ✅ 3 strategies explained
├── SUPABASE_CONNECTION.md     ✅ Quick connection guide
├── SETUP_CHECKLIST.md         ✅ Complete checklist
└── QUICK_REFERENCE.md         ✅ Quick reference card
```

### 3. Configuration

```
├── .env.local.example         ✅ Updated with all options
├── next.config.js             ✅ Environment variables
└── tsconfig.json              ✅ TypeScript configured
```

---

## 🚀 Quick Start (2 Minutes)

### Step 1: Copy Environment Template

```bash
cp .env.local.example .env.local
```

### Step 2: Choose Mode & Configure

#### Option A: API Only (Simplest)

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=api
NEXT_PUBLIC_API_URL=http://localhost:8000
```

#### Option B: Supabase Only (Best for new projects)

1. Create account: https://supabase.com
2. Create project
3. Get credentials from Settings > API
4. Add to `.env.local`:

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
```

5. Create tables (see SUPABASE_SETUP.md)

#### Option C: Hybrid (Best for production)

Do both A + B, then:

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
# Fill all env vars above
```

### Step 3: Run

```bash
npm run dev
```

Done! ✅

---

## 🔌 How It Works

### Architecture

```
┌─────────────────┐
│   Frontend UI   │
│   Components    │
└────────┬────────┘
         │
┌────────▼─────────────────────┐
│  Unified Data Fetcher         │ ← Routes based on mode
│  (lib/dataFetcher.ts)         │
└────────┬────────────────────┬─┘
         │                    │
    ┌────▼────┐        ┌─────▼──────┐
    │   API   │        │ Supabase   │
    │ Client  │        │ Client     │
    └─────────┘        └────────────┘
         │                    │
    ┌────▼────┐        ┌─────▼──────┐
    │  Python │        │ Postgres   │
    │ Backend │        │ Database   │
    └─────────┘        └────────────┘
```

### Data Flow (Mode: Hybrid)

```
Component (CandlesPage.tsx)
         ↓
fetchCandles() [from dataFetcher.ts]
         ↓
    Try Supabase cache?
    ├─ YES → Return cached data (fast ⚡)
    └─ NO → Try API
         ↓
    API available?
    ├─ YES → Return data + sync to Supabase
    └─ NO → Error
```

---

## 📊 Files Created for Supabase

### 1. `lib/supabase.ts`

Initialize Supabase client with TypeScript types for all tables.

```typescript
import { createClient } from '@supabase/supabase-js'

export const supabase = createClient(url, key)

export interface Candle { ... }
export interface MarketAnalysis { ... }
// etc
```

### 2. `lib/supabaseHelpers.ts`

Query functions untuk database operations:

```typescript
// Queries
getSupabaseCandles(symbol, timeframe, limit);
getLatestAnalysis(symbol, timeframe);
insertCandles(candles);

// Real-time
subscribeToCandles(symbol, timeframe, callback);
subscribeToAnalysis(symbol, timeframe, callback);

// Sync
syncCandlesFromAPI(symbol, timeframe, apiData);
getCandlesWithFallback(symbol, timeframe, limit, apiFunction);
```

### 3. `lib/dataSourceConfig.ts`

Configuration untuk 3 modes:

```typescript
API_ONLY_CONFIG;
SUPABASE_ONLY_CONFIG;
HYBRID_CONFIG;

getDataSourceConfig(); // Auto-detect dari env
```

### 4. `lib/dataFetcher.ts`

Unified fetcher yang abstract API vs Supabase:

```typescript
// Components use this
fetchCandles(symbol, timeframe, limit);
fetchMarketAnalysis(symbol, timeframe);

// Auto-routes berdasarkan config
```

### 5. Updated `.env.local.example`

Semua environment variables dengan penjelasan lengkap.

---

## 💻 Usage in Components

### Option 1: Simple (Recommended)

Use unified fetcher yang auto-detect mode:

```typescript
import { fetchCandles } from "@/lib/dataFetcher";

const candles = await fetchCandles("BEATUSDT", "1m", 100);
```

### Option 2: Direct API

Always use API:

```typescript
import { getCandles } from "@/lib/api";

const candles = await getCandles("BEATUSDT", "1m", 100);
```

### Option 3: Direct Supabase

Always use Supabase:

```typescript
import { getSupabaseCandles } from "@/lib/supabaseHelpers";

const candles = await getSupabaseCandles("BEATUSDT", "1m", 100);
```

### Option 4: Real-time Subscriptions

Subscribe to live updates:

```typescript
import { subscribeToCandles } from "@/lib/supabaseHelpers";

const channel = subscribeToCandles("BEATUSDT", "1m", (newCandle) => {
  console.log("New candle received:", newCandle);
  // Update UI
});

// Cleanup
channel.unsubscribe();
```

---

## 🗄️ Supabase Tables

Sudah ada schema untuk 4 tables:

### 1. `candles`

Candlestick data untuk setiap symbol & timeframe

```sql
- symbol, timeframe, open_time, close_time
- open, high, low, close, volume
- number_of_trades, etc
```

### 2. `market_analysis`

Technical indicators & analysis results

```sql
- symbol, timeframe, timestamp
- current_price, trend, regime, adx
- rsi, macd, bollinger bands
- moving averages, market structure
```

### 3. `order_book`

Order book snapshots

```sql
- symbol, timestamp
- bid/ask prices & volumes (5 levels)
- imbalance_ratio, spread
```

### 4. `open_interest`

Open interest data

```sql
- symbol, timestamp
- open_interest, open_interest_value
```

---

## 🔐 Security

### RLS Policies

Untuk development, enable anonymous read:

```sql
CREATE POLICY "Allow anonymous read" ON candles
  FOR SELECT USING (true);
```

Untuk production:

- Implement proper authentication
- Use role-based policies
- Restrict writes to backend only
- Enable row-level security for all tables

### Environment Variables

- ✅ Gitignore: `.env.local` (never commit)
- ✅ Production: Set via hosting platform (Vercel, etc)
- ✅ Keys: Use `NEXT_PUBLIC_` ONLY for public data
- ✅ Never: Put service_role_key in frontend

---

## 🎯 3 Strategies Compared

| Aspect          | API Only | Supabase Only | Hybrid         |
| --------------- | -------- | ------------- | -------------- |
| Setup Time      | 2 min    | 30 min        | 1 hour         |
| Real-time       | ❌       | ✅            | ✅             |
| Uptime          | Variable | 99.99%        | 99.99%         |
| Cost            | Server   | $5-50/mo      | Server + $5-50 |
| Scalability     | Limited  | ∞             | ∞              |
| Offline Support | ❌       | ✅            | ✅             |
| Best For        | Dev      | New Project   | Production     |

### Choose API If:

- Already have working backend
- Prefer backend-driven architecture
- Don't need real-time
- Want to keep existing infra

### Choose Supabase If:

- Starting new project
- Want real-time updates
- Don't want to maintain servers
- Like serverless architecture

### Choose Hybrid If:

- Have backend + need real-time
- Want best performance (caching)
- Need high reliability (fallback)
- Production deployment

---

## 📈 Performance Tips

1. **Caching**: Hybrid mode caches in Supabase
2. **Indexing**: Already added for common queries
3. **Pagination**: Limit results, don't fetch all
4. **Real-time**: Use subscriptions instead of polling
5. **Compression**: API responses compressed by default

---

## 🚢 Deployment

### Vercel (Recommended)

```bash
vercel deploy
```

Add environment variables in Vercel dashboard:

- `NEXT_PUBLIC_DATA_SOURCE_MODE`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `NEXT_PUBLIC_API_URL` (if using API)

### Self-hosted (Docker)

```dockerfile
FROM node:18-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production
COPY .next ./
CMD ["npm", "start"]
```

---

## 🔄 Real-time Sync (Hybrid Mode)

Backend perlu sync data ke Supabase. Options:

### Option 1: Python Sync Function

```python
# In api/main.py
from supabase import create_client

supabase = create_client(url, key)

async def sync_candles_to_supabase(candles):
    supabase.from('candles').insert(candles)
```

### Option 2: Supabase Cron Job

Use Supabase Dashboard > Extensions > pg_cron

### Option 3: Edge Function

Use Supabase Edge Functions untuk periodic sync

---

## 🐛 Debugging

Enable debug mode:

```env
DEBUG_MODE=true
```

Check console for:

- `[DataFetcher]` logs
- `[HealthCheck]` status
- `[API Request]` details

### Health Check

```typescript
import { checkDataSourceHealth } from "@/lib/dataFetcher";

const health = await checkDataSourceHealth();
// { api: true, supabase: false, timestamp: ... }
```

---

## 📚 Related Documentation

- **SUPABASE_SETUP.md** - Detailed Supabase account setup
- **SUPABASE_INTEGRATION.md** - Deep dive into 3 strategies
- **SETUP_CHECKLIST.md** - Step-by-step checklist
- **QUICK_REFERENCE.md** - Quick reference card

---

## ✅ Ready to Go!

Everything is setup and ready. Just:

1. Edit `.env.local`
2. Run `npm run dev`
3. Pick your mode
4. Start using!

Questions? Check the docs or QUICK_REFERENCE.md!

**Happy coding! 🚀**
