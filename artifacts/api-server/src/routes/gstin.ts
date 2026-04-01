import { Router, type IRouter, type Request, type Response } from "express";
import axios from "axios";

const router: IRouter = Router();

router.get("/validate-gstin/:gstin", async (req: Request, res: Response) => {
  try {
    const { gstin } = req.params;
    const apiKey = process.env["GSTINCHECK_API_KEY"];

    if (!apiKey) {
      res.status(500).json({ error: "GSTINCHECK_API_KEY is not configured" });
      return;
    }

    const response = await axios.get(
      `https://sheet.gstincheck.co.in/check/${apiKey}/${gstin}`
    );

    res.json(response.data);
  } catch (err) {
    if (axios.isAxiosError(err)) {
      req.log.error(
        { response: err.response?.data, status: err.response?.status },
        "GSTINcheck API error"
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
