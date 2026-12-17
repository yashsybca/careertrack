import { useEffect, useState } from "react";
import { Link, Navigate, Route, Routes } from "react-router-dom";
import api from "./api/client.js";
import ProtectedRoute from "./components/ProtectedRoute.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import AuthenticationPage from "./pages/AuthenticationPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";

function HomePage() {
  const [apiStatus, setApiStatus] = useState("checking");

  useEffect(() => {
    let isMounted = true;

    api
      .get("/health")
      .then(() => {
        if (isMounted) setApiStatus("connected");
      })
      .catch(() => {
        if (isMounted) setApiStatus("offline");
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const statusText = {
    checking: "Checking the backend connection…",
    connected: "Frontend and backend are connected.",
    offline:
      "Backend or PostgreSQL is not ready. Check the backend terminal and database settings.",
  }[apiStatus];

  return (
    <main className="welcome-card">
      <div className="brand-mark" aria-hidden="true">
        C
      </div>
      <p className="eyebrow">YOUR CAREER, IN FOCUS</p>
      <h1>Make every application count.</h1>
      <p className="intro">
        CareerTrack will bring your internships and job applications together
        in one clear, organised workspace.
      </p>
      <div className="setup-note">
        <span
          className={`status-dot status-dot-${apiStatus}`}
          aria-hidden="true"
        />
        <span role="status">{statusText}</span>
      </div>
      <Link className="text-link" to="/about">
        See how it works <span aria-hidden="true">→</span>
      </Link>
    </main>
  );
}

function AboutPage() {
  return (
    <main className="welcome-card">
      <p className="eyebrow">HOW CAREERTRACK WORKS</p>
      <h1>One place for your next opportunity.</h1>
      <p className="intro">
        The React app will send requests to the Express API. The API will
        authenticate each user and use PostgreSQL to store only that user&apos;s
        application records.
      </p>
      <Link className="text-link" to="/">
        <span aria-hidden="true">←</span> Back to home
      </Link>
    </main>
  );
}

export default function App() {
  const { user, logout } = useAuth();

  return (
    <div className="page-shell">
      <header className="topbar">
        <Link className="wordmark" to="/" aria-label="CareerTrack home">
          careertrack<span>.</span>
        </Link>
        <div className="topbar-actions">
          <span className="topbar-caption">A clearer path to your career</span>
          {user ? (
            <>
              <Link className="button button-secondary button-small" to="/dashboard">
                Dashboard
              </Link>
              <button
                className="button button-quiet button-small"
                onClick={logout}
                type="button"
              >
                Sign out
              </button>
            </>
          ) : (
            <>
              <Link className="header-link" to="/login">
                Sign in
              </Link>
              <Link className="button button-primary button-small" to="/register">
                Get started
              </Link>
            </>
          )}
        </div>
      </header>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <AuthenticationPage mode="login" />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <AuthenticationPage mode="register" />}
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <DashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <main className="welcome-card">
              <p className="eyebrow">PAGE NOT FOUND</p>
              <h1>That page isn&apos;t here.</h1>
              <Link className="text-link" to="/">
                Return home
              </Link>
            </main>
          }
        />
      </Routes>
      <footer className="footer">Built for your next step.</footer>
    </div>
  );
}
