import { useAuth } from "../context/AuthContext.jsx";

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <main className="dashboard-welcome">
      <p className="eyebrow">YOUR WORKSPACE</p>
      <h1 className="dashboard-heading">Welcome, {user.name}.</h1>
      <p className="intro">
        Your account is ready. The application tracker will be added in the next
        module.
      </p>
      <div className="dashboard-empty">
        <div className="empty-icon" aria-hidden="true">
          +
        </div>
        <h2>Your career tracker starts here</h2>
        <p>
          Soon you’ll be able to organise applications, track progress, and
          manage upcoming interviews from this dashboard.
        </p>
      </div>
    </main>
  );
}
