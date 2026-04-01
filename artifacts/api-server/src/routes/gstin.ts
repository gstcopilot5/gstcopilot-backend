import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";

const router: IRouter = Router();

router.get("/validate-gstin/:gstin", async (req: Request, res: Response) => {
  try {
    const { gstin } = req.params;

    // Step 1: Get token
    const tokenRes = await axios.post(
      "https://apisandbox.whitebooks.in/v1/auth/token",
      {
        clientId: process.env["WHITEBOOKS_CLIENT_ID"],
        clientSecret: process.env["WHITEBOOKS_CLIENT_SECRET"],
      }
    );

    const token = tokenRes.data.access_token;

    // Step 2: Validate GSTIN
    const gstRes = await axios.get(
      `https://apisandbox.whitebooks.in/gstin/${gstin}`,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    res.json(gstRes.data);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      req.log.error({ response: err.response?.data, status: err.response?.status }, "WhiteBooks API error");
      res.status(500).json({ error: err.response?.data || err.message });
    } else {
      req.log.error({ err }, "Unexpected error");
      res.status(500).json({ error: err instanceof Error ? err.message : "Unknown error" });
    }
  }
});

export default router;
