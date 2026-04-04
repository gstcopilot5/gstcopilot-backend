import path from "path";
import fs from "fs";

const DATA_DIR = path.join(process.cwd(), "data");
const FILE = path.join(DATA_DIR, "risk-alerts.json");

export interface RiskAlert {
  id: string;
  gstin: string;
  filingPeriod: string | null;
  riskScore: number;
  level: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  reasons: Array<{ factor: string; detail: string; weight: number }>;
  emailSentTo: string | null;
  emailSentAt: string | null;
  createdAt: string;
}

function ensureFile(): void {
  if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  if (!fs.existsSync(FILE)) fs.writeFileSync(FILE, JSON.stringify([], null, 2));
}

export function readAlerts(): RiskAlert[] {
  ensureFile();
  try {
    return JSON.parse(fs.readFileSync(FILE, "utf8")) as RiskAlert[];
  } catch {
    return [];
  }
}

export function saveAlert(alert: RiskAlert): void {
  ensureFile();
  const alerts = readAlerts();
  alerts.unshift(alert); // newest first
  // cap at 500 entries
  if (alerts.length > 500) alerts.splice(500);
  fs.writeFileSync(FILE, JSON.stringify(alerts, null, 2));
}

export function markAlertEmailed(id: string, emailSentTo: string, emailSentAt: string): void {
  ensureFile();
  const alerts = readAlerts();
  const entry = alerts.find(a => a.id === id);
  if (entry) {
    entry.emailSentTo = emailSentTo;
    entry.emailSentAt = emailSentAt;
    fs.writeFileSync(FILE, JSON.stringify(alerts, null, 2));
  }
}

export function riskLevel(score: number): RiskAlert["level"] {
  if (score >= 85) return "CRITICAL";
  if (score >= 70) return "HIGH";
  if (score >= 40) return "MEDIUM";
  return "LOW";
}
