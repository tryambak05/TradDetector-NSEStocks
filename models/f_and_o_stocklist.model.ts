export interface IndexItem {
  underlying: string;
  symbol: string;
  serialNumber: number;
}

export interface UnderlyingItem {
  underlying: string;
  symbol: string;
  serialNumber: number;
}

export interface IndexListResponse {
  data: {
    IndexList: IndexItem[];
    UnderlyingList: UnderlyingItem[];
  };
}