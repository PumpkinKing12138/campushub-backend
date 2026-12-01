import type { NextFunction, Request, Response } from "express";
import { verify } from "jsonwebtoken";

export function requireAuth(
  request: Pick<Request, "get">,
  response: Response,
  next: NextFunction,
): void {
  const header = request.get("authorization") ?? "";
  const token = /^Bearer +(\S+)$/i.exec(header)?.[1];

  if (!token) {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "A bearer token is required.",
    });
    return;
  }

  const secret = process.env.JWT_SECRET;
  if (!secret?.trim()) {
    next(new Error("JWT_SECRET is not configured."));
    return;
  }

  try {
    const claims = verify(token, secret, { algorithms: ["HS256"] });

    if (
      typeof claims === "string" ||
      typeof claims.sub !== "string" ||
      claims.sub.trim().length === 0 ||
      typeof claims.exp !== "number"
    ) {
      response.status(401).json({
        code: "UNAUTHORIZED",
        message: "Invalid access token.",
      });
      return;
    }

    response.locals.userId = claims.sub;
  } catch {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "Invalid or expired access token.",
    });
    return;
  }

  next();
}