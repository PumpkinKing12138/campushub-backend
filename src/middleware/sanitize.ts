import type { NextFunction, Request, Response } from "express";
import type { ErrorResponse } from "../types/reservation";
import { isValidReservationRequest } from "./reservation.validation";

export function sanitizeReservation(
  request: Pick<Request<unknown, unknown, unknown>, "body">,
  response: Response<ErrorResponse>,
  next: NextFunction,
): void {
  if (!isValidReservationRequest(request.body)) {
    response.status(400).json({
      code: "VALIDATION_ERROR",
      message:
        "Provide only resourceId, userId, startTime, and endTime, with non-empty IDs and valid date-time values.",
    });
    return;
  }

  next();
}
