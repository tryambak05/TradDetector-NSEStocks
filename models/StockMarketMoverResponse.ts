import { SecurityData } from './market-security-data.model';

export interface StockMarketMoverResponse {
    data: SecurityData[],
    totalChange: string,
    status: string
}
