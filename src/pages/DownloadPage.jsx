import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function DownloadPage() {
  const { id } = useParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMovie = async () => {
      try {
        const docRef = doc(db, "movies", id);
        const snapshot = await getDoc(docRef);
        if (snapshot.exists()) {
          setMovie({ id, ...snapshot.data() });
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };

    loadMovie();
  }, [id]);

  const downloadOptions = useMemo(() => {
    if (Array.isArray(movie?.downloadOptions) && movie.downloadOptions.length > 0) {
      return movie.downloadOptions;
    }

    if (movie?.downloadUrl) {
      return [{ quality: "Default", server: "Direct", url: movie.downloadUrl, size: movie.fileSize || "Unknown", language: movie.language || "N/A" }];
    }

    return [];
  }, [movie]);

  if (loading) {
    return <div className="app-loading">Loading download options...</div>;
  }

  if (!movie) {
    return <div className="app-loading">Movie not found.</div>;
  }

  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to={`/movie/${id}`}>Details</Link>
          <Link to={`/watch/${id}`}>Watch Now</Link>
        </nav>
      </header>

      <div className="container">
        <section className="details-content-card">
          <div className="hero-badge">DOWNLOAD PAGE</div>
          <h1>{movie.title}</h1>
          <p>{movie.overview || "No overview available."}</p>

          {downloadOptions.length > 0 ? (
            <div className="download-card-grid">
              {downloadOptions.map((option, index) => (
                <Link key={`${option.url}-${index}`} className="download-option-card" to={`/continue/${id}?quality=${encodeURIComponent(option.quality || "Default")}&size=${encodeURIComponent(option.size || "Unknown")}&language=${encodeURIComponent(option.language || "N/A")}&url=${encodeURIComponent(option.url || "")}&server=${encodeURIComponent(option.server || "Server")}`}>
                  <div className="download-option-title">{option.quality || "Default"}</div>
                  <div className="download-option-meta">{option.server || "Server"}</div>
                  <div className="download-option-meta">{option.size || "Unknown"}</div>
                  <div className="download-option-meta">{option.language || "N/A"}</div>
                </Link>
              ))}
            </div>
          ) : (
            <div className="error-banner">Download unavailable.</div>
          )}
        </section>
      </div>
    </div>
  );
}
