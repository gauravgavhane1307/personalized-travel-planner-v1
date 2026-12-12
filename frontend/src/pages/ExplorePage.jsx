import { useCallback, useEffect, useState } from "react";
import { Check, Compass, Image as ImageIcon, Search, Sparkles } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { DestinationCard } from "../components/DestinationCard";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingSpinner } from "../components/LoadingSpinner";
import {
  generateRecommendations,
  listRecommendationHistory,
  searchImages,
} from "../services/exploreService";
import { createSavedPlace } from "../services/savedPlacesService";
import { CURRENCIES, INTEREST_OPTIONS, TRAVEL_STYLES } from "../utils/constants";

export function ExplorePage() {
  const navigate = useNavigate();

  // AI destination discovery state
  const [travelStyle, setTravelStyle] = useState("balanced");
  const [budgetTotal, setBudgetTotal] = useState(2000);
  const [currency, setCurrency] = useState("USD");
  const [durationDays, setDurationDays] = useState(5);
  const [travellersCount, setTravellersCount] = useState(2);
  const [region, setRegion] = useState("");
  const [season, setSeason] = useState("");
  const [selectedInterests, setSelectedInterests] = useState(["Culture", "Food & Dining"]);

  const [recommendations, setRecommendations] = useState([]);
  const [history, setHistory] = useState([]);
  const [filterText, setFilterText] = useState("");

  // Image search state
  const [imageQuery, setImageQuery] = useState("");
  const [orientation, setOrientation] = useState("landscape");
  const [images, setImages] = useState([]);
  const [imagesLoading, setImagesLoading] = useState(false);

  const [loadingRecs, setLoadingRecs] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [savingPlace, setSavingPlace] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState("");

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3000);
  };

  const fetchHistory = useCallback(async () => {
    setLoadingHistory(true);
    try {
      const items = await listRecommendationHistory();
      setHistory(Array.isArray(items) ? items : []);
      if (Array.isArray(items) && items.length > 0 && recommendations.length === 0) {
        setRecommendations(items[0].recommendations || []);
      }
    } catch {
      // Keep page usable if history is empty or backend offline
    } finally {
      setLoadingHistory(false);
    }
  }, [recommendations.length]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const toggleInterest = (interest) => {
    setSelectedInterests((prev) =>
      prev.includes(interest) ? prev.filter((item) => item !== interest) : [...prev, interest]
    );
  };

  const handleGenerateRecommendations = async (e) => {
    e.preventDefault();
    setError("");
    if (Number(budgetTotal) <= 0 || Number(durationDays) < 1) {
      setError("Enter a valid positive budget and trip duration.");
      return;
    }

    setLoadingRecs(true);
    try {
      const res = await generateRecommendations({
        travel_style: travelStyle,
        budget_total: Number(budgetTotal),
        currency,
        duration_days: Number(durationDays),
        travellers_count: Number(travellersCount),
        interests: selectedInterests,
        region: region.trim() || null,
        season: season.trim() || null,
        count: 4,
      });
      setRecommendations(res?.recommendations || []);
      fetchHistory();
    } catch (err) {
      setError(err?.message || "Failed to generate destination recommendations.");
    } finally {
      setLoadingRecs(false);
    }
  };

  const handleImageSearch = async (e) => {
    e.preventDefault();
    const q = imageQuery.trim();
    if (q.length < 2) {
      setError("Enter at least 2 characters to search destination photos.");
      return;
    }
    setError("");
    setImagesLoading(true);
    try {
      const res = await searchImages(q, { perPage: 6, orientation });
      setImages(res?.results || []);
    } catch (err) {
      setError(err?.message || "Failed to search Unsplash images.");
    } finally {
      setImagesLoading(false);
    }
  };

  const handlePlanTrip = (dest) => {
    const params = new URLSearchParams({
      destination: dest.destination,
      ...(dest.country ? { country: dest.country } : {}),
    });
    navigate(`/planner?${params.toString()}`);
  };

  const handleSaveDestination = async (dest) => {
    setSavingPlace(true);
    try {
      await createSavedPlace({
        name: dest.destination,
        destination: `${dest.destination}, ${dest.country}`,
        category: "destination",
        description: dest.summary || null,
        image_url: dest.image_url || null,
      });
      showToast(`Saved ${dest.destination} to Saved Places.`);
    } catch (err) {
      setError(err?.message || "Could not save destination.");
    } finally {
      setSavingPlace(false);
    }
  };

  const handleSavePhotoPlace = async (photo) => {
    setSavingPlace(true);
    try {
      await createSavedPlace({
        name: imageQuery.trim() || photo.alt_description || "Saved Destination",
        destination: imageQuery.trim() || "Explore",
        category: "inspiration",
        description: photo.alt_description || null,
        image_url: photo.url || null,
      });
      showToast("Saved photo destination to Saved Places.");
    } catch (err) {
      setError(err?.message || "Could not save place.");
    } finally {
      setSavingPlace(false);
    }
  };

  const filteredRecommendations = recommendations.filter((item) => {
    const q = filterText.trim().toLowerCase();
    if (!q) return true;
    return (
      item.destination?.toLowerCase().includes(q) ||
      item.country?.toLowerCase().includes(q) ||
      item.summary?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div className="page-header">
          <div>
            <span className="badge badge-teal">Discovery Engine</span>
            <h1 className="page-title" style={{ marginTop: "0.45rem" }}>
              Explore Destinations
            </h1>
            <p className="page-subtitle">
              Get AI-tailored destination matches based on your budget and season, or search real
              destination photography via Unsplash.
            </p>
          </div>
        </div>

        {error && (
          <div style={{ marginBottom: "1.25rem" }}>
            <ErrorBanner message={error} />
          </div>
        )}

        <div className="grid-2" style={{ marginBottom: "2.25rem", alignItems: "start" }}>
          <form onSubmit={handleGenerateRecommendations} className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <Sparkles size={18} color="var(--brand-primary)" />
              <h2 className="display-font" style={{ margin: 0, fontSize: "1.25rem" }}>
                Find Your Next Destination
              </h2>
            </div>

            <div className="grid-2" style={{ gap: "0.75rem" }}>
              <div className="form-group">
                <label htmlFor="explore-style" className="form-label">
                  Travel Style
                </label>
                <select
                  id="explore-style"
                  className="select"
                  value={travelStyle}
                  onChange={(e) => setTravelStyle(e.target.value)}
                >
                  {TRAVEL_STYLES.map((s) => (
                    <option key={s.value} value={s.value}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="explore-days" className="form-label">
                  Duration (Days)
                </label>
                <input
                  id="explore-days"
                  type="number"
                  min={1}
                  max={30}
                  className="input"
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-3" style={{ gap: "0.75rem" }}>
              <div className="form-group">
                <label htmlFor="explore-budget" className="form-label">
                  Budget
                </label>
                <input
                  id="explore-budget"
                  type="number"
                  min={1}
                  className="input"
                  value={budgetTotal}
                  onChange={(e) => setBudgetTotal(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="explore-currency" className="form-label">
                  Currency
                </label>
                <select
                  id="explore-currency"
                  className="select"
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  {CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label htmlFor="explore-travellers" className="form-label">
                  Travellers
                </label>
                <input
                  id="explore-travellers"
                  type="number"
                  min={1}
                  max={50}
                  className="input"
                  value={travellersCount}
                  onChange={(e) => setTravellersCount(e.target.value)}
                />
              </div>
            </div>

            <div className="grid-2" style={{ gap: "0.75rem" }}>
              <div className="form-group">
                <label htmlFor="explore-region" className="form-label">
                  Preferred Region (Optional)
                </label>
                <input
                  id="explore-region"
                  type="text"
                  className="input"
                  placeholder="e.g., Europe, Southeast Asia"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="explore-season" className="form-label">
                  Season / Month (Optional)
                </label>
                <input
                  id="explore-season"
                  type="text"
                  className="input"
                  placeholder="e.g., Autumn, October"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <span className="form-label">Interests</span>
              <div className="chip-grid">
                {INTEREST_OPTIONS.slice(0, 8).map((interest) => (
                  <button
                    key={interest}
                    type="button"
                    className={`chip${selectedInterests.includes(interest) ? " selected" : ""}`}
                    onClick={() => toggleInterest(interest)}
                  >
                    {interest}
                  </button>
                ))}
              </div>
            </div>

            <button type="submit" className="btn btn-primary" disabled={loadingRecs}>
              <Sparkles size={16} />
              {loadingRecs ? "Finding Destinations..." : "Recommend Destinations"}
            </button>
          </form>

          <form onSubmit={handleImageSearch} className="card card-pad" style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
              <ImageIcon size={18} color="var(--brand-accent)" />
              <h2 className="display-font" style={{ margin: 0, fontSize: "1.25rem" }}>
                Destination Photo Search
              </h2>
            </div>
            <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
              Search Unsplash travel photography through the backend image API to preview spots before
              planning.
            </p>

            <div className="grid-2" style={{ gap: "0.75rem" }}>
              <div className="form-group">
                <label htmlFor="image-search-input" className="form-label">
                  Destination or Landmark
                </label>
                <input
                  id="image-search-input"
                  type="text"
                  className="input"
                  placeholder="e.g., Santorini cliffs, Kyoto temples"
                  value={imageQuery}
                  onChange={(e) => setImageQuery(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="image-orientation" className="form-label">
                  Orientation
                </label>
                <select
                  id="image-orientation"
                  className="select"
                  value={orientation}
                  onChange={(e) => setOrientation(e.target.value)}
                >
                  <option value="landscape">Landscape</option>
                  <option value="portrait">Portrait</option>
                  <option value="squarish">Squarish</option>
                </select>
              </div>
            </div>

            <button type="submit" className="btn btn-secondary" disabled={imagesLoading}>
              <Search size={15} />
              {imagesLoading ? "Searching Unsplash..." : "Search Photos"}
            </button>

            {images.length > 0 && (
              <div className="grid-2" style={{ gap: "0.75rem", marginTop: "0.35rem" }}>
                {images.map((photo) => (
                  <div key={photo.id} className="card" style={{ overflow: "hidden" }}>
                    <img
                      src={photo.thumb_url || photo.url}
                      alt={photo.alt_description}
                      style={{ width: "100%", height: 130, objectFit: "cover" }}
                    />
                    <div style={{ padding: "0.65rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem" }}>
                      <span style={{ fontSize: "0.76rem", color: "var(--text-muted)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {photo.photographer ? `Photo: ${photo.photographer}` : "Unsplash"}
                      </span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => handleSavePhotoPlace(photo)}
                        disabled={savingPlace}
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </form>
        </div>

        <section>
          <div className="page-header" style={{ marginBottom: "1.2rem" }}>
            <div>
              <h2 className="display-font" style={{ margin: 0, fontSize: "1.5rem" }}>
                Recommended Destinations
              </h2>
            </div>

            {recommendations.length > 0 && (
              <div style={{ minWidth: 240 }}>
                <input
                  type="search"
                  className="input"
                  placeholder="Filter results by city or country..."
                  aria-label="Filter recommended destinations"
                  value={filterText}
                  onChange={(e) => setFilterText(e.target.value)}
                />
              </div>
            )}
          </div>

          {loadingRecs || loadingHistory ? (
            <LoadingSpinner label="Loading destination recommendations..." />
          ) : filteredRecommendations.length === 0 ? (
            <EmptyState
              icon={Compass}
              title="No recommendations loaded yet"
              description="Fill out your travel style and budget above to receive personalized AI destination matches."
            />
          ) : (
            <div className="grid-2">
              {filteredRecommendations.map((dest, idx) => (
                <DestinationCard
                  key={`${dest.destination}-${idx}`}
                  destination={dest}
                  onPlanTrip={handlePlanTrip}
                  onSavePlace={handleSaveDestination}
                  saving={savingPlace}
                />
              ))}
            </div>
          )}
        </section>

        {history.length > 1 && (
          <section style={{ marginTop: "2.5rem" }}>
            <h2 className="display-font" style={{ margin: "0 0 1rem", fontSize: "1.35rem" }}>
              Past Recommendation Searches
            </h2>
            <div className="grid-3">
              {history.slice(0, 6).map((entry) => (
                <button
                  key={entry.id}
                  type="button"
                  className="card card-pad card-hover"
                  style={{ textAlign: "left", cursor: "pointer" }}
                  onClick={() => setRecommendations(entry.recommendations || [])}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span className="badge badge-teal">
                      {entry.preferences?.travel_style || "Custom"}
                    </span>
                    <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>
                      {entry.created_at ? new Date(entry.created_at).toLocaleDateString() : ""}
                    </span>
                  </div>
                  <div style={{ marginTop: "0.65rem", fontWeight: 600 }}>
                    {(entry.recommendations || []).map((r) => r.destination).join(", ") || "View results"}
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>

      {toast && (
        <div className="toast" role="status">
          <Check size={16} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
