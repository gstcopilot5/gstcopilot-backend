import { Router, type IRouter, type Request, type Response } from "express";

const router: IRouter = Router();

async function getAccessToken(clientId: string, clientSecret: string): Promise<string> {
  const id = clientId.trim();
  const secret = clientSecret.trim();

  const attempts = [
    {
      url: "https://api.whitebooks.in/v1/auth/token",
      body: JSON.stringify({ clientId: id, clientSecret: secret }),
    },
    {
      url: "https://api.whitebooks.in/v1/auth/token",
      body: JSON.stringify({ client_id: id, client_secret: secret }),
    },
    {
      url: "https://api.whitebooks.in/auth/token",
      body: JSON.stringify({ clientId: id, clientSecret: secret }),
    },
  ];

  for (const attempt of attempts) {
    const response = await fetch(attempt.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: attempt.body,
    });

    const text = await response.text();
    if (!text) continue;

    let data: Record<string, unknown>;
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      continue;
    }

    if (data["status_cd"] === "0") continue;

    const nested = data["data"] as Record<string, unknown> | undefined;
    const token =
      (data["access_token"] as string) ||
      (data["token"] as string) ||
      (nested?.["access_token"] as string) ||
      (nested?.["token"] as string);

    if (token) return token;
  }

  throw new Error(
    "Unable to obtain access token from WhiteBooks API. Check that WHITEBOOKS_CLIENT_ID and WHITEBOOKS_CLIENT_SECRET are correct."
  );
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

    const gstResponse = await fetch(
      `https://api.whitebooks.in/v1/gst/gstin/${gstinTrimmed}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    const text = await gstResponse.text();
    const data = JSON.parse(text) as Record<string, unknown>;

    if (data["status_cd"] === "0") {
      const errorBlock = data["error"] as Record<string, unknown> | undefined;
      const errorMsg =
        (errorBlock?.["message"] as string) ||
        (data["message"] as string) ||
        "GSTIN lookup failed";
      res.status(400).json({ valid: false, error: errorMsg });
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
