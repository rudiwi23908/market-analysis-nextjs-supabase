# Quick Start Guide

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Create `.env.local` file with:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key
NEXT_PUBLIC_API_URL=http://localhost:8000
```

### 3. Run Development Server

```bash
npm run dev
```

Visit: http://localhost:3000

## Project Structure

### Pages

- **Candles Data** - View candlestick data for different timeframes
- **Market Analysis** - Technical analysis with indicators (RSI, MACD, ADX, etc.)
- **Market Data** - Order book and open interest information

### Key Components

- `CandlesPage` - Candlestick data visualization and filtering
- `MarketAnalysisPage` - Comprehensive technical analysis dashboard
- `MarketDataPage` - Order book and market depth information

## Features Adapted from Original Project

### ✅ Candles Data Page

Adapted from `frontend/src/views/Candles.vue`:

- Symbol selection dropdown
- Timeframe selection (1m, 5m, 15m, 30m, 1h)
- Configurable limit (10-1000 candles)
- Real-time data table with:
  - Open/High/Low/Close prices
  - Price change percentage
  - Trading volume
  - Number of trades

### ✅ Market Analysis Page

Adapted from `frontend/src/views/MarketAnalysis.vue`:

- Market Overview with trend and regime
- Momentum Indicators: RSI, MACD, ADX
- Bollinger Bands visualization
- Moving Averages (20, 50, 200)
- Market Structure Analysis:
  - Swing highs/lows
  - Structure points
  - Market phase detection

### ✅ Market Data Page

Adapted from `frontend/src/views/MarketData.vue`:

- Open Interest tracking
- Order Book depth (5 levels)
- Bid/Ask imbalance calculation
- Spread analysis
- Live volume information

## Technology Stack

| Layer       | Technology  |
| ----------- | ----------- |
| Framework   | NextJS 14+  |
| UI Library  | React 18+   |
| Database    | Supabase    |
| Styling     | CSS Modules |
| API         | Axios       |
| Type System | TypeScript  |
| Date Utils  | date-fns    |

## API Integration

All pages integrate with the backend Python API:

- Base URL: http://localhost:8000 (configurable)
- Endpoints used:
  - `/api/candles/{symbol}`
  - `/api/analysis/{symbol}`
  - `/api/orderbook/{symbol}`
  - `/api/openinterest/{symbol}`
  - `/api/pairs`

## Build for Production

```bash
npm run build
npm start
```

## Development Tips

1. **Environment Variables**: Ensure all env vars are set in `.env.local`
2. **API Connectivity**: Verify backend API is running before testing
3. **Styling**: Use CSS Modules in `components/` for scoped styles
4. **Components**: All page components are client-side for real-time updates

## Common Issues & Solutions

### "Failed to fetch symbols"

- Check backend API is running on configured URL
- Verify `/api/pairs` endpoint returns valid data

### "No data available"

- Ensure backend has data for selected symbol
- Check timeframe parameter is valid

### Styling not loading

- Clear `.next` folder and rebuild: `rm -rf .next && npm run build`
- Check CSS Modules import syntax

## Next Steps

1. Connect to real Supabase database (optional for data persistence)
2. Add WebSocket support for real-time data
3. Implement advanced charting with Recharts or TradingView
4. Add alert and notification system
5. Create API authentication layer
