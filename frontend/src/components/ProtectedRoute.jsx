import { Link, Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function ProtectedRoute({ children }) {
  const { user, isLoading, sessionError } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <main className="state-card" role="status">
        <span className="spinner" aria-hidden="true" />
        Checking your session…
      </main>
    );
  }

  if (sessionError) {
    return (
      <main className="state-card" role="alert">
        <p>{sessionError}</p>
        <button
          className="button button-secondary"
          onClick={() => window.location.reload()}
          type="button"
        >
          Try again
        </button>
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}
