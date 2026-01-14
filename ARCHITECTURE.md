# Architecture Diagrams

## 🏗️ System Architecture - 3 Modes

### Mode 1: API Only

```
┌─────────────────────────────────┐
│   NextJS Frontend               │
│  (CandlesPage, Analysis, etc)   │
└──────────────────┬──────────────┘
                   │
                   │ fetch()
                   │
┌──────────────────▼──────────────┐
│  Python Backend API             │
│  (api/main.py)                  │
│  - Handles validation           │
│  - Business logic               │
│  - Database access              │
└──────────────────┬──────────────┘
                   │
                   │ SQL
                   │
┌──────────────────▼──────────────┐
│  SQLite/Postgres DB             │
│  (market.db, trading.db)        │
└─────────────────────────────────┘
```

### Mode 2: Supabase Only

```
┌─────────────────────────────────┐
│   NextJS Frontend               │
│  (CandlesPage, Analysis, etc)   │
└──────────────────┬──────────────┘
                   │
                   │ supabase-js
                   │ (direct SQL)
┌──────────────────▼──────────────┐
│  Supabase REST API              │
│  - Authentication               │
│  - RLS Policies                 │
│  - Real-time subscriptions      │
└──────────────────┬──────────────┘
                   │
                   │ Postgrest
                   │
┌──────────────────▼──────────────┐
│  Supabase Postgres Database     │
│  - candles                      │
│  - market_analysis              │
│  - order_book                   │
│  - open_interest                │
└─────────────────────────────────┘
```

### Mode 3: Hybrid (Recommended)

```
┌─────────────────────────────────────┐
│   NextJS Frontend                   │
│  (CandlesPage, Analysis, etc)       │
└──────────────────┬──────────────────┘
                   │
                   │ dataFetcher.ts
                   │ (smart routing)
        ┌──────────┴──────────┐
        │                     │
        │ try Supabase        │ no data
        │ (cache)             │ fallback
        │                     │
   ┌────▼────┐           ┌───▼────┐
   │Supabase │           │API     │
   │(fast!)  │           │(fresh!)│
   └────┬────┘           └───┬────┘
        │                    │
        └────────┬───────────┘
                 │
        ┌────────▼────────┐
        │ Return to App   │
        │ (either source) │
        └─────────────────┘
```

---

## 🔄 Data Flow - Hybrid Mode

### Happy Path (Supabase has cache)

```
User clicks "Analyze"
    ↓
fetchMarketAnalysis('BEATUSDT')
    ↓
Check Supabase ← Cache exists!
    ↓
Return cached data (50ms) ⚡
    ↓
Display on UI
```

### Fallback Path (Supabase miss)

```
User clicks "Analyze"
    ↓
fetchMarketAnalysis('BEATUSDT')
    ↓
Check Supabase ← No cache
    ↓
Query Python API
    ↓
Get fresh data (200ms)
    ↓
Sync to Supabase for next time
    ↓
Return to UI
```

---

## 📁 Project Structure Tree

```
market-analysis-nextjs-supabase/
│
├── 📄 Configuration Files
│   ├── .env.local.example      ← Copy this to .env.local
│   ├── .gitignore
│   ├── .eslintrc.json
│   ├── tsconfig.json
│   ├── next.config.js
│   ├── package.json
│   └── README.md
│
├── 📂 app/ (NextJS App Router)
│   ├── layout.tsx              ← Root HTML
│   ├── page.tsx                ← Main app (page switching)
│   ├── globals.css             ← Global styles
│   └── page.css                ← Layout styles
│
├── 📂 components/ (React Components)
│   ├── Sidebar.tsx             ← Navigation
│   ├── Sidebar.module.css
│   ├── CandlesPage.tsx         ← Candles view
│   ├── Candles.module.css
│   ├── MarketAnalysisPage.tsx  ← Technical analysis
│   ├── MarketAnalysis.module.css
│   ├── MarketDataPage.tsx      ← Order book & OI
│   └── MarketData.module.css
│
├── 📂 lib/ (Utilities & Helpers)
│   ├── supabase.ts             ← Supabase client setup
│   ├── supabaseHelpers.ts      ← Database queries
│   ├── dataSourceConfig.ts     ← Mode configurations
│   ├── dataFetcher.ts          ← Unified fetcher
│   ├── api.ts                  ← Backend API client
│   └── utils.ts                ← Formatting & helpers
│
└── 📂 docs/ (Documentation)
    ├── START_HERE.md           ← 👈 Read this first!
    ├── QUICK_REFERENCE.md      ← Quick lookup
    ├── SUPABASE_CONNECTION.md  ← Connection guide
    ├── SUPABASE_SETUP.md       ← Detailed setup
    ├── SUPABASE_INTEGRATION.md ← 3 strategies
    ├── SUPABASE_COMPLETE_GUIDE.md
    ├── SETUP_CHECKLIST.md      ← Step-by-step
    ├── DOCUMENTATION_INDEX.md  ← Where to find what
    ├── QUICKSTART.md           ← Quick start
    └── README.md               ← Project overview
```

---

## 🔌 Component Data Flow

```
App (page.tsx)
├── State: currentPage
├── Render: Sidebar + Main Content
│
├── Sidebar
│   └── Buttons to switch page
│
└── Main Content (dynamic)
    ├── CandlesPage
    │   ├── Load: fetchCandles()
    │   ├── Display: Table with OHLCV
    │   └── Controls: Symbol, timeframe, limit
    │
    ├── MarketAnalysisPage
    │   ├── Load: fetchMarketAnalysis()
    │   ├── Display: Multiple cards (RSI, MACD, etc)
    │   └── Controls: Symbol, timeframe
    │
    └── MarketDataPage
        ├── Load: getOrderBook() + getOpenInterest()
        ├── Display: Order book + OI stats
        └── Controls: Auto-load, manual refresh
```

