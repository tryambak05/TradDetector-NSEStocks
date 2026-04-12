import axios from "axios";

import { GetCandleDataResponse } from "../models/getCandleData.response.model";
import { GetCandleDataRequest } from "../models/getCandleData.request.model";
import { CandleInterval } from "../models/CandleInterval";
import { CandleTimeFrame } from "../models/candleTimeFrame.model";
import { TradBook } from "../models/tradbook.model";
import { TradConfig } from "../models/tradconfig.model";
import { StockHeatMap } from "../models/stock-heatmap.model";
import { Candle } from "../models/candle.model";
import { StockBreakoutData } from "../models/stock-breakout-data.model";

import { DateHelper } from "../helpers/date.helper";
import { TOTP } from "totp-generator";
import moment from "moment";

var LocalStorage = require("node-localstorage").LocalStorage,
  localStorage = new LocalStorage("./scratch");

export class AngelBrokingService {
  //
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  public async getCandleData(
    token: string,
    tradConfig: TradConfig,
    getCandleDataRequest: GetCandleDataRequest
  ): Promise<GetCandleDataResponse | null> {
    const timeFrame: CandleTimeFrame = DateHelper.formatDateIST();

    const getCandleJson = JSON.stringify({
      exchange: getCandleDataRequest.exchange,
      symboltoken: getCandleDataRequest.symboltoken,
      interval: getCandleDataRequest.interval,
      fromdate: timeFrame.fromdate,
      todate: timeFrame.todate,
    });

    const config = {
      method: "post",
      url: "https://apiconnect.angelone.in/rest/secure/angelbroking/historical/v1/getCandleData",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        Accept: "application/json",
        "X-UserType": "USER",
        "X-SourceID": "WEB",
        "X-ClientLocalIP": tradConfig.localIP,
        "X-ClientPublicIP": tradConfig.publicIP,
        "X-MACAddress": tradConfig.macAddress,
        "X-PrivateKey": tradConfig.privateKey,
      },
      data: getCandleJson,
    };

