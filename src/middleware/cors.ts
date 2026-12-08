import type { NextFunction, Request, Response } from "express";

/** Allow only the configured browser origin; authorization still requires JWT. */
export function cors(
  request: Request,
  response: Response,
  next: NextFunction,
): void {
  const origin = request.get("origin");
  response.vary("Origin");
  if (origin && origin === process.env.CLIENT_ORIGIN) {
    response.setHeader("Access-Control-Allow-Origin", origin);
    response.setHeader(
      "Access-Control-Allow-Methods",
      "GET,POST,PATCH,OPTIONS",
    );
    response.setHeader(
      "Access-Control-Allow-Headers",
      "Content-Type,Authorization",
    );
    if (request.method === "OPTIONS") {
      response.sendStatus(204);
      return;
    }
  }
  next();
}
