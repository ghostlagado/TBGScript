import { execSync } from "node:child_process";

export const MIN_LENGTH = 8;

export const UNITS = [
  ["anos", 60 * 60 * 24 * 365.25],
  ["dias", 60 * 60 * 24],
  ["horas", 60 * 60],
  ["minutos", 60],
  ["segundos", 1],
];

export const LEVEL_STYLES = {
  very_weak: { color: "red", label: "MUITO FRACA" },
  weak: { color: "red", label: "FRACA" },
  medium: { color: "yellow", label: "MÉDIA" },
  strong: { color: "green", label: "FORTE" },
  very_strong: { color: "green", label: "MUITO FORTE" },
};

export const SCENARIO_LABELS = {
  online_throttled: "Online (throttled)",
  offline_slow_hash: "Offline (slow hash)",
  offline_fast_hash: "Offline (fast hash)",
};

export const EXIT_WORDS = ["sair", "não", "nao", "exit", "n", "no", "quit", "q"];

export function makeResult(
  score = 0,
  level = null,
  isStrong = false,
  reasons = [],
  bruteForce = {}
) {
  return {
    score,
    level,
    is_strong: isStrong,
    reasons,
    brute_force: bruteForce,
  };
}

export function clear() {
  try {
    execSync(process.platform === "win32" ? "cls" : "clear", {
      stdio: "inherit",
    });
  } catch {
    process.stdout.write("\x1b[2J\x1b[H");
  }
}
