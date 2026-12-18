import chalk from "chalk";
import { printTitulo } from "../utils/ui.js";
import { auditWordlistFile } from "./auditWordlistFile.js";

export async function auditWordlist(rl) {
  printTitulo("PSA · Wordlist Audit");

  const inputPath = (
    await rl.question(chalk.cyan("Caminho da wordlist (ex: resultado/wordlist.txt): "))
  ).trim();

  if (!inputPath) {
    console.log(chalk.red("[✖] Caminho não informado.\n"));
    return;
  }

  const maxRaw = (
    await rl.question(chalk.cyan("(Opcional) Filtrar score máximo [Enter = todos]: "))
  ).trim();
  const maxScore = maxRaw ? Number.parseInt(maxRaw, 10) : null;

  const filteredOutputPath = maxScore !== null
    ? (await rl.question(chalk.cyan("Salvar filtrada em [resultado/wordlist_filtrada.txt]: "))).trim()
      || "resultado/wordlist_filtrada.txt"
    : null;

  const reportOutputPath = (
    await rl.question(chalk.cyan("Salvar resumo JSON em [resultado/audit_report.json]: "))
  ).trim() || "resultado/audit_report.json";

  const summary = await auditWordlistFile(inputPath, {
    maxScore: Number.isFinite(maxScore) ? maxScore : null,
    filteredOutputPath,
    reportOutputPath,
  });

  console.log(chalk.green("\n[✓] Auditoria concluída:"));
  console.table([summary.by_level]);
  console.log(
    chalk.dim(`Total: ${summary.total} | Mantidas: ${summary.kept} | Entropia média: ${summary.avg_entropy_bits} bits`)
  );
}
