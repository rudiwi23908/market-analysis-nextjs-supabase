import axios from "axios";

const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const apiClient = axios.create({
  baseURL: apiUrl,
  timeout: 300000,
});

export async function getCandles(
  symbol: string,
  timeframe: string = "1m",
  limit: number = 100
) {
  try {
    const response = await apiClient.get(`/api/candles/${symbol}`, {
      params: { timeframe, limit },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching candles:", error);
    throw error;
  }
}

export async function getMarketAnalysis(
  symbol: string,
  timeframe: string = "1m"
) {
  try {
    const response = await apiClient.get(`/api/analysis/${symbol}`, {
      params: { timeframe },
    });
    return response.data;
  } catch (error) {
    console.error("Error fetching market analysis:", error);
    throw error;
  }
}

export async function getOrderBook(symbol: string) {
  try {
    const response = await apiClient.get(`/api/orderbook/${symbol}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching order book:", error);
    throw error;
  }
}

export async function getOpenInterest(symbol: string) {
  try {
    const response = await apiClient.get(`/api/openinterest/${symbol}`);
    return response.data;
  } catch (error) {
    console.error("Error fetching open interest:", error);
    throw error;
  }
}

export async function getPairs() {
  try {
    const response = await apiClient.get(`/api/pairs`);
    return response.data;
  } catch (error) {
    console.error("Error fetching pairs:", error);
    throw error;
  }
}

export default apiClient;
