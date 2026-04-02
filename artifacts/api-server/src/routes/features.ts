import { Router, type IRouter, type Request, type Response } from "express";
import { requireFeature } from "../middleware/licenseAuth";

const router: IRouter = Router();

// ─── POST /api/itc-mismatch ───────────────────────────────────────────────────
interface LineItem {
  gstin: string;
  invoiceNo: string;
  taxableAmount: number;
  igst: number;
  cgst: number;
  sgst: number;
}

router.post("/itc-mismatch", requireFeature("itc-mismatch"), (req: Request, res: Response) => {
  const { gstr2b, purchases } = req.body as { gstr2b?: LineItem[]; purchases?: LineItem[] };

  if (!Array.isArray(gstr2b) || !Array.isArray(purchases)) {
    res.status(400).json({ error: "Body must include 'gstr2b' and 'purchases' arrays" });
    return;
  }

  const gstr2bMap = new Map<string, LineItem>();
  for (const item of gstr2b) {
    const key = `${(item.gstin ?? "").toUpperCase()}_${(item.invoiceNo ?? "").toUpperCase()}`;
    gstr2bMap.set(key, item);
  }

  const purchasesMap = new Map<string, LineItem>();
  for (const item of purchases) {
    const key = `${(item.gstin ?? "").toUpperCase()}_${(item.invoiceNo ?? "").toUpperCase()}`;
    purchasesMap.set(key, item);
  }

  const mismatched: Array<{ key: string; gstr2b: LineItem; purchase: LineItem; differences: Record<string, { gstr2b: number; purchase: number; diff: number }> }> = [];
  const onlyInGstr2b: LineItem[] = [];
  const onlyInPurchases: LineItem[] = [];

  for (const [key, g2b] of gstr2bMap) {
    if (!purchasesMap.has(key)) {
      onlyInGstr2b.push(g2b);
      continue;
    }
    const pur = purchasesMap.get(key)!;
    const differences: Record<string, { gstr2b: number; purchase: number; diff: number }> = {};

    for (const field of ["taxableAmount", "igst", "cgst", "sgst"] as const) {
      const g = Number(g2b[field] ?? 0);
      const p = Number(pur[field] ?? 0);
      if (Math.abs(g - p) > 0.01) {
        differences[field] = { gstr2b: g, purchase: p, diff: parseFloat((g - p).toFixed(2)) };
      }
    }

    if (Object.keys(differences).length > 0) {
      mismatched.push({ key, gstr2b: g2b, purchase: pur, differences });
    }
  }

  for (const [key, pur] of purchasesMap) {
    if (!gstr2bMap.has(key)) onlyInPurchases.push(pur);
  }

  const summary = {
    totalGstr2bRecords: gstr2b.length,
    totalPurchaseRecords: purchases.length,
    matched: gstr2b.length - onlyInGstr2b.length - mismatched.length,
    mismatchedCount: mismatched.length,
    onlyInGstr2bCount: onlyInGstr2b.length,
    onlyInPurchasesCount: onlyInPurchases.length,
  };

  res.json({ summary, mismatched, onlyInGstr2b, onlyInPurchases, plan: req.license?.plan });
});

// ─── POST /api/reconcile ──────────────────────────────────────────────────────
interface GSTRLineItem {
  type: string;
  taxableValue: number;
  igst: number;
  cgst: number;
  sgst: number;
}

router.post("/reconcile", requireFeature("reconcile"), (req: Request, res: Response) => {
  const { gstr1, gstr3b } = req.body as { gstr1?: GSTRLineItem[]; gstr3b?: GSTRLineItem[] };

  if (!Array.isArray(gstr1) || !Array.isArray(gstr3b)) {
    res.status(400).json({ error: "Body must include 'gstr1' and 'gstr3b' arrays" });
    return;
  }

  function sumByType(items: GSTRLineItem[]) {
    const map: Record<string, { taxableValue: number; igst: number; cgst: number; sgst: number }> = {};
    for (const item of items) {
      const t = item.type ?? "Unknown";
      if (!map[t]) map[t] = { taxableValue: 0, igst: 0, cgst: 0, sgst: 0 };
      map[t].taxableValue += Number(item.taxableValue ?? 0);
      map[t].igst += Number(item.igst ?? 0);
      map[t].cgst += Number(item.cgst ?? 0);
      map[t].sgst += Number(item.sgst ?? 0);
    }
    return map;
  }

  const g1 = sumByType(gstr1);
  const g3b = sumByType(gstr3b);
  const allTypes = new Set([...Object.keys(g1), ...Object.keys(g3b)]);

  const differences: Array<{
    type: string;
    gstr1: Record<string, number>;
    gstr3b: Record<string, number>;
    diff: Record<string, number>;
    status: "match" | "mismatch" | "only_in_gstr1" | "only_in_gstr3b";
  }> = [];

  for (const type of allTypes) {
    const r1 = g1[type] ?? { taxableValue: 0, igst: 0, cgst: 0, sgst: 0 };
    const r3b = g3b[type] ?? { taxableValue: 0, igst: 0, cgst: 0, sgst: 0 };

    const diff = {
      taxableValue: parseFloat((r1.taxableValue - r3b.taxableValue).toFixed(2)),
      igst: parseFloat((r1.igst - r3b.igst).toFixed(2)),
      cgst: parseFloat((r1.cgst - r3b.cgst).toFixed(2)),
      sgst: parseFloat((r1.sgst - r3b.sgst).toFixed(2)),
    };

    const hasDiff = Object.values(diff).some(v => Math.abs(v) > 0.01);
    const onlyIn1 = !g3b[type];
    const onlyIn3b = !g1[type];
    const status = onlyIn1 ? "only_in_gstr1" : onlyIn3b ? "only_in_gstr3b" : hasDiff ? "mismatch" : "match";

    differences.push({ type, gstr1: r1, gstr3b: r3b, diff, status });
  }

  const mismatches = differences.filter(d => d.status !== "match");

  res.json({
    summary: {
      totalTypes: allTypes.size,
      matched: differences.filter(d => d.status === "match").length,
      mismatchCount: mismatches.length,
    },
    details: differences,
    mismatches,
    plan: req.license?.plan,
  });
});

