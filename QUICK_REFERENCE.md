# Quick Reference Card

## 🚀 Getting Started in 5 Minutes

### 1. Choose Mode

```bash
# Option A: API Only (Recommended START)
NEXT_PUBLIC_DATA_SOURCE_MODE=api

# Option B: Supabase Only
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase

# Option C: Hybrid (Production)
NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
```

### 2. Add to `.env.local`

```env
# Copy from .env.local.example
# Fill in your credentials
```

### 3. Run

```bash
npm run dev
```

---

## 📝 Environment Variables

### Mode: API

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=api
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### Mode: Supabase

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=supabase
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key-here
```

### Mode: Hybrid

```env
NEXT_PUBLIC_DATA_SOURCE_MODE=hybrid
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key-here
```

---

## 🔧 Common Commands

```bash
# Install dependencies
npm install

# Start dev server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

---

## 📂 Project Structure

```
app/
├── page.tsx           # Main app (page switching)
├── layout.tsx         # Root layout
├── page.css           # Layout styles
└── globals.css        # Global styles

components/
├── Sidebar.tsx        # Navigation
├── CandlesPage.tsx    # Candles view
├── MarketAnalysisPage.tsx
├── MarketDataPage.tsx
└── *.module.css       # Component styles

lib/
├── supabase.ts        # Supabase client
├── supabaseHelpers.ts # DB queries
├── api.ts             # API client
├── dataFetcher.ts     # Unified fetcher
├── dataSourceConfig.ts
└── utils.ts           # Utilities
```

---

## 🔌 API Endpoints Used

```
GET  /api/candles/{symbol}?timeframe=1m&limit=100
GET  /api/analysis/{symbol}?timeframe=1m
GET  /api/orderbook/{symbol}
GET  /api/openinterest/{symbol}
GET  /api/pairs
```

---

## 📊 Supabase Tables

```sql
-- Tables created:
candles          -- Candlestick data
market_analysis  -- Technical indicators
order_book       -- Order book data
open_interest    -- Open interest tracking
```

---

## 🎯 Using Data Fetcher

```typescript
import { fetchCandles, fetchMarketAnalysis } from "@/lib/dataFetcher";

// Automatically routes to API or Supabase based on mode
const candles = await fetchCandles("BEATUSDT", "1m", 100);
const analysis = await fetchMarketAnalysis("BEATUSDT", "1m");
```

---

## 🔄 Direct API Usage

```typescript
import { getCandles, getMarketAnalysis } from "@/lib/api";

const candles = await getCandles("BEATUSDT", "1m", 100);
const analysis = await getMarketAnalysis("BEATUSDT", "1m");
```

---

## 🗄️ Direct Supabase Usage

```typescript
import {
  getSupabaseCandles,
  getLatestAnalysis,
  subscribeToCandles,
} from "@/lib/supabaseHelpers";

// Query data
const candles = await getSupabaseCandles("BEATUSDT", "1m", 100);

// Real-time subscription
const channel = subscribeToCandles("BEATUSDT", "1m", (candle) => {
  console.log("New candle:", candle);
});

// Unsubscribe when done
channel.unsubscribe();
```

---

## 🎨 Styling

- **Framework**: CSS Modules
- **Colors**: Blue (#3b82f6), Green (#059669), Red (#dc2626)
- **Responsive**: Mobile-first design
- **Fonts**: System fonts (-apple-system, BlinkMacSystemFont, etc)

---

## 📚 Documentation Files

| File                      | Purpose                         |
| ------------------------- | ------------------------------- |
| `README.md`               | Project overview                |
| `QUICKSTART.md`           | Quick start guide               |
| `SUPABASE_SETUP.md`       | Supabase setup details          |
| `SUPABASE_INTEGRATION.md` | 3 strategies comparison         |
| `SUPABASE_CONNECTION.md`  | Connection guide (YOU ARE HERE) |
| `SETUP_CHECKLIST.md`      | Complete checklist              |

---

## 🐛 Debug Mode

Enable debug logging:

```env
DEBUG_MODE=true
```

Check console for logs starting with `[DataFetcher]` or `[HealthCheck]`

---

## 🔒 Security Notes

- Never commit `.env.local` (already in `.gitignore`)
- Use `NEXT_PUBLIC_` prefix ONLY for public vars
- Use service_role key only in backend
- Always use anon key in frontend
- Enable RLS in production

---

## 🚢 Deployment Checklist

- [ ] `.env.local` NOT committed
- [ ] Environment variables set in hosting platform
- [ ] Build succeeds: `npm run build`
- [ ] No console errors in production
- [ ] Supabase credentials valid for production region
- [ ] API endpoint updated (if changed)
- [ ] RLS policies properly configured

---

## 💡 Pro Tips

1. **Switching modes**: Just edit `.env.local` and restart
2. **Real-time data**: Use Supabase subscriptions (mode 2 or 3)
3. **Caching**: Hybrid mode automatically caches
4. **Offline support**: Can implement with service workers
5. **Monitoring**: Add Sentry or similar for error tracking

---

## 🆘 Common Issues

```
"Missing Supabase URL or key"
→ Check .env.local exists and filled

"Cannot connect to API"
→ Verify backend running on configured URL

"RLS policy prevents read"
→ Disable RLS or create read policies

"No data showing"
→ Check Supabase tables populated
```

---

## 📞 Quick Links

- Supabase Docs: https://supabase.com/docs
- NextJS Docs: https://nextjs.org/docs
- React Docs: https://react.dev
- TypeScript: https://www.typescriptlang.org/docs

---

**Last Updated**: January 2026
**Version**: 1.0.0
