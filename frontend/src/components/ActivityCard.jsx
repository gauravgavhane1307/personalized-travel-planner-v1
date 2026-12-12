import { Bookmark, Clock, MapPin, Navigation } from "lucide-react";
import { formatCurrency, formatDurationMinutes } from "../utils/formatters";

export function ActivityCard({ activity, currency = "USD", onSavePlace, savingPlace = false }) {
  return (
    <div className="activity-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "0.75rem", flexWrap: "wrap" }}>
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
            {activity.start_time && (
              <span className="badge badge-teal">{activity.start_time}</span>
            )}
            <span className="badge">{activity.category || "sightseeing"}</span>
            {activity.area && (
              <span style={{ display: "inline-flex", alignItems: "center", gap: "0.25rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
                <MapPin size={13} />
                {activity.area}
              </span>
            )}
          </div>
          <h4 style={{ margin: "0.5rem 0 0.25rem", fontSize: "1.02rem" }}>{activity.name}</h4>
        </div>

        {onSavePlace && (
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => onSavePlace(activity)}
            disabled={savingPlace}
            title="Save to Saved Places"
          >
            <Bookmark size={13} />
            Save
          </button>
        )}
      </div>

      {activity.description && (
        <p style={{ margin: "0.3rem 0 0.65rem", fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          {activity.description}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", fontSize: "0.82rem", color: "var(--text-muted)" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
          <Clock size={13} />
          {formatDurationMinutes(activity.duration_minutes)}
        </span>
        <span>
          Est. {formatCurrency(activity.estimated_cost, currency)}
        </span>
        {activity.travel_time_from_prev_minutes > 0 && (
          <span style={{ display: "inline-flex", alignItems: "center", gap: "0.3rem" }}>
            <Navigation size={12} />
            ~{activity.travel_time_from_prev_minutes}m transit from previous
          </span>
        )}
      </div>

      {activity.notes && (
        <p style={{ margin: "0.55rem 0 0", fontSize: "0.82rem", color: "var(--brand-primary)", fontStyle: "italic" }}>
          Tip: {activity.notes}
        </p>
      )}
    </div>
  );
}
