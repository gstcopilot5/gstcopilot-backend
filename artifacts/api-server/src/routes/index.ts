import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gstinRouter from "./gstin";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.send("GST Copilot Backend Running");
});

router.use(healthRouter);
router.use(gstinRouter);

export default router;