// ─── POST /api/dispute-text ───────────────────────────────────────────────────
router.post("/dispute-text", requireFeature("dispute-text"), (req: Request, res: Response) => {
  const {
    supplierGstin,
    supplierName,
    invoiceNo,
    invoiceDate,
    claimedTaxRate,
    applicableTaxRate,
    taxableAmount,
    issueType,
    buyerName,
    buyerGstin,
  } = req.body as {
    supplierGstin?: string;
    supplierName?: string;
    invoiceNo?: string;
    invoiceDate?: string;
    claimedTaxRate?: number;
    applicableTaxRate?: number;
    taxableAmount?: number;
    issueType?: string;
    buyerName?: string;
    buyerGstin?: string;
  };

  if (!supplierGstin || !invoiceNo) {
    res.status(400).json({ error: "supplierGstin and invoiceNo are required" });
    return;
  }

  const date = new Date().toLocaleDateString("en-IN", { day: "2-digit", month: "long", year: "numeric" });
  const excessTax = taxableAmount && claimedTaxRate != null && applicableTaxRate != null
    ? parseFloat(((claimedTaxRate - applicableTaxRate) / 100 * taxableAmount).toFixed(2))
    : null;

  let bodyText = "";

  if (issueType === "itc_mismatch" || (!issueType && claimedTaxRate == null)) {
    bodyText = `We have noticed a discrepancy in our Input Tax Credit (ITC) records. Invoice No. ${invoiceNo}${invoiceDate ? ` dated ${invoiceDate}` : ""} from your organisation (GSTIN: ${supplierGstin}) does not appear in our GSTR-2B for the relevant tax period. This has resulted in ITC being unavailable to us for the said invoice.\n\nWe request you to:\n1. Verify that Invoice No. ${invoiceNo} has been correctly reported in your GSTR-1.\n2. Rectify any omission or error at the earliest so that the ITC is reflected in our GSTR-2B.\n3. Provide confirmation of correction within 7 working days.`;
  } else {
    bodyText = `We have noted that Invoice No. ${invoiceNo}${invoiceDate ? ` dated ${invoiceDate}` : ""} raised by your organisation (GSTIN: ${supplierGstin}) charges GST at ${claimedTaxRate}%, whereas the applicable rate under the GST Act for the said goods/services is ${applicableTaxRate}%.${
      excessTax ? `\n\nThis has resulted in an excess GST charge of ₹${excessTax} on a taxable value of ₹${taxableAmount}.` : ""
    }\n\nWe request you to:\n1. Issue a Credit Note for the excess GST charged (₹${excessTax ?? "as applicable"}) in terms of Section 34 of the CGST Act, 2017.\n2. Ensure the Credit Note is reflected in your GSTR-1 for the current tax period.\n3. Respond to this communication within 7 working days.`;
  }

  const disputeText = `${date}

To,
${supplierName ? `M/s ${supplierName}` : "The Supplier"}
GSTIN: ${supplierGstin}

Subject: Dispute regarding GST Invoice No. ${invoiceNo}${
    issueType === "itc_mismatch" ? " — ITC Mismatch in GSTR-2B" : " — Incorrect Tax Rate Applied"
  }

Dear Sir/Madam,

${buyerName ? `We, M/s ${buyerName}${buyerGstin ? ` (GSTIN: ${buyerGstin})` : ""},` : "We,"} wish to bring to your attention the following discrepancy pertaining to the above-referenced invoice.

${bodyText}

We trust you will treat this matter with urgency. Failure to resolve this within the stipulated time may necessitate us approaching the GST authorities for grievance redressal.

Please acknowledge receipt of this communication.

Yours faithfully,
${buyerName ?? "[Your Name]"}
${buyerGstin ? `GSTIN: ${buyerGstin}` : ""}`;

  res.json({
    disputeText,
    meta: {
      invoiceNo,
      supplierGstin,
      generatedOn: new Date().toISOString(),
      ...(excessTax !== null ? { excessTaxCharged: excessTax } : {}),
    },
    plan: req.license?.plan,
  });
});

export default router;
