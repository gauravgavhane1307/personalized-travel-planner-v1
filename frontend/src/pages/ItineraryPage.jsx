import { useCallback, useEffect, useState } from "react";
import {
  ArrowLeft,
  Calendar,
  Check,
  MapPin,
  RefreshCw,
  Save,
  Share2,
  Train,
  Users,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { BudgetBreakdownCard } from "../components/BudgetBreakdownCard";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { ItineraryDayCard } from "../components/ItineraryDayCard";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { ShareModal } from "../components/ShareModal";
import { createSavedPlace } from "../services/savedPlacesService";
import { createTripShare, generateTrip, getTrip, updateTrip } from "../services/tripService";
import { TRIP_STATUSES } from "../utils/constants";
import { capitalize, formatCurrency, formatDateRange } from "../utils/formatters";

export function ItineraryPage() {
  const { tripId } = useParams();
  const navigate = useNavigate();

  const [trip, setTrip] = useState(null);
  const [selectedDay, setSelectedDay] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [statusValue, setStatusValue] = useState("planned");
  const [summaryValue, setSummaryValue] = useState("");
  const [savingTrip, setSavingTrip] = useState(false);
  const [regenerating, setRegenerating] = useState(false);
  const [savingPlace, setSavingPlace] = useState(false);

  const [shareOpen, setShareOpen] = useState(false);
  const [shareData, setShareData] = useState(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState("");

  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3200);
  };

  const loadTrip = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await getTrip(tripId);
      setTrip(data);
      setStatusValue(data.status || "planned");
      setSummaryValue(data.summary || "");
      if (data.itineraries?.length > 0) {
        setSelectedDay(data.itineraries[0].day_number);
      }
    } catch (err) {
      setError(err?.message || "Could not load this itinerary.");
    } finally {
      setLoading(false);
    }
  }, [tripId]);

  useEffect(() => {
    loadTrip();
  }, [loadTrip]);

  const handleSaveTripChanges = async () => {
    if (!trip) return;
    setSavingTrip(true);
    setError("");
    try {
      const updated = await updateTrip(trip.id, {
        status: statusValue,
        summary: summaryValue,
      });
      setTrip(updated);
      showToast("Trip details saved.");
    } catch (err) {
      setError(err?.message || "Failed to save trip updates.");
    } finally {
      setSavingTrip(false);
    }
  };

  const handleRegenerate = async () => {
    if (!trip) return;
    setRegenerating(true);
    setError("");
    try {
      const regenerated = await generateTrip({
        title: trip.title,
        destination: trip.destination,
        country: trip.country || null,
        start_date: trip.start_date,
        end_date: trip.end_date,
        travellers_count: trip.travellers_count || 1,
        budget_total: Number(trip.budget_total || 1000),
        currency: trip.currency || "USD",
        travel_style: trip.travel_style || "balanced",
        preferences: trip.preferences || {},
      });
      showToast("Generated a fresh itinerary!");
      navigate(`/trips/${regenerated.id}`);
    } catch (err) {
      setError(err?.message || "Could not regenerate itinerary.");
    } finally {
      setRegenerating(false);
    }
  };

  const handleSavePlace = async (activity) => {
    if (!trip) return;
    setSavingPlace(true);
    try {
      await createSavedPlace({
        name: activity.name,
        destination: trip.destination,
        trip_id: trip.id,
        category: activity.category || null,
        area: activity.area || null,
        address: activity.address || null,
        description: activity.description || null,
        latitude: activity.latitude ?? null,
        longitude: activity.longitude ?? null,
        notes: activity.notes || null,
      });
      showToast(`Saved "${activity.name}" to Saved Places.`);
    } catch (err) {
      setError(err?.message || "Could not save place.");
    } finally {
      setSavingPlace(false);
    }
  };

  const handleOpenShare = async () => {
    setShareOpen(true);
    if (shareData || !trip) return;
    setShareLoading(true);
    setShareError("");
    try {
      const createdShare = await createTripShare(trip.id, {
        allow_copy: false,
        expires_in_days: 30,
      });
      setShareData(createdShare);
    } catch (err) {
      setShareError(err?.message || "Failed to generate share link.");
    } finally {
      setShareLoading(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage label="Loading your itinerary..." />;
  }

  if (error && !trip) {
    return (
      <div className="page-section">
        <div className="container">
          <ErrorBanner message={error} onRetry={loadTrip} />
          <div style={{ marginTop: "1rem" }}>
            <Link to="/trips" className="btn btn-secondary">
              <ArrowLeft size={15} />
              Back to Trip History
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!trip) {
    return (
      <div className="page-section">
        <div className="container">
          <EmptyState
            title="Trip not found"
            description="This itinerary may have been deleted or you may not have access."
            action={
              <Link to="/trips" className="btn btn-primary">
                Back to Trip History
              </Link>
            }
          />
        </div>
      </div>
    );
  }

  const days = trip.itineraries || [];
  const activeDay = days.find((d) => d.day_number === selectedDay) || days[0];
  const transport = trip.transportation_info || {};

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div style={{ marginBottom: "1rem" }}>
          <Link to="/trips" className="btn btn-ghost btn-sm" style={{ paddingLeft: 0 }}>
            <ArrowLeft size={15} />
            Back to Trip History
          </Link>
        </div>

        {error && (
          <div style={{ marginBottom: "1.25rem" }}>
            <ErrorBanner message={error} />
          </div>
        )}

        <div className="card" style={{ overflow: "hidden", marginBottom: "1.75rem" }}>
          {trip.cover_image_url && (
            <div style={{ height: 240, position: "relative" }}>
              <img
                src={trip.cover_image_url}
                alt={trip.destination}
                style={{ width: "100%", height: "100%", objectFit: "cover" }}
              />
            </div>
          )}

          <div className="card-pad">
            <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem" }}>
              <div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "0.45rem", marginBottom: "0.6rem" }}>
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
                    {trip.travellers_count} {trip.travellers_count === 1 ? "Traveller" : "Travellers"}
                  </span>
                  {trip.travel_style && (
                    <span className="badge badge-accent">{capitalize(trip.travel_style)}</span>
                  )}
                  {trip.budget_total !== null && (
                    <span className="badge">{formatCurrency(trip.budget_total, trip.currency)}</span>
                  )}
                </div>
                <h1 className="page-title">{trip.title}</h1>
              </div>

              <div style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleRegenerate}
                  disabled={regenerating}
                >
                  <RefreshCw size={14} />
                  {regenerating ? "Regenerating..." : "Regenerate"}
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSaveTripChanges}
                  disabled={savingTrip}
                >
                  <Save size={14} />
                  {savingTrip ? "Saving..." : "Save Changes"}
                </button>
                <button type="button" className="btn btn-primary btn-sm" onClick={handleOpenShare}>
                  <Share2 size={14} />
                  Share
                </button>
              </div>
            </div>

            {trip.summary && (
              <p style={{ margin: "0.85rem 0 0", color: "var(--text-secondary)", maxWidth: 780 }}>
                {trip.summary}
              </p>
            )}
          </div>
        </div>

        <div className="itinerary-layout">
          <div>
            {days.length === 0 ? (
              <EmptyState
                title="No daily itinerary items yet"
                description="Try regenerating this itinerary to build morning, afternoon, and evening schedules."
                action={
                  <button type="button" className="btn btn-primary" onClick={handleRegenerate} disabled={regenerating}>
                    <RefreshCw size={15} />
                    Generate Days
                  </button>
                }
              />
            ) : (
              <>
                <div className="day-tabs" role="tablist" aria-label="Itinerary days">
                  {days.map((day) => (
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

                <ItineraryDayCard
                  day={activeDay}
                  currency={trip.currency}
                  onSavePlace={handleSavePlace}
                  savingPlace={savingPlace}
                />
              </>
            )}
          </div>

          <aside style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <BudgetBreakdownCard
              budgetBreakdown={trip.budget_breakdown}
              fallbackTotal={trip.budget_total}
              currency={trip.currency}
            />

            <div className="card card-pad">
              <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.85rem" }}>
                <Train size={18} color="var(--brand-primary)" />
                <h3 className="display-font" style={{ margin: 0, fontSize: "1.18rem" }}>
                  Transportation Guide
                </h3>
              </div>

              {transport.arrival_options?.length > 0 && (
                <div style={{ marginBottom: "0.75rem" }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>
                    Arrival Options
                  </div>
                  <ul style={{ margin: "0.25rem 0 0", paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                    {transport.arrival_options.map((opt) => (
                      <li key={opt}>{opt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {transport.local_transit?.length > 0 && (
                <div style={{ marginBottom: "0.75rem" }}>
                  <div style={{ fontSize: "0.82rem", fontWeight: 700, color: "var(--text-muted)" }}>
                    Local Transit
                  </div>
                  <ul style={{ margin: "0.25rem 0 0", paddingLeft: "1.15rem", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                    {transport.local_transit.map((opt) => (
                      <li key={opt}>{opt}</li>
                    ))}
                  </ul>
                </div>
              )}

              {transport.pass_recommendations && (
                <p style={{ margin: "0.4rem 0", fontSize: "0.86rem", color: "var(--text-secondary)" }}>
                  <strong>Pass tip:</strong> {transport.pass_recommendations}
                </p>
              )}

              {transport.notes && (
                <p style={{ margin: "0.4rem 0 0", fontSize: "0.84rem", color: "var(--text-muted)" }}>
                  {transport.notes}
                </p>
              )}
            </div>

            <div className="card card-pad">
              <h3 className="display-font" style={{ margin: "0 0 0.85rem", fontSize: "1.15rem" }}>
                Trip Status &amp; Summary
              </h3>
              <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                <div className="form-group">
                  <label htmlFor="trip-status-select" className="form-label">
                    Status
                  </label>
                  <select
                    id="trip-status-select"
                    className="select"
                    value={statusValue}
                    onChange={(e) => setStatusValue(e.target.value)}
                  >
                    {TRIP_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {capitalize(st)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label htmlFor="trip-summary-edit" className="form-label">
                    Summary / Notes
                  </label>
                  <textarea
                    id="trip-summary-edit"
                    rows={3}
                    className="textarea"
                    value={summaryValue}
                    onChange={(e) => setSummaryValue(e.target.value)}
                  />
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={handleSaveTripChanges}
                  disabled={savingTrip}
                >
                  <Save size={14} />
                  {savingTrip ? "Saving..." : "Save Trip"}
                </button>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <ShareModal
        isOpen={shareOpen}
        onClose={() => setShareOpen(false)}
        shareData={shareData}
        loading={shareLoading}
        error={shareError}
        onGenerateShare={handleOpenShare}
      />

      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
