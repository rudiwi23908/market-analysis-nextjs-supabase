# 🚀 Quick Start Guide - Market Analysis Frontend

## ✅ Status: READY TO USE!

Your Next.js app is running on **http://localhost:3000**

---

## 📖 How to Use

### 1. Home Page
- Open: http://localhost:3000/
- Shows main navigation and app overview

### 2. Available Components

The app has 3 main pages/components built:

#### **Candles Management**
- View candle data per symbol
- Select timeframe (1m, 5m, 15m, 30m)
- Default limit: 1000 candles
- Shows date range and count

#### **Data Management**
- Manual data ingestion
- Select symbol and timeframe
- Fetch and store candles from Binance
- Monitor data status

#### **Market Analysis**
- View technical indicators
- Real-time market analysis
- Multiple timeframes
- Indicators: RSI, MACD, Bollinger Bands, ADX, SMA, ATR, etc.

---

## 🎮 Using the App

### Quick Test from Browser Console:

```javascript
// Test API from browser console (F12)

// 1. Get trading pairs
fetch('/api/pairs').then(r => r.json()).then(console.log)

// 2. Fetch candles
fetch('/api/ingest/BTCUSDT', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({interval: '1m', limit: 100})
}).then(r => r.json()).then(console.log)

// 3. Check data status
fetch('/api/data-status/BTCUSDT').then(r => r.json()).then(console.log)

// 4. Get analysis
fetch('/api/analysis/BTCUSDT').then(r => r.json()).then(console.log)

// 5. Start continuous ingestion
fetch('/api/continuous/start', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({
    symbols: ['BTCUSDT', 'ETHUSDT'],
    timeframes: ['1m', '5m']
  })
}).then(r => r.json()).then(console.log)

// 6. Check status
fetch('/api/continuous/status').then(r => r.json()).then(console.log)

// 7. Stop continuous
fetch('/api/continuous/stop', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({symbol: 'BTCUSDT'})
}).then(r => r.json()).then(console.log)
```

---

## 🔥 Quick Actions

### Start Fresh Ingestion
```powershell
$body = @{ 
  symbols = @("BTCUSDT", "ETHUSDT")
  timeframes = @("1m", "5m", "15m") 
} | ConvertTo-Json

Invoke-WebRequest -Uri "http://localhost:3000/api/continuous/start" `
  -Method POST -Body $body -ContentType "application/json"
```

### Check Status
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/continuous/status" | 
  Select-Object -ExpandProperty Content
```

### Get Market Analysis
```powershell
Invoke-WebRequest -Uri "http://localhost:3000/api/analysis/BTCUSDT" | 
  Select-Object -ExpandProperty Content | ConvertFrom-Json | 
  Select-Object symbol, current_price, rsi, macd_value, trend
```

---

## 📊 Data Flow

```
Binance API → Next.js API Routes → Supabase → Frontend Components
     ↓              ↓                  ↓            ↓
  Real-time    Background         PostgreSQL    React UI
   Data         Workers            Storage      Display
```

---

## 🎨 Frontend Features

✅ **Responsive Design** - Works on desktop and mobile  
✅ **Real-time Updates** - Auto-refresh capabilities  
✅ **Multiple Timeframes** - 1m, 5m, 15m, 30m  
✅ **Technical Indicators** - Full suite of TA indicators  
✅ **Data Management** - Easy ingestion controls  
✅ **Status Monitoring** - Track background jobs  

---

## 🛠️ Development

### Already Running:
- ✅ Dev server: `npm run dev` (port 3000)
- ✅ Hot reload: Enabled
- ✅ TypeScript: Compiled

### Build for Production:
```bash
npm run build
npm start
```

### Environment Variables:
Check `.env.local`:
```
NEXT_PUBLIC_SUPABASE_URL=your_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_key
```

---

## 🐛 Troubleshooting

### Port Already in Use?
```powershell
# Find process on port 3000
Get-Process -Id (Get-NetTCPConnection -LocalPort 3000).OwningProcess

# Or use different port
$env:PORT=3001; npm run dev
```

### Database Connection Error?
1. Check Supabase credentials in `.env.local`
2. Verify table exists: http://localhost:3000/api/test-db

### No Data Showing?
1. Run manual ingestion first
2. Check data status: `/api/data-status/BTCUSDT`

---

## 📱 Recommended Workflow

1. **Open browser:** http://localhost:3000
2. **Ingest initial data** via Data Management page or API
3. **View candles** in Candles page
4. **Check analysis** in Market Analysis page
5. **Start continuous ingestion** for live updates
6. **Monitor status** periodically

---

## 🎯 Next Steps

1. **Customize symbols** in `lib/supabase.ts` or add UI controls
2. **Add more indicators** in analysis route
3. **Create dashboard** combining all pages
4. **Add charts** using Chart.js or Recharts
5. **Implement alerts** based on indicators

---

## 📚 Documentation

- Full test results: `TESTING_RESULTS.md`
- SQL setup: `setup-continuous-jobs-table.sql`
- Database schema: `supabase-schema.sql`

---

## ✅ Everything Working!

- ✅ Backend APIs
- ✅ Database connection
- ✅ Data ingestion
- ✅ Technical analysis
- ✅ Background workers
- ✅ Frontend compiled

**You're ready to go! 🚀**
