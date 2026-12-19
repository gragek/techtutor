import { defineConfig } from "drizzle-kit";
import fs from "fs";
import path from "path";

// drizzle-kit does not read .env itself; load the workspace-root one if present.
const rootEnv = path.join(__dirname, "../../.env");
if (!process.env.DATABASE_URL && fs.existsSync(rootEnv)) {
  process.loadEnvFile(rootEnv);
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL must be set (see .env.example).");
}

export default defineConfig({
  schema: path.join(__dirname, "./src/schema/index.ts"),
  dialect: "postgresql",
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
