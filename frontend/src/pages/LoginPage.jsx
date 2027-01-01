import { useState } from "react";
import { Compass, LogIn } from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { useAuth } from "../hooks/useAuth";
import { validateAuthForm } from "../utils/validators";

export function LoginPage() {
  const { isAuthenticated, isSupabaseConfigured, signIn } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const redirectTarget = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ""}`
    : "/dashboard";

  if (isAuthenticated) {
    return <Navigate to={redirectTarget} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const errors = validateAuthForm({ email, password, isRegister: false });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await signIn(email, password);
      navigate(redirectTarget, { replace: true });
    } catch (err) {
      setSubmitError(err?.message || "Invalid email or password.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell fade-in">
      <div className="card auth-card">
        <div style={{ textAlign: "center", marginBottom: "1.5rem" }}>
          <div
            className="brand-mark"
            style={{ width: 44, height: 44, margin: "0 auto 0.85rem", borderRadius: 14 }}
          >
            <Compass size={22} />
          </div>
          <h1 className="display-font" style={{ margin: 0, fontSize: "1.8rem" }}>
            Welcome back
          </h1>
          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Log in to access your saved itineraries and trip planner.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner
              tone="warning"
              message="Supabase credentials are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env to enable login."
            />
          </div>
        )}

        {submitError && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner message={submitError} />
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label htmlFor="login-email" className="form-label">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              className={`input${fieldErrors.email ? " input-error" : ""}`}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
            {fieldErrors.email && <span className="form-error">{fieldErrors.email}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="login-password" className="form-label">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              autoComplete="current-password"
              className={`input${fieldErrors.password ? " input-error" : ""}`}
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}

            <div style={{ textAlign: "right", marginTop: "0.25rem" }}>
              <Link
                to="/forgot-password"
                style={{
                  color: "var(--brand-primary)",
                  fontSize: "0.85rem",
                  fontWeight: 600,
                }}
              >
                Forgot password?
              </Link>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isSupabaseConfigured}
            style={{ marginTop: "0.25rem" }}
          >
            <LogIn size={17} />
            {submitting ? "Signing in..." : "Log in"}
          </button>
        </form>

        <p style={{ textAlign: "center", margin: "1.35rem 0 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Don&apos;t have an account?{" "}
          <Link to="/register" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}
