import { defineConfig, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";

const rawPort = process.env.PORT;

if (!rawPort) {
  throw new Error(
    "PORT environment variable is required but was not provided.",
  );
}

const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH;

if (!basePath) {
  throw new Error(
    "BASE_PATH environment variable is required but was not provided.",
  );
}

/** Forward /api (and /<base>/api) to the Express API server during dev / preview. */
const apiProxyTarget =
  process.env.VITE_DEV_API_PROXY ??
  process.env.API_PROXY_TARGET ??
  `http://127.0.0.1:${process.env.API_SERVER_PORT ?? "8080"}`;

const trimmedBase =
  basePath === "/" ? "" : basePath.replace(/\/+$/, "");

const apiProxyKey = trimmedBase ? `${trimmedBase}/api` : "/api";

const apiProxy: ProxyOptions = {
  target: apiProxyTarget,
  changeOrigin: true,
  secure: false,
  ...(trimmedBase
    ? {
        rewrite: (p: string) =>
          p.startsWith(`${trimmedBase}/api`)
            ? p.slice(trimmedBase.length)
            : p,
      }
    : {}),
};

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    runtimeErrorOverlay(),
    ...(process.env.NODE_ENV !== "production" &&
    process.env.REPL_ID !== undefined
      ? [
          await import("@replit/vite-plugin-cartographer").then((m) =>
            m.cartographer({
              root: path.resolve(import.meta.dirname, ".."),
            }),
          ),
          await import("@replit/vite-plugin-dev-banner").then((m) =>
            m.devBanner(),
          ),
        ]
      : []),
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
      "@assets": path.resolve(import.meta.dirname, "..", "..", "attached_assets"),
    },
    dedupe: ["react", "react-dom"],
  },
  root: path.resolve(import.meta.dirname),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true,
  },
  server: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
    fs: {
      strict: true,
      deny: ["**/.*"],
    },
    proxy: {
      [apiProxyKey]: apiProxy,
    },
  },
  preview: {
    port,
    host: "0.0.0.0",
    allowedHosts: true,
    proxy: {
      [apiProxyKey]: apiProxy,
    },
  },
});
