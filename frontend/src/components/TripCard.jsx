import { Calendar, MapPin, Trash2, Users, ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { capitalize, formatCurrency, formatDateRange } from "../utils/formatters";

export function TripCard({ trip, onDelete, deleting = false }) {
  return (
    <article className="card card-hover" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
      <div
        style={{
          height: 170,
          background: "linear-gradient(135deg, #0f4c5c, #246a73)",
          position: "relative",
          overflow: "hidden",
        }}
      >
        {trip.cover_image_url ? (
          <img
            src={trip.cover_image_url}
            alt={trip.destination}
            style={{ width: "100%", height: "100%", objectFit: "cover" }}
            loading="lazy"
          />
        ) : (
          <div
            style={{
              height: "100%",
              display: "grid",
              placeItems: "center",
              color: "rgba(255,255,255,0.85)",
              fontFamily: "var(--font-display)",
              fontSize: "1.45rem",
              padding: "1rem",
              textAlign: "center",
            }}
          >
            {trip.destination}
          </div>
        )}
        <span
          className="badge"
          style={{
            position: "absolute",
            top: "0.75rem",
            right: "0.75rem",
            background: "rgba(255,255,255,0.92)",
            color: "var(--text-primary)",
          }}
        >
          {capitalize(trip.status || "planned")}
        </span>
      </div>

      <div style={{ padding: "1.2rem", display: "flex", flexDirection: "column", gap: "0.65rem", flex: 1 }}>
        <div>
          <h3 className="display-font" style={{ margin: 0, fontSize: "1.22rem", lineHeight: 1.25 }}>
            {trip.title}
          </h3>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "0.35rem",
              color: "var(--text-secondary)",
              fontSize: "0.88rem",
              marginTop: "0.25rem",
            }}
          >
            <MapPin size={14} />
            <span>
              {trip.destination}
              {trip.country ? `, ${trip.country}` : ""}
            </span>
          </div>
        </div>

        {trip.summary && (
          <p
            style={{
              margin: 0,
              fontSize: "0.88rem",
              color: "var(--text-secondary)",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {trip.summary}
          </p>
        )}

        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginTop: "auto", paddingTop: "0.35rem" }}>
          <span className="badge">
            <Calendar size={12} />
            {formatDateRange(trip.start_date, trip.end_date)}
          </span>
          <span className="badge">
            <Users size={12} />
            {trip.travellers_count}
          </span>
          {trip.budget_total !== null && trip.budget_total !== undefined && (
            <span className="badge badge-teal">
              {formatCurrency(trip.budget_total, trip.currency)}
            </span>
          )}
        </div>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.5rem", paddingTop: "0.5rem", borderTop: "1px solid var(--border-subtle)" }}>
          <Link to={`/trips/${trip.id}`} className="btn btn-primary btn-sm">
            View Itinerary
            <ArrowRight size={14} />
          </Link>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => onDelete(trip)}
              disabled={deleting}
              aria-label={`Delete ${trip.title}`}
            >
              <Trash2 size={14} />
              Delete
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
