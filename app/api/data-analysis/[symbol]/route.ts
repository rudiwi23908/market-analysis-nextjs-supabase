import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { generateDataAnalysis } from '@/lib/data-analysis';

export const dynamic = 'force-dynamic';

interface CandleRow {
  open_time: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

/**
 * GET /api/data-analysis/[symbol]
 * 
 * Generate comprehensive data analysis for a symbol
 * Includes: trend behavior, breakout analysis, session volatility
 */
export async function GET(
  request: NextRequest,
  { params }: { params: { symbol: string } }
) {
  const { symbol } = params;

  try {
    // Get timeframe from query params (default to 1h) — still used for legacy UI, but we fetch all TFs below
    const { searchParams } = new URL(request.url);
    const requestedTimeframe = searchParams.get('timeframe') || '1h';

    // Fetch 90 days of candles for all needed timeframes (1h/4h/1d)
    const ninetyDaysAgo = new Date();
    ninetyDaysAgo.setDate(ninetyDaysAgo.getDate() - 90);
    const cutoffMs = ninetyDaysAgo.getTime();

    const timeframes = ['1h', '4h', '1d'];

    const fetchTf = async (tf: string) => {
      const { data, error } = await supabase
        .from('candles')
        .select('open_time, open, high, low, close, volume')
        .eq('symbol', symbol)
        .eq('timeframe', tf)
        .gte('open_time', cutoffMs)
        .order('open_time', { ascending: true });
      if (error) throw error;
      return (data || []).map((c: any) => ({
        open_time: c.open_time,
        open: Number(c.open),
        high: Number(c.high),
        low: Number(c.low),
        close: Number(c.close),
        volume: Number(c.volume),
      }));
    };

    const candleMap: Record<string, CandleRow[]> = {};
    for (const tf of timeframes) {
      candleMap[tf] = await fetchTf(tf);
    }

    // If requested timeframe (legacy) has no data, short-circuit
    if (!candleMap[requestedTimeframe] || candleMap[requestedTimeframe].length === 0) {
      return NextResponse.json(
        {
          error: 'No data available',
          message: 'Please ingest data first using the Data Management page',
        },
        { status: 404 }
      );
    }

    // Generate analysis (uses multi-timeframe candles)
    const analysis = await generateDataAnalysis(candleMap, symbol);

    return NextResponse.json(analysis);

  } catch (error: any) {
    console.error('[DATA-ANALYSIS] Error:', error);
    return NextResponse.json(
      { 
        error: 'Analysis failed',
        message: error.message,
        stack: process.env.NODE_ENV === 'development' ? error.stack : undefined
      },
      { status: 500 }
    );
  }
}
