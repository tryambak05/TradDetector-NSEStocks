export interface MarketSecurityData {
  legends: [string, string][];
  [key: string]: LegendData | [string, string][];

  NIFTY: LegendData;
  BANKNIFTY: LegendData;
  NIFTYNEXT50: LegendData;
  SecGtr20: LegendData;
  SecLwr20: LegendData;
  FOSec: LegendData;
  allSec: LegendData;
}

export interface LegendData {
  data: SecurityData[];
  timestamp: string;
}

export interface SecurityData {
  symbol: string;
  series: string;
  open_price: number;
  high_price: number;
  low_price: number;
  ltp: number; // Last Traded Price
  prev_price: number;
  net_price: number;
  trade_quantity: number;
  turnover: number;
  market_type: string;
  ca_ex_dt: string;
  ca_purpose: string;
  perChange: number;
}
