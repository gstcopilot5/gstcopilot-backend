import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gstinRouter from "./gstin";
import webhookRouter from "./webhook";
import authLicenseRouter from "./authLicense";
import paymentRouter from "./payment";
import hsnRouter from "./hsn";
import featuresRouter from "./features";
import filingCheckRouter from "./filingCheck";
import bulkValidateRouter from "./bulkValidate";
import riskRouter from "./risk";

const router: IRouter = Router();

router.get("/", (_req, res) => {
  res.send("GST Copilot Backend Running");
});

router.use(healthRouter);
router.use(gstinRouter);
router.use(webhookRouter);
router.use(authLicenseRouter);
router.use(paymentRouter);
router.use(hsnRouter);
router.use(featuresRouter);
router.use(filingCheckRouter);
router.use(bulkValidateRouter);
router.use(riskRouter);

export default router;
