export function formatDate(timestamp: number | string): string {
  if (!timestamp) return "N/A";
  const date =
    typeof timestamp === "string" ? new Date(timestamp) : new Date(timestamp);
  
  // Get WIB time (UTC+7) using toLocaleString
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  };
  
  const formatter = new Intl.DateTimeFormat("en-GB", options);
  const parts = formatter.formatToParts(date);
  
  const year = parts.find(p => p.type === "year")?.value;
  const month = parts.find(p => p.type === "month")?.value;
  const day = parts.find(p => p.type === "day")?.value;
  const hour = parts.find(p => p.type === "hour")?.value;
  const minute = parts.find(p => p.type === "minute")?.value;
  const second = parts.find(p => p.type === "second")?.value;
  
  return `${year}-${month}-${day} ${hour}:${minute}:${second} WIB`;
}

export function formatTime(timestamp: number | string): string {
  if (!timestamp) return "N/A";
  const date =
    typeof timestamp === "string" ? new Date(timestamp) : new Date(timestamp);
  
  const options: Intl.DateTimeFormatOptions = {
    timeZone: "Asia/Jakarta",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  };
  
  return new Intl.DateTimeFormat("en-GB", options).format(date);
}

export function formatNumber(num: number | undefined): string {
  if (num === undefined || num === null) return "0";
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
}

export function formatPrice(
  price: number | undefined,
  decimals: number = 4
): string {
  if (price === undefined || price === null) return "$0.00";
  return "$" + price.toFixed(decimals);
}

export function getPriceChange(candle: any): number {
  if (!candle.open || !candle.close) return 0;
  return ((candle.close - candle.open) / candle.open) * 100;
}

export function getPriceChangeClass(candle: any): string {
  const change = getPriceChange(candle);
  if (change > 0) return "positive";
  if (change < 0) return "negative";
  return "neutral";
}

export function getTrendLabel(trend: number | null): string {
  if (trend === 1) return "📈 Uptrend";
  if (trend === -1) return "📉 Downtrend";
  return "➡️ Ranging";
}

export function getTrendClass(trend: number | null): string {
  if (trend === 1) return "positive";
  if (trend === -1) return "negative";
  return "neutral";
}

export function getRegimeExplanation(regime: string | null): string {
  const regimes: { [key: string]: string } = {
    accumulation: "🟦 Distribution phase",
    uptrend: "🟩 Markup phase",
    distribution: "🟥 Markup exhaustion",
    downtrend: "🟪 Markdown phase",
  };
  return regimes[regime?.toLowerCase() || ""] || "";
}

export function getADXClass(adx: number | null): string {
  if (!adx) return "weak";
  if (adx > 40) return "very-strong";
  if (adx > 30) return "strong";
  if (adx > 20) return "moderate";
  return "weak";
}

export function getADXLabel(adx: number | null): string {
  if (!adx) return "No Data";
  if (adx > 40) return "Very Strong";
  if (adx > 30) return "Strong";
  if (adx > 20) return "Moderate";
  return "Weak";
}

export function getRelativeTimeAgo(timestamp: string | number): string {
  const date =
    typeof timestamp === "string" ? new Date(timestamp) : new Date(timestamp);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / 1000);
  const diffMins = Math.floor(diffSecs / 60);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `${diffDays} day${diffDays > 1 ? "s" : ""} ago`;
  if (diffHours > 0) return `${diffHours} hour${diffHours > 1 ? "s" : ""} ago`;
  if (diffMins > 0) return `${diffMins} minute${diffMins > 1 ? "s" : ""} ago`;
  return `${diffSecs} second${diffSecs !== 1 ? "s" : ""} ago`;
}
