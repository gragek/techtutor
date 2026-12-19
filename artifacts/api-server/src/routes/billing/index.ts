import { Router, type IRouter } from "express";
import {
  billingCheckoutHandler,
  billingPlanHandler,
  billingPortalHandler,
  billingUsageHandler,
} from "./handlers";

const router: IRouter = Router();

router.get("/billing/usage", billingUsageHandler);
router.get("/billing/plan", billingPlanHandler);
router.post("/billing/checkout", billingCheckoutHandler);
router.post("/billing/portal", billingPortalHandler);

export default router;
