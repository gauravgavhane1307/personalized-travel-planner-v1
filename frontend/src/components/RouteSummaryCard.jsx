import { Route, Clock, Map } from "lucide-react";
import { formatDurationMinutes } from "../utils/formatters";

export function RouteSummaryCard({ routeSummary, transportationNotes }) {
  if (!routeSummary && !transportationNotes) return null;

  const areas = routeSummary?.areas_visited || [];
  const totalTravel = routeSummary?.estimated_total_travel_minutes || 0;
  const totalActivity = routeSummary?.estimated_activity_minutes || 0;

  return (
    <div
      style={{
        padding: "1rem 1.15rem",
        borderRadius: "var(--radius-sm)",
        background: "var(--bg-teal-soft)",
        border: "1px solid rgba(15, 76, 92, 0.16)",
        marginBottom: "1.25rem",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "0.5rem", marginBottom: "0.55rem" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.45rem", fontWeight: 700, color: "var(--brand-primary)", fontSize: "0.94rem" }}>
          <Route size={16} />
          <span>Daily Route &amp; Area Flow</span>
        </div>
        <span className="badge" style={{ background: "#fff" }}>
          {routeSummary?.is_live_routing ? "Live Routing" : "Heuristic Area Grouping"}
        </span>
      </div>

      {areas.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "0.4rem", marginBottom: "0.6rem", fontSize: "0.86rem" }}>
          <Map size={14} color="var(--brand-primary)" />
          <span style={{ fontWeight: 600 }}>Areas:</span>
          {areas.map((area, idx) => (
            <span key={`${area}-${idx}`} className="badge" style={{ background: "#fff" }}>
              {area}
            </span>
          ))}
        </div>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "1rem", fontSize: "0.85rem", color: "var(--text-secondary)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.35rem" }}>
          <Clock size={14} />
          Activity time: {formatDurationMinutes(totalActivity)}
        </span>
        <span>Est. transit between stops: {formatDurationMinutes(totalTravel)}</span>
      </div>

      {transportationNotes && (
        <p style={{ margin: "0.55rem 0 0", fontSize: "0.85rem", color: "var(--text-primary)" }}>
          <strong>Getting around:</strong> {transportationNotes}
        </p>
      )}

      {routeSummary?.optimization_notes && (
        <p style={{ margin: "0.35rem 0 0", fontSize: "0.8rem", color: "var(--text-muted)" }}>
          {routeSummary.optimization_notes}
        </p>
      )}
    </div>
  );
}
