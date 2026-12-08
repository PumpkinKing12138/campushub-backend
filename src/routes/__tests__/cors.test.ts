import { describe, expect, it, afterEach } from "@jest/globals";
import request from "supertest";
import { app } from "../../app";

const originalOrigin = process.env.CLIENT_ORIGIN;
afterEach((): void => {
  if (originalOrigin === undefined) delete process.env.CLIENT_ORIGIN;
  else process.env.CLIENT_ORIGIN = originalOrigin;
});

describe("Production CORS", (): void => {
  it("allows authorization preflight from the configured frontend", async (): Promise<void> => {
    process.env.CLIENT_ORIGIN = "https://campushub-client.example";
    const response = await request(app)
      .options("/api/v1/reservations")
      .set("Origin", process.env.CLIENT_ORIGIN)
      .set("Access-Control-Request-Method", "POST")
      .set("Access-Control-Request-Headers", "authorization,content-type");
    expect(response.status).toBe(204);
    expect(response.headers["access-control-allow-origin"]).toBe(
      process.env.CLIENT_ORIGIN,
    );
    expect(response.headers["access-control-allow-headers"]).toContain(
      "Authorization",
    );
  });

  it("does not allow another origin or remove reservation authentication", async (): Promise<void> => {
    process.env.CLIENT_ORIGIN = "https://campushub-client.example";
    const response = await request(app)
      .post("/api/v1/reservations")
      .set("Origin", "https://untrusted.example")
      .send({});
    expect(response.status).toBe(401);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
