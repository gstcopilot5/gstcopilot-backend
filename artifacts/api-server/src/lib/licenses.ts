import fs from "fs";
import path from "path";

const LICENSES_FILE = path.join(process.cwd(), "data", "licenses.json");

export interface LicenseEntry {
  licenseKey: string;
  email: string;
  paymentId: string;
  orderId: string;
  amount: number;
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
