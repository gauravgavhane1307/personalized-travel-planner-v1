import { ArrowRight, Bookmark, Calendar, Sparkles } from "lucide-react";
import { formatCurrency } from "../utils/formatters";

export function DestinationCard({
  destination,
  onPlanTrip,
  onSavePlace,
  saving = false,
}) {
  const title = destination.destination;
  const country = destination.country;

  return (
    <article className="card card-hover" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div
        style={{
          height: 195,
          position: "relative",
          background: "linear-gradient(135deg, #0f4c5c, #2f7e8a)",
          overflow: "hidden",
        }}
      >
        {destination.image_url ? (
          <img
            src={destination.image_url}
            alt={`${title}, ${country}`}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            loading="lazy"
          />
        ) : (
          <div
            style={{
              height: "100%",
              display: "grid",
              placeItems: "center",
              color: "#fff",
              fontFamily: "var(--font-display)",
              fontSize: "1.45rem",
            }}
          >
            {title}
          </div>
        )}

        {destination.match_score !== undefined && (
          <span
            className="badge"
            style={{
              position: "absolute",
              top: "0.75rem",
              right: "0.75rem",
              background: "rgba(255,255,255,0.94)",
              color: "var(--brand-primary)",
            }}
          >
            <Sparkles size={12} />
            {destination.match_score}% match
          </span>
        )}
      </div>

      <div style={{ padding: "1.25rem", display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1 }}>
        <div>
          <h3 className="display-font" style={{ margin: 0, fontSize: "1.28rem" }}>
            {title}
          </h3>
          <span style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>{country}</span>
        </div>

        <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
          {destination.summary}
        </p>

        {destination.highlights?.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {destination.highlights.slice(0, 3).map((item) => (
              <span key={item} className="badge">
                {item}
              </span>
            ))}
          </div>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "auto", paddingTop: "0.35rem" }}>
          {destination.best_time_to_visit && (
            <span className="badge badge-teal">
              <Calendar size={12} />
              {destination.best_time_to_visit}
            </span>
          )}
          {destination.estimated_budget > 0 && (
            <span className="badge badge-accent">
              ~{formatCurrency(destination.estimated_budget, destination.currency)}
            </span>
          )}
        </div>

        <div style={{ display: "flex", gap: "0.5rem", paddingTop: "0.6rem", borderTop: "1px solid var(--border-subtle)" }}>
          {onPlanTrip && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              style={{ flex: 1 }}
              onClick={() => onPlanTrip(destination)}
            >
              Plan This Trip
              <ArrowRight size={14} />
            </button>
          )}
          {onSavePlace && (
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onSavePlace(destination)}
              disabled={saving}
              aria-label={`Save ${title}`}
            >
              <Bookmark size={14} />
              Save
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
