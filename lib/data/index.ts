import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { FILES, loadFromTexts } from "./load";
import type { LoadResult } from "./types";

// Server-side only: reads the CSVs from ./data once per process.
let cached: LoadResult | null = null;

export function loadDataset(dir = path.join(process.cwd(), "data")): LoadResult {
  if (cached && dir === path.join(process.cwd(), "data")) return cached;
  const texts: Record<string, string> = {};
  for (const name of Object.keys(FILES)) {
    const file = path.join(dir, `${name}.csv`);
    if (existsSync(file)) texts[name] = readFileSync(file, "utf8");
  }
  const result = loadFromTexts(texts);
  if (dir === path.join(process.cwd(), "data")) cached = result;
  return result;
}
