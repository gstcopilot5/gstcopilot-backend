import fs from "fs";
import path from "path";

const DATA_DIR = path.join(process.cwd(), "data");

interface ErrorEntry {
  timestamp: string;
  source: string;
  message: string;
  details?: unknown;
}

function appendToFile(filename: string, entry: unknown, maxEntries = 500): void {
  const filePath = path.join(DATA_DIR, filename);
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    let records: unknown[] = [];
    try {
      records = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown[];
    } catch {
      records = [];
    }
    records.unshift(entry);
    if (records.length > maxEntries) records = records.slice(0, maxEntries);
    fs.writeFileSync(filePath, JSON.stringify(records, null, 2), "utf8");
  } catch {
    // never throw from the error logger itself
  }
}

export function logError(source: string, message: string, details?: unknown): void {
  const entry: ErrorEntry = {
    timestamp: new Date().toISOString(),
    source,
    message,
    details: details instanceof Error
      ? { name: details.name, message: details.message, stack: details.stack }
      : details,
  };
  appendToFile("errors.json", entry);
}

export function saveFailedEmail(
  email: string,
  licenseKey: string,
  error: unknown
): void {
  appendToFile("failed-emails.json", {
    timestamp: new Date().toISOString(),
    email,
    licenseKey,
    error: error instanceof Error
      ? { name: error.name, message: error.message }
      : String(error),
    status: "pending_retry",
  });
}

export function saveWebhookError(
  rawBody: string,
  receivedSig: string,
  reason: string
): void {
  appendToFile("webhook-errors.json", {
    timestamp: new Date().toISOString(),
    reason,
    receivedSignature: receivedSig,
    rawBody,
  });
}
