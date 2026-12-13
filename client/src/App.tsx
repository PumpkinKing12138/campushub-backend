import { useState } from "react";
import type { ReactElement } from "react";
import {
  ApiError,
  fetchUserReservations,
  setAccessToken,
  type Reservation,
  type Resource,
} from "./api/campushubApi";
import BookingForm from "./components/BookingForm";
import ResourceList from "./components/ResourceList";
import UserReservations from "./components/UserReservations";

import { useReservations } from "./hooks/useReservations";

export default function App(): ReactElement {
  const [userId, setUserId] = useState("user-456");
  const [token, setToken] = useState("");
  const [initialBookings, setInitialBookings] = useState<Reservation[] | null>(
    null,
  );
  const [checking, setChecking] = useState(false);
  const [loginError, setLoginError] = useState("");

  async function signIn(): Promise<void> {
    const student = userId.trim();
    const credential = token.trim().replace(/^Bearer\s+/i, "");
    if (checking || !student || !credential) return;
    setChecking(true);
    setLoginError("");
    setAccessToken(credential);
    try {
      const bookings = await fetchUserReservations(student);
      setUserId(student);
      setToken("");
      setInitialBookings(bookings);
    } catch (error: unknown) {
      setAccessToken("");
      if (error instanceof ApiError && error.status === 401) {
        setToken("");
        setLoginError(
          "Invalid or expired access token. Enter a fresh token issued for this server.",
        );
      } else if (error instanceof ApiError && error.status === 403) {
        setLoginError("The student ID does not match this token.");
      } else {
        setLoginError(
          "Could not verify your session. Please try again in a moment.",
        );
      }
    } finally {
      setChecking(false);
    }
  }

  if (initialBookings !== null)
    return (
      <CampusHub
        userId={userId}
        initialBookings={initialBookings}
        onSignOut={(): void => {
          setAccessToken("");
          setToken("");
          setInitialBookings(null);
        }}
      />
    );

  return (
    <main>
      <h1>CampusHub</h1>
      <p>
        Enter your student ID and the access token provided by your
        administrator.
      </p>
      <form
        onSubmit={(event): void => {
          event.preventDefault();
          void signIn();
        }}
      >
        <label htmlFor="student-id">Student ID</label>
        <input
          id="student-id"
          disabled={checking}
          required
          value={userId}
          onChange={(event): void => setUserId(event.target.value)}
        />
        <label htmlFor="access-token">Access Token</label>
        <input
          id="access-token"
          type="password"
          autoComplete="off"
          disabled={checking}
          required
          value={token}
          onChange={(event): void => setToken(event.target.value)}
        />
        <button type="submit" disabled={checking}>
          {checking ? "Checking session..." : "Continue"}
        </button>
        {loginError && <p role="alert">{loginError}</p>}
      </form>
    </main>
  );
}

interface CampusHubProps {
  initialBookings: Reservation[];
  userId: string;
  onSignOut: () => void;
}

function CampusHub({
  userId,
  initialBookings,
  onSignOut,
}: CampusHubProps): ReactElement {
  const [selectedResource, setSelectedResource] = useState<Resource | null>(
    null,
  );
  const { book, isSubmitting, list, lastCancelled } = useReservations(userId, initialBookings);

  return (
    <main>
      <header>
        <h1>CampusHub</h1>
        <p>Find and reserve campus resources.</p>
        <p>Student ID: {userId}</p>
        <button onClick={onSignOut}>Sign out</button>
      </header>

      <ResourceList onSelectResource={setSelectedResource} />

      {selectedResource && (
        <BookingForm
          key={selectedResource.id}
          resource={selectedResource}
          userId={userId}
          book={book}
          lastCancelled={lastCancelled}
          isSubmitting={isSubmitting}
        />
      )}

      <UserReservations {...list} userId={userId} />
    </main>
  );
}
