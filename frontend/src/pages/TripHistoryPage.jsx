import { useCallback, useEffect, useState } from "react";
import { Map, PlusCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { TripCard } from "../components/TripCard";
import { deleteTrip, listTrips } from "../services/tripService";
import { TRIP_STATUSES } from "../utils/constants";
import { capitalize } from "../utils/formatters";

export function TripHistoryPage() {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [deletingId, setDeletingId] = useState("");

  const loadTrips = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await listTrips();
      setTrips(res?.items || []);
    } catch (err) {
      setError(err?.message || "Failed to load trip history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadTrips();
  }, [loadTrips]);

  const handleDeleteTrip = async (trip) => {
    const confirmed = window.confirm(`Delete "${trip.title}"? This cannot be undone.`);
    if (!confirmed) return;

    setDeletingId(trip.id);
    setError("");
    try {
      await deleteTrip(trip.id);
      setTrips((prev) => prev.filter((item) => item.id !== trip.id));
    } catch (err) {
      setError(err?.message || "Failed to delete trip.");
    } finally {
      setDeletingId("");
    }
  };

  const filteredTrips = trips.filter((trip) => {
    const matchesStatus = statusFilter === "all" || trip.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      trip.title?.toLowerCase().includes(q) ||
      trip.destination?.toLowerCase().includes(q) ||
      trip.country?.toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div className="page-header">
          <div>
            <span className="badge badge-teal">Archive &amp; Active</span>
            <h1 className="page-title" style={{ marginTop: "0.45rem" }}>
              Trip History
            </h1>
            <p className="page-subtitle">
              Reopen any generated itinerary, update trip status, or clean up old drafts.
            </p>
          </div>
          <Link to="/planner" className="btn btn-primary">
            <PlusCircle size={16} />
            Create New Trip
          </Link>
        </div>

        {error && (
          <div style={{ marginBottom: "1.25rem" }}>
            <ErrorBanner message={error} onRetry={loadTrips} />
          </div>
        )}

        {trips.length > 0 && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginBottom: "1.5rem" }}>
            <input
              type="search"
              className="input"
              style={{ maxWidth: 320 }}
              placeholder="Search by destination or title..."
              aria-label="Search trips"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select
              className="select"
              style={{ maxWidth: 180 }}
              aria-label="Filter trips by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="all">All Statuses</option>
              {TRIP_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {capitalize(st)}
                </option>
              ))}
            </select>
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading your saved trips..." />
        ) : filteredTrips.length === 0 ? (
          <EmptyState
            icon={Map}
            title={trips.length === 0 ? "No trips created yet" : "No trips match your filters"}
            description={
              trips.length === 0
                ? "Generate your first personalized itinerary in the Trip Planner."
                : "Try clearing your search text or choosing All Statuses."
            }
            action={
              trips.length === 0 ? (
                <Link to="/planner" className="btn btn-primary">
                  <PlusCircle size={16} />
                  Plan Your First Trip
                </Link>
              ) : null
            }
          />
        ) : (
          <div className="grid-3">
            {filteredTrips.map((trip) => (
              <TripCard
                key={trip.id}
                trip={trip}
                onDelete={handleDeleteTrip}
                deleting={deletingId === trip.id}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
