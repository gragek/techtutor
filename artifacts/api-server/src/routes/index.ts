import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import openaiRouter from "./openai";
import faqRouter from "./faq";
import faqAdminRouter from "./faq/admin";
import shareRouter from "./share";
import analyticsRouter from "./analytics";
import billingRouter from "./billing";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(billingRouter);
router.use(openaiRouter);
router.use(faqRouter);
router.use(faqAdminRouter);
router.use(shareRouter);
router.use(analyticsRouter);

export default router;
