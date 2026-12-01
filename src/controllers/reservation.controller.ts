import type { Request, Response } from "express";
import type { CreateReservationRequest, ErrorResponse, Reservation } from "../types/reservation";
import {
  cancelReservation,
  confirmReservation,
  createReservation,
  listUserReservations,
} from "../services/reservation.service";

export async function postReservation(
  request: Request<Record<string, string>, unknown, CreateReservationRequest>,
  response: Response<Reservation | ErrorResponse>,
): Promise<void> {
  const body = request.body;

  if (body.userId !== response.locals.userId) {
    response.status(403).json({
      code: "FORBIDDEN",
      message: "You can only create reservations for yourself.",
    });
    return;
  }

  const reservation: Reservation = await createReservation(body);
  response.status(201).json(reservation);
}

interface UserReservationParams {
  userId: string;
}

export async function getUserReservations(
  request: Request<UserReservationParams, unknown, unknown>,
  response: Response<Reservation[] | ErrorResponse>,
): Promise<void> {
  const userId = request.params.userId;

  if (typeof userId !== "string" || userId.trim().length === 0) {
    response.status(400).json({
      code: "VALIDATION_ERROR",
      message: "userId must be a non-empty string.",
    });
    return;
  }

  if (userId !== response.locals.userId) {
    response.status(403).json({
      code: "FORBIDDEN",
      message: "You can only view your own reservations.",
    });
    return;
  }
  
  const reservations: Reservation[] = await listUserReservations(userId);

  response.status(200).json(reservations);
}

interface ReservationParams {
  id: string;
}

export async function patchCancelReservation(
  request: Request<ReservationParams, unknown, unknown>,
  response: Response<Reservation | ErrorResponse>,
): Promise<void> {
  const userId: unknown = response.locals.userId;
  if (typeof userId !== "string" || userId.length === 0) {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
    return;
  }

  const reservation = await cancelReservation(request.params.id, userId);

  if (reservation === null) {
    response.status(404).json({
      code: "NOT_FOUND",
      message: "Reservation does not exist.",
    });
    return;
  }

  response.status(200).json(reservation);
}

export async function patchConfirmReservation(
  request: Request<ReservationParams, unknown, unknown>,
  response: Response<Reservation | ErrorResponse>,
): Promise<void> {
  const userId: unknown = response.locals.userId;
  if (typeof userId !== "string" || userId.length === 0) {
    response.status(401).json({
      code: "UNAUTHORIZED",
      message: "Authentication is required.",
    });
    return;
  }

  const reservation = await confirmReservation(request.params.id, userId);

  if (reservation === null) {
    response.status(404).json({
      code: "NOT_FOUND",
      message: "Reservation does not exist.",
    });
    return;
  }

  response.status(200).json(reservation);
}
