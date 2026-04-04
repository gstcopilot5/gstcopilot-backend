import { Router, type IRouter, type Request, type Response } from "express";
import { requireFeature } from "../middleware/licenseAuth";

const router: IRouter = Router();

interface FilingData {
  gstin?: string;
  returnPeriod?: string;
  returnType?: string;
  taxableValue?: number;
  igst?: number;
  cgst?: number;
  sgst?: number;
  cess?: number;
  itcClaimed?: number;
  totalTaxLiability?: number;
  invoiceCount?: number;
  transactionType?: "interstate" | "intrastate";
}

interface CheckResult {
  severity: "ERROR" | "WARNING";
  code: string;
  field?: string;
  description: string;
}

const VALID_RETURN_TYPES = ["GSTR-1", "GSTR-3B", "GSTR-9", "GSTR-9C", "GSTR-4", "GSTR-2A", "GSTR-2B"];

const VALID_PERIOD_RE = /^(0[1-9]|1[0-2])\/\d{4}$|^\d{4}-\d{2}$/;

function checkGSTIN(gstin: string | undefined, issues: CheckResult[]) {
  if (!gstin) {
    issues.push({
      severity: "ERROR",
      code: "GSTIN_MISSING",
      field: "gstin",
      description: "GSTIN is mandatory and cannot be empty.",
    });
    return;
  }
  if (gstin.length !== 15) {
    issues.push({
      severity: "ERROR",
      code: "GSTIN_INVALID_LENGTH",
      field: "gstin",
      description: `GSTIN must be exactly 15 characters. Provided value has ${gstin.length} character(s).`,
    });
  }
  if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin)) {
    issues.push({
      severity: "ERROR",
      code: "GSTIN_INVALID_FORMAT",
      field: "gstin",
      description: "GSTIN format is invalid. Expected format: 2-digit state code + 10-char PAN + entity number + Z + checksum (e.g. 27AAPFU0939F1ZV).",
    });
  }
}

function checkReturnPeriod(period: string | undefined, issues: CheckResult[]) {
  if (!period) {
    issues.push({
      severity: "ERROR",
      code: "PERIOD_MISSING",
      field: "returnPeriod",
      description: "Return period is mandatory (e.g. 03/2025 for March 2025).",
    });
    return;
  }
  if (!VALID_PERIOD_RE.test(period)) {
    issues.push({
      severity: "ERROR",
      code: "PERIOD_INVALID_FORMAT",
      field: "returnPeriod",
      description: `Return period '${period}' is invalid. Use MM/YYYY format (e.g. 03/2025).`,
    });
    return;
  }
  // Check it's not a future period
  const [mm, yyyy] = period.split("/");
  const periodDate = new Date(Number(yyyy), Number(mm) - 1, 1);
  const now = new Date();
  const currentMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  if (periodDate > currentMonth) {
    issues.push({
      severity: "WARNING",
      code: "PERIOD_IN_FUTURE",
      field: "returnPeriod",
      description: `Return period ${period} is in the future. Verify this is correct before filing.`,
    });
  }
}

function checkTaxCalculations(data: FilingData, issues: CheckResult[]) {
  const { taxableValue, igst, cgst, sgst, transactionType } = data;

  // Negative values
  for (const [field, value] of [
    ["taxableValue", taxableValue],
    ["igst", igst],
    ["cgst", cgst],
    ["sgst", sgst],
    ["cess", data.cess],
    ["itcClaimed", data.itcClaimed],
  ] as [string, number | undefined][]) {
    if (value !== undefined && value < 0) {
      issues.push({
        severity: "ERROR",
        code: "NEGATIVE_VALUE",
        field,
        description: `'${field}' cannot be negative. Found: ${value}.`,
      });
    }
  }

  if (taxableValue === undefined) {
    issues.push({
      severity: "ERROR",
      code: "TAXABLE_VALUE_MISSING",
      field: "taxableValue",
      description: "Taxable value is mandatory.",
    });
    return;
  }

  const hasIGST = igst !== undefined && igst > 0;
  const hasCGST = cgst !== undefined && cgst > 0;
  const hasSGST = sgst !== undefined && sgst > 0;

  // Interstate: IGST should be set; CGST/SGST should be zero
  if (transactionType === "interstate") {
    if (!hasIGST) {
      issues.push({
        severity: "ERROR",
        code: "INTERSTATE_IGST_MISSING",
        field: "igst",
        description: "Interstate transactions must have IGST. CGST and SGST should be zero.",
      });
    }
    if (hasCGST || hasSGST) {
      issues.push({
        severity: "ERROR",
        code: "INTERSTATE_CGST_SGST_NOT_ZERO",
        field: "cgst/sgst",
        description: "Interstate transactions must not have CGST or SGST. Only IGST applies.",
      });
    }
    // For interstate, IGST rate check (IGST = CGST rate + SGST rate, i.e. double)
  }

  // Intrastate: CGST and SGST should be equal, IGST should be zero
  if (transactionType === "intrastate") {
    if (hasIGST) {
      issues.push({
        severity: "ERROR",
        code: "INTRASTATE_IGST_NOT_ZERO",
        field: "igst",
        description: "Intrastate transactions must not have IGST. Use CGST + SGST instead.",
      });
    }
    if (cgst !== undefined && sgst !== undefined && Math.abs(cgst - sgst) > 0.01) {
      issues.push({
        severity: "ERROR",
        code: "CGST_SGST_MISMATCH",
        field: "cgst/sgst",
        description: `CGST (₹${cgst}) and SGST (₹${sgst}) must be equal for intrastate transactions.`,
      });
    }
    if (!hasCGST && !hasSGST) {
      issues.push({
        severity: "WARNING",
        code: "INTRASTATE_TAX_ZERO",
        field: "cgst/sgst",
        description: "Intrastate transaction has zero CGST and SGST. Confirm this is a nil-rated or exempt supply.",
      });
    }
  }

  // Tax vs taxable value ratio check (warn if effective rate is unusually high or low)
  const totalTax = (igst ?? 0) + (cgst ?? 0) + (sgst ?? 0);
  if (taxableValue > 0 && totalTax > 0) {
    const effectiveRate = (totalTax / taxableValue) * 100;
    if (effectiveRate > 50) {
      issues.push({
        severity: "WARNING",
        code: "HIGH_TAX_RATE",
        description: `Effective tax rate is ${effectiveRate.toFixed(2)}%, which is unusually high. Verify HSN code and tax rate.`,
      });
    }
    if (effectiveRate > 0 && effectiveRate < 0.1) {
      issues.push({
        severity: "WARNING",
        code: "VERY_LOW_TAX_RATE",
        description: `Effective tax rate is ${effectiveRate.toFixed(4)}%, which is unusually low. Confirm this is correct.`,
      });
    }
  }

  // Total tax should not exceed taxable value
  if (totalTax > taxableValue) {
    issues.push({
      severity: "ERROR",
      code: "TAX_EXCEEDS_TAXABLE_VALUE",
      description: `Total tax (₹${totalTax}) exceeds taxable value (₹${taxableValue}). This is not valid under GST law.`,
    });
  }
}

