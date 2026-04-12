"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const puppeteer_1 = __importDefault(require("puppeteer"));
async function runDebug() {
    console.log("🚀 Starting NSE Debug Script...");
    await new Promise(resolve => setTimeout(resolve, 5000));
    try {
        const browser = await puppeteer_1.default.launch({
            headless: true, // ✅ keep it simple for your TS version
            args: ["--no-sandbox", "--disable-setuid-sandbox"],
            // executablePath: "/usr/bin/google-chrome", // use if needed
        });
        console.log("✅ Browser launched");
        const page = await browser.newPage();
        // Debug User-Agent
        const userAgent = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";
        await page.setUserAgent(userAgent);
        console.log("✅ User-Agent set:", userAgent);
        console.log("🌐 Navigating to NSE...");
        await page.goto("https://www.nseindia.com", {
            waitUntil: "networkidle2",
            timeout: 60000,
        });
        console.log("✅ NSE homepage loaded");
        // 📸 Screenshot NSE homepage
        await page.screenshot({ path: "/tmp/nse-homepage.png", fullPage: true });
        console.log("📸 Saved screenshot: /tmp/nse-homepage.png");
        // Test general network access
        const googleStatus = await page.evaluate(async () => {
            return fetch("https://www.google.com", { method: "GET" })
                .then(r => r.status)
                .catch(err => "ERROR: " + err.message);
        });
        console.log("🌍 Google fetch status:", googleStatus);
        // Test NSE API fetch
        const apiUrl = "https://www.nseindia.com/api/live-analysis-variations?index=gainers";
        const apiData = await page.evaluate(async (url) => {
            try {
                const res = await fetch(url, {
                    headers: {
                        Accept: "application/json",
                        "X-Requested-With": "XMLHttpRequest",
                        Referer: "https://www.nseindia.com/",
                    },
                });
                return { status: res.status, json: await res.json() };
            }
            catch (err) {
                return { error: err.message };
            }
        }, apiUrl);
        console.log("📊 NSE API Response:", JSON.stringify(apiData, null, 2));
        // 📸 Screenshot after API call (maybe redirected/block page)
        await page.screenshot({ path: "/tmp/nse-after-api.png", fullPage: true });
        console.log("📸 Saved screenshot: /tmp/nse-after-api.png");
        await browser.close();
        console.log("✅ Browser closed, debug finished");
    }
    catch (err) {
        console.error("❌ Fatal Error:", err);
    }
}
runDebug();
//# sourceMappingURL=debug-nse.js.map