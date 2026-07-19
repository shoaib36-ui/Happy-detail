import { Router, type IRouter } from "express";
import healthRouter from "./health";
import predictorRouter from "./predictor";

const router: IRouter = Router();

router.use(healthRouter);
router.use(predictorRouter);

export default router;
