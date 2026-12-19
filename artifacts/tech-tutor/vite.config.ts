import { defineConfig, loadEnv, type ProxyOptions } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

const workspaceRoot = path.resolve(import.meta.dirname, "..", "..");

// Values from the workspace-root .env (all keys, not only VITE_*). Only used for
// dev-server settings below; the client bundle still only sees VITE_* keys.
const fileEnv = loadEnv(process.env.NODE_ENV ?? "development", workspaceRoot, "");

const rawPort = process.env.PORT ?? "4200";
const port = Number(rawPort);

if (Number.isNaN(port) || port <= 0) {
  throw new Error(`Invalid PORT value: "${rawPort}"`);
}

const basePath = process.env.BASE_PATH ?? fileEnv.BASE_PATH ?? "/";

/** Forward /api (and /<base>/api) to the Express API server during dev / preview. */
const apiProxyTarget =
  process.env.VITE_DEV_API_PROXY ??
  fileEnv.VITE_DEV_API_PROXY ??
  "http://127.0.0.1:4201";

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
  plugins: [react(), tailwindcss()],
  // Read VITE_* variables from the workspace-root .env shared with the API.
  envDir: workspaceRoot,
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "src"),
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
    strictPort: true,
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
    strictPort: true,
    proxy: {
      [apiProxyKey]: apiProxy,
    },
  },
});
