import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gstinRouter from "./gstin";
import webhookRouter from "./webhook";
import authLicenseRouter from "./authLicense";
import paymentRouter from "./payment";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.send("GST Copilot Backend Running");
});

router.use(healthRouter);
router.use(gstinRouter);
router.use(webhookRouter);
router.use(authLicenseRouter);
router.use(paymentRouter);

export default router;
