import { Compass } from "lucide-react";

export function EmptyState({ icon: Icon = Compass, title, description, action }) {
  return (
    <div
      className="card card-pad fade-in"
      style={{
        textAlign: "center",
        padding: "3rem 1.5rem",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: "0.75rem",
      }}
    >
      <div
        style={{
          width: 52,
          height: 52,
          borderRadius: "16px",
          background: "var(--bg-teal-soft)",
          color: "var(--brand-primary)",
          display: "grid",
          placeItems: "center",
        }}
      >
        <Icon size={24} />
      </div>
      <h3 className="display-font" style={{ margin: 0, fontSize: "1.28rem" }}>
        {title}
      </h3>
      {description && (
        <p style={{ margin: 0, color: "var(--text-secondary)", maxWidth: 460 }}>{description}</p>
      )}
      {action && <div style={{ marginTop: "0.5rem" }}>{action}</div>}
    </div>
  );
}
