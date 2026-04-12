export interface StockHeatMap {
  symbol: string;
  identifier: string;
  series: string;
  marketType: string;
  lastPrice: number;
  change: number;
  pchange: number;
  vWAP: number;
  high: number;
  low: number;
  tradedVolume: number;
  tradedValue: number;
  vwap: number;
}
