import { useState } from "react";
import type { ReactElement } from "react";
import { setAccessToken, type Resource } from "./api/campushubApi";
import BookingForm from "./components/BookingForm";
import ResourceList from "./components/ResourceList";
import UserReservations from "./components/UserReservations";

import { useReservations } from "./hooks/useReservations";

export default function App(): ReactElement {
  const [userId, setUserId] = useState("user-456");
  const [token, setToken] = useState("");
  const [signedIn, setSignedIn] = useState(false);

  if (signedIn)
    return (
      <CampusHub
        userId={userId}
        onSignOut={(): void => {
          setAccessToken("");
          setToken("");
          setSignedIn(false);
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
          if (!userId.trim() || !token.trim()) return;
          setUserId(userId.trim());
          setAccessToken(token);
          setSignedIn(true);
        }}
      >
        <label htmlFor="student-id">Student ID</label>
        <input
          id="student-id"
          required
          value={userId}
          onChange={(event): void => setUserId(event.target.value)}
        />
        <label htmlFor="access-token">Access Token</label>
        <input
          id="access-token"
          type="password"
          autoComplete="off"
          required
          value={token}
          onChange={(event): void => setToken(event.target.value)}
        />
        <button type="submit">Continue</button>
      </form>
    </main>
  );
}

interface CampusHubProps {
  userId: string;
  onSignOut: () => void;
}

function CampusHub({ userId, onSignOut }: CampusHubProps): ReactElement {
  const [selectedResource, setSelectedResource] = useState<Resource | null>(
    null,
  );
  const { book, isSubmitting, list } = useReservations(userId);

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
          isSubmitting={isSubmitting}
        />
      )}

      <UserReservations {...list} userId={userId} />
    </main>
  );
}
