# 🔧 Setup Supabase untuk Market Analysis Dashboard

## 📋 Langkah-Langkah Setup

### 1. Buat Project Supabase (jika belum punya)

1. Login ke [https://supabase.com](https://supabase.com)
2. Klik "New Project"
3. Isi project name, database password, dan pilih region terdekat
4. Tunggu project selesai dibuat (~2 menit)

### 2. Copy Credentials Supabase

Setelah project dibuat:

1. Di Supabase Dashboard → klik project kamu
2. Klik **Settings** (gear icon di sidebar kiri bawah)
3. Klik **API** di menu Settings
4. Copy 2 credentials ini:
   - **Project URL** (NEXT_PUBLIC_SUPABASE_URL)
   - **anon public key** (NEXT_PUBLIC_SUPABASE_ANON_KEY)

### 3. Update .env.local

Buka file `.env.local` dan update:

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxxxxxxxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### 4. Jalankan SQL Schema di Supabase

1. Di Supabase Dashboard → klik **SQL Editor** di sidebar kiri
2. Klik **"New query"**
3. Copy SELURUH isi file `supabase-schema.sql`
4. Paste ke SQL Editor
5. Klik **"Run"** (atau tekan Ctrl/Cmd + Enter)
6. Pastikan semua query sukses (ada centang hijau)

### 5. Verifikasi Tabel Berhasil Dibuat

1. Klik **Table Editor** di sidebar kiri
2. Kamu harus lihat tabel baru: `trading_pairs`
3. Klik tabel tersebut untuk lihat strukturnya
4. Seharusnya sudah ada 3 sample data: BTCUSDT, ETHUSDT, BNBUSDT

### 6. (Optional) Setup Row Level Security (RLS)

Jika ingin enable RLS untuk security:

```sql
-- Enable RLS
ALTER TABLE trading_pairs ENABLE ROW LEVEL SECURITY;

-- Allow public read access
CREATE POLICY "Allow public read" ON trading_pairs
    FOR SELECT USING (true);

-- Allow public insert/update/delete (adjust sesuai kebutuhan)
CREATE POLICY "Allow public write" ON trading_pairs
    FOR ALL USING (true);
```

### 7. Restart Next.js Dev Server

```bash
# Stop server (Ctrl+C)
# Start lagi
npm run dev
```

## ✅ Testing

### Test Add Pair

1. Buka dashboard di browser
2. Klik menu "Data Management"
3. Coba add pair baru (contoh: SOLUSDT)
4. Seharusnya muncul success message
5. Cek di Supabase Table Editor → tabel `trading_pairs` → data baru harus muncul

### Test Delete Pair

1. Pilih pair yang ingin dihapus
2. Klik delete
3. Confirm
4. Seharusnya pair hilang dari list

## 🔍 Troubleshooting

### Error: "Missing Supabase URL or key"

- Pastikan `.env.local` sudah diisi dengan benar
- Pastikan tidak ada typo di nama environment variable
- Restart dev server setelah update .env.local

### Error: "relation 'trading_pairs' does not exist"

- Jalankan SQL schema di Supabase SQL Editor
- Pastikan tidak ada error saat run SQL
- Refresh Table Editor untuk lihat tabel baru

### Error: "Failed to add pair"

- Buka browser DevTools (F12) → tab Console
- Lihat error message detail
- Biasanya karena:
  - RLS blocking (jika enabled)
  - Symbol format salah (harus berakhiran USDT)
  - Symbol sudah ada

### Error CORS

Jika ada CORS error:

1. Supabase biasanya auto-allow semua origin untuk development
2. Pastikan NEXT_PUBLIC_SUPABASE_URL format benar (https://xxx.supabase.co)

## 📊 Struktur Tabel

### trading_pairs

```
id              UUID (primary key)
symbol          TEXT (unique, format: XXXUSDT)
is_active       BOOLEAN (default: true)
added_at        TIMESTAMPTZ (auto)
updated_at      TIMESTAMPTZ (auto)
notes           TEXT (optional)
```

## 🚀 Next Steps

Setelah setup berhasil, kamu bisa:

1. ✅ Add/delete trading pairs
2. ⏳ Setup tabel untuk candles data (jika perlu)
3. ⏳ Setup tabel untuk market analysis (jika perlu)
4. ⏳ Setup real-time subscriptions (jika perlu)

## 📝 Notes

- Semua API sekarang independent (tidak pakai Python backend lagi)
- Data langsung dari/ke Supabase
- Real-time sync otomatis via Supabase
