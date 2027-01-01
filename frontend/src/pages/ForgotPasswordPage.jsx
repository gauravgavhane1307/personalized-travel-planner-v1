import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { useAuth } from "../hooks/useAuth";

export function ForgotPasswordPage() {
  const { resetPassword, isSupabaseConfigured } = useAuth();

  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (!email.trim()) {
      setError("Please enter your email address.");
      return;
    }

    setSubmitting(true);

    try {
      await resetPassword(email);
      setSuccess("If an account exists with this email, you will receive a password reset link shortly.");
    } catch (err) {
      setError(err?.message || "Could not send password reset email.");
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
            <Mail size={22} />
          </div>

          <h1 className="display-font" style={{ margin: 0, fontSize: "1.8rem" }}>
            Forgot Password?
          </h1>

          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Enter your registered email address and we'll send you a password reset link.
          </p>
        </div>

        {error && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner message={error} />
          </div>
        )}

        {success && (
          <div style={{ marginBottom: "1rem" }}>
            <ErrorBanner tone="success" message={success} />
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div className="form-group">
            <label htmlFor="forgot-email" className="form-label">
              Email Address
            </label>

            <input
              id="forgot-email"
              type="email"
              autoComplete="email"
              className="input"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isSupabaseConfigured}
          >
            {submitting ? "Sending..." : "Send Reset Link"}
          </button>
        </form>

        <p style={{ textAlign: "center", margin: "1.35rem 0 0", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          Remember your password?{" "}
          <Link to="/login" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}