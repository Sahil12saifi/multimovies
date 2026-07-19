import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
      </header>

      <div className="container not-found-wrap">
        <div className="info-card">
          <div className="hero-badge">404</div>
          <h1>Page not found</h1>
          <p className="muted-text">The page you’re looking for does not exist or may have moved.</p>
          <div className="hero-actions">
            <Link className="primary-button" to="/">Back to Home</Link>
            <Link className="secondary-button" to="/movies">Browse Movies</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
