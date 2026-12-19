import { describe, expect, it } from "vitest";
import request from "supertest";
import app from "../app";

describe("GET /api/healthz", () => {
  it("returns health status JSON", async () => {
    const res = await request(app).get("/api/healthz");
    expect([200, 503]).toContain(res.status);
    expect(res.body).toMatchObject({
      status: expect.stringMatching(/^(ok|degraded|error)$/),
      checks: {
        database: expect.stringMatching(/^(ok|error)$/),
        stripe: expect.stringMatching(/^(ok|skipped|error)$/),
      },
    });
  });
});

describe("GET /api/site/meta", () => {
  it("returns public site metadata", async () => {
    const res = await request(app).get("/api/site/meta");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      supportEmail: expect.any(String),
      companyName: expect.any(String),
      developerFeaturesEnabled: expect.any(Boolean),
    });
  });
});

describe("GET /api/billing/plan", () => {
  it("returns plan pricing shape", async () => {
    const res = await request(app).get("/api/billing/plan");
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      configured: expect.any(Boolean),
      name: expect.any(String),
    });
  });
});
