"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.DateHelper = void 0;
const candleTimeFrame_model_1 = require("../models/candleTimeFrame.model");
class DateHelper {
    static formatDateIST() {
        // Helper to convert UTC date to IST parts
        function getISTDateParts(date) {
            const istDate = new Date(date.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
            const year = istDate.getFullYear().toString();
            const month = String(istDate.getMonth() + 1).padStart(2, "0");
            const day = String(istDate.getDate()).padStart(2, "0");
            const hours = String(istDate.getHours()).padStart(2, "0");
            const minutes = String(istDate.getMinutes()).padStart(2, "0");
            return { year, month, day, hours, minutes };
        }
        const now = new Date();
        // toDate = 1 minute ago
        const toDate = new Date(now.getTime() - 1 * 60 * 1000);
        const toParts = getISTDateParts(toDate);
        // fromDate = 399 days ago
        const fromDate = new Date(now.getTime() - 399 * 24 * 60 * 60 * 1000);
        const fromParts = getISTDateParts(fromDate);
        const timeFrame = new candleTimeFrame_model_1.CandleTimeFrame();
        timeFrame.fromdate = `${fromParts.year}-${fromParts.day}-${fromParts.month} ${fromParts.hours}:${fromParts.minutes}`;
        timeFrame.todate = `${toParts.year}-${toParts.day}-${toParts.month} ${toParts.hours}:${toParts.minutes}`;
        return timeFrame;
    }
}
exports.DateHelper = DateHelper;
//# sourceMappingURL=date.helper.js.map