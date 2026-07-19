import { memo } from "react";
import { Link } from "react-router-dom";

const MovieCard = memo(function MovieCard({ movie }) {
  return (
    <div className="card">
      <Link className="card-visual-link" to={`/movie/${movie.id}`}>
        <img
          src={movie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"}
          alt={movie.title}
        />
      </Link>

      <div className="card-info">
        <div className="card-badges">
          {movie.featured ? <span className="badge">Featured</span> : null}
          <span className="badge muted-badge">HD</span>
        </div>

        <h3>{movie.title}</h3>
        <p>⭐ {Number(movie.vote_average || 0).toFixed(1)}</p>
        <p>📅 {movie.release_date || "N/A"}</p>
        <p>🎭 {movie.category || "General"}</p>

        <div className="card-actions">
          <Link className="primary-button slim" to={`/movie/${movie.id}`}>
            Stream Now
          </Link>

          {movie.downloadUrl ? (
            <a
              className="secondary-button slim"
              href={movie.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Download
            </a>
          ) : (
            <span className="status-banner inline-banner">Download unavailable</span>
          )}
        </div>
      </div>
    </div>
  );
});

export default MovieCard;
