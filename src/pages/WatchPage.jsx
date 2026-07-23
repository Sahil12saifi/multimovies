import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { collection, doc, getDoc, getDocs } from "firebase/firestore";
import { getImage, getMovieDetails, getMovieSimilar, getMovieVideos } from "../api";
import MoviePlayer from "../components/MoviePlayer.jsx";
import { db } from "../firebase";

function normalizeTmdbMovie(tmdbMovie) {
  return {
    ...tmdbMovie,
    id: String(tmdbMovie.id || tmdbMovie.movieId || Date.now()),
    title: tmdbMovie.title || tmdbMovie.name || "Untitled",
    overview: tmdbMovie.overview || "No overview available.",
    release_date: tmdbMovie.release_date || tmdbMovie.first_air_date || "",
    vote_average: Number(tmdbMovie.vote_average || 0),
    posterUrl: tmdbMovie.posterUrl || getImage(tmdbMovie.poster_path),
    backdrop_path: tmdbMovie.backdrop_path || tmdbMovie.poster_path,
    category: tmdbMovie.category || "Hollywood",
    rightsStatus: tmdbMovie.rightsStatus || "rights-cleared",
    sourceLabel: tmdbMovie.sourceLabel || "TMDB",
    downloadUrl: tmdbMovie.downloadUrl || "",
    downloadOptions: Array.isArray(tmdbMovie.downloadOptions) ? tmdbMovie.downloadOptions : [],
    streamingUrl: tmdbMovie.streamingUrl || tmdbMovie.videoUrl || "",
    trailerUrl: tmdbMovie.trailerUrl || "",
    screenshots: Array.isArray(tmdbMovie.screenshots) ? tmdbMovie.screenshots : [],
    featured: Boolean(tmdbMovie.featured),
    trending: Boolean(tmdbMovie.trending),
    latest: Boolean(tmdbMovie.latest)
  };
}

function getDownloadOptions(movie) {
  if (Array.isArray(movie?.downloadOptions) && movie.downloadOptions.length > 0) {
    return movie.downloadOptions;
  }

  if (movie?.downloadUrl) {
    return [{ quality: "Default", server: "Direct", url: movie.downloadUrl, size: movie.fileSize || "Unknown", language: movie.language || "N/A" }];
  }

  return [];
}

