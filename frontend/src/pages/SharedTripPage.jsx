import { useCallback, useEffect, useState } from "react";
import { Calendar, Eye, MapPin, Train, Users } from "lucide-react";
import { Link, useParams } from "react-router-dom";
import { BudgetBreakdownCard } from "../components/BudgetBreakdownCard";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { ItineraryDayCard } from "../components/ItineraryDayCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { getSharedTrip } from "../services/tripService";
import { capitalize, formatCurrency, formatDateRange } from "../utils/formatters";

export function SharedTripPage() {
  const { shareToken } = useParams();
  const [sharedPayload, setSharedPayload] = useState(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSharedTrip = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getSharedTrip(shareToken);
      setSharedPayload(data);
      if (data?.itineraries?.length > 0) {
        setSelectedDay(data.itineraries[0].day_number);
      }
    } catch (err) {
      setError(err?.message || "This shared trip link is invalid or has expired.");
    } finally {
      setLoading(false);
    }
  }, [shareToken]);

  useEffect(() => {
    loadSharedTrip();
  }, [loadSharedTrip]);

  if (loading) {
    return <LoadingSpinner fullPage label="Opening shared itinerary..." />;
  }

  if (error || !sharedPayload?.trip) {
    return (
      <div className="page-section">
        <div className="container" style={{ maxWidth: 680 }}>
          <ErrorBanner message={error || "Shared trip could not be loaded."} onRetry={loadSharedTrip} />
          <div style={{ marginTop: "1.5rem" }}>
            <EmptyState
              title="Shared Itinerary Unavailable"
              description="The link may have expired or been revoked by the trip owner."
              action={
                <Link to="/" className="btn btn-primary">
                  Explore Wayfarer
                </Link>
              }
            />
          </div>
        </div>
      </div>
    );
  }

  const { share, trip, itineraries = [] } = sharedPayload;
  const activeDay = itineraries.find((d) => d.day_number === selectedDay) || itineraries[0];
  const transport = trip.transportation_info || {};

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div className="card" style={{ overflow: "hidden", marginBottom: "1.75rem" }}>
          {trip.cover_image_url && (
            <div style={{ height: 230 }}>
              <img
                src={trip.cover_image_url}
                alt={trip.destination}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          )}

          <div className="card-pad">
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", marginBottom: "0.75rem" }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem" }}>
                <span className="badge badge-accent">Shared Read-Only Itinerary</span>
                <span className="badge badge-teal">
                  <MapPin size={12} />
                  {trip.destination}
                  {trip.country ? `, ${trip.country}` : ""}
                </span>
                <span className="badge">
                  <Calendar size={12} />
                  {formatDateRange(trip.start_date, trip.end_date)}
                </span>
                <span className="badge">
                  <Users size={12} />
                  {trip.travellers_count}
                </span>
                {trip.travel_style && <span className="badge">{capitalize(trip.travel_style)}</span>}
                {trip.budget_total !== null && (
                  <span className="badge">{formatCurrency(trip.budget_total, trip.currency)}</span>
                )}
              </div>

              {share?.view_count !== undefined && (
                <span className="badge">
                  <Eye size={12} />
                  {share.view_count} views
                </span>
              )}
            </div>

            <h1 className="page-title">{trip.title}</h1>
            {trip.summary && (
              <p style={{ margin: "0.75rem 0 0", color: "var(--text-secondary)", maxWidth: 780 }}>
                {trip.summary}
              </p>
            )}
          </div>
        </div>

        <div className="itinerary-layout">
          <div>
            {itineraries.length === 0 ? (
              <EmptyState
                title="No daily activities included"
                description="The trip owner has not added daily activities to this itinerary yet."
              />
            ) : (
              <>
                <div className="day-tabs" role="tablist" aria-label="Shared itinerary days">
                  {itineraries.map((day) => (
                    <button
                      key={day.day_number}
                      type="button"
                      role="tab"
                      aria-selected={activeDay?.day_number === day.day_number}
                      className={`day-tab${activeDay?.day_number === day.day_number ? " active" : ""}`}
                      onClick={() => setSelectedDay(day.day_number)}
                    >
                      Day {day.day_number}
                      {day.area_focus ? ` · ${day.area_focus}` : ""}
                    </button>
                  ))}
                </div>
                <ItineraryDayCard day={activeDay} currency={trip.currency} />
              </>
            )}
          </div>

          <aside style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <BudgetBreakdownCard
              budgetBreakdown={trip.budget_breakdown}
              fallbackTotal={trip.budget_total}
              currency={trip.currency}
            />

            {(transport.arrival_options?.length > 0 ||
              transport.local_transit?.length > 0 ||
              transport.notes) && (
              <div className="card card-pad">
                <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
                  <Train size={18} color="var(--brand-primary)" />
                  <h3 className="display-font" style={{ margin: 0, fontSize: "1.18rem" }}>
                    Transportation Guide
                  </h3>
                </div>
                {transport.arrival_options?.length > 0 && (
                  <ul style={{ margin: "0 0 0.65rem", paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                    {transport.arrival_options.map((opt) => (
                      <li key={opt}>{opt}</li>
                    ))}
                  </ul>
                )}
                {transport.local_transit?.length > 0 && (
                  <ul style={{ margin: "0 0 0.65rem", paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                    {transport.local_transit.map((opt) => (
                      <li key={opt}>{opt}</li>
                    ))}
                  </ul>
                )}
                {transport.notes && (
                  <p style={{ margin: 0, fontSize: "0.85rem", color: "var(--text-muted)" }}>
                    {transport.notes}
                  </p>
                )}
              </div>
            )}

            <div className="card card-pad" style={{ background: "var(--bg-teal-soft)" }}>
              <h3 className="display-font" style={{ margin: "0 0 0.4rem", fontSize: "1.12rem" }}>
                Plan a trip like this
              </h3>
              <p style={{ margin: "0 0 0.9rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                Create your own personalized itinerary with Wayfarer.
              </p>
              <Link to="/register" className="btn btn-primary btn-sm">
                Start Planning Free
              </Link>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