function checkITC(data: FilingData, issues: CheckResult[]) {
  const { itcClaimed, totalTaxLiability, taxableValue } = data;
  if (itcClaimed === undefined) return;

  // ITC cannot exceed total tax liability
  if (totalTaxLiability !== undefined && itcClaimed > totalTaxLiability) {
    issues.push({
      severity: "WARNING",
      code: "ITC_EXCEEDS_LIABILITY",
      field: "itcClaimed",
      description: `ITC claimed (₹${itcClaimed}) exceeds total tax liability (₹${totalTaxLiability}). Excess ITC will be carried forward, not refunded (unless eligible for refund).`,
    });
  }

  // ITC should not exceed 110% of eligible credit (proxy check)
  if (taxableValue !== undefined && taxableValue > 0) {
    const maxReasonableITC = taxableValue * 0.3; // 30% of taxable value as a sanity cap
    if (itcClaimed > maxReasonableITC && itcClaimed > 10000) {
      issues.push({
        severity: "WARNING",
        code: "ITC_UNUSUALLY_HIGH",
        field: "itcClaimed",
        description: `ITC claimed (₹${itcClaimed}) appears high relative to taxable value (₹${taxableValue}). Ensure all ITC claims are backed by valid GSTR-2B entries.`,
      });
    }
  }
}

function checkMandatoryFields(data: FilingData, issues: CheckResult[]) {
  if (!data.returnType) {
    issues.push({
      severity: "ERROR",
      code: "RETURN_TYPE_MISSING",
      field: "returnType",
      description: "Return type is mandatory (e.g. GSTR-1, GSTR-3B).",
    });
  } else if (!VALID_RETURN_TYPES.includes(data.returnType.toUpperCase())) {
    issues.push({
      severity: "WARNING",
      code: "RETURN_TYPE_UNRECOGNIZED",
      field: "returnType",
      description: `Return type '${data.returnType}' is not a standard GST return type. Valid types: ${VALID_RETURN_TYPES.join(", ")}.`,
    });
  }

  if (data.invoiceCount !== undefined && data.invoiceCount === 0) {
    issues.push({
      severity: "WARNING",
      code: "NO_INVOICES",
      field: "invoiceCount",
      description: "Invoice count is zero. If this is a nil return, ignore this warning. Otherwise, check if invoices are missing.",
    });
  }
}

router.post("/filing-check", requireFeature("gstin-validate"), (req: Request, res: Response) => {
  const data = req.body as FilingData;
  const issues: CheckResult[] = [];

  checkMandatoryFields(data, issues);
  checkGSTIN(data.gstin, issues);
  checkReturnPeriod(data.returnPeriod, issues);
  checkTaxCalculations(data, issues);
  checkITC(data, issues);

  const errors = issues.filter(i => i.severity === "ERROR");
  const warnings = issues.filter(i => i.severity === "WARNING");

  res.json({
    valid: errors.length === 0,
    summary: {
      totalIssues: issues.length,
      errors: errors.length,
      warnings: warnings.length,
    },
    issues,
    recommendation: errors.length > 0
      ? "Fix all ERRORs before filing. Filing with errors may result in rejection or penalties."
      : warnings.length > 0
        ? "No blocking errors. Review WARNINGs before filing to ensure accuracy."
        : "All checks passed. Return appears ready to file.",
    plan: req.license?.plan,
  });
});

export default router;
