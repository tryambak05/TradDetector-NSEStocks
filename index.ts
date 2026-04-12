import moment from "moment-timezone";
import * as fs from "fs";

// models
import { NSEIndex } from "./models/NSEIndex";
import { MarketSecurityData } from "./models/market-security-data.model";
import { MarketResponse } from "./models/MarketResponse";
import { StockMarketMoverResponse } from "./models/StockMarketMoverResponse";
import { IndexListResponse } from "./models/f_and_o_stocklist.model";
import { StockHeatMap } from "./models/stock-heatmap.model";

// services
import { NseService } from "./services/nse.service";
import { Logger } from "./services/logger.service";
import { AngelBrokingService } from "./services/angelbrocking.service";
import { logDataToDailyFile } from "./logger";

const logger = new Logger();
// Simulating stock logging
logger.info("Running NSE Future Stock Scanner");

import cron from "node-cron";
import { StockBreakoutData } from "./models/stock-breakout-data.model";

const apiAllIndicesUrl = "https://www.nseindia.com/api/allIndices";
const apiLoosersUrl =
  "https://www.nseindia.com/api/live-analysis-variations?index=loosers";
const apiGainersUrl =
  "https://www.nseindia.com/api/live-analysis-variations?index=gainers";
const apiIndexWiseStock = `https://www.nseindia.com/api/NextApi/apiClient/indexTrackerApi?functionName=getTopFiveStock&&flag=L&&index=${0}`;

const apiUrl =
  "https://www.nseindia.com/api/live-analysis-variations?index=gainers";

let indexPermormances: NSEIndex[] = [];

async function run() {
  try {
    const nseService = new NseService();

    // 1. Step Index Performance Report
    // let indexPermormanceData = await nseService.nsemarketdata(apiAllIndicesUrl);
    // indexPermormanceData = indexPermormanceData.data;

    // var advanceAndDeclineRatioIndex: NSEIndex =
    //   nseService.getFinalTopIndex(indexPermormanceData);

    // let headMapUrl = `https://www.nseindia.com/api/NextApi/apiClient/indexTrackerApi?functionName=getIndicesHeatMap&&index=${encodeURIComponent(
    //   advanceAndDeclineRatioIndex.indexSymbol
    // )}`;

    // let headMapData = await nseService.nsemarketdata(headMapUrl);

    // var stockInTrending = nseService.getTop5ByMarketSentiment(headMapData.data);

    // 2. Step Top 20 Performance Report
    const [gainersData, loosersData] = await Promise.all([
      nseService.nsemarketdata(apiGainersUrl),
      nseService.nsemarketdata(apiLoosersUrl),
    ]);

    const gainersTop20Records = gainersData?.FOSec?.data;
    const loosersTop20Records = loosersData?.FOSec?.data;
    if (gainersTop20Records && loosersTop20Records) {
      
      const top20MixedList = (() => {
        const sortedNegatives = loosersTop20Records
          .filter((record: { perChange: number }) => record.perChange < 0)
          .sort(
            (
              a: { symbol: string; perChange: number },
              b: { symbol: string; perChange: number }
            ) => a.perChange - b.perChange
          );

        const sortedPositives = gainersTop20Records
          .filter((record: { perChange: number }) => record.perChange > 0)
          .sort(
            (
              a: { symbol: string; perChange: number },
              b: { symbol: string; perChange: number }
            ) => b.perChange - a.perChange
          );

        const result: { symbol: string; perChange: number }[] = [];

        for (let i = 0; i < 20; i++) {
          if (sortedNegatives[i])
            result.push({
              symbol: sortedNegatives[i].symbol,
              perChange: sortedNegatives[i].perChange,
            });
          if (sortedPositives[i])
            result.push({
              symbol: sortedPositives[i].symbol,
              perChange: sortedPositives[i].perChange,
            });
          if (result.length >= 20) break; // Stop at 20 records
        }

        return result.slice(0, 20); // In case it exceeds 20
      })();

      try {
        logDataToDailyFile(gainersTop20Records, 'advance');
        logDataToDailyFile(loosersTop20Records, 'declined');
      } catch (error) {
        console.log("error in log file");
      }

      const advanceSum = gainersTop20Records.reduce(
        (sum: number, stock: any) => sum + Number(stock.perChange || 0),
        0
      );
      const declineSum = loosersTop20Records.reduce(
        (sum: number, stock: any) => sum + Number(stock.perChange || 0),
        0
      );

      // if (stockInTrending) {
      //   console.table(stockInTrending);

      //   Logger.htmlTableDual(
      //     stockInTrending,
      //     ["symbol", "change", "pchange"],
      //     top20MixedList,
      //     ["symbol", "perChange"],
      //     advanceAndDeclineRatioIndex.indexSymbol,
      //     "Intraday Breakout",
      //     "NSE Stock Future Scanner",
      //     0,
      //     advanceSum > Math.abs(declineSum) ? advanceSum : declineSum,
      //     "desc"
      //   );
      // }

      Logger.htmlTableDual(
        gainersTop20Records,
        ["symbol", "perChange"],
        loosersTop20Records,
        ["symbol", "perChange"],
        "Top 20 Gainers",
        "Top 20 Loosers",
        "NSE Stock Top Advance or Declined",
        advanceSum,
        declineSum,
        "desc"
      );
    }

    // below smallcap, modcap and largecap f&o stocks scan
    // let fandOMutiCapStockList: StockHeatMap[] = [];
    // let nifty500MutiCap = await nseService.nsemarketdata(
    //   "https://www.nseindia.com/api/NextApi/apiClient/indexTrackerApi?functionName=getIndicesHeatMap&&index=NIFTY500%20MULTICAP"
    // );

    // const jsonData = fs.readFileSync("./static/f_and_o_data.json", "utf8");
    // const parsedData: IndexListResponse = JSON.parse(jsonData);

    // if (nifty500MutiCap.data) {
    //   nifty500MutiCap.data.array.forEach((stockHeadMapRecord: StockHeatMap) => {

    //     const exists = parsedData.data.UnderlyingList.some(
    //       (item: { symbol: string }) =>
    //         item.symbol === stockHeadMapRecord.symbol
    //     );

    //     if(exists){
    //       fandOMutiCapStockList.push(stockHeadMapRecord);
    //     }

    //   });

    //   if(fandOMutiCapStockList){
    //     let stockBreakoutData: StockBreakoutData[] | null = await new AngelBrokingService().processStocks(fandOMutiCapStockList);

    //     if(stockBreakoutData){
    //       console.table(stockBreakoutData);
    //     }
    //   }

    // }
  } catch (error) {
    console.error(error);
  }
}

// run();

const isTest = false;
const marketTime = "*/3 9-15 * * 1-5";
const allTime = "*/2 * * * *";

cron.schedule(
  isTest ? allTime : marketTime,
  () => {
    if (isTest) {
      run(); // No time check in test mode
      return;
    }

    const now = moment().tz("Asia/Kolkata");
    const hour = now.hour();
    const minute = now.minute();

    const isInMarketHours =
      (hour === 9 && minute >= 15) || // 9:15 to 9:59
      (hour > 9 && hour < 15) || // 10:00 to 14:59
      (hour === 15 && minute <= 30); // 15:00 to 15:30

    if (isInMarketHours) {
      run();
    }
  },
  {
    timezone: "Asia/Kolkata",
  }
);
