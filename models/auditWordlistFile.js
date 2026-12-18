import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import { PasswordAnalyzer } from "./analyzer.js";

const analyzer = new PasswordAnalyzer();

export async function auditWordlistFile(inputPath, options = {}) {
  const {
    maxScore = null,
    filteredOutputPath = null,
    reportOutputPath = null,
  } = options;

  const stream = fs.createReadStream(inputPath, { encoding: "utf8" });
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });

  let filteredStream = null;
  if (filteredOutputPath) {
    await fs.promises.mkdir(path.dirname(filteredOutputPath), { recursive: true });
    filteredStream = fs.createWriteStream(filteredOutputPath, { encoding: "utf8" });
  }

  const stats = {
    total: 0,
    empty: 0,
    kept: 0,
    entropySum: 0,
    byLevel: {
      very_weak: 0,
      weak: 0,
      medium: 0,
      strong: 0,
      very_strong: 0,
    },
  };

  try {
    for await (const line of rl) {
      stats.total += 1;

      const candidate = line.replace(/\r$/, "");
      if (!candidate) {
        stats.empty += 1;
        continue;
      }

      const res = analyzer.makeScore(candidate);
      stats.byLevel[res.level] = (stats.byLevel[res.level] ?? 0) + 1;
      stats.entropySum += res.brute_force?.entropy_bits ?? 0;

      const passesFilter = maxScore === null || res.score <= maxScore;
      if (passesFilter) {
        stats.kept += 1;
        if (filteredStream) {
          if (!filteredStream.write(`${candidate}\n`)) {
            await new Promise((resolve) => filteredStream.once("drain", resolve));
          }
        }
      }
    }
  } finally {
    rl.close();
    stream.destroy();
  }

  if (filteredStream) {
    await new Promise((resolve, reject) => {
      filteredStream.end((err) => (err ? reject(err) : resolve()));
    });
  }

  const summary = {
    source: inputPath,
    total: stats.total,
    empty: stats.empty,
    kept: stats.kept,
    avg_entropy_bits:
      stats.total > 0 ? Number((stats.entropySum / stats.total).toFixed(2)) : 0,
    by_level: stats.byLevel,
  };

  if (reportOutputPath) {
    await fs.promises.mkdir(path.dirname(reportOutputPath), { recursive: true });
    await fs.promises.writeFile(
      reportOutputPath,
      JSON.stringify(summary, null, 2),
      "utf8"
    );
  }

  return summary;
}
