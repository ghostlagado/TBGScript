import { MIN_LENGTH, UNITS, makeResult } from "../utils/config.js";

const SCENARIOS = {
  online_throttled: 100,
  offline_slow_hash: 10_000,
  offline_fast_hash: 10_000_000_000,
};

const CHECKS = [
  ["hasUpper", 12, "Adicione ao menos uma letra maiúscula."],
  ["hasLower", 12, "Adicione ao menos uma letra minúscula."],
  ["hasDigit", 13, "Adicione ao menos um número."],
  ["hasSpecial", 13, "Adicione ao menos um caractere especial."],
];

export class PasswordAnalyzer {
  hasMinLength(pwd) {
    return typeof pwd === "string" && pwd.length >= MIN_LENGTH;
  }

  hasDigit(pwd) {
    return /\d/.test(pwd);
  }

  hasUppercase(pwd) {
    return /[A-Z]/.test(pwd);
  }

  hasLowercase(pwd) {
    return /[a-z]/.test(pwd);
  }

  hasSpecialChar(pwd) {
    return /[^a-zA-Z0-9]/.test(pwd);
  }

  estimateCharsetSize(pwd) {
    let charset = 0;
    if (this.hasLowercase(pwd)) charset += 26;
    if (this.hasUppercase(pwd)) charset += 26;
    if (this.hasDigit(pwd)) charset += 10;
    if (this.hasSpecialChar(pwd)) charset += 32;
    return charset;
  }

  estimateBruteForce(pwd) {
    if (!pwd) {
      return {
        charset_size: 0,
        entropy_bits: 0.0,
        scenarios: {},
      };
    }

    const charset = this.estimateCharsetSize(pwd);
    const length = pwd.length;

    const entropyBits = length * Math.log2(charset);
    const log10AvgGuesses = length * Math.log10(charset) - Math.log10(2);

    const scenarios = {};
    for (const [name, rate] of Object.entries(SCENARIOS)) {
      const log10Seconds = log10AvgGuesses - Math.log10(rate);
      scenarios[name] = {
        guesses_per_second: rate,
        log10_seconds: Number(log10Seconds.toFixed(2)),
        human: this._formatLogSeconds(log10Seconds),
      };
    }

    return {
      charset_size: charset,
      entropy_bits: Number(entropyBits.toFixed(1)),
      scenarios,
    };
  }

  _formatLogSeconds(log10Sec) {
    if (log10Sec < 0) return "menos de 1 segundo";
    if (log10Sec > 18) return "Eras geológicas - inviavel";

    const seconds = 10 ** log10Sec;

    for (const [label, unitSec] of UNITS) {
      if (seconds >= unitSec) {
        const value = seconds / unitSec;
        return `${value.toFixed(1)} ${label}`;
      }
    }

    return "instantâneo";
  }

  makeScore(pwd) {
    if (!pwd) {
      return makeResult(
        0,
        "very_weak",
        false,
        ["A senha não pode estar vazia."],
        {}
      );
    }

    let score = 0;
    const reasons = [];

    const flags = {
      hasLen: this.hasMinLength(pwd),
      hasUpper: this.hasUppercase(pwd),
      hasLower: this.hasLowercase(pwd),
      hasDigit: this.hasDigit(pwd),
      hasSpecial: this.hasSpecialChar(pwd),
    };

    const length = pwd.length;
    if (flags.hasLen) {
      score += 25;
      if (length >= 12) score += 15;
      if (length >= 16) score += 10;
    } else {
      reasons.push("Use pelo menos 8 caracteres.");
    }

    for (const [key, points, msg] of CHECKS) {
      if (flags[key]) score += points;
      else reasons.push(msg);
    }

    if (/(.)\1{2,}/.test(pwd)) {
      score -= 15;
      reasons.push("Evite repetir o mesmo caractere 3 ou mais vezes seguidas.");
    }

    if (!flags.hasLen) {
      score = Math.min(score, 39);
    }

    score = Math.max(0, Math.min(100, score));

    let level;
    if (score < 30) level = "very_weak";
    else if (score < 50) level = "weak";
    else if (score < 70) level = "medium";
    else if (score < 85) level = "strong";
    else level = "very_strong";

    const isStrong = score >= 70 && flags.hasLen;
    const bruteForceInfo = this.estimateBruteForce(pwd);

    return makeResult(score, level, isStrong, reasons, bruteForceInfo);
  }
}
