import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";

const BASE_URL = "https://apisandbox.whitebooks.in";

const router: IRouter = Router();

async function getAccessToken(): Promise<string> {
  const tokenRes = await axios.post(`${BASE_URL}/v1/auth/token`, {
    clientId: process.env["WHITEBOOKS_CLIENT_ID"],
    clientSecret: process.env["WHITEBOOKS_CLIENT_SECRET"],
  });

  const token =
    tokenRes.data?.access_token ||
    tokenRes.data?.data?.access_token ||
    tokenRes.data?.token;

  if (!token) {
    throw new Error(`Token not found in response: ${JSON.stringify(tokenRes.data)}`);
  }

  return token as string;
}

router.get("/validate-gstin/:gstin", async (req: Request, res: Response) => {
  try {
    const { gstin } = req.params;
    const gstUsername = (req.query["gstUsername"] as string) || "MH_NT2.1641";

    // Step 1: Get access token
    const token = await getAccessToken();

    // Step 2: Validate GSTIN — try POST with body (WhiteBooks requires gstUsername)
    const gstRes = await axios.post(
      `${BASE_URL}/gstin/${gstin}`,
      { gstUsername },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    res.json(gstRes.data);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      req.log.error(
        { response: err.response?.data, status: err.response?.status },
        "WhiteBooks API error"
      );
      res.status(500).json({ error: err.response?.data || err.message });
    } else {
      req.log.error({ err }, "Unexpected error");
      res.status(500).json({
        error: err instanceof Error ? err.message : "Unknown error",
      });
    }
  }
});

export default router;
