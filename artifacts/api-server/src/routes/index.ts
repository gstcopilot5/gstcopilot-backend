import { Router, type IRouter } from "express";
import healthRouter from "./health";
import gstinRouter from "./gstin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(gstinRouter);

export default router;
