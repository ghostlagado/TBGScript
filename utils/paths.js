import { mkdir } from "node:fs/promises";
import path from "node:path";

export const RESULT_DIR = path.resolve(process.cwd(), "resultado");

export async function ensureResultDir(dirPath = RESULT_DIR) {
  await mkdir(dirPath, { recursive: true });
  return dirPath;
}
