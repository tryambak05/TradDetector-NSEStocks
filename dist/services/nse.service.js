"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.NseService = void 0;
const puppeteer_1 = __importDefault(require("puppeteer"));
const environment_1 = require("../config/environment");
class NseService {
    constructor() { }
    async nsemarketdata(apiUrl) {
        // const browser = await puppeteer.launch({
        //   headless: true,
        //   args: ["--no-sandbox", "--disable-setuid-sandbox"],
        // });
        const browser = await puppeteer_1.default.launch({
            headless: true,
            executablePath: "/usr/bin/google-chrome", // or chromium
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
        });
        try {
            const page = await browser.newPage();
            await page.setUserAgent(environment_1.environment.userAgent);
            await page.goto(environment_1.environment.baseUrl, {
                waitUntil: "networkidle2",
                timeout: 60000,
            });
            // Wait a little to make sure everything is loaded
            await new Promise((resolve) => setTimeout(resolve, 2000));
            const apiResponse = await page.evaluate(async (url) => {
                const response = await fetch(url, {
                    method: "GET",
                    headers: {
                        Accept: "application/json",
                        "X-Requested-With": "XMLHttpRequest",
                        Referer: "https://www.nseindia.com/",
                    },
                });
                return await response.json();
            }, apiUrl);
            return apiResponse;
        }
        catch (error) {
            console.error(`❌ Error fetching NSE data for: ${apiUrl}`, error);
            return null;
        }
        finally {
            await browser.close();
        }
    }
    getTopByAdvanceDecline(data) {
        const grouped = {};
        // Step 1: Group by 'key'
        for (const record of data) {
            if (!grouped[record.key])
                grouped[record.key] = [];
            grouped[record.key].push(record);
        }
        const result = {};
        // Step 2: For each group, compute advance/decline and pick top one
        for (const [key, records] of Object.entries(grouped)) {
            const advances = records.filter((r) => r.percentChange > 0);
            const declines = records.filter((r) => r.percentChange < 0);
            if (advances.length > declines.length) {
                // Get top advancer
                const topAdvancer = advances.sort((a, b) => b.percentChange - a.percentChange)[0];
                result[key] = topAdvancer;
            }
            else {
                // Get top decliner
                const topDecliner = declines.sort((a, b) => a.percentChange - b.percentChange)[0];
                result[key] = topDecliner;
            }
        }
        return result;
    }
    getFinalTopIndex(data) {
        const grouped = {};
        // Group by key
        for (const record of data) {
            if (!grouped[record.key])
                grouped[record.key] = [];
            if (record.index == "NIFTY AUTO" || record.index == "NIFTY INDIA DEFENCE" || record.index == "NIFTY REALTY" ||
                record.index == "NIFTY IT" || record.index == "NIFTY PSU BANK" || record.index == "NIFTY FIN SERVICE" ||
                record.index == "NIFTY PHARMA" || record.index == "NIFTY FMCG" || record.index == "NIFTY METAL" ||
                record.index == "NIFTY ENERGY" || record.index == "NIFTY PVT BANK" || record.index == "NIFTY INFRASTRUCTURE" ||
                record.index == "NIFTY COMMODITIES" || record.index == "NIFTY INDIA CONSUMPTION" || record.index == "NIFTY MID SELECT" ||
                record.index == "NIFTY PSE" || record.index == "NIFTY SERVICES SECTOR" || record.index == "NIFTY FINANCIAL SERVICES 25/50" ||
                record.index == "NIFTY CONSUMER DURABLES" || record.index == "NIFTY HEALTHCARE INDEX" || record.index == "NIFTY OIL & GAS" ||
                record.index == "NIFTY INDIA MANUFACTURING" || record.index == "NIFTY EV & NEW AGE AUTOMOTIVE" || record.index == "NIFTY BANK" ||
                record.index == "NIFTY NEXT 50" || record.index == "NIFTY 50" || record.index == "NIFTY 200" ||
                record.index == "NIFTY MIDCAP 150" || record.index == "NIFTY SMALLCAP 100" || record.index == "NIFTY500 MULTICAP 50:25:25" ||
                record.index == "Nifty India Tourism") {
                grouped[record.key].push(record);
            }
        }
        const topByKey = [];
        // Get top advancer or decliner in each key
        for (const [key, records] of Object.entries(grouped)) {
            const advances = records.filter((r) => r.percentChange > 0);
            const declines = records.filter((r) => r.percentChange < 0);
            if (advances.length > declines.length) {
                topByKey.push([...advances].sort((a, b) => b.percentChange - a.percentChange)[0]);
            }
            else {
                topByKey.push([...declines].sort((a, b) => a.percentChange - b.percentChange)[0]);
            }
        }
        // Now do second-level analysis
        const secondAdvances = topByKey.filter((r) => r.percentChange > 0);
        const secondDeclines = topByKey.filter((r) => r.percentChange < 0);
        if (secondAdvances.length > secondDeclines.length) {
            return [...secondAdvances].sort((a, b) => b.percentChange - a.percentChange)[0];
        }
        else {
            return [...secondDeclines].sort((a, b) => a.percentChange - b.percentChange)[0];
        }
    }
    getTop5Stocks(data, type) {
        if (type === "advancers") {
            return data
                .filter((stock) => stock.pchange > 0)
                .sort((a, b) => b.pchange - a.pchange)
                .slice(0, 5);
        }
        else {
            return data
                .filter((stock) => stock.pchange < 0)
                .sort((a, b) => a.pchange - b.pchange)
                .slice(0, 5);
        }
    }
    getTop5ByMarketSentiment(data) {
        if (data == null || data == undefined) {
            return [];
        }
        const advancers = data.filter((stock) => stock.pchange > 0);
        const decliners = data.filter((stock) => stock.pchange < 0);
        if (advancers.length > decliners.length) {
            return advancers.sort((a, b) => b.pchange - a.pchange).slice(0, 10);
        }
        else {
            return decliners.sort((a, b) => a.pchange - b.pchange).slice(0, 10);
        }
    }
    calculateMarketMovement(data) {
        const advances = data.filter(stock => stock.perChange > 0);
        const declines = data.filter(stock => stock.perChange < 0);
        const advanceSum = advances.reduce((sum, stock) => sum + stock.perChange, 0);
        const declineSum = declines.reduce((sum, stock) => sum + stock.perChange, 0); // negative value
        if (Math.abs(advanceSum) > Math.abs(declineSum)) {
            return {
                status: 'Advance',
                totalChange: advanceSum.toFixed(2),
                data: advances.sort((a, b) => b.perChange - a.perChange) // Descending positive
            };
        }
        else if (Math.abs(declineSum) > Math.abs(advanceSum)) {
            return {
                status: 'Decline',
                totalChange: declineSum.toFixed(2),
                data: declines.sort((a, b) => a.perChange - b.perChange) // More negative first
            };
        }
        else {
            return {
                status: 'Neutral',
                totalChange: "0",
                data: []
            };
        }
    }
}
exports.NseService = NseService;
//# sourceMappingURL=nse.service.js.map