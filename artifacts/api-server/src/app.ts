import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { conditionalJsonBody } from "./lib/json-body";
import { apiGeneralLimiter } from "./middleware/rate-limit";
import { attachAuthContext } from "./middleware/auth";
import { stripeWebhookHandler } from "./routes/billing/handlers";
import { requireCorsOriginInProduction } from "./lib/config";
import { captureException } from "./lib/monitoring";

const app: Express = express();

app.disable("x-powered-by");

app.set("trust proxy", 1);

app.use((_req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return {
          id: req.id,
          method: req.method,
          url: req.url?.split("?")[0],
        };
      },
      res(res) {
        return {
          statusCode: res.statusCode,
        };
      },
    },
  }),
);

if (requireCorsOriginInProduction()) {
  logger.error("CORS_ORIGIN must be set in production");
  process.exit(1);
}

const corsOrigins = process.env.CORS_ORIGIN?.trim();
if (corsOrigins) {
  const allowed = new Set(
    corsOrigins
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean),
  );
  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) {
          callback(null, true);
          return;
        }
        callback(null, allowed.has(origin));
      },
      credentials: true,
    }),
  );
} else if (process.env.NODE_ENV !== "production") {
  app.use(cors({ origin: true, credentials: true }));
}

app.post(
  "/api/billing/webhook",
  express.raw({ type: "application/json" }),
  stripeWebhookHandler,
);

app.use(cookieParser());
app.use(attachAuthContext);

app.use(conditionalJsonBody);
app.use(express.urlencoded({ extended: true, limit: "256kb" }));

app.use("/api", apiGeneralLimiter, router);

app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
  if (res.headersSent) {
    next(err);
    return;
  }
  const any = err as Error & {
    status?: number;
    statusCode?: number;
    type?: string;
    code?: string;
  };
  if (any.code === "openai_not_configured") {
    logger.error(any.message);
    res.status(503).json({ error: any.message, code: any.code });
    return;
  }
  if (
    any.type === "entity.too.large" ||
    any.status === 413 ||
    any.statusCode === 413
  ) {
    res.status(413).json({ error: "Request body is too large." });
    return;
  }
  const status =
    typeof any.status === "number"
      ? any.status
      : typeof any.statusCode === "number"
        ? any.statusCode
        : 500;
  if (status >= 500) {
    logger.error({ err }, "Server error");
    captureException(err);
    res.status(500).json({ error: "Something went wrong. Please try again later." });
    return;
  }
  res.status(status).json({ error: any.message || "Request could not be completed." });
});

export default app;
