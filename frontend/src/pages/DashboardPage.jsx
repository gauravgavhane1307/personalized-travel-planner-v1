import { useCallback, useEffect, useState } from "react";
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Compass,
  Map,
  PlusCircle,
  Sparkles,
} from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { TripCard } from "../components/TripCard";
import { useAuth } from "../hooks/useAuth";
import { checkBackendHealth } from "../services/api";
import { listSavedPlaces } from "../services/savedPlacesService";
import { listTrips } from "../services/tripService";
import { getTripDurationDays, isUpcomingTrip } from "../utils/formatters";

export function DashboardPage() {
  const { user, profile } = useAuth();
  const [trips, setTrips] = useState([]);
  const [savedPlaces, setSavedPlaces] = useState([]);
  const [health, setHealth] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Traveller";

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [tripsRes, savedRes, healthRes] = await Promise.all([
        listTrips(),
        listSavedPlaces(),
        checkBackendHealth().catch(() => null),
      ]);
      setTrips(tripsRes?.items || []);
      setSavedPlaces(savedRes?.items || []);
      setHealth(healthRes);
    } catch (err) {
      setError(err?.message || "Unable to load your dashboard data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const upcomingTrips = trips.filter((t) => isUpcomingTrip(t.start_date));
  const recentTrips = trips.slice(0, 3);
  const totalPlannedDays = trips.reduce(
    (sum, t) => sum + getTripDurationDays(t.start_date, t.end_date),
    0
  );
  const uniqueDestinations = new Set(trips.map((t) => t.destination?.toLowerCase()).filter(Boolean)).size;

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div
          className="card card-pad"
          style={{
            background: "linear-gradient(135deg, #0f4c5c, #176173)",
            color: "#fff",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "1.25rem",
            marginBottom: "1.75rem",
          }}
        >
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", flexWrap: "wrap" }}>
              <span className="badge" style={{ background: "rgba(255,255,255,0.18)", color: "#fff" }}>
                <Sparkles size={13} />
                Your Travel Workspace
              </span>
              {health?.status === "ok" && (
                <span className="badge" style={{ background: "rgba(31, 111, 84, 0.85)", color: "#fff" }}>
                  API Connected ({health.ai_provider})
                </span>
              )}
            </div>
            <h1 className="display-font" style={{ margin: "0.6rem 0 0.35rem", fontSize: "clamp(1.7rem, 3vw, 2.3rem)" }}>
              Welcome back, {displayName}
            </h1>
            <p style={{ margin: 0, opacity: 0.9, maxWidth: 560 }}>
              Plan a new personalized trip, revisit saved places, or manage your upcoming adventures.
            </p>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.65rem" }}>
            <Link to="/planner" className="btn btn-accent btn-lg">
              <PlusCircle size={18} />
              Create New Trip
            </Link>
            <Link to="/explore" className="btn btn-secondary">
              <Compass size={16} />
              Explore Destinations
            </Link>
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: "1.5rem" }}>
            <ErrorBanner message={error} onRetry={loadDashboard} />
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading your travel dashboard..." />
        ) : (
          <>
            <div className="grid-4" style={{ marginBottom: "2.25rem" }}>
              <div className="card card-pad">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  <span>Total Trips</span>
                  <Map size={16} color="var(--brand-primary)" />
                </div>
                <div className="display-font" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.35rem" }}>
                  {trips.length}
                </div>
              </div>

              <div className="card card-pad">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  <span>Upcoming Trips</span>
                  <Calendar size={16} color="var(--brand-accent)" />
                </div>
                <div className="display-font" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.35rem" }}>
                  {upcomingTrips.length}
                </div>
              </div>

              <div className="card card-pad">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  <span>Saved Places</span>
                  <Bookmark size={16} color="var(--brand-primary)" />
                </div>
                <div className="display-font" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.35rem" }}>
                  {savedPlaces.length}
                </div>
              </div>

              <div className="card card-pad">
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "var(--text-muted)", fontSize: "0.86rem" }}>
                  <span>Days &amp; Cities Planned</span>
                  <Compass size={16} color="var(--brand-gold)" />
                </div>
                <div className="display-font" style={{ fontSize: "2rem", fontWeight: 700, marginTop: "0.35rem" }}>
                  {totalPlannedDays}d / {uniqueDestinations}
                </div>
              </div>
            </div>

            <section style={{ marginBottom: "2.5rem" }}>
              <div className="page-header" style={{ marginBottom: "1.1rem" }}>
                <div>
                  <h2 className="display-font" style={{ margin: 0, fontSize: "1.5rem" }}>
                    Upcoming Trips
                  </h2>
                </div>
                <Link to="/trips" className="btn btn-ghost btn-sm">
                  View All Trips <ArrowRight size={14} />
                </Link>
              </div>

              {upcomingTrips.length === 0 ? (
                <EmptyState
                  icon={Calendar}
                  title="No upcoming trips scheduled yet"
                  description="Use the Trip Planner to generate a tailored day-by-day itinerary for your next dates."
                  action={
                    <Link to="/planner" className="btn btn-primary">
                      <PlusCircle size={16} />
                      Plan Your Next Trip
                    </Link>
                  }
                />
              ) : (
                <div className="grid-3">
                  {upcomingTrips.slice(0, 3).map((trip) => (
                    <TripCard key={trip.id} trip={trip} />
                  ))}
                </div>
              )}
            </section>

            <section style={{ marginBottom: "2.5rem" }}>
              <div className="page-header" style={{ marginBottom: "1.1rem" }}>
                <h2 className="display-font" style={{ margin: 0, fontSize: "1.5rem" }}>
                  Recently Generated Trips
                </h2>
                {trips.length > 0 && (
                  <Link to="/trips" className="btn btn-secondary btn-sm">
                    Open Trip History
                  </Link>
                )}
              </div>

              {recentTrips.length === 0 ? (
                <EmptyState
                  icon={Map}
                  title="Your trip history is empty"
                  description="Once you generate an itinerary, it will appear here for quick editing and sharing."
                />
              ) : (
                <div className="grid-3">
                  {recentTrips.map((trip) => (
                    <TripCard key={trip.id} trip={trip} />
                  ))}
                </div>
              )}
            </section>

            <section>
              <div className="page-header" style={{ marginBottom: "1.1rem" }}>
                <h2 className="display-font" style={{ margin: 0, fontSize: "1.5rem" }}>
                  Saved Places Quick Access
                </h2>
                <Link to="/saved-places" className="btn btn-secondary btn-sm">
                  Manage Saved Places <ArrowRight size={14} />
                </Link>
              </div>

              {savedPlaces.length === 0 ? (
                <EmptyState
                  icon={Bookmark}
                  title="No saved places yet"
                  description="Bookmark attractions from any generated itinerary or from the Explore page."
                  action={
                    <Link to="/explore" className="btn btn-secondary">
                      Discover Destinations
                    </Link>
                  }
                />
              ) : (
                <div className="grid-3">
                  {savedPlaces.slice(0, 3).map((place) => (
                    <div key={place.id} className="card card-pad">
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
                        <span className="badge badge-teal">{place.destination}</span>
                        {place.category && <span className="badge">{place.category}</span>}
                      </div>
                      <h3 className="display-font" style={{ margin: "0.65rem 0 0.25rem", fontSize: "1.15rem" }}>
                        {place.name}
                      </h3>
                      {place.description && (
                        <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                          {place.description}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
}
