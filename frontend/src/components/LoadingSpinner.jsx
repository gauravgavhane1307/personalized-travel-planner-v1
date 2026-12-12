export function LoadingSpinner({ label = "Loading...", fullPage = false }) {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: "0.85rem",
        padding: fullPage ? "5rem 1rem" : "2rem 1rem",
        color: "var(--text-secondary)",
      }}
    >
      <div className="spinner" aria-hidden="true" />
      <span style={{ fontSize: "0.94rem", fontWeight: 500 }}>{label}</span>
    </div>
  );
}
