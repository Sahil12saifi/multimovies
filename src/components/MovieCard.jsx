import { memo, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { isFavorite, toggleFavorite } from "../lib/storage";

const MovieCard = memo(function MovieCard({ movie }) {
  const [favorited, setFavorited] = useState(false);

  useEffect(() => {
    setFavorited(isFavorite(String(movie.id)));
  }, [movie.id]);

  const handleToggleFavorite = (event) => {
    event.preventDefault();
    event.stopPropagation();
    const updated = toggleFavorite(String(movie.id));
    setFavorited(updated.includes(String(movie.id)));
  };

  return (
    <article className="card card-hover">
      <Link className="card-visual-link" to={`/movie/${movie.id}`}>
        <img
          src={movie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"}
          alt={movie.title}
          loading="lazy"
          decoding="async"
        />
      </Link>

      <div className="card-info">
        <div className="card-badges">
          {movie.featured ? <span className="badge">Featured</span> : null}
          {movie.trending ? <span className="badge muted-badge">Trending</span> : null}
          {movie.published === false ? <span className="badge muted-badge">Draft</span> : <span className="badge muted-badge">HD</span>}
        </div>

        <h3>{movie.title}</h3>
        <p>⭐ {Number(movie.vote_average || 0).toFixed(1)}</p>
        <p>📅 {movie.release_date || "N/A"}</p>
        <p>🎭 {movie.category || "General"}</p>

        <div className="card-actions">
          <Link className="primary-button slim" to={`/movie/${movie.id}`}>
            Watch Now
          </Link>

          <button className="secondary-button slim" type="button" onClick={handleToggleFavorite}>
            {favorited ? "Saved" : "Watchlist"}
          </button>

          {movie.downloadUrl ? (
            <a
              className="secondary-button slim"
              href={movie.downloadUrl}
              target="_blank"
              rel="noopener noreferrer"
            >
              Source
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
});

export default MovieCard;
