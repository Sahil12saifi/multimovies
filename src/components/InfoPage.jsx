import { Link } from "react-router-dom";

export default function InfoPage({ title, intro, bodyLines = [] }) {
  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/movies">Movies</Link>
          <Link to="/admin/login">Admin Login</Link>
        </nav>
      </header>

      <div className="container">
        <div className="info-card">
          <div className="hero-badge">ABOUT US</div>
          <h1>{title}</h1>
          <p>{intro}</p>

          {bodyLines.map((line, index) => (
            <p key={index}>{line}</p>
          ))}
        </div>
      </div>
    </div>
  );
}
