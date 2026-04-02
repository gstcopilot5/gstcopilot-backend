import fs from "fs";
import path from "path";
import crypto from "crypto";
import { type Plan, PLAN_CONFIGS, nextMonthReset } from "./plans";

const LICENSES_FILE = path.join(process.cwd(), "data", "licenses.json");

export interface LicenseEntry {
  licenseKey: string;
  email: string;
  plan: Plan;
  paymentId: string;
  orderId: string;
  amount: number;
  checksUsed: number;
  checksResetAt: string;
  createdAt: string;
}

function readAll(): Record<string, LicenseEntry> {
  try {
    const raw = fs.readFileSync(LICENSES_FILE, "utf8");
    return JSON.parse(raw) as Record<string, LicenseEntry>;
  } catch {
    return {};
  }
}

function writeAll(data: Record<string, LicenseEntry>): void {
  fs.mkdirSync(path.dirname(LICENSES_FILE), { recursive: true });
  fs.writeFileSync(LICENSES_FILE, JSON.stringify(data, null, 2), "utf8");
}

export function saveLicense(entry: LicenseEntry): void {
  const all = readAll();
  all[entry.licenseKey] = entry;
  writeAll(all);
}

export function verifyLicense(licenseKey: string): LicenseEntry | null {
  const all = readAll();
  return all[licenseKey] ?? null;
}

export function getLicenseWithReset(licenseKey: string): LicenseEntry | null {
  const all = readAll();
  const entry = all[licenseKey];
  if (!entry) return null;

  const config = PLAN_CONFIGS[entry.plan];
  if (
    config.checkReset === "monthly" &&
    entry.checksResetAt &&
    new Date() >= new Date(entry.checksResetAt)
  ) {
    entry.checksUsed = 0;
    entry.checksResetAt = nextMonthReset();
    all[licenseKey] = entry;
    writeAll(all);
  }

  return entry;
}

export function incrementCheckCount(licenseKey: string): void {
  const all = readAll();
  const entry = all[licenseKey];
  if (!entry) return;
  entry.checksUsed = (entry.checksUsed ?? 0) + 1;
  all[licenseKey] = entry;
  writeAll(all);
}

export function createFreeLicense(email: string): LicenseEntry {
  const licenseKey = crypto.randomUUID();
  const entry: LicenseEntry = {
    licenseKey,
    email: email ?? "",
    plan: "FREE",
    paymentId: "",
    orderId: "",
    amount: 0,
    checksUsed: 0,
    checksResetAt: "",
    createdAt: new Date().toISOString(),
  };
  saveLicense(entry);
  return entry;
}
