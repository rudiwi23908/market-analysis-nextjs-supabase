# Market Analysis Dashboard - NextJS + Supabase

A modern market analysis dashboard built with NextJS and Supabase, featuring real-time candle data, technical analysis, and market depth information.

## Features

### 📊 Candles Data

- Real-time candle data visualization
- Multiple timeframe support (1m, 5m, 15m, 30m, 1h)
- Configurable candle limit (10-1000)
- Price change percentage calculations
- Trading volume display
- Number of trades information

### 🔍 Market Analysis

- **Market Overview**: Current price, trend direction, market regime, ADX strength
- **Momentum Indicators**: RSI, MACD, ADX+ / ADX-
- **Bollinger Bands**: Upper, middle, and lower bands
- **Moving Averages**: SMA(20), SMA(50), SMA(200)
- **Market Structure**: Swing highs/lows, highest high/lowest low, structure points, market phase

### 📈 Market Data

- **Open Interest**: Contract count and USD value
- **Order Book**: Live bid/ask levels with imbalance ratio
- **Spread Information**: Real-time spread calculation
- **Volume Analysis**: Total bid/ask volumes

## Tech Stack

- **Frontend**: NextJS 14+, React 18+
- **Database**: Supabase
- **Styling**: CSS Modules
- **API Client**: Axios
- **Date Utility**: date-fns
- **Charts**: Recharts (optional)

## Installation

### Prerequisites

- Node.js 18+
- npm or yarn

### Setup

1. Clone the repository

```bash
cd market-analysis-nextjs-supabase
```

2. Install dependencies

```bash
npm install
```

3. Configure environment variables

```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your Supabase credentials:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_key_here
NEXT_PUBLIC_API_URL=http://localhost:8000
```

4. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

## Project Structure

```
market-analysis-nextjs-supabase/
├── app/
│   ├── layout.tsx          # Root layout
│   ├── page.tsx            # Main page (app router)
│   ├── page.css            # Page styles
│   └── globals.css         # Global styles
├── components/
│   ├── Sidebar.tsx         # Navigation sidebar
│   ├── Sidebar.module.css
│   ├── CandlesPage.tsx     # Candles data page
│   ├── Candles.module.css
│   ├── MarketAnalysisPage.tsx  # Market analysis page
│   ├── MarketAnalysis.module.css
│   ├── MarketDataPage.tsx   # Market data page
│   └── MarketData.module.css
├── lib/
│   ├── supabase.ts         # Supabase client & types
│   ├── api.ts              # API client
│   └── utils.ts            # Utility functions
├── .env.local.example
├── next.config.js
├── package.json
└── README.md
```

## Environment Variables

- `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anonymous key
- `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:8000)

## API Integration

The dashboard integrates with a Python backend API that provides:

### Endpoints

- `GET /api/candles/{symbol}` - Get candlestick data
  - Query params: `timeframe`, `limit`
- `GET /api/analysis/{symbol}` - Get market analysis
  - Query params: `timeframe`
- `GET /api/orderbook/{symbol}` - Get order book data
- `GET /api/openinterest/{symbol}` - Get open interest data
- `GET /api/pairs` - Get list of available trading pairs

## Styling

The project uses CSS Modules for component-level styling with a consistent design system:

- **Colors**: Blue (#3b82f6), Green (#059669), Red (#dc2626), Slate grays
- **Typography**: System fonts with fallbacks
- **Spacing**: 4px grid system
- **Responsive**: Mobile-first design with media queries

## Usage

### Viewing Candle Data

1. Navigate to "Candles Data" page
2. Select a trading pair from the dropdown
3. Choose timeframe (1m, 5m, 15m, 30m, 1h)
4. Set desired candle limit
5. Click "Apply" to fetch data

### Analyzing Markets

1. Go to "Market Analysis" page
2. Select a symbol and timeframe
3. Click "Analyze" to get technical indicators
4. View multiple analysis sections:
   - Market Overview
   - Momentum Indicators
   - Bollinger Bands
   - Moving Averages
   - Market Structure

### Monitoring Market Data

1. Navigate to "Market Data" page
2. View order book depth and imbalance
3. Check open interest levels
4. Click "Refresh Data" to update

## Performance Optimization

- CSS Modules for scoped styling and smaller bundle size
- Image optimization with Next Image (when adding charts)
- Efficient API calls with error handling
- Lazy loading of components

## Future Enhancements

- [ ] Real-time WebSocket updates
- [ ] TradingView Lightweight Charts integration
- [ ] Advanced alert system
- [ ] Custom indicator library
- [ ] Portfolio tracking
- [ ] Backtest results visualization
- [ ] Multi-timeframe analysis
- [ ] Price alerts

## Troubleshooting

### API Connection Issues

- Ensure backend is running on the configured `NEXT_PUBLIC_API_URL`
- Check CORS settings on the backend
- Verify API endpoints return correct data structure

### Supabase Connection Issues

- Verify URL and key in `.env.local`
- Check Supabase project is active
- Ensure authentication is properly configured

### Styling Issues

- Clear `.next` folder: `rm -rf .next`
- Rebuild: `npm run build`
- Restart dev server

## License

MIT

## Support

For issues and questions, please check the project documentation or reach out to the development team.
