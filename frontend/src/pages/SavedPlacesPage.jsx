import { useCallback, useEffect, useState } from "react";
import { Bookmark, MapPin, PlusCircle, Trash2 } from "lucide-react";
import { EmptyState } from "../components/EmptyState";
import { ErrorBanner } from "../components/ErrorBanner";
import { LoadingSpinner } from "../components/LoadingSpinner";
import {
  createSavedPlace,
  deleteSavedPlace,
  listSavedPlaces,
} from "../services/savedPlacesService";

export function SavedPlacesPage() {
  const [places, setPlaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState("");

  // Quick manual bookmark form
  const [showAddForm, setShowAddForm] = useState(false);
  const [name, setName] = useState("");
  const [destination, setDestination] = useState("");
  const [category, setCategory] = useState("attraction");
  const [notes, setNotes] = useState("");
  const [adding, setAdding] = useState(false);

  const loadPlaces = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await listSavedPlaces();
      setPlaces(res?.items || []);
    } catch (err) {
      setError(err?.message || "Failed to load saved places.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPlaces();
  }, [loadPlaces]);

  const handleAddPlace = async (e) => {
    e.preventDefault();
    if (!name.trim() || !destination.trim()) {
      setError("Both place name and destination are required.");
      return;
    }
    setAdding(true);
    setError("");
    try {
      const created = await createSavedPlace({
        name: name.trim(),
        destination: destination.trim(),
        category: category.trim() || null,
        notes: notes.trim() || null,
      });
      setPlaces((prev) => [created, ...prev]);
      setName("");
      setDestination("");
      setNotes("");
      setShowAddForm(false);
    } catch (err) {
      setError(err?.message || "Could not save place.");
    } finally {
      setAdding(false);
    }
  };

  const handleRemove = async (placeId) => {
    setDeletingId(placeId);
    setError("");
    try {
      await deleteSavedPlace(placeId);
      setPlaces((prev) => prev.filter((item) => item.id !== placeId));
    } catch (err) {
      setError(err?.message || "Could not remove saved place.");
    } finally {
      setDeletingId("");
    }
  };

  const filtered = places.filter((p) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      p.name?.toLowerCase().includes(q) ||
      p.destination?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="page-section fade-in">
      <div className="container">
        <div className="page-header">
          <div>
            <span className="badge badge-teal">Bookmarks</span>
            <h1 className="page-title" style={{ marginTop: "0.45rem" }}>
              Saved Places
            </h1>
            <p className="page-subtitle">
              Your personal vault of restaurants, neighborhoods, landmarks, and destination ideas.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => setShowAddForm((prev) => !prev)}
          >
            <PlusCircle size={16} />
            {showAddForm ? "Close Form" : "Add Place"}
          </button>
        </div>

        {error && (
          <div style={{ marginBottom: "1.25rem" }}>
            <ErrorBanner message={error} onRetry={loadPlaces} />
          </div>
        )}

        {showAddForm && (
          <form onSubmit={handleAddPlace} className="card card-pad" style={{ marginBottom: "1.5rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
            <h2 className="display-font" style={{ margin: 0, fontSize: "1.2rem" }}>
              Save a New Place
            </h2>
            <div className="grid-3">
              <div className="form-group">
                <label htmlFor="place-name" className="form-label">
                  Place Name *
                </label>
                <input
                  id="place-name"
                  type="text"
                  className="input"
                  placeholder="e.g., Fushimi Inari Shrine"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="place-destination" className="form-label">
                  Destination *
                </label>
                <input
                  id="place-destination"
                  type="text"
                  className="input"
                  placeholder="e.g., Kyoto, Japan"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label htmlFor="place-category" className="form-label">
                  Category
                </label>
                <input
                  id="place-category"
                  type="text"
                  className="input"
                  placeholder="attraction, restaurant, cafe..."
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                />
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="place-notes" className="form-label">
                Notes (Optional)
              </label>
              <input
                id="place-notes"
                type="text"
                className="input"
                placeholder="Best visited early morning..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <button type="submit" className="btn btn-primary" disabled={adding}>
                {adding ? "Saving..." : "Save Place"}
              </button>
            </div>
          </form>
        )}

        {places.length > 0 && (
          <div style={{ marginBottom: "1.25rem", maxWidth: 360 }}>
            <input
              type="search"
              className="input"
              placeholder="Search saved places..."
              aria-label="Search saved places"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        )}

        {loading ? (
          <LoadingSpinner label="Loading your saved places..." />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Bookmark}
            title="No saved places found"
            description="Bookmark places directly from any generated itinerary, from Explore, or add one above."
          />
        ) : (
          <div className="grid-3">
            {filtered.map((place) => (
              <article key={place.id} className="card card-hover" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                {place.image_url && (
                  <img
                    src={place.image_url}
                    alt={place.name}
                    style={{ width: "100%", height: 150, objectFit: "cover" }}
                    loading="lazy"
                  />
                )}
                <div style={{ padding: "1.2rem", display: "flex", flexDirection: "column", gap: "0.55rem", flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.4rem", flexWrap: "wrap" }}>
                    <span className="badge badge-teal">
                      <MapPin size={12} />
                      {place.destination}
                    </span>
                    {place.category && <span className="badge">{place.category}</span>}
                  </div>

                  <h3 className="display-font" style={{ margin: 0, fontSize: "1.18rem" }}>
                    {place.name}
                  </h3>

                  {place.area && (
                    <span style={{ fontSize: "0.84rem", color: "var(--text-muted)" }}>
                      Area: {place.area}
                    </span>
                  )}

                  {place.description && (
                    <p style={{ margin: 0, fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                      {place.description}
                    </p>
                  )}

                  {place.notes && (
                    <p style={{ margin: 0, fontSize: "0.84rem", color: "var(--brand-primary)", fontStyle: "italic" }}>
                      {place.notes}
                    </p>
                  )}

                  <div style={{ marginTop: "auto", paddingTop: "0.65rem", borderTop: "1px solid var(--border-subtle)", display: "flex", justifyContent: "flex-end" }}>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      onClick={() => handleRemove(place.id)}
                      disabled={deletingId === place.id}
                    >
                      <Trash2 size={14} />
                      {deletingId === place.id ? "Removing..." : "Remove"}
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
