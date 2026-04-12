"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logger = void 0;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const dayjs_1 = __importDefault(require("dayjs"));
const utc_1 = __importDefault(require("dayjs/plugin/utc"));
const timezone_1 = __importDefault(require("dayjs/plugin/timezone"));
dayjs_1.default.extend(utc_1.default);
dayjs_1.default.extend(timezone_1.default);
class Logger {
    constructor(logDirRelative = "../logs") {
        this.logDir = path.join(__dirname, logDirRelative);
        this.ensureLogDirectoryExists();
    }
    ensureLogDirectoryExists() {
        if (!fs.existsSync(this.logDir)) {
            fs.mkdirSync(this.logDir, { recursive: true });
        }
    }
    getLogFilePath() {
        const date = new Date();
        const ddMMyyyy = date.toLocaleDateString("en-GB").split("/").join("");
        return path.join(this.logDir, `${ddMMyyyy}.log`);
    }
    writeToFile(content) {
        fs.appendFileSync(this.getLogFilePath(), content + "\n");
    }
    getTimestamp() {
        return new Date().toISOString();
    }
    info(message) {
        const log = `[${this.getTimestamp()}] INFO: ${message}`;
        console.log(log);
        this.writeToFile(log);
    }
    error(message) {
        const log = `[${this.getTimestamp()}] ERROR: ${message}`;
        console.error(log);
        this.writeToFile(log);
    }
    table(data, fields) {
        const timestamp = `[${this.getTimestamp()}]`;
        const tableData = data.map((item) => fields.reduce((obj, field) => {
            obj[field] = item[field];
            return obj;
        }, {}));
        // Format table manually
        const rows = [fields];
        for (const row of tableData) {
            rows.push(fields.map((f) => String(row[f] ?? "")));
        }
        const colWidths = fields.map((_, i) => Math.max(...rows.map((row) => row[i].length)));
        const formatRow = (row) => `| ${row.map((cell, i) => cell.padEnd(colWidths[i])).join(" | ")} |`;
        const line = `+${colWidths.map((w) => "-".repeat(w + 2)).join("+")}+`;
        const tableOutput = [
            line,
            formatRow(fields),
            line,
            ...rows.slice(1).map(formatRow),
            line,
        ].join("\n");
        const fullOutput = `${timestamp} TABLE:\n${tableOutput}`;
        console.log(fullOutput);
        this.writeToFile(fullOutput + "\n");
    }
    writeToTextFile(content) {
        const logDir = path.join(__dirname, "../logs"); // outside services/
        if (!fs.existsSync(logDir)) {
            fs.mkdirSync(logDir, { recursive: true });
        }
        const fileName = `${this.getTimestamp()
            .slice(0, 10)
            .replace(/-/g, "")}.txt`;
        const filePath = path.join(logDir, fileName);
        fs.appendFileSync(filePath, content + "\n", "utf8");
    }
    static htmlTableDual(data1, columns1, data2, columns2, indexName1 = "NIFTY", indexName2 = "BANKNIFTY", title = "Stock Log", total1, total2, sort = 'desc') {
        const istTime = (0, dayjs_1.default)().tz('Asia/Kolkata').format('YYYY-MM-DD HH:mm:ss');
        const fileDate = (0, dayjs_1.default)().tz('Asia/Kolkata').format('DDMMYYYY');
        const fileName = `stocklog-${fileDate}.html`;
        const outputDir = '/var/www/html/tradingviewui/assets/';
        if (!fs.existsSync(outputDir))
            fs.mkdirSync(outputDir, { recursive: true });
        const filePath = path.join(outputDir, fileName);
        const generateDualTableBlock = () => {
            const headers1 = columns1.map(col => `<th>${col}</th>`).join('');
            const rows1 = data1.map(row => `<tr>${columns1.map(col => `<td>${row[col]}</td>`).join('')}</tr>`).join('\n');
            const footer1 = `
        <tr>
          <td colspan="${columns1.length - 1}" style="text-align:right;"><strong>Total Percentage</strong></td>
          <td><strong>${total1.toFixed(2)}%</strong></td>
        </tr>`;
            const headers2 = columns2.map(col => `<th>${col}</th>`).join('');
            const rows2 = data2.map(row => `<tr>${columns2.map(col => `<td>${row[col]}</td>`).join('')}</tr>`).join('\n');
            const footer2 = `
        <tr>
          <td colspan="${columns2.length - 1}" style="text-align:right;"><strong>Total Percentage</strong></td>
          <td><strong>${total2.toFixed(2)}%</strong></td>
        </tr>`;
            return `
        <div class="log-block dual-log">
          <div class="timestamp">Logged at: ${istTime} IST</div>
          <div class="table-container">
            <div class="left-table">
              <table>
                <caption><b>${indexName1}</b></caption>
                <thead><tr>${headers1}</tr></thead>
                <tbody>${rows1}</tbody>
                <tfoot>${footer1}</tfoot>
              </table>
            </div>
            <div class="right-table">
              <table>
                <caption><b>${indexName2}</b></caption>
                <thead><tr>${headers2}</tr></thead>
                <tbody>${rows2}</tbody>
                <tfoot>${footer2}</tfoot>
              </table>
            </div>
          </div>
        </div>
        <hr/>
      `;
        };
        const htmlStart = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>${title}</title>
      <meta http-equiv="refresh" content="180">
      <style>
        body { font-family: Arial, sans-serif; padding: 20px; }
        .table-container { display: flex; justify-content: space-between; gap: 20px; }
        .left-table, .right-table { flex: 1; }
        table { border-collapse: collapse; width: 100%; margin-bottom: 20px; }
        th, td { border: 1px solid #ccc; padding: 8px; text-align: left; }
        th { background-color: #f2f2f2; }
        tr:nth-child(even) { background-color: #fafafa; }
        .timestamp { font-size: 14px; color: #666; margin-bottom: 8px; }
        hr { border: 0; height: 1px; background: #ccc; margin: 30px 0; }
        tfoot td { background-color: #f9f9f9; font-weight: bold; }
      </style>
    </head>
    <body>
      <h2>${title}</h2>
      __LOG_BLOCK_ALL__
    </body>
    </html>
    `;
        let logBlocks = [];
        if (fs.existsSync(filePath)) {
            const content = fs.readFileSync(filePath, 'utf8');
            const allBlocks = content.match(/<div class="log-block[^>]*">[\s\S]*?<hr\/>/g);
            if (allBlocks) {
                logBlocks = allBlocks;
            }
        }
        // Add new block at beginning or end
        const newBlock = generateDualTableBlock();
        if (sort === 'desc') {
            logBlocks.unshift(newBlock);
        }
        else {
            logBlocks.push(newBlock);
        }
        const finalHtml = htmlStart.replace('__LOG_BLOCK_ALL__', logBlocks.join('\n'));
        fs.writeFileSync(filePath, finalHtml, 'utf8');
        console.log(`[logger.htmlTableDual] Appended dual-table log at ${istTime} to ${filePath}`);
    }
}
exports.Logger = Logger;
//# sourceMappingURL=logger.service.js.map