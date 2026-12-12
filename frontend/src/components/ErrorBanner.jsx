import { AlertCircle, RefreshCw } from "lucide-react";

export function ErrorBanner({ message, onRetry, tone = "error" }) {
  if (!message) return null;
  const cls = tone === "warning" ? "alert alert-warning" : "alert alert-error";

  return (
    <div className={cls} role="alert" style={{ justifyContent: "space-between", alignItems: "center" }}>
      <div style={{ display: "flex", alignItems: "flex-start", gap: "0.65rem" }}>
        <AlertCircle size={18} style={{ flexShrink: 0, marginTop: "2px" }} />
        <span>{message}</span>
      </div>
      {onRetry && (
        <button type="button" className="btn btn-secondary btn-sm" onClick={onRetry}>
          <RefreshCw size={14} />
          Retry
        </button>
      )}
    </div>
  );
}
