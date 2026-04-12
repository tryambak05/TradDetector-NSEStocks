import * as fs from "fs";
import * as path from "path";

import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import timezone from 'dayjs/plugin/timezone';

dayjs.extend(utc);
dayjs.extend(timezone);

export class Logger {
  private logDir: string;

  constructor(logDirRelative = "../logs") {
    this.logDir = path.join(__dirname, logDirRelative);
    this.ensureLogDirectoryExists();
  }

  private ensureLogDirectoryExists(): void {
    if (!fs.existsSync(this.logDir)) {
      fs.mkdirSync(this.logDir, { recursive: true });
    }
  }

  private getLogFilePath(): string {
    const date = new Date();
    const ddMMyyyy = date.toLocaleDateString("en-GB").split("/").join("");
    return path.join(this.logDir, `${ddMMyyyy}.log`);
  }

  private writeToFile(content: string): void {
    fs.appendFileSync(this.getLogFilePath(), content + "\n");
  }

  private getTimestamp(): string {
    return new Date().toISOString();
  }

  info(message: string): void {
    const log = `[${this.getTimestamp()}] INFO: ${message}`;
    console.log(log);
    this.writeToFile(log);
  }

  error(message: string): void {
    const log = `[${this.getTimestamp()}] ERROR: ${message}`;
    console.error(log);
    this.writeToFile(log);
  }

  table(data: any[], fields: string[]): void {
    const timestamp = `[${this.getTimestamp()}]`;
    const tableData = data.map((item) =>
      fields.reduce((obj, field) => {
        obj[field] = item[field];
        return obj;
      }, {} as Record<string, any>)
    );

    // Format table manually
    const rows = [fields];
    for (const row of tableData) {
      rows.push(fields.map((f) => String(row[f] ?? "")));
    }

    const colWidths = fields.map((_, i) =>
      Math.max(...rows.map((row) => row[i].length))
    );

    const formatRow = (row: string[]) =>
      `| ${row.map((cell, i) => cell.padEnd(colWidths[i])).join(" | ")} |`;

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

  public writeToTextFile(content: string): void {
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

  static htmlTableDual(
    data1: any[],
    columns1: string[],
    data2: any[],
    columns2: string[],
    indexName1 = "NIFTY",
    indexName2 = "BANKNIFTY",
    title = "Stock Log",
    total1: number,
    total2: number,
    sort: 'asc' | 'desc' = 'desc'
  ) {
    const istTime = dayjs().tz('Asia/Kolkata').format('YYYY-MM-DD HH:mm:ss');
    const fileDate = dayjs().tz('Asia/Kolkata').format('DDMMYYYY');
    const fileName = `stocklog-${fileDate}.html`;
  
    const outputDir = '/var/www/html/tradingviewui/assets/';
    if (!fs.existsSync(outputDir)) fs.mkdirSync(outputDir, { recursive: true });
  
    const filePath = path.join(outputDir, fileName);
  
    const generateDualTableBlock = (): string => {
      const headers1 = columns1.map(col => `<th>${col}</th>`).join('');
      const rows1 = data1.map(row =>
        `<tr>${columns1.map(col => `<td>${row[col]}</td>`).join('')}</tr>`
      ).join('\n');
  
      const footer1 = `
        <tr>
          <td colspan="${columns1.length - 1}" style="text-align:right;"><strong>Total Percentage</strong></td>
          <td><strong>${total1.toFixed(2)}%</strong></td>
        </tr>`;
  
      const headers2 = columns2.map(col => `<th>${col}</th>`).join('');
      const rows2 = data2.map(row =>
        `<tr>${columns2.map(col => `<td>${row[col]}</td>`).join('')}</tr>`
      ).join('\n');
  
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
  
    let logBlocks: string[] = [];
  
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
    } else {
      logBlocks.push(newBlock);
    }
  
    const finalHtml = htmlStart.replace('__LOG_BLOCK_ALL__', logBlocks.join('\n'));
    fs.writeFileSync(filePath, finalHtml, 'utf8');
    console.log(`[logger.htmlTableDual] Appended dual-table log at ${istTime} to ${filePath}`);
  }
     
}
