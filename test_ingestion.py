#!/usr/bin/env python3
"""
Test script untuk fitur ingestion Next.js app
"""
import requests
import time
import json
from datetime import datetime

BASE_URL = "http://localhost:3000"

def print_section(title):
    print("\n" + "="*60)
    print(f"  {title}")
    print("="*60)

def test_pairs_list():
    """Test 1: Get list of trading pairs"""
    print_section("TEST 1: Get Trading Pairs List")
    
    url = f"{BASE_URL}/api/pairs"
    print(f"📡 GET {url}")
    
    try:
        response = requests.get(url, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS - Found {len(data)} pairs")
            if data:
                print(f"Sample pairs: {[p['symbol'] for p in data[:5]]}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_ingest_candles(symbol="BTCUSDT", interval="1m", limit=100):
    """Test 2: Ingest candles untuk symbol tertentu"""
    print_section(f"TEST 2: Ingest Candles - {symbol} {interval}")
    
    url = f"{BASE_URL}/api/ingest/{symbol}?interval={interval}&limit={limit}"
    print(f"📡 GET {url}")
    
    try:
        response = requests.get(url, timeout=30)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Total fetched: {data.get('totalFetched', 0)}")
            print(f"   Inserted: {data.get('inserted', 0)}")
            print(f"   Updated: {data.get('updated', 0)}")
            print(f"   Errors: {data.get('errors', 0)}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_data_status(symbol="BTCUSDT"):
    """Test 3: Check data status untuk symbol"""
    print_section(f"TEST 3: Check Data Status - {symbol}")
    
    url = f"{BASE_URL}/api/data-status/{symbol}"
    print(f"📡 GET {url}")
    
    try:
        response = requests.get(url, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Symbol: {data.get('symbol')}")
            print(f"   Timeframes:")
            for tf in data.get('timeframes', []):
                print(f"      {tf['interval']}: {tf['count']} candles")
                if tf.get('latest'):
                    latest_time = datetime.fromtimestamp(tf['latest']/1000)
                    print(f"         Latest: {latest_time}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_analysis(symbol="BTCUSDT"):
    """Test 4: Get analysis/indicators"""
    print_section(f"TEST 4: Get Analysis/Indicators - {symbol}")
    
    url = f"{BASE_URL}/api/analysis/{symbol}"
    print(f"📡 GET {url}")
    
    try:
        response = requests.get(url, timeout=15)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Symbol: {data.get('symbol')}")
            print(f"   Timeframe: {data.get('timeframe')}")
            print(f"   Candles Used: {data.get('data_candles_count')}")
            
            # Print Analysis Data
            print(f"   Price: {data.get('current_price')}")
            print(f"   RSI: {data.get('rsi')}")
            print(f"   MACD: {data.get('macd_value')} (Sig: {data.get('macd_signal')}, Hist: {data.get('macd_histogram')})")
            print(f"   Trend: {data.get('trend')} ({data.get('regime')})")
            print(f"   ADX: {data.get('adx')}")
            
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_continuous_start(symbol="BTCUSDT", intervals=["1m", "5m"]):
    """Test 5: Start continuous ingestion"""
    print_section(f"TEST 5: Start Continuous Ingestion - {symbol}")
    
    url = f"{BASE_URL}/api/continuous/start"
    payload = {
        "symbol": symbol,
        "intervals": intervals
    }
    print(f"📡 POST {url}")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Message: {data.get('message')}")
            print(f"   Jobs: {len(data.get('jobs', []))}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_continuous_status():
    """Test 6: Check continuous ingestion status"""
    print_section("TEST 6: Check Continuous Ingestion Status")
    
    url = f"{BASE_URL}/api/continuous/status"
    print(f"📡 GET {url}")
    
    try:
        response = requests.get(url, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Overall Status: {data.get('overallStatus', 'unknown')}")
            print(f"   Active Jobs: {len(data.get('jobs', []))}")
            
            for job in data.get('jobs', []):
                print(f"\n   Job: {job['symbol']} - {job.get('timeframes', [])}")
                print(f"      Status: {job['status']}")
                print(f"      Started: {job.get('started_at', 'N/A')}")
                if job.get('last_fetch_at'):
                    print(f"      Last Fetch: {job['last_fetch_at']}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def test_continuous_stop(symbol="BTCUSDT"):
    """Test 7: Stop continuous ingestion"""
    print_section(f"TEST 7: Stop Continuous Ingestion - {symbol}")
    
    url = f"{BASE_URL}/api/continuous/stop"
    payload = {"symbol": symbol}
    print(f"📡 POST {url}")
    print(f"Payload: {json.dumps(payload, indent=2)}")
    
    try:
        response = requests.post(url, json=payload, timeout=10)
        print(f"Status: {response.status_code}")
        
        if response.status_code == 200:
            data = response.json()
            print(f"✅ SUCCESS")
            print(f"   Message: {data.get('message')}")
            return data
        else:
            print(f"❌ FAILED - {response.text}")
            return None
    except Exception as e:
        print(f"❌ ERROR: {e}")
        return None

def main():
    print("\n" + "🚀"*30)
    print("   MARKET ANALYSIS INGESTION TEST SUITE")
    print("🚀"*30)
    
    # Test symbol to use
    test_symbol = "BTCUSDT"
    
    # Test 1: Get pairs list
    pairs = test_pairs_list()
    if not pairs:
        print("\n⚠️  WARNING: Cannot get pairs list, but continuing...")
    
    time.sleep(1)
    
    # Test 2: Ingest candles
    ingest_result = test_ingest_candles(test_symbol, "1m", 50)
    if not ingest_result:
        print("\n❌ CRITICAL: Ingestion failed, stopping tests")
        return
    
    time.sleep(2)
    
    # Test 3: Check data status
    status = test_data_status(test_symbol)
    if not status:
        print("\n⚠️  WARNING: Cannot get data status")
    
    time.sleep(1)
    
    # Test 4: Get analysis
    analysis = test_analysis(test_symbol)
    if not analysis:
        print("\n⚠️  WARNING: Cannot get analysis")
    
    time.sleep(1)
    
    # Test 5: Start continuous ingestion
    continuous = test_continuous_start(test_symbol, ["1m", "5m"])
    if continuous:
        time.sleep(3)
        
        # Test 6: Check status
        test_continuous_status()
        
        time.sleep(2)
        
        # Test 7: Stop continuous
        test_continuous_stop(test_symbol)
        
        time.sleep(1)
        
        # Verify stopped
        test_continuous_status()
    
    print_section("TEST SUMMARY")
    print("✅ Basic tests completed!")
    print("\nNOTE: Check the output above for any ❌ failures")
    print("If continuous ingestion is not working, check:")
    print("  1. Supabase connection (.env.local)")
    print("  2. Database schema (continuous_ingestion_jobs table)")
    print("  3. Background worker implementation")
    print("\n" + "🏁"*30 + "\n")

if __name__ == "__main__":
    main()
