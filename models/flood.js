import chalk from "chalk";

function parsePositiveInt(value, fallback) {
  const n = Number.parseInt(String(value ?? "").trim(), 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export async function startFlood(targetUrl, options = {}) {
  const {
    payload = { count: 1 },
    concurrency = 50,
    durationSec = 10,
    timeoutMs = 1500,
    method = "POST",
  } = options;

  const urlObj = new URL(targetUrl); // valida URL antes de subir workers
  const controller = new AbortController();

  const stats = {
    sent: 0,
    ok: 0,
    rateLimited: 0,
    serverErr: 0,
    clientErr: 0,
    netErr: 0,
    latencySumMs: 0,
  };

  let running = true;
  const stopTimer = setTimeout(() => {
    running = false;
    controller.abort();
  }, durationSec * 1000);

  const onSigint = () => {
    running = false;
    controller.abort();
  };
  process.once("SIGINT", onSigint);

  const reportInterval = setInterval(() => {
    const avgMs = stats.sent > 0 ? (stats.latencySumMs / stats.sent).toFixed(0) : 0;
    console.log(
      `[stats] enviados=${stats.sent} | 2xx=${stats.ok} | 429=${stats.rateLimited} | 5xx=${stats.serverErr} | 4xx=${stats.clientErr} | err=${stats.netErr} | avg=${avgMs}ms`
    );
  }, 1000);

  const worker = async () => {
    while (running) {
      const t0 = performance.now();
      stats.sent += 1;

      try {
        const res = await fetch(urlObj.href, {
          method,
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(timeoutMs)]),
          headers: {
            "User-Agent": "TBGScript-LabBench/1.0",
            "Content-Type": "application/json",
          },
          body: method === "GET" ? undefined : JSON.stringify(payload),
        });

        stats.latencySumMs += performance.now() - t0;

        if (res.ok) stats.ok += 1;
        else if (res.status === 429) stats.rateLimited += 1;
        else if (res.status >= 500) stats.serverErr += 1;
        else stats.clientErr += 1;

        // consome o body pra liberar socket no pool
        await res.arrayBuffer().catch(() => {});
      } catch {
        stats.latencySumMs += performance.now() - t0;
        stats.netErr += 1;
      }
    }
  };

//   console.log(
//     chalk.yellow(
//       `[!] Lab load test em ${urlObj.href} | workers=${concurrency} | duração=${durationSec}s (Ctrl+C para parar)`
//     )
//   );

  try {
    await Promise.all(Array.from({ length: concurrency }, () => worker()));
  } finally {
    clearTimeout(stopTimer);
    clearInterval(reportInterval);
    process.removeListener("SIGINT", onSigint);
  }

  return stats;
}

export async function initFlood(rl) {
  const rawUrl = (await rl.question(chalk.cyan("URL do alvo (ex: http://127.0.0.1:3000/api): "))).trim();
  if (!rawUrl) {
    console.log(chalk.red("[✖] URL não informada.\n"));
    return;
  }

  const concurrency = parsePositiveInt(
    await rl.question(chalk.cyan("Concorrência / workers [50]: ")),
    50
  );
  const durationSec = parsePositiveInt(
    await rl.question(chalk.cyan("Duração em segundos [10]: ")),
    10
  );
  const timeoutMs = parsePositiveInt(
    await rl.question(chalk.cyan("Timeout por req em ms [1500]: ")),
    1500
  );

  try {
    const stats = await startFlood(rawUrl, { concurrency, durationSec, timeoutMs });
    console.log(chalk.green("\n[✓] Finalizado:"));
    console.table([stats]);
  } catch (err) {
    console.log(chalk.red(`[✖] Config/execução inválida: ${err.message}\n`));
  }
}
