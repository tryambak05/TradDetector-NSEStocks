export interface MarketResponse {
  data: MarketData;
}

export interface MarketData {
  topGainers: StockInfo[];
  topLoosers: StockInfo[];
  mostActiveValue: any[];
  mostActiveVolume: any[];
  volumeSpurtsValue: any[];
  etfWatchValue: any[];
  fiftyTwoWeekHigh: any[];
  fiftyTwoWeekLow: any[];
  timestamp: string;
}

export interface StockInfo {
  symbol: string;
  series: string;
  openPrice: number;
  highPrice: number;
  lowPrice: number;
  lastPrice: number;
  previousClose: number;
  change: number;
  totalTradedVolume: number;
  mktType: string;
  caExDt: string;
  caPurpose: string;
  basePrice: number;
  averagePrice: number;
  totalTradedValue: number;
  pchange: number;
  ppriceBand: string | null;
}
