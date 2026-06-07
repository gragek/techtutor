import express, { type Express, type Request, type Response, type NextFunction } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import pinoHttp from "pino-http";
import router from "./routes";
import { logger } from "./lib/logger";
import { conditionalJsonBody } from "./lib/json-body";
import { apiGeneralLimiter } from "./middleware/rate-limit";
import { attachAuthContext } from "./middleware/auth";

const app: Express = express();

app.disable("x-powered-by");

app.set("trust proxy", 1);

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
} else {
  // No allow-list configured: reflect the request origin so credentialed
  // (cookie-bearing) cross-origin requests work. A wildcard "*" is invalid
  // when credentials mode is "include" — browsers reject the response.
  app.use(cors({ origin: true, credentials: true }));
}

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
  const any = err as Error & { status?: number; statusCode?: number; type?: string };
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
    res.status(500).json({ error: "Something went wrong. Please try again later." });
    return;
  }
  res.status(status).json({ error: any.message || "Request could not be completed." });
});

export default app;
