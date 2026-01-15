# 🐛 Masalah Data Range yang Tidak Konsisten

## Tanggal: 15 Januari 2026

## 📊 Gejala Masalah

Ketika melihat Market Analysis untuk timeframe 1m, terdapat inkonsistensi data:

### BTC (BTCUSDT) - 1m
```
📅 Data Range
Start Time: 2026-01-13 13:54:00 WIB
End Time:   2026-01-14 10:51:59 WIB
Total:      1000 candles
Duration:   ~21 jam
```

### ETH (ETHUSDT) - 1m
```
📅 Data Range
Start Time: 2026-01-13 13:23:00 WIB
End Time:   2026-01-15 06:09:59 WIB
Total:      751 candles
Duration:   ~41 jam
```

## 🔍 Analisis Masalah

### Anomali yang Terdeteksi:
1. **BTC memiliki 1000 candles** tapi hanya mencakup ~21 jam
2. **ETH memiliki 751 candles** tapi mencakup ~41 jam (hampir 2x lebih lama)
3. BTC **tidak memiliki data terbaru** (hanya sampai 14 Jan, bukan 15 Jan)
4. Untuk timeframe 1m, seharusnya:
   - 1000 candles = 1000 menit = ~16.67 jam ✅ (BTC masuk akal)
   - 751 candles = 751 menit = ~12.5 jam ❌ (ETH seharusnya ~12 jam, bukan 41 jam!)

## 🔧 Root Cause

### 1. Binance API Limit Issue
File: `app/api/continuous/start/route.ts`

```typescript
async function fetchAndStoreCandles(
  symbol: string,
  interval: string,
  limit: number = 100  // ⚠️ Hanya fetch 100 candles per request
) {
  const url = `https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=${limit}`;
  // ...
}
```

**Masalah:**
- Continuous ingestion hanya fetch **100 candles setiap kali**
- Tidak ada mekanisme untuk fetch data historis yang lebih dalam
- Data lama **dihapus** atau **overwrite** setiap kali continuous job berjalan

### 2. Database Upsert Behavior
```typescript
const { error } = await supabase.from("candles").upsert(candles, {
  onConflict: "symbol,timeframe,open_time",
  ignoreDuplicates: false,  // ⚠️ Akan overwrite data yang sama
});
```

**Masalah:**
- `ignoreDuplicates: false` berarti data lama bisa di-overwrite
- Tidak ada cleanup untuk data lama
- Database bisa memiliki **gap** dalam data

### 3. Tidak Ada Data Retention Policy

Tidak ada kode yang:
- Menghapus data lama secara teratur
- Memastikan continuity data (tidak ada gap)
- Melakukan backfill untuk historical data

## 🎯 Kemungkinan Skenario BTC

### Skenario A: Data Lama Tersisa
BTC memiliki 1000 candles dari **data lama** (13-14 Jan), dan continuous ingestion **tidak berjalan** atau **gagal** pada 14-15 Jan.

**Indikator:**
- End time masih di 14 Jan 10:51
- Tidak ada data fresh dari 15 Jan

### Skenario B: Database Tidak Ter-update
Continuous job untuk BTC mungkin:
- Berhenti/error
- Tidak di-trigger
- Interval terlalu jarang

## 🎯 Kemungkinan Skenario ETH

### Skenario A: Data Ter-fragmentasi (Ada Gap)
ETH memiliki 751 candles tapi timerange 41 jam = ada **banyak gap** dalam data:
- 41 jam × 60 menit = 2460 menit
- Tapi hanya ada 751 candles
- Missing: ~1709 candles (69% data hilang!)

**Penyebab Gap:**
- Continuous job stop-start berkali-kali
- Network issues saat fetch dari Binance
- API rate limiting

### Skenario B: Bug di Display/Timestamp
Bug di calculation `data_start_time` atau `data_end_time` di API.

## 🔨 Solusi yang Disarankan

