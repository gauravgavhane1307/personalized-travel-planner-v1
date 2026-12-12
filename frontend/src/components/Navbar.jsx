import { useState } from "react";
import { Compass, LogOut, Menu, PlusCircle, X } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";

export function Navbar() {
  const { isAuthenticated, user, profile, signOut } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const displayName =
    profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Traveller";

  const handleSignOut = async () => {
    try {
      await signOut();
      setMenuOpen(false);
      navigate("/");
    } catch {
      // Handled safely via auth state
    }
  };

  const navClass = ({ isActive }) => `nav-link${isActive ? " active" : ""}`;

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand-logo" onClick={() => setMenuOpen(false)}>
          <span className="brand-mark" aria-hidden="true">
            <Compass size={18} />
          </span>
          <span>Wayfarer</span>
        </Link>

        <nav className="nav-links" aria-label="Primary navigation">
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className={navClass}>
                Dashboard
              </NavLink>
              <NavLink to="/planner" className={navClass}>
                Trip Planner
              </NavLink>
              <NavLink to="/explore" className={navClass}>
                Explore
              </NavLink>
              <NavLink to="/trips" className={navClass}>
                Trip History
              </NavLink>
              <NavLink to="/saved-places" className={navClass}>
                Saved Places
              </NavLink>
            </>
          ) : (
            <>
              <a href="/#destinations" className="nav-link">
                Destinations
              </a>
              <a href="/#features" className="nav-link">
                Features
              </a>
              <a href="/#how-it-works" className="nav-link">
                How It Works
              </a>
            </>
          )}
        </nav>

        <div className="nav-actions">
          {isAuthenticated ? (
            <>
              <Link to="/planner" className="btn btn-primary btn-sm">
                <PlusCircle size={15} />
                New Trip
              </Link>
              <span className="badge badge-teal" title={user?.email || ""}>
                {displayName}
              </span>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                onClick={handleSignOut}
                aria-label="Log out"
              >
                <LogOut size={15} />
                Log out
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign up
              </Link>
            </>
          )}
        </div>

        <button
          type="button"
          className="mobile-menu-btn"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((prev) => !prev)}
        >
          {menuOpen ? <X size={20} /> : <Menu size={20} />}
        </button>
      </div>

      <div className={`mobile-drawer${menuOpen ? " open" : ""}`}>
        {isAuthenticated ? (
          <>
            <NavLink to="/dashboard" className={navClass} onClick={() => setMenuOpen(false)}>
              Dashboard
            </NavLink>
            <NavLink to="/planner" className={navClass} onClick={() => setMenuOpen(false)}>
              Trip Planner
            </NavLink>
            <NavLink to="/explore" className={navClass} onClick={() => setMenuOpen(false)}>
              Explore
            </NavLink>
            <NavLink to="/trips" className={navClass} onClick={() => setMenuOpen(false)}>
              Trip History
            </NavLink>
            <NavLink to="/saved-places" className={navClass} onClick={() => setMenuOpen(false)}>
              Saved Places
            </NavLink>
            <button type="button" className="btn btn-secondary btn-sm" onClick={handleSignOut}>
              <LogOut size={15} />
              Log out ({displayName})
            </button>
          </>
        ) : (
          <>
            <a href="/#destinations" className="nav-link" onClick={() => setMenuOpen(false)}>
              Destinations
            </a>
            <a href="/#features" className="nav-link" onClick={() => setMenuOpen(false)}>
              Features
            </a>
            <a href="/#how-it-works" className="nav-link" onClick={() => setMenuOpen(false)}>
              How It Works
            </a>
            <div style={{ display: "flex", gap: "0.5rem", marginTop: "0.5rem" }}>
              <Link to="/login" className="btn btn-secondary btn-sm" onClick={() => setMenuOpen(false)}>
                Log in
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm" onClick={() => setMenuOpen(false)}>
                Sign up
              </Link>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
