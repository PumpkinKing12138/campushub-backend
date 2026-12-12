import type {
  CreateReservationRequest,
  ErrorResponse,
  Reservation,
  Resource,
  ResourceType,
} from "../../../shared/campushub";

export type * from "../../../shared/campushub";
export type CreateReservationDTO = CreateReservationRequest;

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
  }
}

const API_BASE_URL: string = (
  import.meta.env.VITE_API_BASE_URL || "/api/v1"
).replace(/\/$/, "");
let accessToken = "";

export function setAccessToken(token: string): void {
  accessToken = token.trim();
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string" &&
    "message" in value &&
    typeof value.message === "string"
  );
}

function isResource(value: unknown): value is Resource {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "name" in value &&
    typeof value.name === "string" &&
    "location" in value &&
    typeof value.location === "string" &&
    "type" in value &&
    (value.type === "ROOM" ||
      value.type === "LAB" ||
      value.type === "EQUIPMENT") &&
    "isAvailable" in value &&
    typeof value.isAvailable === "boolean"
  );
}

function isReservation(value: unknown): value is Reservation {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "resourceId" in value &&
    typeof value.resourceId === "string" &&
    "userId" in value &&
    typeof value.userId === "string" &&
    "startTime" in value &&
    typeof value.startTime === "string" &&
    "endTime" in value &&
    typeof value.endTime === "string" &&
    Date.parse(value.startTime) < Date.parse(value.endTime) &&
    "status" in value &&
    (value.status === "PENDING" ||
      value.status === "CONFIRMED" ||
      value.status === "CANCELLED")
  );
}

function arrayOf<T>(
  guard: (item: unknown) => item is T,
): (value: unknown) => value is T[] {
  return (value: unknown): value is T[] =>
    Array.isArray(value) && value.every(guard);
}

async function request<T>(
  path: string,
  validate: (value: unknown) => value is T,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;

  try {
    const headers = new Headers(options.headers);
    if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers,
      signal: AbortSignal.timeout(15000),
    });
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      throw new ApiError(
        0,
        "REQUEST_TIMEOUT",
        "The request timed out. Please try again.",
      );
    }

    throw new ApiError(
      0,
      "NETWORK_ERROR",
      "Unable to connect to the server. Please try again.",
    );
  }

  const body: unknown = await response.json().catch((): null => null);

  if (!response.ok) {
    if (isErrorResponse(body)) {
      throw new ApiError(response.status, body.code, body.message);
    }

    throw new ApiError(
      response.status,
      "HTTP_ERROR",
      `The request failed with status ${response.status}.`,
    );
  }

  if (!validate(body)) {
    throw new ApiError(
      response.status,
      "INVALID_RESPONSE",
      "The server returned an invalid response.",
    );
  }

  return body;
}

export function fetchResources(type?: ResourceType): Promise<Resource[]> {
  const query = type ? `?type=${encodeURIComponent(type)}` : "";
  return request<Resource[]>(`/resources${query}`, arrayOf(isResource));
}

export function createReservation(
  payload: CreateReservationDTO,
): Promise<Reservation> {
  return request<Reservation>("/reservations", isReservation, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
}

export function fetchUserReservations(userId: string): Promise<Reservation[]> {
  return request<Reservation[]>(
    `/reservations/user/${encodeURIComponent(userId)}`,
    arrayOf(isReservation),
  );
}

export function cancelReservation(reservationId: string): Promise<Reservation> {
  return request<Reservation>(
    `/reservations/${encodeURIComponent(reservationId)}/cancel`,
    isReservation,
    {
      method: "PATCH",
    },
  );
}
