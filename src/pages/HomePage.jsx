import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import AdBanner from "../components/AdBanner.jsx";
import MovieCard from "../components/MovieCard.jsx";
import { loadTmdbMovieCollections } from "../api";
import { loadCustomMovies } from "../services/movieService";
import { getContinueWatching, getFavorites, getWatchHistory } from "../lib/storage";

const categoryOptions = [
  "All",
  "Bollywood",
  "Hollywood",
  "South",
  "Hindi Dubbed",
  "Web Series",
  "Action",
  "Comedy",
  "Horror",
  "Romance",
  "Thriller",
  "Crime",
  "Sci-Fi",
  "Animation",
  "Adventure",
  "Family"
];

const PAGE_SIZE = 12;

function SkeletonCard() {
  return (
    <div className="card skeleton-card">
      <div className="skeleton skeleton-image" />
      <div className="card-info">
        <div className="skeleton skeleton-line short" />
        <div className="skeleton skeleton-line" />
        <div className="skeleton skeleton-line" />
      </div>
    </div>
  );
}

function normalizeMovie(movie, fallbackCategory = "Hollywood") {
  return {
    ...movie,
    id: String(movie.id),
    title: movie.title || movie.name || "Untitled",
    overview: movie.overview || "No overview available.",
    release_date: movie.release_date || movie.first_air_date || movie.date || "",
    vote_average: Number(movie.vote_average || 0),
    posterUrl: movie.posterUrl || movie.poster_path || "https://via.placeholder.com/500x750?text=No+Image",
    category: movie.category || fallbackCategory,
    source: movie.source || "custom"
  };
}

