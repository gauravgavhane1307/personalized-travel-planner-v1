import { Compass } from "lucide-react";
import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="footer">
      <div
        className="container"
        style={{
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "space-between",
          alignItems: "center",
          gap: "1.25rem",
        }}
      >
        <div>
          <div className="brand-logo" style={{ fontSize: "1.15rem" }}>
            <span className="brand-mark" style={{ width: 28, height: 28 }}>
              <Compass size={15} />
            </span>
            <span>Wayfarer</span>
          </div>
          <p style={{ margin: "0.45rem 0 0", color: "var(--text-muted)", fontSize: "0.86rem" }}>
            Personalized travel itineraries powered by FastAPI, Supabase &amp; Groq AI.
          </p>
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: "1.25rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
          <Link to="/planner">Trip Planner</Link>
          <Link to="/explore">Explore</Link>
          <Link to="/trips">Trip History</Link>
          <Link to="/saved-places">Saved Places</Link>
        </div>
      </div>
    </footer>
  );
}
