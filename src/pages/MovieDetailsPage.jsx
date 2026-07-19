import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getImage, getMovieDetails, getMovieRecommendations, getMovieSimilar, getMovieVideos } from "../api";
import AdBanner from "../components/AdBanner.jsx";
import MoviePlayer from "../components/MoviePlayer.jsx";
import { db } from "../firebase";
import { addToWatchHistory, isFavorite, saveContinueWatching, toggleFavorite } from "../lib/storage";

function normalizeTmdbMovie(tmdbMovie) {
  return {
    ...tmdbMovie,
    id: String(tmdbMovie.id || tmdbMovie.movieId || Date.now()),
    title: tmdbMovie.title || tmdbMovie.name || "Untitled",
    overview: tmdbMovie.overview || "No overview available.",
    release_date: tmdbMovie.release_date || tmdbMovie.first_air_date || "",
    vote_average: Number(tmdbMovie.vote_average || 0),
    posterUrl: tmdbMovie.posterUrl || getImage(tmdbMovie.poster_path),
    category: tmdbMovie.category || "Hollywood",
    rightsStatus: tmdbMovie.rightsStatus || "rights-cleared",
    sourceLabel: tmdbMovie.sourceLabel || "TMDB",
    downloadUrl: tmdbMovie.downloadUrl || "",
    featured: Boolean(tmdbMovie.featured),
    trending: Boolean(tmdbMovie.trending),
    latest: Boolean(tmdbMovie.latest)
  };
}