    try {
      const response = await axios(config);
      const result = response.data.data as GetCandleDataResponse;
      return result;
    } catch (err) {
      console.error(
        `❌ ERROR: readCandleData(${getCandleDataRequest.symboltoken}):\n`,
        err
      );

      return null;
    }
  }

  public async processStocks(heatMapStocks: StockHeatMap[]): Promise<StockBreakoutData[] | null> {
    let TOTPTOKEN = 0;
    let stockBreakoutData: StockBreakoutData[] = [];
    if (!localStorage.getItem("TradToken")) {
      const { otp } = TOTP.generate("TMH5PBEMKAVXEH7RJZPR6GE36A", {
        digits: 6,
      });
      TOTPTOKEN = parseInt(otp);
      console.log(`TOTP ${TOTPTOKEN}`);
    }

    var tradConfig = AngelBrokingService.getTradConfig(TOTPTOKEN);
    AngelBrokingService.generateToken(tradConfig);
    AngelBrokingService.getSymbolByStocks();

    const allSymbol = JSON.parse(
      localStorage.getItem("AllSymbol") || "[]"
    ) as TradBook[];

    for (let i = 0; i < heatMapStocks.length; i++) {
      let getCandleDataStrikeRequest = new GetCandleDataRequest();

      const matchedSymbol = allSymbol.find(
        (s) => s.symbol === heatMapStocks[i].symbol
      );

      if (matchedSymbol) {
        let candleTimeFrame = DateHelper.formatDateIST();

        getCandleDataStrikeRequest.exchange = matchedSymbol.exch_seg;
        getCandleDataStrikeRequest.symboltoken = matchedSymbol.token;
        getCandleDataStrikeRequest.interval = CandleInterval.ONE_DAY;
        getCandleDataStrikeRequest.fromdate = candleTimeFrame.fromdate;
        getCandleDataStrikeRequest.todate = candleTimeFrame.todate;

        var stockLTP = heatMapStocks[i].lastPrice;
        var isNegative = heatMapStocks[i].pchange < 0;

        let candleData: any | null = await this.getCandleData(
          localStorage.getItem("TradToken"),
          tradConfig,
          getCandleDataStrikeRequest
        );

        let stockBreakoutRecord = AngelBrokingService.getBreakoutDetails(
          candleData,
          stockLTP,
          isNegative,
          heatMapStocks[i].symbol,
          heatMapStocks[i].pchange
        );

        if (stockBreakoutRecord) {
          stockBreakoutData.push(stockBreakoutRecord);
        }
      }

      if (i < heatMapStocks.length - 1) {
        await this.delay(1000); // 1 req/sec
      }
    }
    console.log("✅ Finished processing all stocks.");

    return stockBreakoutData;
  }

  static getBreakoutDetails(
    response: GetCandleDataResponse,
    stockLtp: number,
    negative: boolean,
    stockName: string,
    perChange: number
  ): StockBreakoutData | null {
    if (!response.data || response.data.length === 0) return null;

    const today = moment().tz("Asia/Kolkata").startOf("day");

    for (let i = 0; i < response.data.length; i++) {
      const candle = response.data[i];
      const candleTimestamp = candle[0];
      const candleLow = candle[3];

      const candleHigh = candle[2];

      if (stockLtp < candleLow && negative) {
        const candleDate = moment(candleTimestamp)
          .tz("Asia/Kolkata")
          .startOf("day");
        const daysAgo = today.diff(candleDate, "days");

        return {
          symbol: stockName,
          pchange: perChange,
          daysBreakout: daysAgo,
        };
      }

      if (stockLtp > candleHigh && !negative) {
        const candleDate = moment(candleTimestamp)
          .tz("Asia/Kolkata")
          .startOf("day");
        const daysAgo = today.diff(candleDate, "days");

        return {
          symbol: stockName,
          pchange: perChange,
          daysBreakout: daysAgo,
        };
      }
    }

    return null; // No breakout found
  }

  static clearToken(): void {
    localStorage.removeItem("TradToken");
    localStorage.removeItem("AllSymbol");
  }

  static getTradConfig(totp: number): TradConfig {
    if (!localStorage.getItem("TradConfig")) {
      return {
        clientCode: "AAAB139125",
        pin: "2810",
        localIP: "192.168.1.11",
        publicIP: "106.201.122.2",
        macAddress: "00-FF-39-0A-6B-9D",
        privateKey: "8uFHorRo", // CieY8lat
        totp: totp, // totp Need to pass
      };
    }

    return new TradConfig();
  }

  static generateToken(treadingConfig: TradConfig) {
    if (!localStorage.getItem("TradToken")) {
      console.log("generating new token");
      var data = JSON.stringify({
        clientcode: treadingConfig.clientCode,
        password: treadingConfig.pin,
        totp: treadingConfig.totp,
      });

      var config = {
        method: "post",
        url: "https://apiconnect.angelone.in/rest/auth/angelbroking/user/v1/loginByPassword",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "X-UserType": "USER",
          "X-SourceID": "WEB",
          "X-ClientLocalIP": treadingConfig.localIP,
          "X-ClientPublicIP": treadingConfig.publicIP,
          "X-MACAddress": treadingConfig.macAddress,
          "X-PrivateKey": treadingConfig.privateKey,
        },
        data: data,
      };

      axios(config)
        .then((response: any) => {
          console.log(response.data);
          if (response.data.data) {
            localStorage.setItem("TradToken", response.data.data.jwtToken);
          }
        })
        .catch((error: any) => {
          console.log(error);
        });
    } else {
      localStorage.getItem("TradToken");
    }
  }

  static getAllSymbol() {
    if (!localStorage.getItem("AllSymbol")) {
      var config = {
        method: "get",
        url: "https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json",
      };

      axios(config)
        .then((response: any) => {
          var data = response.data as TradBook[];
          var found = data.filter((record: TradBook) => {
            return (
              record.name === "BANKNIFTY" ||
              record.name === "NIFTY" ||
              record.name === "FINNIFTY" ||
              record.name === "MIDCPNIFTY" ||
              record.name === "SENSEX" ||
              record.name === "BANKEX"
            );
          });

          var symbols = JSON.stringify(found);
          localStorage.setItem("AllSymbol", symbols);
        })
        .catch(function (error) {
          console.log(error);
        });
    }
  }

  static getSymbolByStocks() {
    if (!localStorage.getItem("AllSymbol")) {
      var config = {
        method: "get",
        url: "https://margincalculator.angelone.in/OpenAPI_File/files/OpenAPIScripMaster.json",
      };

      axios(config)
        .then((response: any) => {
          var data = response.data as TradBook[];
          var found = data.filter((record: TradBook) => {
            return (
              record.expiry == "" &&
              record.exch_seg == "NSE" &&
              record.instrumenttype == ""
            );
          });

          var symbols = JSON.stringify(found);
          localStorage.setItem("AllSymbol", symbols);
        })
        .catch(function (error) {
          console.log(error);
        });
    }
  }
}
