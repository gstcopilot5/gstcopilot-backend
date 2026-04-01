import { Router, type IRouter, type Request, type Response } from "express";

const BASE_URL = "https://apisandbox.whitebooks.in";

const router: IRouter = Router();

async function getAccessToken(clientId: string, clientSecret: string): Promise<string> {
  const response = await fetch(`${BASE_URL}/v1/auth/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ clientId: clientId.trim(), clientSecret: clientSecret.trim() }),
  });

  const text = await response.text();
  if (!text) throw new Error("Empty response from token endpoint");

  let data: Record<string, unknown>;
  try {
    data = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Non-JSON token response (HTTP ${response.status}): ${text.slice(0, 300)}`);
  }

  if (!response.ok || data["status_cd"] === "0") {
    const err = data["error"] as Record<string, unknown> | undefined;
    throw new Error(`Token error: ${(err?.["message"] as string) || JSON.stringify(data)}`);
  }

  const nested = data["data"] as Record<string, unknown> | undefined;
  const token =
    (data["access_token"] as string) ||
    (data["token"] as string) ||
    (nested?.["access_token"] as string) ||
    (nested?.["token"] as string);

  if (!token) throw new Error(`No token in response: ${JSON.stringify(data)}`);

  return token;
}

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
    const token = await getAccessToken(clientId, clientSecret);

    const gstResponse = await fetch(`${BASE_URL}/gstin/${gstinTrimmed}`, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    const text = await gstResponse.text();
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      throw new Error(`Non-JSON GSTIN response (HTTP ${gstResponse.status}): ${text.slice(0, 300)}`);
    }

    if (!gstResponse.ok || data["status_cd"] === "0") {
      req.log.error({ response: data }, "GSTIN lookup failed");
      const err = data["error"] as Record<string, unknown> | undefined;
      res.status(400).json({
        valid: false,
        error: (err?.["message"] as string) || (data["message"] as string) || "GSTIN lookup failed",
      });
      return;
    }

    const gstData =
      (data["data"] as Record<string, unknown>) ||
      (data["result"] as Record<string, unknown>) ||
      data;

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
        (gstData["gstinStatus"] as string) ||
        (gstData["status"] as string) ||
        null,
      raw: data,
    });
  } catch (err) {
    req.log.error({ err }, "WhiteBooks API error");
    res.status(500).json({
      error: err instanceof Error ? err.message : "WhiteBooks API request failed",
    });
  }
});

export default router;
