import { useState } from "react";
import {
  ArrowRight,
  Compass,
  MapPin,
  Route,
  Share2,
  Sparkles,
  Wallet,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { FEATURED_DESTINATIONS } from "../utils/constants";

const FEATURES = [
  {
    icon: Sparkles,
    title: "Tailored Daily Itineraries",
    description:
      "Morning, afternoon, and evening plans shaped around your travel pace, budget, interests, and dietary preferences.",
  },
  {
    icon: Route,
    title: "Area-Grouped Flow",
    description:
      "Stops are organized by neighborhood proximity so you spend less time crisscrossing the city and more time exploring.",
  },
  {
    icon: Wallet,
    title: "Transparent Cost Breakdowns",
    description:
      "See estimated daily spending across stays, dining, transit, and activities before you book a single ticket.",
  },
  {
    icon: Share2,
    title: "One-Click Shareable Links",
    description:
      "Generate a clean read-only itinerary link for friends or travel companions—no account required to view.",
  },
];

const STEPS = [
  {
    step: "01",
    title: "Share Your Travel Style",
    description: "Pick your destination, dates, budget, pace, and dietary or interest preferences.",
  },
  {
    step: "02",
    title: "Review Your Day-by-Day Plan",
    description: "Get structured morning, afternoon, and evening activities with area routing and transit notes.",
  },
  {
    step: "03",
    title: "Save, Refine & Share",
    description: "Bookmark favorite spots, regenerate anytime, update notes, and share with your group.",
  },
];

export function LandingPage() {
  const { isAuthenticated } = useAuth();
  const [searchDestination, setSearchDestination] = useState("");
  const navigate = useNavigate();

  const handlePlanSubmit = (e) => {
    e.preventDefault();
    const trimmed = searchDestination.trim();
    const target = trimmed
      ? `/planner?destination=${encodeURIComponent(trimmed)}`
      : "/planner";
    navigate(isAuthenticated ? target : `/register?next=${encodeURIComponent(target)}`);
  };

  const handleSelectDestination = (dest) => {
    const target = `/planner?destination=${encodeURIComponent(dest.name)}&country=${encodeURIComponent(dest.country)}`;
    navigate(isAuthenticated ? target : target);
  };

  return (
    <div className="fade-in">
      <section className="hero-section">
        <div className="container hero-grid">
          <div>
            <span className="badge badge-teal">
              <Compass size={14} />
              Personalized AI Travel Architecture
            </span>
            <h1 className="hero-title">Your Journey, Your Way.</h1>
            <p style={{ margin: 0, fontSize: "1.1rem", color: "var(--text-secondary)", maxWidth: 540 }}>
              Design thoughtful, neighborhood-smart itineraries tailored to your budget, pace, and
              curiosities—built in seconds and ready to share.
            </p>

            <form className="hero-search-bar" onSubmit={handlePlanSubmit}>
              <input
                type="text"
                placeholder="Where would you like to go? (e.g., Kyoto, Lisbon)"
                aria-label="Destination to plan"
                value={searchDestination}
                onChange={(e) => setSearchDestination(e.target.value)}
              />
              <button type="submit" className="btn btn-primary">
                Start Planning
                <ArrowRight size={16} />
              </button>
            </form>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.75rem", marginTop: "1.25rem" }}>
              {isAuthenticated ? (
                <Link to="/dashboard" className="btn btn-secondary">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link to="/register" className="btn btn-accent">
                    Create Free Account
                  </Link>
                  <Link to="/login" className="btn btn-secondary">
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="hero-collage" aria-hidden="true">
            <div className="hero-photo-main">
              <img
                src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?auto=format&fit=crop&w=1000&q=80"
                alt="Alpine lake and mountain boat journey"
              />
              <span className="photo-caption">Curated Routes &amp; Daily Flows</span>
            </div>
            <div className="hero-photo-sub">
              <img
                src="https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=700&q=80"
                alt="Paris cityscape"
              />
              <span className="photo-caption">Paris</span>
            </div>
            <div className="hero-photo-sub">
              <img
                src="https://images.unsplash.com/photo-1528127269322-539801943592?auto=format&fit=crop&w=700&q=80"
                alt="Halong Bay limestone cliffs"
              />
              <span className="photo-caption">Ha Long Bay</span>
            </div>
          </div>
        </div>
      </section>

      <section id="destinations" className="page-section" style={{ paddingTop: "2rem" }}>
        <div className="container">
          <div className="page-header">
            <div>
              <span className="badge badge-accent">Inspiration</span>
              <h2 className="page-title" style={{ marginTop: "0.45rem" }}>
                Popular Destinations
              </h2>
              <p className="page-subtitle">
                Start with a beloved route or customize every morning, afternoon, and evening from scratch.
              </p>
            </div>
            <Link to={isAuthenticated ? "/explore" : "/register"} className="btn btn-secondary">
              Explore More
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="grid-4">
            {FEATURED_DESTINATIONS.map((dest) => (
              <article key={dest.name} className="card card-hover" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                <div style={{ height: 185, position: "relative" }}>
                  <img
                    src={dest.imageUrl}
                    alt={`${dest.name}, ${dest.country}`}
                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                    loading="lazy"
                  />
                  <span
                    className="badge"
                    style={{
                      position: "absolute",
                      top: "0.75rem",
                      left: "0.75rem",
                      background: "rgba(255,255,255,0.92)",
                    }}
                  >
                    {dest.duration}
                  </span>
                </div>
                <div style={{ padding: "1.1rem", display: "flex", flexDirection: "column", gap: "0.5rem", flex: 1 }}>
                  <span className="badge badge-teal" style={{ alignSelf: "flex-start" }}>
                    {dest.tag}
                  </span>
                  <h3 className="display-font" style={{ margin: 0, fontSize: "1.22rem" }}>
                    {dest.name}
                  </h3>
                  <div style={{ display: "flex", alignItems: "center", gap: "0.3rem", fontSize: "0.84rem", color: "var(--text-muted)" }}>
                    <MapPin size={13} />
                    <span>{dest.country}</span>
                  </div>
                  <p style={{ margin: "0.2rem 0 0", fontSize: "0.88rem", color: "var(--text-secondary)" }}>
                    {dest.summary}
                  </p>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ alignSelf: "flex-start", marginTop: "auto", paddingLeft: 0, color: "var(--brand-primary)" }}
                    onClick={() => handleSelectDestination(dest)}
                  >
                    Plan this destination <ArrowRight size={14} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="features" className="page-section" style={{ background: "var(--bg-surface)", borderTop: "1px solid var(--border-subtle)", borderBottom: "1px solid var(--border-subtle)" }}>
        <div className="container">
          <div style={{ maxWidth: 620, marginBottom: "2rem" }}>
            <span className="badge badge-teal">Built for Real Trips</span>
            <h2 className="page-title" style={{ marginTop: "0.45rem" }}>
              Everything needed from idea to boarding pass
            </h2>
          </div>

          <div className="grid-4">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div key={title} className="card card-pad" style={{ background: "var(--bg-canvas)" }}>
                <div
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 12,
                    background: "var(--bg-teal-soft)",
                    color: "var(--brand-primary)",
                    display: "grid",
                    placeItems: "center",
                    marginBottom: "0.9rem",
                  }}
                >
                  <Icon size={20} />
                </div>
                <h3 className="display-font" style={{ margin: "0 0 0.45rem", fontSize: "1.15rem" }}>
                  {title}
                </h3>
                <p style={{ margin: 0, fontSize: "0.9rem", color: "var(--text-secondary)" }}>
                  {description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="page-section">
        <div className="container">
          <div style={{ textAlign: "center", maxWidth: 620, margin: "0 auto 2.25rem" }}>
            <span className="badge badge-accent">How It Works</span>
            <h2 className="page-title" style={{ marginTop: "0.45rem" }}>
              From blank map to complete itinerary in three steps
            </h2>
          </div>

          <div className="grid-3">
            {STEPS.map((item) => (
              <div key={item.step} className="card card-pad">
                <span
                  className="display-font"
                  style={{ fontSize: "2rem", fontWeight: 700, color: "var(--brand-accent)" }}
                >
                  {item.step}
                </span>
                <h3 className="display-font" style={{ margin: "0.4rem 0", fontSize: "1.22rem" }}>
                  {item.title}
                </h3>
                <p style={{ margin: 0, color: "var(--text-secondary)", fontSize: "0.92rem" }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div
            className="card card-pad"
            style={{
              marginTop: "2.75rem",
              background: "linear-gradient(135deg, #0f4c5c, #196476)",
              color: "#fff",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "1.25rem",
              padding: "2rem 2.25rem",
            }}
          >
            <div>
              <h2 className="display-font" style={{ margin: 0, fontSize: "1.75rem" }}>
                Ready to map your next escape?
              </h2>
              <p style={{ margin: "0.35rem 0 0", opacity: 0.9 }}>
                Create your account to generate, save, and share personalized itineraries.
              </p>
            </div>
            <Link
              to={isAuthenticated ? "/planner" : "/register"}
              className="btn btn-accent btn-lg"
            >
              {isAuthenticated ? "Open Trip Planner" : "Get Started Free"}
              <ArrowRight size={17} />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
