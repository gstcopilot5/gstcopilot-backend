import fs from "fs";
import path from "path";

const CACHE_FILE = path.join(process.cwd(), "data", "gstin-cache.json");
const TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

interface CacheEntry {
  cachedAt: string;
  data: unknown;
}

function readCache(): Record<string, CacheEntry> {
  try {
    return JSON.parse(fs.readFileSync(CACHE_FILE, "utf8")) as Record<string, CacheEntry>;
  } catch {
    return {};
  }
}

function writeCache(cache: Record<string, CacheEntry>): void {
  fs.mkdirSync(path.dirname(CACHE_FILE), { recursive: true });
  fs.writeFileSync(CACHE_FILE, JSON.stringify(cache, null, 2), "utf8");
}

export function getCached(gstin: string): unknown | null {
  const cache = readCache();
  const entry = cache[gstin.toUpperCase()];
  if (!entry) return null;
  if (Date.now() - new Date(entry.cachedAt).getTime() > TTL_MS) return null;
  return entry.data;
}

export function saveToCache(gstin: string, data: unknown): void {
  const cache = readCache();
  cache[gstin.toUpperCase()] = { cachedAt: new Date().toISOString(), data };
  writeCache(cache);
}
