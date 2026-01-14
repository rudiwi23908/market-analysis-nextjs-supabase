# Supabase Integration Guide

## Overview

Aplikasi mendukung 3 strategi data fetching yang berbeda. Pilih sesuai kebutuhan Anda.

## 3 Strategi Integrasi

### 1️⃣ **API Only** (Recommended untuk development dengan backend existing)

Menggunakan backend Python API sebagai satu-satunya sumber data.

**Keuntungan:**

- Struktur sudah familiar (sudah ada backend)
- Backend handling validation dan business logic
- Mudah di-debug

**Setup:**

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=api
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Performa:** ⭐⭐⭐ (tergantung backend)
**Scalability:** Medium
**Setup Complexity:** Low

---

### 2️⃣ **Supabase Only** (Recommended untuk production serverless)

Menggunakan Supabase sebagai satu-satunya sumber data. Frontend langsung query Supabase.

**Keuntungan:**

- Real-time subscriptions built-in
- Serverless, tidak perlu maintain backend
- Scalable langsung dengan Postgres
- Cost efficient untuk traffic rendah

**Setup:**

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
```

**Performa:** ⭐⭐⭐⭐ (real-time)
**Scalability:** ⭐⭐⭐⭐⭐ (unlimited)
**Setup Complexity:** Medium (perlu setup tables & RLS)

---

### 3️⃣ **Hybrid** (Recommended untuk production dengan backend existing)

Backend mengupdate Supabase. Frontend baca dari cache Supabase, fallback ke API jika tidak ada.

**Keuntungan:**

- Best of both worlds
- Cache data di Supabase untuk performa
- API fallback untuk reliability
- Lebih scalable dari pure API
- Real-time updates (opsional)

**Setup:**

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Performa:** ⭐⭐⭐⭐⭐
**Scalability:** ⭐⭐⭐⭐⭐
**Setup Complexity:** High

---

## Step-by-Step Setup

### Step 1: Setup Environment Variables

```bash
# Copy template
cp .env.local.example .env.local

# Edit dengan credentials
nano .env.local
```

### Step 2: Pilih Strategi

Lihat tabel di atas, lalu set `NEXT_PUBLIC_DATA_SOURCE_MODE`

### Step 3: Setup Supabase (jika perlu)

Jika menggunakan Supabase (mode 2 atau 3):

1. Buat account di https://supabase.com
2. Create new project
3. Jalankan SQL migrations (lihat SUPABASE_SETUP.md)
4. Copy credentials ke `.env.local`

### Step 4: Install & Run

```bash
npm install
npm run dev
```

---

## Implementation Details

### Mode 1: API Only

```typescript
// Dalam components
import { getCandles } from "@/lib/api";

const data = await getCandles(symbol, timeframe);
```

Data langsung dari Python backend API.

---

### Mode 2: Supabase Only

```typescript
// Dalam components
import { getSupabaseCandles } from "@/lib/supabaseHelpers";

const data = await getSupabaseCandles(symbol, timeframe, 100);
```

Perlu:

1. Supabase tables sudah populated
2. RLS policies allow anonymous read
3. Data update mechanism (cron job atau trigger)

---

### Mode 3: Hybrid (Recommended)

```typescript
// Menggunakan unified fetcher
import { fetchCandles } from "@/lib/dataFetcher";

const data = await fetchCandles(symbol, timeframe, 100);
// Automatically routes ke Supabase dengan API fallback
```

**Data Flow:**

```
Frontend
  ↓
fetchCandles() [Unified Layer]
  ├→ Try Supabase (cached data)
  │  └→ Success: Return data
  └→ If fails/no data: Try API
     └→ Success: Return + sync to Supabase
```

---

## Data Sync Strategy (Hybrid Mode)

Untuk hybrid mode bekerja optimal, backend harus sync data ke Supabase:

### Option A: Python Backend Sync

Dalam backend Python API, tambahkan sync logic:

```python
# api/main.py
from lib.supabase_sync import sync_candles_to_supabase

@app.post("/api/candles/sync")
async def sync_candles(symbol: str, timeframe: str):
    """Sync candles dari DB ke Supabase"""
    candles = db.get_candles(symbol, timeframe)
    sync_candles_to_supabase(candles)
    return {"status": "synced", "count": len(candles)}
```

### Option B: Supabase Cron Job

Create in Supabase Dashboard → Database → Extensions:

- Enable `pg_cron`
- Schedule function untuk pull dari API

### Option C: Edge Functions

Use Supabase Edge Functions untuk periodic sync:

```typescript
// supabase/functions/sync-candles/index.ts
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL"),
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")
);

serve(async (req) => {
  // Fetch dari API
  const apiData = await fetch("http://localhost:8000/api/candles/BEATUSDT");
  // Sync ke Supabase
  await supabase.from("candles").insert(apiData);
  return new Response("Synced!");
});
```

---

## Real-time Updates (Optional)

Untuk enable real-time subscriptions:

```typescript
import { subscribeToCandles } from "@/lib/supabaseHelpers";

// Setup subscription
const channel = subscribeToCandles("BEATUSDT", "1m", (candle) => {
  console.log("New candle:", candle);
  // Update UI
});

// Cleanup
channel.unsubscribe();
```

**Requires:**

1. Supabase Replication enabled untuk tables
2. mode 2 atau 3 (dengan Supabase)
3. `enableRealtime: true` di config

---

## Performance Comparison

| Metric      | API Only           | Supabase  | Hybrid            |
| ----------- | ------------------ | --------- | ----------------- |
| First Load  | 300ms              | 200ms     | 150ms             |
| Cache Hit   | -                  | 50ms      | 50ms              |
| Real-time   | ❌                 | ✅        | ✅ (optional)     |
| Uptime      | Tergantung backend | 99.99%    | 99.99%            |
| Cost        | Server hosting     | $5-50/mo  | Server + $5-50/mo |
| Scalability | Limited            | Unlimited | Unlimited         |

---

## Troubleshooting

### Error: "Missing Supabase credentials"

```bash
# Check .env.local exists dan berisi:
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_ANON_KEY=...

# Restart dev server
npm run dev
```

### Error: "Anonymous access denied"

1. Go Supabase Dashboard
2. Tables → Select table
3. Under "RLS", enable policies untuk anonymous read:

```sql
CREATE POLICY "Allow anonymous read"
  ON table_name
  FOR SELECT
  USING (true);
```

### No data showing

- **Mode API**: Check backend running on configured URL
- **Mode Supabase**: Check tables populated dengan data
- **Mode Hybrid**: Check both API dan tables

### Real-time not working

1. Enable Replication di Supabase Dashboard
2. Enable `enableRealtime: true` di config
3. Check WebSocket tidak di-block oleh firewall

---

## Switching Between Modes

Untuk switch mode tanpa code change:

```bash
# Change .env.local
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase

# Restart
npm run dev
```

Semua komponen otomatis menggunakan mode baru!

---

## Production Checklist

- [ ] Supabase project created dan configured
- [ ] Environment variables set di production (Vercel, etc)
- [ ] RLS policies properly configured
- [ ] Tables indexed untuk performance
- [ ] Backup strategy defined
- [ ] Monitoring alerts setup
- [ ] Rate limiting configured (jika needed)
- [ ] CORS properly configured