export default function HomePage() {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [featuredMovie, setFeaturedMovie] = useState(null);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [heroIndex, setHeroIndex] = useState(0);
  const [storageTick, setStorageTick] = useState(0);

  const loadAllMovies = async () => {
    setLoading(true);

    try {
      const customMovies = await loadCustomMovies();
      const normalizedCustom = customMovies.map((movie) => normalizeMovie(movie, movie.category || "Hollywood"));
      const tmdbCollections = await loadTmdbMovieCollections();
      const tmdbMovies = [
        ...tmdbCollections.popular,
        ...tmdbCollections.trending,
        ...tmdbCollections.top_rated,
        ...tmdbCollections.upcoming,
        ...tmdbCollections.now_playing
      ].map((movie) => normalizeMovie(movie, movie.category || "Hollywood"));

      const mergedById = new Map();
      normalizedCustom.forEach((movie) => mergedById.set(movie.id, { ...movie, source: "custom" }));
      tmdbMovies.forEach((movie) => {
        if (!mergedById.has(movie.id)) {
          mergedById.set(movie.id, movie);
        }
      });

      const mergedMovies = Array.from(mergedById.values());
      setMovies(mergedMovies);
      setFeaturedMovie(mergedMovies.find((movie) => movie.featured) || mergedMovies[0] || null);
      setPage(1);
    } catch (error) {
      const customMovies = await loadCustomMovies().catch(() => []);
      const fallbackMovies = customMovies.map((movie) => normalizeMovie(movie, movie.category || "Hollywood"));
      setMovies(fallbackMovies);
      setFeaturedMovie(fallbackMovies[0] || null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllMovies();
  }, []);

  useEffect(() => {
    const handleStorageChange = () => {
      setStorageTick((current) => current + 1);
    };

    window.addEventListener("multimovies-storage", handleStorageChange);
    return () => window.removeEventListener("multimovies-storage", handleStorageChange);
  }, []);

  const filteredMovies = useMemo(() => {
    const query = search.trim().toLowerCase();

    return movies.filter((movie) => {
      const matchesCategory = selectedCategory === "All" || (movie.category || "Hollywood") === selectedCategory;
      const matchesSearch = !query || `${movie.title || ""} ${movie.category || ""} ${movie.overview || ""}`.toLowerCase().includes(query);

      return matchesCategory && matchesSearch;
    });
  }, [movies, search, selectedCategory]);

  const paginatedMovies = useMemo(() => {
    const start = 0;
    const end = page * PAGE_SIZE;
    return filteredMovies.slice(start, end);
  }, [filteredMovies, page]);

  const canLoadMore = paginatedMovies.length < filteredMovies.length;

  const renderSection = (title, items) => (
    <section className="movie-section">
      <div className="section-heading">
        <h2>{title}</h2>
        <Link to="/movies">View all</Link>
      </div>

      {items.length > 0 ? (
        <div className="movie-grid">
          {items.map((movie) => (
            <MovieCard key={`${movie.source}-${movie.id}`} movie={movie} />
          ))}
        </div>
      ) : (
        <div className="status-banner">No movies available in this section.</div>
      )}
    </section>
  );

  const latestMovies = useMemo(() => movies.filter((movie) => movie.latest).slice(0, 6), [movies]);
  const trendingMovies = useMemo(() => movies.filter((movie) => movie.trending).slice(0, 6), [movies]);
  const featuredMovies = useMemo(() => movies.filter((movie) => movie.featured).slice(0, 6), [movies]);
  const topRatedMovies = useMemo(() => [...movies].sort((a, b) => Number(b.vote_average || 0) - Number(a.vote_average || 0)).slice(0, 6), [movies]);
  const recentlyAdded = useMemo(() => [...movies].sort((a, b) => Number(b.createdAt?.seconds || 0) - Number(a.createdAt?.seconds || 0)).slice(0, 6), [movies]);

  const movieMap = useMemo(() => new Map(movies.map((movie) => [String(movie.id), movie])), [movies]);
  const continueWatching = useMemo(() => getContinueWatching().map((item) => ({
    id: item.movieId,
    title: item.title,
    progress: item.progress,
    duration: item.duration,
    posterUrl: movieMap.get(String(item.movieId))?.posterUrl || "https://via.placeholder.com/500x750?text=Continue+Watching"
  })).slice(0, 6), [movieMap, storageTick]);
  const favoriteMovies = useMemo(() => {
    const favoriteIds = getFavorites();
    return favoriteIds.map((movieId) => movieMap.get(String(movieId))).filter(Boolean).slice(0, 6);
  }, [movieMap, storageTick]);
  const watchHistory = useMemo(() => {
    const history = getWatchHistory();
    return history.map((movie) => ({
      ...movie,
      id: String(movie.id),
      posterUrl: movie.posterUrl || movieMap.get(String(movie.id))?.posterUrl || "https://via.placeholder.com/500x750?text=Recently+Viewed"
    })).slice(0, 6);
  }, [movieMap, storageTick]);
  const heroMovies = useMemo(() => [featuredMovie, ...trendingMovies].filter(Boolean).slice(0, 4), [featuredMovie, trendingMovies]);

  useEffect(() => {
    if (heroMovies.length < 2) {
      return undefined;
    }

    const timer = window.setInterval(() => {
      setHeroIndex((current) => (current + 1) % heroMovies.length);
    }, 5000);

    return () => window.clearInterval(timer);
  }, [heroMovies.length]);

  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>

        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/movies">Movies</Link>
          <Link to="/latest">Latest</Link>
          <Link to="/trending">Trending</Link>
          <Link to="/top-rated">Top Rated</Link>
          <Link to="/categories">Categories</Link>
          <Link to="/search">Search</Link>
        </nav>
      </header>

      <section
        className="hero"
        style={{
          backgroundImage: `linear-gradient(90deg, rgba(0, 0, 0, 0.88), rgba(0, 0, 0, 0.45)), url(${heroMovies[heroIndex]?.posterUrl || featuredMovie?.posterUrl || "https://image.tmdb.org/t/p/original/9n2tJBplP5BQoV2hCUjjI2wqZQm.jpg"})`
        }}
      >
        <div className="hero-content">
          <div className="hero-badge">NETFLIX-STYLE STREAMING</div>
          <h1>{heroMovies[heroIndex]?.title || featuredMovie?.title || "Unlimited Movies"}</h1>
          <p>{heroMovies[heroIndex]?.overview || featuredMovie?.overview || "Search, browse, and watch movies with a curated streaming experience."}</p>
          <div className="hero-actions">
            <Link className="primary-button" to={heroMovies[heroIndex] ? `/movie/${heroMovies[heroIndex].id}` : featuredMovie ? `/movie/${featuredMovie.id}` : "/movies"}>Play Now</Link>
            <Link className="secondary-button" to="/movies">More Info</Link>
          </div>
        </div>
      </section>

      <div className="container">
        <div className="status-banner">Maintenance mode is off. Public browsing remains available.</div>
        <div className="search-row">
          <input id="search" type="text" placeholder="🔍 Search by movie name, category, or overview..." value={search} onChange={(event) => setSearch(event.target.value)} />
        </div>

        <AdBanner placement="Top Banner" />

        <div className="category-chips">
          {categoryOptions.map((option) => (
            <button
              key={option}
              type="button"
              className={`chip ${selectedCategory === option ? "active-chip" : ""}`}
              onClick={() => setSelectedCategory(option)}
            >
              {option}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="movie-grid">
            {Array.from({ length: 8 }).map((_, index) => (
              <SkeletonCard key={index} />
            ))}
          </div>
        ) : filteredMovies.length > 0 ? (
          <>
            {renderSection("Continue Watching", continueWatching)}
            {renderSection("Your Watchlist", favoriteMovies)}
            {renderSection("Recently Viewed", watchHistory)}
            {renderSection("Featured Movies", featuredMovies)}
            {renderSection("Latest Movies", latestMovies)}
            {renderSection("Trending Movies", trendingMovies)}
            {renderSection("Top Rated", topRatedMovies)}
            {renderSection("Recently Added", recentlyAdded)}

            <section className="movie-section">
              <div className="section-heading">
                <h2>All Results</h2>
              </div>

              <div className="movie-grid">
                {paginatedMovies.map((movie) => (
                  <MovieCard key={`${movie.source}-${movie.id}`} movie={movie} />
                ))}
              </div>

              {canLoadMore ? (
                <div className="hero-actions centered-actions">
                  <button className="primary-button" type="button" onClick={() => setPage((current) => current + 1)}>
                    Load More
                  </button>
                </div>
              ) : null}
            </section>
          </>
        ) : (
          <div className="status-banner">No movies found for the selected filters.</div>
        )}

        <AdBanner placement="Between Movie Rows" />
      </div>
    </div>
  );
}
