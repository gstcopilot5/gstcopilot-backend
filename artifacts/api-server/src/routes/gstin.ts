import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

router.get("/validate-gstin", async (req: Request, res: Response) => {
  const { gstin } = req.query;

  if (!gstin || typeof gstin !== "string") {
    res.status(400).json({ error: "gstin query parameter is required" });
    return;
  }

  const gstinTrimmed = gstin.trim().toUpperCase();

  const gstinRegex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (!gstinRegex.test(gstinTrimmed)) {
    res.status(400).json({ valid: false, error: "Invalid GSTIN format" });
    return;
  }

  const clientId = process.env["WHITEBOOKS_CLIENT_ID"];
  const clientSecret = process.env["WHITEBOOKS_CLIENT_SECRET"];

  if (!clientId || !clientSecret) {
    res.status(500).json({ error: "WhiteBooks API credentials are not configured" });
    return;
  }

  try {
    const response = await fetch(
      `https://api.whitebooks.in/v1/gst/gstin/${gstinTrimmed}`,
      {
        method: "GET",
        headers: {
          "client-id": clientId,
          "client-secret": clientSecret,
          "Content-Type": "application/json",
        },
      }
    );

    const data = await response.json() as Record<string, unknown>;

    const errorBlock = data["error"] as Record<string, unknown> | undefined;
    const statusCd = data["status_cd"] as string | undefined;

    if (!response.ok || (statusCd !== undefined && statusCd !== "1")) {
      const errorMsg =
        (errorBlock?.["message"] as string) ||
        (data["message"] as string) ||
        "Failed to validate GSTIN";

      res.status(response.ok ? 400 : response.status).json({
        valid: false,
        error: errorMsg,
      });
      return;
    }

    const gstData = (data["data"] as Record<string, unknown>) || data;

    res.json({
      valid: true,
      gstin: (gstData["gstin"] as string) || gstinTrimmed,
      name:
        (gstData["legalNameOfBusiness"] as string) ||
        (gstData["tradeName"] as string) ||
        (gstData["legalName"] as string) ||
        (gstData["name"] as string) ||
        null,
      state:
        (gstData["stateJurisdiction"] as string) ||
        (gstData["state"] as string) ||
        (gstData["stateCode"] as string) ||
        null,
      status:
        (gstData["taxpayerType"] as string) ||
        (gstData["status"] as string) ||
        null,
      registrationStatus:
        (gstData["gstinStatus"] as string) ||
        (gstData["registrationStatus"] as string) ||
        null,
      raw: data,
    });
  } catch (err) {
    req.log.error({ err }, "Error calling WhiteBooks GST API");
    res.status(500).json({ error: "Failed to connect to WhiteBooks API" });
  }
});

export default router;
