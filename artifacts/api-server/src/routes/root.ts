import { Router, type IRouter } from "express";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.send("GST Copilot Backend Running");
});

export default router;