export default function MovieDetailsPage({ currentUser, onSignOut }) {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [showVideo, setShowVideo] = useState(false);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [favorite, setFavorite] = useState(false);
  const [shareMessage, setShareMessage] = useState("");
  const [playerError, setPlayerError] = useState("");

  const handleOpenApprovedSource = () => {
    if (!movie?.downloadUrl) {
      return;
    }

    window.open(movie.downloadUrl, "_blank", "noopener,noreferrer");
  };

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/movie/${id}`;
    const shareData = {
      title: movie?.title || "MultiMovies",
      text: `Watch ${movie?.title || "this movie"} on MultiMovies`,
      url: shareUrl
    };

    try {
      if (navigator.share) {
        await navigator.share(shareData);
        setShareMessage("Share sheet opened.");
        return;
      }

      await navigator.clipboard.writeText(shareUrl);
      setShareMessage("Movie link copied to clipboard.");
    } catch (error) {
      setShareMessage("Unable to share right now.");
    }
  };

  const handleToggleFavorite = () => {
    if (!movie?.id) {
      return;
    }

    const updated = toggleFavorite(movie.id);
    setFavorite(updated.includes(movie.id));
  };

  useEffect(() => {
    const loadMovie = async () => {
      try {
        setMovie(null);
        setVideoUrl("");
        setSimilarMovies([]);
        setRecommendedMovies([]);
        setPlayerError("");

        const customDoc = await getDoc(doc(db, "movies", id));
        if (customDoc.exists()) {
          const customMovie = {
            id,
            ...customDoc.data(),
            title: customDoc.data().title || "Untitled",
            overview: customDoc.data().overview || "No overview available.",
            release_date: customDoc.data().release_date || "",
            vote_average: Number(customDoc.data().vote_average || 0),
            posterUrl: customDoc.data().posterUrl || customDoc.data().poster_path || "https://via.placeholder.com/500x750?text=No+Image",
            category: customDoc.data().category || "Hollywood",
            rightsStatus: customDoc.data().rightsStatus || "rights-cleared",
            sourceLabel: customDoc.data().sourceLabel || "Firestore",
            downloadUrl: customDoc.data().downloadUrl || "",
            videoUrl: customDoc.data().videoUrl || ""
          };

          setMovie(customMovie);
          setVideoUrl(customMovie.videoUrl || "");
          addToWatchHistory(customMovie);
          saveContinueWatching(customMovie.id, 0, 0, customMovie.title || "Movie");
          setFavorite(isFavorite(customMovie.id));

          const snapshot = await getDocs(collection(db, "movies"));
          const related = snapshot.docs
            .map((document) => ({ id: document.id, ...document.data() }))
            .filter((item) => item.id !== id && item.category === customMovie.category)
            .slice(0, 4);
          setSimilarMovies(related);
          return;
        }

        const [tmdbMovie, tmdbVideos, similarResponse, recommendationsResponse] = await Promise.all([
          getMovieDetails(id),
          getMovieVideos(id),
          getMovieSimilar(id),
          getMovieRecommendations(id)
        ]);

        const normalizedMovie = normalizeTmdbMovie(tmdbMovie);
        normalizedMovie.runtime = tmdbMovie.runtime || "N/A";
        normalizedMovie.backdrop_path = tmdbMovie.backdrop_path || tmdbMovie.poster_path;
        setMovie(normalizedMovie);
        addToWatchHistory(normalizedMovie);
        saveContinueWatching(normalizedMovie.id, 0, normalizedMovie.runtime || 0, normalizedMovie.title || "Movie");
        setFavorite(isFavorite(normalizedMovie.id));

        const trailer = tmdbVideos.find((video) => video.type === "Trailer" || video.site === "YouTube" || video.site === "Vimeo")?.key;
        if (trailer) {
          if (tmdbVideos.find((video) => video.site === "Vimeo")?.key === trailer) {
            setVideoUrl(`https://player.vimeo.com/video/${trailer}`);
          } else {
            setVideoUrl(`https://www.youtube.com/embed/${trailer}`);
          }
        } else {
          const mp4Video = tmdbVideos.find((video) => video.site === "YouTube")?.key;
          if (mp4Video) {
            setVideoUrl(`https://www.youtube.com/embed/${mp4Video}`);
          }
        }

        const mappedSimilar = (similarResponse?.results || []).slice(0, 4).map((item) => normalizeTmdbMovie(item));
        const mappedRecommended = (recommendationsResponse?.results || []).slice(0, 4).map((item) => normalizeTmdbMovie(item));

        setSimilarMovies(mappedSimilar);
        setRecommendedMovies(mappedRecommended);
      } catch (error) {
        console.error(error);
        setPlayerError("Unable to load this movie right now.");
      }
    };

    loadMovie();
  }, [id]);

  const player = useMemo(() => {
    return <MoviePlayer movie={movie} videoUrl={videoUrl} />;
  }, [videoUrl, movie]);

  const renderRelatedCards = (items, heading) => {
    if (items.length === 0) {
      return null;
    }

    return (
      <div className="movie-section">
        <div className="section-heading">
          <h2>{heading}</h2>
        </div>
        <div className="movie-grid">
          {items.map((relatedMovie) => (
            <Link key={relatedMovie.id} className="card" to={`/movie/${relatedMovie.id}`}>
              <img
                src={relatedMovie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"}
                alt={relatedMovie.title}
                loading="lazy"
                decoding="async"
              />
              <div className="card-info">
                <h3>{relatedMovie.title}</h3>
                <p>⭐ {Number(relatedMovie.vote_average || 0).toFixed(1)}</p>
                <p>📅 {relatedMovie.release_date || "N/A"}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  };

  if (!movie) {
    return <div className="app-loading">Loading movie details...</div>;
  }

  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/movies">Movies</Link>
          {currentUser ? <Link to="/admin">Dashboard</Link> : <Link to="/admin/login">Admin Login</Link>}
          {currentUser ? <button className="secondary-button slim" type="button" onClick={onSignOut}>Sign Out</button> : null}
        </nav>
      </header>

      <div className="details-layout">
        <section className="details-poster-card">
          <img
            className="details-poster"
            src={movie.poster_path ? getImage(movie.poster_path) : movie.posterUrl || "https://via.placeholder.com/500x750?text=Movie+Poster"}
            alt={movie.title}
            loading="lazy"
            decoding="async"
          />
        </section>

        <section
          className="details-content-card"
          style={{
            backgroundImage: `linear-gradient(180deg, rgba(10, 10, 10, 0.88), rgba(10, 10, 10, 0.98)), url(${movie.backdrop_path ? getImage(movie.backdrop_path, "original") : movie.posterUrl || "https://via.placeholder.com/900x500?text=Backdrop"})`
          }}
        >
          <div className="hero-badge">MOVIE DETAILS</div>
          <h1>{movie.title}</h1>
          <p className="muted-text">⭐ {Number(movie.vote_average || 0).toFixed(1)} • 📅 {movie.release_date || "N/A"} • 🎭 {movie.category || "General"} • ⏱ {movie.runtime || "N/A"} mins</p>
          <p>{movie.overview || "No overview available."}</p>

          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={() => setShowVideo((current) => !current)}>
              {showVideo ? "Hide Player" : "Watch Trailer / Video"}
            </button>
            <button
              className="secondary-button"
              type="button"
              onClick={handleOpenApprovedSource}
              disabled={!movie.downloadUrl}
            >
              {movie.downloadUrl ? `Open Approved Source${movie.sourceLabel ? ` (${movie.sourceLabel})` : ""}` : "Approved Source Unavailable"}
            </button>
            <button className="secondary-button" type="button" onClick={handleShare}>
              Share
            </button>
            <button className="secondary-button" type="button" onClick={handleToggleFavorite}>
              {favorite ? "Remove from Watchlist" : "Add to Watchlist"}
            </button>
            <Link className="secondary-button" to="/">Back to Home</Link>
          </div>

          {shareMessage ? <div className="status-banner">{shareMessage}</div> : null}
          <div className="status-banner">Rights status: {movie.rightsStatus || "rights-cleared"}</div>

          <AdBanner placement="Movie Details Top" />

          {playerError ? <div className="error-banner">{playerError}</div> : null}
          {videoUrl ? (
            <div className="video-frame-wrap">
              {showVideo ? player : <div className="status-banner">Player is hidden. Click Watch Trailer / Video to open it.</div>}
            </div>
          ) : (
            <div className="status-banner">Video not available.</div>
          )}

          {renderRelatedCards(similarMovies, "Similar Movies")}
          {renderRelatedCards(recommendedMovies, "Recommended Movies")}

          <AdBanner placement="Movie Details Bottom" />
        </section>
      </div>
    </div>
  );
}
