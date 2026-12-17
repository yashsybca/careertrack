import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

export default function AuthenticationPage({ mode }) {
  const isLogin = mode === "login";
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  function updateField(event) {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      if (isLogin) {
        await login({ email: form.email, password: form.password });
      } else {
        await register(form);
      }

      const returnTo = location.state?.from?.pathname || "/dashboard";
      navigate(returnTo, { replace: true });
    } catch (requestError) {
      setError(
        requestError.response?.data?.error ||
          "We couldn't complete your request. Check your connection and try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-card" aria-labelledby="auth-heading">
        <div className="auth-card-mark" aria-hidden="true">
          C
        </div>
        <p className="eyebrow">{isLogin ? "WELCOME BACK" : "GET STARTED"}</p>
        <h1 className="auth-heading" id="auth-heading">
          {isLogin ? "Sign in to CareerTrack" : "Create your account"}
        </h1>
        <p className="auth-description">
          {isLogin
            ? "Pick up where you left off and keep your next opportunity in focus."
            : "Create a private workspace for your internships and job applications."}
        </p>

        <form className="auth-form" onSubmit={handleSubmit}>
          {!isLogin && (
            <label className="form-field">
              <span>Full name</span>
              <input
                autoComplete="name"
                maxLength={120}
                name="name"
                onChange={updateField}
                placeholder="Jordan Lee"
                required
                value={form.name}
              />
            </label>
          )}

          <label className="form-field">
            <span>Email address</span>
            <input
              autoComplete="email"
              maxLength={255}
              name="email"
              onChange={updateField}
              placeholder="you@example.com"
              required
              type="email"
              value={form.email}
            />
          </label>

          <label className="form-field">
            <span>Password</span>
            <input
              autoComplete={isLogin ? "current-password" : "new-password"}
              maxLength={72}
              minLength={8}
              name="password"
              onChange={updateField}
              placeholder={isLogin ? "Enter your password" : "At least 8 characters"}
              required
              type="password"
              value={form.password}
            />
          </label>

          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}

          <button
            className="button button-primary auth-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting
              ? "Please wait…"
              : isLogin
                ? "Sign in"
                : "Create account"}
          </button>
        </form>

        <p className="auth-switch">
          {isLogin ? "New to CareerTrack?" : "Already have an account?"}{" "}
          <Link to={isLogin ? "/register" : "/login"}>
            {isLogin ? "Create an account" : "Sign in"}
          </Link>
        </p>
      </section>
    </main>
  );
}