---

## 🔐 Security Architecture

```
┌────────────────────────────────────────┐
│  User Browser (Public Data Only)       │
│  - NEXT_PUBLIC_SUPABASE_ANON_KEY       │
│  - Can only read (RLS policies)        │
└──────────┬─────────────────────────────┘
           │
           │ Limited by RLS
           │
┌──────────▼─────────────────────────────┐
│  Supabase Database                     │
│  - Row Level Security enabled          │
│  - Public read-only policies           │
│  - Service role for backend writes     │
└────────────────────────────────────────┘

Backend Server (Private)
├── SUPABASE_SERVICE_ROLE_KEY (server-side)
├── Can read & write all data
└── Handles admin operations
```

---

## 📊 Database Schema

```
candles
├── id (UUID, PK)
├── symbol (VARCHAR)
├── timeframe (VARCHAR)
├── open_time (BIGINT)
├── close_time (BIGINT)
├── open, high, low, close (NUMERIC)
├── volume (NUMERIC)
├── number_of_trades (INTEGER)
├── created_at (TIMESTAMP)
└── INDEX: (symbol, timeframe), (open_time)

market_analysis
├── id (UUID, PK)
├── symbol (VARCHAR)
├── timeframe (VARCHAR)
├── timestamp (TIMESTAMP)
├── current_price (NUMERIC)
├── trend, regime (INTEGER/VARCHAR)
├── adx, rsi, macd_* (NUMERIC)
├── bollinger_*, sma_* (NUMERIC)
├── swing_high, swing_low (NUMERIC)
├── structure_points (INTEGER)
├── created_at (TIMESTAMP)
└── INDEX: (symbol, timeframe)

order_book
├── id (UUID, PK)
├── symbol (VARCHAR)
├── timestamp (TIMESTAMP)
├── bid_price_1..5, bid_volume_1..5
├── ask_price_1..5, ask_volume_1..5
├── total_bid_volume, total_ask_volume
├── imbalance_ratio, spread
├── created_at (TIMESTAMP)
└── INDEX: (symbol, timestamp DESC)

open_interest
├── id (UUID, PK)
├── symbol (VARCHAR)
├── timestamp (TIMESTAMP)
├── open_interest (NUMERIC)
├── open_interest_value (NUMERIC)
├── created_at (TIMESTAMP)
└── INDEX: (symbol, timestamp DESC)
```

---

## 🌐 Network Topology

```
          User's Browser
          ┌─────────────┐
          │  localhost  │
          │  :3000      │
          └──────┬──────┘
                 │
        ┌────────┴────────┐
        │                 │
   ┌────▼────┐     ┌─────▼──────┐
   │ Vercel  │     │ localhost  │
   │ (Prod)  │     │ (Dev)      │
   └────┬────┘     └─────┬──────┘
        │                 │
   ┌────▼──────────────┐  │
   │  NextJS App       │  │
   │  (pages, API)     │  │
   └────┬──────────────┘  │
        │                 │
   ┌────┴─────────────┬───┴──────────────┐
   │                  │                  │
┌──▼───┐      ┌──────▼────┐     ┌──────▼──────┐
│ Prod │      │ Supabase  │     │ Backend API │
│ Db   │      │ (Postgres)│     │ (Python)    │
└──────┘      └───────────┘     └─────────────┘
```

---

## ⚡ Performance Profile

```
Mode: API Only
└── Request: Browser → Python API → DB
    ├── Time: ~300ms (depends on backend)
    ├── Cache: None (each request fresh)
    └── Network: 2 hops

Mode: Supabase Only
└── Request: Browser → Supabase → Postgres
    ├── Time: ~200ms (optimized)
    ├── Cache: Browser cache (HTTP)
    ├── Real-time: WebSocket available
    └── Network: 1 hop

Mode: Hybrid
├── Cache Hit: Browser → Supabase → Return (50ms)
├── Cache Miss: Browser → Supabase → API → Sync
├── Total: 50-300ms (depends on cache)
└── Real-time: WebSocket available
```

---

## 🎯 Decision Tree

```
Do you have a backend API?
├─ YES, using it
│  ├─ Need real-time? ← NO
│  │  └─ Use: MODE 1 (API Only)
│  ├─ Need real-time? ← YES
│  │  └─ Use: MODE 3 (Hybrid)
│
└─ NO, new project
   ├─ Want real-time? ← YES
   │  └─ Use: MODE 2 (Supabase)
   └─ Just want quick start
      └─ Use: MODE 1 (API Only for now)
```

---

## 📈 Scalability Comparison

```
Mode 1: API Only
├── Users: 0-100 (single server)
├── Database: Single instance
├── Load: Sequential requests
└── Bottleneck: Backend server

Mode 2: Supabase Only
├── Users: 0-∞ (auto-scaling)
├── Database: Managed, auto-scaling
├── Load: Parallel requests
└── Bottleneck: None (serverless)

Mode 3: Hybrid
├── Users: 0-∞ (cache + api + supabase)
├── Database: Multiple layers
├── Load: Optimized with cache
└── Bottleneck: None (well-designed)
```

---

This covers the architecture visually. Pick a mode and start building! 🚀
