# Supabase Connection & Integration Summary

## 🎯 Quick Answer: Cara Connect ke Supabase

Ada **3 cara** tergantung kebutuhan:

### ✅ 1. **API Only** (Paling Simple, Recommended Start)

Gunakan backend API yang sudah ada.

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=api
NEXT_PUBLIC_API_URL=http://localhost:8000
```

**Waktu setup:** 2 menit | **Complexity:** 🟢 Simple

---

### ✅ 2. **Supabase Only** (Recommended jika tidak ada backend)

Gunakan Supabase langsung dari frontend.

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key-here
```

**Waktu setup:** 30 menit | **Complexity:** 🟡 Medium

---

### ✅ 3. **Hybrid** (Recommended Production, Best Performance)

Backend update Supabase, Frontend baca cache.

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
# Set semua env vars di atas
```

**Waktu setup:** 1 jam | **Complexity:** 🔴 Advanced

---

## 📋 Step-by-Step Setup (Pilih yang paling sesuai)

### Jika Pilih Mode API (Cara 1)

1. **Edit `.env.local`:**

   ```env
   NEXT_PUBLIC_DATA_SOURCE_MODE=api
   NEXT_PUBLIC_API_URL=http://localhost:8000
   ```

2. **Pastikan backend running:**

   ```bash
   # Di folder root project
   python api/main.py
   ```

3. **Run app:**
   ```bash
   npm run dev
   ```

✅ Done! Ini paling cepat.

---

### Jika Pilih Mode Supabase (Cara 2)

1. **Create Supabase project:**

   - Go to https://supabase.com
   - Sign up / Login
   - Click "New Project"
   - Name: `market-analysis`
   - Region: pilih terdekat
   - Wait untuk deployment (2-3 menit)

2. **Get credentials:**

   - Go to Settings > API (left sidebar)
   - Copy **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - Copy **anon public** key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

3. **Create tables:**

   - Go to SQL Editor (left sidebar)
   - Create new query
   - Copy-paste SQL dari `SUPABASE_SETUP.md`
   - Run

4. **Configure RLS:**

   - Go to Authentication > Policies
   - Create "Allow anonymous read" policies (see `SUPABASE_SETUP.md`)
   - Or disable RLS for development

5. **Edit `.env.local`:**

   ```env
   NEXT_PUBLIC_DATA_SOURCE_MODE=supabase
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
   ```

6. **Run app:**
   ```bash
   npm run dev
   ```

✅ Done! Now bisa query dari frontend.

---

### Jika Pilih Mode Hybrid (Cara 3)

Lakukan Cara 1 + Cara 2, lalu:

1. **Edit `.env.local`:**

   ```env
   NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
   NEXT_PUBLIC_API_URL=http://localhost:8000
   NEXT_PUBLIC_SUPABASE_URL=https://xxx.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=xxx
   ```

2. **Backend sync data ke Supabase** (optional, untuk cache):

   ```python
   # Di api/main.py, tambahkan endpoint:
   from lib.supabase_sync import sync_candles

   @app.post("/api/sync/candles")
   async def sync_candles_endpoint(symbol: str):
       candles = db.get_candles(symbol)
       sync_candles(candles)  # Save to Supabase
       return {"synced": len(candles)}
   ```

3. **Run app:**
   ```bash
   npm run dev
   ```

✅ Done! Hybrid mode aktif.

---

## 🔗 Files Structure

### Supabase Files:

```
lib/
├── supabase.ts              # Supabase client + types
├── supabaseHelpers.ts       # Query helpers
├── dataSourceConfig.ts      # Config strategies
├── dataFetcher.ts           # Unified fetcher (abstraction)
└── api.ts                   # API client

docs/
├── SUPABASE_SETUP.md        # Detailed Supabase setup
├── SUPABASE_INTEGRATION.md  # 3 strategies explained
├── SETUP_CHECKLIST.md       # Complete checklist
└── SUPABASE_CONNECTION.md   # This file
```

---

## 🎯 Recommended untuk Anda

Saya rekomendasikan **Mode API** untuk mulai:

✅ **Keuntungan:**

- Setup hanya 2 menit
- Backend sudah ada
- Bisa langsung test
- Familiar dengan struktur

➡️ **Kapan upgrade ke Supabase:**

- Ingin real-time updates
- Backend terlalu overloaded
- Ingin serverless architecture
- Production deployment

---

## 🔧 File yang Udah Dibuat

Untuk Supabase integration, sudah dibuat:

1. **`lib/supabase.ts`**

   - Supabase client initialization
   - TypeScript interfaces untuk tables

2. **`lib/supabaseHelpers.ts`**

   - Query functions (getCandles, getAnalysis, etc)
   - Real-time subscriptions
   - Sync helpers

3. **`lib/dataSourceConfig.ts`**

   - Config untuk 3 strategies
   - getDataSourceConfig() function

4. **`lib/dataFetcher.ts`**

   - Unified data fetching layer
   - Automatically route ke API atau Supabase
   - Health check function

5. **Documentation:**
   - `SUPABASE_SETUP.md` - How to setup Supabase
   - `SUPABASE_INTEGRATION.md` - 3 strategies detailed
   - `SETUP_CHECKLIST.md` - Complete checklist
   - `.env.local.example` - Updated dengan semua options

---

## 📊 Perbandingan Quick

| Feature         | API        | Supabase    | Hybrid       |
| --------------- | ---------- | ----------- | ------------ |
| Real-time       | ❌         | ✅          | ✅           |
| Setup time      | 2 min      | 30 min      | 1 hour       |
| Uptime          | Tergantung | 99.99%      | 99.99%       |
| Cost            | Server     | $5-50/mo    | Server+$5-50 |
| Scalability     | Medium     | Unlimited   | Unlimited    |
| Recommended for | Dev        | New project | Production   |

---

## 🚀 Next Steps

### Immediately (Now):

1. Pilih mode (recommend: API)
2. Edit `.env.local`
3. Run `npm run dev`
4. Test app works

### Later (Optional):

1. Add Supabase (jika ingin real-time)
2. Setup backend sync
3. Configure RLS policies
4. Deploy ke Vercel

---

## ❓ FAQ

**Q: Apakah harus pakai Supabase?**
A: Tidak. Mode API sudah cukup. Supabase optional untuk production/real-time.

**Q: Bisa switch mode kemudian?**
A: Ya! Tinggal edit `.env.local` dan restart server.

**Q: Real-time updates perlu Supabase?**
A: Ya. API polling tidak real-time.

**Q: Berapa cost Supabase?**
A: Free plan untuk development. Pro plan $25/bulan.

**Q: Bisa gunakan database lain?**
A: Bisa. Code abstracted di `dataFetcher.ts`. Tinggal modify helpers.

---

## 📞 Troubleshooting Quick

| Issue                      | Solution                                       |
| -------------------------- | ---------------------------------------------- |
| "Missing credentials"      | Check `.env.local` exists & filled             |
| API not working            | Check backend running at configured URL        |
| Supabase connection failed | Check URL & key, verify project active         |
| RLS blocking access        | Disable RLS or create read policies            |
| No data showing            | Check tables populated, right symbol/timeframe |

---

## 📚 Learn More

- Read `SUPABASE_SETUP.md` untuk detailed Supabase setup
- Read `SUPABASE_INTEGRATION.md` untuk comparison of 3 modes
- Read `SETUP_CHECKLIST.md` untuk complete checklist
- Check `lib/supabaseHelpers.ts` untuk available functions

---

**Happy coding! 🚀**
