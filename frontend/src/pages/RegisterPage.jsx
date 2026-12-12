import { useState } from "react";
import { Compass, UserPlus } from "lucide-react";
import { Link, Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { useAuth } from "../hooks/useAuth";
import { validateAuthForm } from "../utils/validators";

export function RegisterPage() {
  const { isAuthenticated, isSupabaseConfigured, signUp } = useAuth();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [confirmationNotice, setConfirmationNotice] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const nextPath = searchParams.get("next") || "/dashboard";

  if (isAuthenticated) {
    return <Navigate to={nextPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");
    setConfirmationNotice("");

    const errors = validateAuthForm({ email, password, fullName, isRegister: true });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const result = await signUp({ email, password, fullName });
      if (result?.session) {
        navigate(nextPath, { replace: true });
      } else {
        setConfirmationNotice(
          "Account created! Check your email inbox to confirm your address before logging in."
        );
      }
    } catch (err) {
      setSubmitError(err?.message || "Could not create account.");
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
            Create your account
          </h1>
          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Start building personalized day-by-day travel itineraries.
          </p>
        </div>

        {!isSupabaseConfigured && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner
              tone="warning"
              message="Supabase credentials are not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to frontend/.env to enable registration."
            />
          </div>
        )}

        {submitError && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner message={submitError} />
          </div>
        )}

        {confirmationNotice && (
          <div className="alert alert-success" style={{ marginBottom: "1rem" }}>
            <span>{confirmationNotice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label htmlFor="register-name" className="form-label">
              Full Name
            </label>
            <input
              id="register-name"
              type="text"
              autoComplete="name"
              className={`input${fieldErrors.fullName ? " input-error" : ""}`}
              placeholder="Alex Morgan"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
            {fieldErrors.fullName && <span className="form-error">{fieldErrors.fullName}</span>}
          </div>

          <div className="form-group">
            <label htmlFor="register-email" className="form-label">
              Email Address
            </label>
            <input
              id="register-email"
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
            <label htmlFor="register-password" className="form-label">
              Password
            </label>
            <input
              id="register-password"
              type="password"
              autoComplete="new-password"
              className={`input${fieldErrors.password ? " input-error" : ""}`}
              placeholder="At least 6 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {fieldErrors.password && <span className="form-error">{fieldErrors.password}</span>}
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isSupabaseConfigured}
            style={{ marginTop: "0.25rem" }}
          >
            <UserPlus size={17} />
            {submitting ? "Creating account..." : "Create Account"}
          </button>
        </form>

        <p style={{ textAlign: "center", margin: "1.35rem 0 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
            Log in
          </Link>
        </p>
      </div>
    </div>
  );
}
