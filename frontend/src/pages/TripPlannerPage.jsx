import { useMemo, useState } from "react";
import { Sparkles, Calendar, Users, Wallet } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingSpinner } from "../components/LoadingSpinner";
import { generateTrip } from "../services/tripService";
import {
  CURRENCIES,
  DIETARY_OPTIONS,
  INTEREST_OPTIONS,
  TRAVEL_PACES,
  TRAVEL_STYLES,
} from "../utils/constants";
import { getTripDurationDays } from "../utils/formatters";
import { validateTripPlannerForm } from "../utils/validators";

function defaultDates() {
  const start = new Date();
  start.setDate(start.getDate() + 14);
  const end = new Date(start);
  end.setDate(start.getDate() + 3);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}

export function TripPlannerPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialDates = useMemo(() => defaultDates(), []);

  const [destination, setDestination] = useState(searchParams.get("destination") || "");
  const [country, setCountry] = useState(searchParams.get("country") || "");
  const [startDate, setStartDate] = useState(initialDates.start);
  const [endDate, setEndDate] = useState(initialDates.end);
  const [travellersCount, setTravellersCount] = useState(2);
  const [budgetTotal, setBudgetTotal] = useState(1800);
  const [currency, setCurrency] = useState("USD");
  const [travelStyle, setTravelStyle] = useState(searchParams.get("style") || "balanced");
  const [pace, setPace] = useState("moderate");
  const [interests, setInterests] = useState(["Culture", "Food & Dining"]);
  const [dietary, setDietary] = useState([]);
  const [customDietary, setCustomDietary] = useState("");
  const [notes, setNotes] = useState("");

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState("");
  const [generating, setGenerating] = useState(false);

  const durationDays = getTripDurationDays(startDate, endDate);

  const toggleItem = (list, setList, value) => {
    setList((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value]
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitError("");

    const errors = validateTripPlannerForm({
      destination,
      startDate,
      endDate,
      travellersCount,
      budgetTotal,
      travelStyle,
      notes,
    });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const allDietary = [...dietary];
    if (customDietary.trim()) {
      allDietary.push(
        ...customDietary
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      );
    }

    const payload = {
      destination: destination.trim(),
      country: country.trim() || null,
      start_date: startDate,
      end_date: endDate,
      travellers_count: Number(travellersCount),
      budget_total: Number(budgetTotal),
      currency,
      travel_style: travelStyle,
      preferences: {
        interests,
        pace,
        dietary_restrictions: Array.from(new Set(allDietary)).slice(0, 10),
        notes: notes.trim() || null,
      },
    };

    setGenerating(true);
    try {
      const created = await generateTrip(payload);
      navigate(`/trips/${created.id}`);
    } catch (err) {
      setSubmitError(err?.message || "Failed to generate itinerary. Please try again.");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="page-section fade-in">
      <div className="container" style={{ maxWidth: 880 }}>
        <div className="page-header">
          <div>
            <span className="badge badge-teal">AI Itinerary Studio</span>
            <h1 className="page-title" style={{ marginTop: "0.45rem" }}>
              Plan Your Personalized Trip
            </h1>
            <p className="page-subtitle">
              Tell us where you are heading, your budget, and how you like to travel. We will
              organize activities by neighborhood and day block.
            </p>
          </div>
          {durationDays > 0 && (
            <span className="badge badge-accent" style={{ fontSize: "0.9rem", padding: "0.45rem 0.9rem" }}>
              <Calendar size={14} />
              {durationDays} {durationDays === 1 ? "Day" : "Days"}
            </span>
          )}
        </div>

        {submitError && (
          <div style={{ marginBottom: "1.25rem" }}>
            <ErrorBanner message={submitError} />
          </div>
        )}

        {generating ? (
          <div className="card card-pad">
            <LoadingSpinner
              fullPage
              label={`Crafting your ${durationDays}-day itinerary for ${destination}... This usually takes 10-20 seconds.`}
            />
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="planner-destination" className="form-label">
                  Destination or Preferred Region *
                </label>
                <input
                  id="planner-destination"
                  type="text"
                  className={`input${fieldErrors.destination ? " input-error" : ""}`}
                  placeholder="e.g., Kyoto, Amalfi Coast, Northern Spain"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
                {fieldErrors.destination && <span className="form-error">{fieldErrors.destination}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="planner-country" className="form-label">
                  Country (Optional)
                </label>
                <input
                  id="planner-country"
                  type="text"
                  className="input"
                  placeholder="e.g., Japan, Italy"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2">
              <div className="form-group">
                <label htmlFor="planner-start" className="form-label">
                  Start Date *
                </label>
                <input
                  id="planner-start"
                  type="date"
                  className={`input${fieldErrors.startDate ? " input-error" : ""}`}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                />
                {fieldErrors.startDate && <span className="form-error">{fieldErrors.startDate}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="planner-end" className="form-label">
                  End Date * (Up to 14 days)
                </label>
                <input
                  id="planner-end"
                  type="date"
                  className={`input${fieldErrors.endDate ? " input-error" : ""}`}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                />
                {fieldErrors.endDate && <span className="form-error">{fieldErrors.endDate}</span>}
              </div>
            </div>

            <div className="grid-3">
              <div className="form-group">
                <label htmlFor="planner-travellers" className="form-label">
                  <Users size={14} style={{ verticalAlign: "text-bottom", marginRight: 4 }} />
                  Number of Travellers *
                </label>
                <input
                  id="planner-travellers"
                  type="number"
                  min={1}
                  max={50}
                  className={`input${fieldErrors.travellersCount ? " input-error" : ""}`}
                  value={travellersCount}
                  onChange={(e) => setTravellersCount(e.target.value)}
                />
                {fieldErrors.travellersCount && (
                  <span className="form-error">{fieldErrors.travellersCount}</span>
                )}
              </div>

              <div className="form-group">
                <label htmlFor="planner-budget" className="form-label">
                  <Wallet size={14} style={{ verticalAlign: "text-bottom", marginRight: 4 }} />
                  Total Budget *
                </label>
                <input
                  id="planner-budget"
                  type="number"
                  min={1}
                  max={1000000}
                  className={`input${fieldErrors.budgetTotal ? " input-error" : ""}`}
                  value={budgetTotal}
                  onChange={(e) => setBudgetTotal(e.target.value)}
                />
                {fieldErrors.budgetTotal && <span className="form-error">{fieldErrors.budgetTotal}</span>}
              </div>

              <div className="form-group">
                <label htmlFor="planner-currency" className="form-label">
                  Currency
                </label>
                <select
                  id="planner-currency"
                  className="select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((code) => (
                    <option key={code} value={code}>
                      {code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Travel Style *</span>
              <div className="grid-3" style={{ gap: "0.75rem" }}>
                {TRAVEL_STYLES.map((style) => {
                  const selected = travelStyle === style.value;
                  return (
                    <button
                      key={style.value}
                      type="button"
                      onClick={() => setTravelStyle(style.value)}
                      className="card"
                      style={{
                        textAlign: "left",
                        padding: "0.85rem 1rem",
                        cursor: "pointer",
                        borderColor: selected ? "var(--brand-primary)" : "var(--border-subtle)",
                        background: selected ? "var(--bg-teal-soft)" : "var(--bg-surface)",
                      }}
                    >
                      <div style={{ fontWeight: 700, color: selected ? "var(--brand-primary)" : "var(--text-primary)" }}>
                        {style.label}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-secondary)", marginTop: "0.2rem" }}>
                        {style.description}
                      </div>
                    </button>
                  );
                })}
              </div>
              {fieldErrors.travelStyle && <span className="form-error">{fieldErrors.travelStyle}</span>}
            </div>

            <div className="form-group">
              <span className="form-label">Travel Pace</span>
              <div className="chip-grid">
                {TRAVEL_PACES.map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    className={`chip${pace === item.value ? " selected" : ""}`}
                    onClick={() => setPace(item.value)}
                  >
                    {item.label} ({item.hint})
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Interests</span>
              <div className="chip-grid">
                {INTEREST_OPTIONS.map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    className={`chip${interests.includes(interest) ? " selected" : ""}`}
                    onClick={() => toggleItem(interests, setInterests, interest)}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Dietary Preferences</span>
              <div className="chip-grid">
                {DIETARY_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`chip${dietary.includes(option) ? " selected" : ""}`}
                    onClick={() => toggleItem(dietary, setDietary, option)}
                  >
                    {option}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="input"
                style={{ marginTop: "0.45rem" }}
                placeholder="Any other dietary notes (comma-separated, optional)"
                aria-label="Other dietary preferences"
                value={customDietary}
                onChange={(e) => setCustomDietary(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label htmlFor="planner-notes" className="form-label">
                Additional Instructions (Optional)
              </label>
              <textarea
                id="planner-notes"
                rows={3}
                maxLength={500}
                className={`textarea${fieldErrors.notes ? " input-error" : ""}`}
                placeholder="Accessibility needs, celebrating a special occasion, must-see spots, or neighborhoods to prioritize..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <span className="form-hint">{notes.length}/500 characters</span>
              {fieldErrors.notes && <span className="form-error">{fieldErrors.notes}</span>}
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem", paddingTop: "0.5rem" }}>
              <button type="submit" className="btn btn-primary btn-lg" disabled={generating}>
                <Sparkles size={17} />
                Generate My Itinerary
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