### 1. Initial Historical Backfill (HIGH PRIORITY)
Saat pertama kali setup symbol, fetch data historis yang cukup:

```typescript
// Untuk 1m timeframe, fetch 1000 candles (16.67 jam)
// Untuk 5m timeframe, fetch 1000 candles (3.47 hari)
// dll.

async function initialBackfill(symbol: string, interval: string) {
  const limit = 1000; // Binance max
  // Fetch dan store
}
```

### 2. Continuous Fetch dengan Smaller Interval (HIGH PRIORITY)
Untuk timeframe pendek (1m, 5m), fetch lebih sering:

```typescript
// Current: fetch 100 candles setiap interval
// Problem: Untuk 1m, 100 candles = 100 menit
//          Jika interval > 100 menit, akan ada gap!

// Solution: 
const FETCH_INTERVALS = {
  '1m': 1 * 60 * 1000,     // Every 1 minute
  '5m': 5 * 60 * 1000,     // Every 5 minutes
  '15m': 15 * 60 * 1000,   // Every 15 minutes
  '1h': 60 * 60 * 1000,    // Every hour
};
```

### 3. Data Continuity Check (MEDIUM PRIORITY)
Sebelum calculate indicators, check for gaps:

```typescript
function hasDataGaps(candles: any[], timeframe: string): boolean {
  const tfMinutes = parseTimeframe(timeframe); // '1m' -> 1
  
  for (let i = 1; i < candles.length; i++) {
    const expectedDiff = tfMinutes * 60 * 1000; // milliseconds
    const actualDiff = candles[i].open_time - candles[i-1].open_time;
    
    if (actualDiff > expectedDiff * 1.5) { // Allow 50% tolerance
      console.warn(`Gap detected at index ${i}`);
      return true;
    }
  }
  return false;
}
```

### 4. Data Cleanup Policy (LOW PRIORITY)
Untuk performa database, keep only N candles:

```typescript
// Keep last 2000 candles for each (symbol, timeframe) pair
async function cleanupOldData(symbol: string, timeframe: string) {
  const { data } = await supabase
    .from("candles")
    .select("open_time")
    .eq("symbol", symbol)
    .eq("timeframe", timeframe)
    .order("open_time", { ascending: false })
    .limit(2000);
  
  if (data && data.length === 2000) {
    const cutoffTime = data[data.length - 1].open_time;
    
    await supabase
      .from("candles")
      .delete()
      .eq("symbol", symbol)
      .eq("timeframe", timeframe)
      .lt("open_time", cutoffTime);
  }
}
```

### 5. Display Warning di UI (HIGH PRIORITY)
Tampilkan warning jika data tidak cukup atau ada gap:

```typescript
// Di MarketAnalysisPage.tsx
{analysis?.data_candles_count < 1000 && (
  <div className={styles.warningBanner}>
    ⚠️ Limited data: Only {analysis.data_candles_count} candles available.
    Results may not be accurate.
  </div>
)}

{hasGaps(analysis) && (
  <div className={styles.warningBanner}>
    ⚠️ Data gaps detected. Some candles are missing in the timerange.
  </div>
)}
```

## 🧪 Debugging Steps

### Step 1: Check Database Directly
```sql
-- Check BTC 1m data
SELECT 
  COUNT(*) as total_candles,
  MIN(open_time) as earliest,
  MAX(close_time) as latest,
  (MAX(close_time) - MIN(open_time)) / 60000 as minutes_span,
  COUNT(*) as actual_candles
FROM candles 
WHERE symbol = 'BTCUSDT' 
  AND timeframe = '1m';

-- Check for gaps in BTC data
SELECT 
  open_time,
  close_time,
  LAG(close_time) OVER (ORDER BY open_time) as prev_close,
  (open_time - LAG(close_time) OVER (ORDER BY open_time)) / 60000 as gap_minutes
FROM candles
WHERE symbol = 'BTCUSDT' 
  AND timeframe = '1m'
ORDER BY open_time;
```

