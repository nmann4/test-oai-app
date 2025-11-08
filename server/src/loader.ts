// loader.ts - Load mock data from JSON file

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import type { DataRow } from "./types.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

let cachedData: DataRow[] | null = null;

export async function loadMockData(): Promise<DataRow[]> {
  if (cachedData) {
    return cachedData;
  }

  const dataPath = join(__dirname, "../data/mock-data.json");
  const fileContent = readFileSync(dataPath, "utf8");
  cachedData = JSON.parse(fileContent);

  return cachedData!;
}
