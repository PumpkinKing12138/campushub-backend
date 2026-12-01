import { Router } from "express";
import {
  getUserReservations,
  patchCancelReservation,
  patchConfirmReservation,
  postReservation,
} from "../controllers/reservation.controller";
import { requireAuth } from "../middleware/auth";
import { sanitizeReservation } from "../middleware/sanitize";

const reservationRouter: Router = Router();

reservationRouter.post("/reservations", requireAuth, sanitizeReservation, postReservation);
reservationRouter.get("/reservations/user/:userId", requireAuth, getUserReservations);
reservationRouter.patch("/reservations/:id/cancel", requireAuth, patchCancelReservation);
reservationRouter.patch("/reservations/:id/confirm", requireAuth, patchConfirmReservation);

export default reservationRouter;
