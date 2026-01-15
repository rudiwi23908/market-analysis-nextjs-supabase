
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Env vars missing');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function verifyAnalysisQuery() {
  console.log('Verifying Analysis Query Logic...');
  console.log('---------------------------------');

  const symbol = 'BTCUSDT';
  const timeframes = ['1m', '5m', '15m', '30m'];
  
  const requiredCounts = {
    '1m': 500,
    '5m': 300,
    '15m': 200,
    '30m': 150,
    '1h': 100,
    '4h': 100,
    '1d': 100,
  };

  for (const tf of timeframes) {
    const limit = requiredCounts[tf] || 500;
    
    // Simulate the exact query in app/api/analysis/[symbol]/route.ts
    const { data: candlesRaw, error } = await supabase
      .from("candles")
      .select("*")
      .eq("symbol", symbol)
      .eq("timeframe", tf)
      .order("open_time", { ascending: false }) // Get latest first
      .limit(limit);
      
    if (error) {
      console.error(`Error fetching ${tf}:`, error.message);
      continue;
    }

    const count = candlesRaw ? candlesRaw.length : 0;
    const status = count > limit ? "TOO MANY" : (count === limit ? "EXACT (LIMIT APPLIED)" : "UNDER LIMIT");
    
    console.log(`[${symbol} ${tf}]`);
    console.log(`  Required Limit : ${limit}`);
    console.log(`  Fetched Count  : ${count}`);
    console.log(`  Status         : ${status}`);
    
    if (candlesRaw.length > 0) {
       console.log(`  Latest Candle  : ${new Date(candlesRaw[0].open_time).toISOString()}`);
       console.log(`  Oldest Candle  : ${new Date(candlesRaw[candlesRaw.length - 1].open_time).toISOString()}`);
    }
    console.log('');
  }
}

verifyAnalysisQuery();
