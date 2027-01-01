import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LockKeyhole } from "lucide-react";
import { ErrorBanner } from "../components/ErrorBanner";
import { useAuth } from "../hooks/useAuth";

export function ResetPasswordPage() {
  const { updatePassword, isSupabaseConfigured } = useAuth();
  const navigate = useNavigate();

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccess("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setSubmitting(true);

    try {
      await updatePassword(password);
      setSuccess("Your password has been updated successfully.");

      setTimeout(() => {
        navigate("/login");
      }, 2000);
    } catch (err) {
      setError(err?.message || "Could not update your password. Please try again.");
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
            style={{
              width: 44,
              height: 44,
              margin: "0 auto 0.85rem",
              borderRadius: 14,
            }}
          >
            <LockKeyhole size={22} />
          </div>

          <h1 className="display-font" style={{ margin: 0, fontSize: "1.8rem" }}>
            Reset Password
          </h1>

          <p style={{ margin: "0.35rem 0 0", color: "var(--text-secondary)", fontSize: "0.92rem" }}>
            Enter your new password below.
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

        <form
          onSubmit={handleSubmit}
          style={{ display: "flex", flexDirection: "column", gap: "1rem" }}
        >
          <div className="form-group">
            <label htmlFor="new-password" className="form-label">
              New Password
            </label>

            <input
              id="new-password"
              type="password"
              className="input"
              autoComplete="new-password"
              placeholder="Enter new password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="confirm-password" className="form-label">
              Confirm New Password
            </label>

            <input
              id="confirm-password"
              type="password"
              className="input"
              autoComplete="new-password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary btn-lg"
            disabled={submitting || !isSupabaseConfigured}
          >
            {submitting ? "Updating..." : "Update Password"}
          </button>
        </form>

        <p
          style={{
            textAlign: "center",
            margin: "1.35rem 0 0",
            fontSize: "0.9rem",
            color: "var(--text-secondary)",
          }}
        >
          <Link to="/login" style={{ color: "var(--brand-primary)", fontWeight: 600 }}>
            Back to Login
          </Link>
        </p>
      </div>
    </div>
  );
}