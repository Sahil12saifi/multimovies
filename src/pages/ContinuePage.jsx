import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { doc, getDoc } from "firebase/firestore";
import { db } from "../firebase";

export default function ContinuePage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const [movie, setMovie] = useState(null);
  const [loading, setLoading] = useState(true);

  const quality = searchParams.get("quality") || "Default";
  const size = searchParams.get("size") || "Unknown";
  const language = searchParams.get("language") || "N/A";
  const server = searchParams.get("server") || "Server";
  const targetUrl = searchParams.get("url") || "";

  useEffect(() => {
    const loadMovie = async () => {
      try {
        const snapshot = await getDoc(doc(db, "movies", id));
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

  const handleContinue = () => {
    if (targetUrl) {
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }

    if (movie?.downloadUrl) {
      window.open(movie.downloadUrl, "_blank", "noopener,noreferrer");
      return;
    }

    if (movie?.streamingUrl) {
      window.open(movie.streamingUrl, "_blank", "noopener,noreferrer");
    }
  };

  if (loading) {
    return <div className="app-loading">Loading continue page...</div>;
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
          <Link to={`/download/${id}`}>Download</Link>
        </nav>
      </header>

      <div className="container continue-layout">
        <section className="details-poster-card">
          <img className="details-poster" src={movie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"} alt={movie.title} />
        </section>

        <section className="details-content-card">
          <div className="hero-badge">CONTINUE PAGE</div>
          <h1>{movie.title}</h1>
          <div className="continue-details-grid">
            <div className="continue-detail-item"><strong>Quality</strong><span>{quality}</span></div>
            <div className="continue-detail-item"><strong>File Size</strong><span>{size}</span></div>
            <div className="continue-detail-item"><strong>Language</strong><span>{language}</span></div>
            <div className="continue-detail-item"><strong>Server</strong><span>{server}</span></div>
          </div>

          <div className="hero-actions">
            <button className="primary-button" type="button" onClick={handleContinue}>Continue</button>
            <Link className="secondary-button" to={`/download/${id}`}>Back to Options</Link>
          </div>
        </section>
      </div>
    </div>
  );
}
