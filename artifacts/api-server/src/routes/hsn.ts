import { Router, type IRouter, type Request, type Response } from "express";
import { requireFeature } from "../middleware/licenseAuth";
import { lookupHSN, searchHSN } from "../data/hsnCodes";

const router: IRouter = Router();

router.get("/hsn/:code", requireFeature("hsn"), (req: Request, res: Response) => {
  const { code } = req.params;

  if (!code || !/^\d{2,8}$/.test(code.trim())) {
    res.status(400).json({ error: "Invalid HSN code. Must be 2-8 digits." });
    return;
  }

  const entry = lookupHSN(code);

  if (!entry) {
    res.status(404).json({
      error: "not_found",
      message: `HSN code ${code} not found in our database.`,
      suggestion: "Check the code on the official GST portal: https://www.gst.gov.in",
    });
    return;
  }

  res.json({
    code: entry.code,
    description: entry.description,
    taxRates: {
      igst: entry.igst,
      cgst: entry.cgst,
      sgst: entry.sgst,
      ...(entry.cess !== undefined ? { cess: entry.cess } : {}),
    },
    totalGST: entry.igst,
    unit: entry.unit ?? null,
    plan: req.license?.plan,
  });
});

router.get("/hsn-search", requireFeature("hsn"), (req: Request, res: Response) => {
  const q = (req.query["q"] as string | undefined)?.trim();
  if (!q || q.length < 2) {
    res.status(400).json({ error: "Query must be at least 2 characters" });
    return;
  }
  const results = searchHSN(q);
  res.json({ results, count: results.length });
});

export default router;
