
const { createClient } = require('@supabase/supabase-js');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Error: Setup .env.local with NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function checkCounts() {
  console.log('Checking candle counts...');
  
  const results = {};
  const symbols = ['BTCUSDT', 'ETHUSDT'];
  const timeframes = ['1m', '5m', '15m', '30m', '1h', '4h', '1d'];
  
  const requiredCounts = {
    '1m': 500,
    '5m': 300,
    '15m': 200,
    '30m': 150,
  };

  for (const symbol of symbols) {
    results[symbol] = {};
    for (const tf of timeframes) {
      const { count, error } = await supabase
        .from('candles')
        .select('*', { count: 'exact', head: true })
        .eq('symbol', symbol)
        .eq('timeframe', tf);

      if (error) {
        console.error(`Error checking ${symbol} ${tf}:`, error.message);
        continue;
      }
      
      const required = requiredCounts[tf] || 100;
      results[symbol][tf] = {
        count,
        required,
        status: count > required ? 'EXCESS' : (count < required ? 'LOW' : 'EXACT')
      };
      
      console.log(`${symbol} ${tf}: ${count} candles (Required: ${required}) -> ${results[symbol][tf].status}`);
    }
  }
}

checkCounts();
