import { Router, type IRouter } from "express";
import { runHealthChecks } from "../lib/health-check";

const router: IRouter = Router();

router.get("/healthz", async (_req, res) => {
  const health = await runHealthChecks();
  const code = health.status === "error" ? 503 : 200;
  res.status(code).json(health);
});

export default router;
