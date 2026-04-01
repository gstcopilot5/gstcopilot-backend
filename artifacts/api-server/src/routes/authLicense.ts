import { Router, type IRouter, type Request, type Response } from "express";
import { verifyLicense } from "../lib/licenses";

const router: IRouter = Router();

router.post("/auth/verify", (req: Request, res: Response) => {
  const { licenseKey } = req.body as { licenseKey?: string };

  if (!licenseKey || typeof licenseKey !== "string") {
    res.status(400).json({ valid: false, error: "licenseKey is required" });
    return;
  }

  const entry = verifyLicense(licenseKey.trim());

  if (!entry) {
    res.json({ valid: false });
    return;
  }

  res.json({ valid: true, email: entry.email });
});

export default router;