export default function WatchPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [relatedMovies, setRelatedMovies] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        setError("");

        const customDoc = await getDoc(doc(db, "movies", id));
        if (customDoc.exists()) {
          const data = customDoc.data();
          const customMovie = {
            id,
            ...data,
            title: data.title || "Untitled",
            overview: data.overview || "No overview available.",
            release_date: data.release_date || "",
            vote_average: Number(data.vote_average || 0),
            posterUrl: data.posterUrl || data.poster_path || "https://via.placeholder.com/500x750?text=No+Image",
            category: data.category || "Hollywood",
            rightsStatus: data.rightsStatus || "rights-cleared",
            sourceLabel: data.sourceLabel || "Firestore",
            downloadUrl: data.downloadUrl || "",
            downloadOptions: Array.isArray(data.downloadOptions) ? data.downloadOptions : [],
            streamingUrl: data.streamingUrl || data.videoUrl || "",
            trailerUrl: data.trailerUrl || "",
            screenshots: Array.isArray(data.screenshots) ? data.screenshots : [],
            fileSize: data.fileSize || "Unknown",
            language: data.language || "N/A"
          };

          const snapshot = await getDocs(collection(db, "movies"));
          const related = snapshot.docs
            .map((document) => ({ id: document.id, ...document.data() }))
            .filter((item) => item.id !== id && item.category === customMovie.category)
            .slice(0, 4);

          setMovie(customMovie);
          setRelatedMovies(related);
          setLoading(false);
          return;
        }

        const [tmdbMovie, tmdbVideos, similarResponse] = await Promise.all([
          getMovieDetails(id),
          getMovieVideos(id),
          getMovieSimilar(id)
        ]);

        const normalizedMovie = normalizeTmdbMovie(tmdbMovie);
        normalizedMovie.runtime = tmdbMovie.runtime || "N/A";
        normalizedMovie.streamingUrl = normalizedMovie.streamingUrl || tmdbVideos.find((video) => video.site === "YouTube")?.key ? `https://www.youtube.com/embed/${tmdbVideos.find((video) => video.site === "YouTube")?.key}` : "";
        normalizedMovie.trailerUrl = tmdbVideos.find((video) => video.type === "Trailer" || video.site === "YouTube")?.key ? `https://www.youtube.com/embed/${tmdbVideos.find((video) => video.type === "Trailer" || video.site === "YouTube")?.key}` : "";
        normalizedMovie.screenshots = [normalizedMovie.posterUrl];

        const mappedRelated = (similarResponse?.results || []).slice(0, 4).map((item) => normalizeTmdbMovie(item));

        setMovie(normalizedMovie);
        setRelatedMovies(mappedRelated);
      } catch (caughtError) {
        console.error(caughtError);
        setError("Unable to load the watch page right now.");
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id]);

  const downloadOptions = useMemo(() => getDownloadOptions(movie), [movie]);

  if (loading) {
    return <div className="app-loading">Loading watch page...</div>;
  }

  if (error || !movie) {
    return <div className="app-loading">{error || "Movie not found."}</div>;
  }

  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to={`/movie/${movie.id}`}>Details</Link>
          <Link to={`/download/${movie.id}`}>Download</Link>
        </nav>
      </header>

      <div className="container watch-layout">
        <section className="details-poster-card">
          <img className="details-poster" src={movie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"} alt={movie.title} />
        </section>

        <section className="details-content-card watch-content">
          <div className="hero-badge">WATCH NOW</div>
          <h1>{movie.title}</h1>
          <p className="muted-text">⭐ {Number(movie.vote_average || 0).toFixed(1)} • 📅 {movie.release_date || "N/A"} • 🎭 {movie.category || "General"}</p>
          <p>{movie.overview || "No overview available."}</p>

          <div className="hero-actions">
            <Link className="primary-button" to={`/movie/${movie.id}`}>Back to Details</Link>
            <Link className="secondary-button" to={`/download/${movie.id}`}>Download</Link>
          </div>

          {movie.trailerUrl ? (
            <div className="video-frame-wrap">
              <iframe
                className="video-frame"
                src={movie.trailerUrl}
                title={`${movie.title} trailer`}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : null}

          <div className="video-frame-wrap">
            <MoviePlayer movie={movie} videoUrl={movie.streamingUrl || movie.videoUrl || movie.trailerUrl || ""} />
          </div>

          {movie.screenshots?.length ? (
            <div className="movie-section">
              <div className="section-heading">
                <h2>Screenshots</h2>
              </div>
              <div className="gallery-grid">
                {movie.screenshots.slice(0, 4).map((shot, index) => (
                  <img key={`${shot}-${index}`} className="gallery-card" src={shot} alt={`${movie.title} screenshot ${index + 1}`} loading="lazy" />
                ))}
              </div>
            </div>
          ) : null}

          {downloadOptions.length > 0 ? (
            <div className="status-banner">Download options available: {downloadOptions.length}</div>
          ) : (
            <div className="error-banner">Download unavailable.</div>
          )}

          {relatedMovies.length > 0 ? (
            <div className="movie-section">
              <div className="section-heading">
                <h2>Related Videos</h2>
              </div>
              <div className="movie-grid">
                {relatedMovies.map((relatedMovie) => (
                  <Link key={relatedMovie.id} className="card" to={`/movie/${relatedMovie.id}`}>
                    <img src={relatedMovie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"} alt={relatedMovie.title} loading="lazy" />
                    <div className="card-info">
                      <h3>{relatedMovie.title}</h3>
                      <p>⭐ {Number(relatedMovie.vote_average || 0).toFixed(1)}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
