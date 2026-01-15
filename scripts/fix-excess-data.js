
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

async function fixExcessData() {
  console.log('Starting DB Cleanup...');

  // 1. Get all symbols
  const { data: symbols, error: symError } = await supabase
    .from('trading_pairs')
    .select('symbol');
    
  if (symError) {
    console.error('Error getting symbols:', symError);
    // Fallback to mentioned symbols if table empty/error
    return processSymbols([{symbol: 'BTCUSDT'}, {symbol: 'ETHUSDT'}]);
  }

  if (symbols && symbols.length > 0) {
    await processSymbols(symbols);
  } else {
    // Fallback
    await processSymbols([{symbol: 'BTCUSDT'}, {symbol: 'ETHUSDT'}]);
  }
}

async function processSymbols(symbolsList) {
  const requiredCounts = {
    '1m': 500,
    '5m': 300,
    '15m': 200,
    '30m': 150,
  };

  const timeframes = Object.keys(requiredCounts);

  for (const { symbol } of symbolsList) {
    console.log(`\nProcessing ${symbol}...`);
    
    for (const tf of timeframes) {
      const limit = requiredCounts[tf];

      // 1. Check current count
      const { count, error: countError } = await supabase
        .from('candles')
        .select('*', { count: 'exact', head: true })
        .eq('symbol', symbol)
        .eq('timeframe', tf);

      if (countError) {
        console.error(`Error counting ${symbol} ${tf}:`, countError.message);
        continue;
      }

      if (count <= limit) {
        console.log(`  ${tf}: OK (${count} <= ${limit})`);
        continue;
      }

      // 2. Find cutoff time
      // We want to keep the latest 'limit' candles.
      // So we find the open_time of the (limit)-th candle (descending).
      // Anything older than that time (lt) should be deleted.
      
      const { data: cutoffData, error: cutoffError } = await supabase
        .from('candles')
        .select('open_time')
        .eq('symbol', symbol)
        .eq('timeframe', tf)
        .order('open_time', { ascending: false })
        .range(limit - 1, limit - 1)
        .single();
        
      if (cutoffError || !cutoffData) {
        console.error(`  ${tf}: Could not find cutoff candle`, cutoffError);
        continue;
      }

      const cutoffTime = cutoffData.open_time;
      // console.log(`  ${tf}: Cutoff time is ${new Date(cutoffTime).toISOString()}`);

      // 3. Delete older
      const { error: deleteError, count: deletedCount } = await supabase
        .from('candles')
        .delete({ count: 'exact' })
        .eq('symbol', symbol)
        .eq('timeframe', tf)
        .lt('open_time', cutoffTime);

      if (deleteError) {
        console.error(`  ${tf}: Error deleting:`, deleteError.message);
      } else {
        console.log(`  ${tf}: Pruned ${count - limit} excess candles. (Original: ${count}, Limit: ${limit})`);
      }
    }
  }
}

fixExcessData();