### Step 2: Check Continuous Job Status
```typescript
// GET /api/continuous/status
// Check if jobs are actually running
```

### Step 3: Check Worker Intervals
File: `lib/worker-intervals.ts`
- Pastikan intervals sesuai dengan timeframe
- Check if intervals are still running

### Step 4: Manual Refetch
```bash
# Stop all jobs
curl -X POST http://localhost:3000/api/continuous/stop

# Start fresh with proper intervals
curl -X POST http://localhost:3000/api/continuous/start \
  -H "Content-Type: application/json" \
  -d '{
    "symbols": ["BTCUSDT", "ETHUSDT"],
    "timeframes": ["1m"],
    "fetch_limit": 1000
  }'
```

## 📝 Action Items

- [x] ✅ Implement initial historical backfill (1000 candles) 
- [x] ✅ Fix continuous fetch intervals (dynamic per timeframe: 1m=2min, 5m=5min, etc)
- [x] ✅ Add data gap detection in analysis API
- [x] ✅ Add UI warnings for insufficient/gapped data
- [ ] Add database cleanup policy (optional - keep last 2000 candles)
- [ ] Monitor BTC data to ensure it updates to 15 Jan
- [ ] Check why ETH has so many gaps (69% missing!)
- [ ] Consider using Binance Websocket for real-time 1m data

## 🚨 Immediate Fix Needed

**Priority 1:** ✅ FIXED - Continuous ingestion now:
- Does initial backfill of 1000 candles
- Fetches at optimal intervals per timeframe
- Creates separate worker per (symbol, timeframe) pair

**Priority 2:** UI now shows warnings for data quality issues

## 🔧 Implemented Fixes (15 Jan 2026)

### 1. Dynamic Fetch Intervals ✅
File: `app/api/continuous/start/route.ts`

```typescript
// Now each timeframe has optimal interval
'1m': fetch 10 candles every 2 minutes
'5m': fetch 10 candles every 5 minutes  
'15m': fetch 20 candles every 15 minutes
'30m': fetch 20 candles every 30 minutes
'1h': fetch 50 candles every 1 hour
```

### 2. Initial Backfill ✅
```typescript
// On start, immediately fetch 1000 candles for historical data
fetchAndStoreCandles(symbol, timeframe, 1000);
```

### 3. Data Gap Detection ✅
File: `app/api/analysis/[symbol]/route.ts`

API now returns:
```json
{
  "data_quality": {
    "has_gaps": true,
    "gap_count": 5,
    "largest_gap_minutes": 120,
    "continuity_percent": 85,
    "is_sufficient": true
  }
}
```

### 4. UI Warnings ✅
File: `components/MarketAnalysisPage.tsx`

Now displays:
- ⚠️ Warning if data < 500 candles
- ⚠️ Warning if continuity < 90%
- Shows gap count and largest gap
- Suggests restarting continuous ingestion

## 📊 Additional Finding: Data Inconsistency

### New Issue Discovered in Data Status:

**ETH:** Exactly minimum required candles
```
1m:  500 candles (exactly required)
5m:  300 candles (exactly required)
15m: 200 candles (exactly required)
30m: 150 candles (exactly required)
```

**BTC:** More than required
```
1m:  1797 candles (359% of required)
5m:  900 candles (300% of required)
15m: 600 candles (300% of required)
30m: 450 candles (300% of required)
```

### Analysis:
1. **ETH seems to be limited/capped** at exact minimums - possibly:
   - Cleanup script running that keeps only minimum
   - Recent fresh ingestion that started from scratch
   - Some limit in data retention

2. **BTC has historical data** - possibly:
   - Older data not cleaned up
   - Longer ingestion history
   - Different data retention policy

### Recommendation:
- Check if there's a cleanup script running for ETH specifically
- Verify continuous ingestion is working properly for both
- Consider implementing consistent data retention (keep last N candles)
