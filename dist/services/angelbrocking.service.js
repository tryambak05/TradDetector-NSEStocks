"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.AngelBrokingService = void 0;
const axios_1 = __importDefault(require("axios"));
const getCandleData_request_model_1 = require("../models/getCandleData.request.model");
const CandleInterval_1 = require("../models/CandleInterval");
const tradconfig_model_1 = require("../models/tradconfig.model");
const date_helper_1 = require("../helpers/date.helper");
const totp_generator_1 = require("totp-generator");
const moment_1 = __importDefault(require("moment"));
var LocalStorage = require("node-localstorage").LocalStorage, localStorage = new LocalStorage("./scratch");
class AngelBrokingService {
    //
    delay(ms) {
        return new Promise((resolve) => setTimeout(resolve, ms));
    }
    async getCandleData(token, tradConfig, getCandleDataRequest) {
        const timeFrame = date_helper_1.DateHelper.formatDateIST();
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
            const response = await (0, axios_1.default)(config);
            const result = response.data.data;
            return result;
        }
        catch (err) {
            console.error(`❌ ERROR: readCandleData(${getCandleDataRequest.symboltoken}):\n`, err);
            return null;
        }
    }
    async processStocks(heatMapStocks) {
        let TOTPTOKEN = 0;
        let stockBreakoutData = [];
        if (!localStorage.getItem("TradToken")) {
            const { otp } = totp_generator_1.TOTP.generate("TMH5PBEMKAVXEH7RJZPR6GE36A", {
                digits: 6,
            });
            TOTPTOKEN = parseInt(otp);
            console.log(`TOTP ${TOTPTOKEN}`);
        }
        var tradConfig = AngelBrokingService.getTradConfig(TOTPTOKEN);
        AngelBrokingService.generateToken(tradConfig);
        AngelBrokingService.getSymbolByStocks();
        const allSymbol = JSON.parse(localStorage.getItem("AllSymbol") || "[]");
        for (let i = 0; i < heatMapStocks.length; i++) {
            let getCandleDataStrikeRequest = new getCandleData_request_model_1.GetCandleDataRequest();
            const matchedSymbol = allSymbol.find((s) => s.symbol === heatMapStocks[i].symbol);
            if (matchedSymbol) {
                let candleTimeFrame = date_helper_1.DateHelper.formatDateIST();
                getCandleDataStrikeRequest.exchange = matchedSymbol.exch_seg;
                getCandleDataStrikeRequest.symboltoken = matchedSymbol.token;
                getCandleDataStrikeRequest.interval = CandleInterval_1.CandleInterval.ONE_DAY;
                getCandleDataStrikeRequest.fromdate = candleTimeFrame.fromdate;
                getCandleDataStrikeRequest.todate = candleTimeFrame.todate;
                var stockLTP = heatMapStocks[i].lastPrice;
                var isNegative = heatMapStocks[i].pchange < 0;
                let candleData = await this.getCandleData(localStorage.getItem("TradToken"), tradConfig, getCandleDataStrikeRequest);
                let stockBreakoutRecord = AngelBrokingService.getBreakoutDetails(candleData, stockLTP, isNegative, heatMapStocks[i].symbol, heatMapStocks[i].pchange);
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
    static getBreakoutDetails(response, stockLtp, negative, stockName, perChange) {
        if (!response.data || response.data.length === 0)
            return null;
        const today = (0, moment_1.default)().tz("Asia/Kolkata").startOf("day");
        for (let i = 0; i < response.data.length; i++) {
            const candle = response.data[i];
            const candleTimestamp = candle[0];
            const candleLow = candle[3];
            const candleHigh = candle[2];
            if (stockLtp < candleLow && negative) {
                const candleDate = (0, moment_1.default)(candleTimestamp)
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
                const candleDate = (0, moment_1.default)(candleTimestamp)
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
    static clearToken() {
        localStorage.removeItem("TradToken");
        localStorage.removeItem("AllSymbol");
    }
    static getTradConfig(totp) {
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
        return new tradconfig_model_1.TradConfig();
    }
    static generateToken(treadingConfig) {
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
            (0, axios_1.default)(config)
                .then((response) => {
                console.log(response.data);
                if (response.data.data) {
                    localStorage.setItem("TradToken", response.data.data.jwtToken);
                }
            })
                .catch((error) => {
                console.log(error);
            });
        }
        else {
            localStorage.getItem("TradToken");
        }
    }
    static getAllSymbol() {
        if (!localStorage.getItem("AllSymbol")) {
            var config = {
                method: "get",
                url: "https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json",
            };
            (0, axios_1.default)(config)
                .then((response) => {
                var data = response.data;
                var found = data.filter((record) => {
                    return (record.name === "BANKNIFTY" ||
                        record.name === "NIFTY" ||
                        record.name === "FINNIFTY" ||
                        record.name === "MIDCPNIFTY" ||
                        record.name === "SENSEX" ||
                        record.name === "BANKEX");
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
            (0, axios_1.default)(config)
                .then((response) => {
                var data = response.data;
                var found = data.filter((record) => {
                    return (record.expiry == "" &&
                        record.exch_seg == "NSE" &&
                        record.instrumenttype == "");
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
exports.AngelBrokingService = AngelBrokingService;
//# sourceMappingURL=angelbrocking.service.js.map