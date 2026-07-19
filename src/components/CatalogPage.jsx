import { useEffect, useMemo, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import AdBanner from "./AdBanner.jsx";
import MovieCard from "./MovieCard.jsx";
import { loadCustomMovies } from "../services/movieService";
import { loadTmdbMovieCollections } from "../api";

const categoryOptions = [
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

export default function CatalogPage({ title, filterKey = "latest", currentUser, onSignOut }) {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [ratingFilter, setRatingFilter] = useState("all");
  const [yearFilter, setYearFilter] = useState("all");
  const [sortBy, setSortBy] = useState("latest");
  const location = useLocation();

  useEffect(() => {
    const loadFilms = async () => {
      setLoading(true);
      try {
        const [allMovies, tmdbCollections] = await Promise.all([loadCustomMovies(), loadTmdbMovieCollections()]);
        const tmdbMovies = [
          ...tmdbCollections.popular,
          ...tmdbCollections.trending,
          ...tmdbCollections.top_rated,
          ...tmdbCollections.upcoming,
          ...tmdbCollections.now_playing
        ];

        const mergedById = new Map();
        allMovies.forEach((movie) => mergedById.set(String(movie.id), { source: "custom", ...movie }));
        tmdbMovies.forEach((movie) => {
          if (!mergedById.has(String(movie.id))) {
            mergedById.set(String(movie.id), movie);
          }
        });

        setMovies(Array.from(mergedById.values()));
      } catch (error) {
        setMovies([]);
      } finally {
        setLoading(false);
      }
    };

    loadFilms();
  }, [location.pathname]);

  const filteredMovies = useMemo(() => {
    const query = search.trim().toLowerCase();
    const typeParam = new URLSearchParams(location.search).get("type");

    const results = movies.filter((movie) => {
      const matchesFilter =
        filterKey === "featured"
          ? Boolean(movie.featured)
          : filterKey === "trending"
            ? Boolean(movie.trending)
            : filterKey === "latest"
              ? Boolean(movie.latest)
              : filterKey === "top-rated"
                ? Number(movie.vote_average || 0) >= 7
                : true;

      const matchesSearch = !query || [movie.title, movie.category, movie.overview].some((value) => (value || "").toLowerCase().includes(query));
      const matchesCategory = !typeParam || (movie.category || "").trim() === typeParam.trim();
      const matchesRating = ratingFilter === "all" || Number(movie.vote_average || 0) >= Number(ratingFilter);
      const matchesYear = yearFilter === "all" || String(movie.release_date || "").slice(0, 4) === yearFilter;

      return matchesFilter && matchesSearch && matchesCategory && matchesRating && matchesYear;
    });

    const sorted = [...results].sort((a, b) => {
      if (sortBy === "oldest") {
        return Number(a.release_date?.slice(0, 4) || 0) - Number(b.release_date?.slice(0, 4) || 0);
      }

      if (sortBy === "highest-rated") {
        return Number(b.vote_average || 0) - Number(a.vote_average || 0);
      }

      if (sortBy === "a-z") {
        return (a.title || "").localeCompare(b.title || "");
      }

      if (sortBy === "z-a") {
        return (b.title || "").localeCompare(a.title || "");
      }

      return Number(b.createdAt?.seconds || b.release_date?.slice(0, 4) || 0) - Number(a.createdAt?.seconds || a.release_date?.slice(0, 4) || 0);
    });

    return sorted;
  }, [movies, search, filterKey, location.search, ratingFilter, yearFilter, sortBy]);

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
          {currentUser ? <Link to="/admin">Dashboard</Link> : <Link to="/admin/login">Admin Login</Link>}
          {currentUser ? <button className="secondary-button slim" type="button" onClick={onSignOut}>Sign Out</button> : null}
        </nav>
      </header>

      <div className="container">
        <section className="catalog-header">
          <div>
            <div className="hero-badge">{title.toUpperCase()}</div>
            <h1>{title}</h1>
          </div>
          <div className="search-row search-row-wide">
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search by title, category, or overview..."
            />
          </div>
        </section>

        <AdBanner placement="Header Banner" />

        <div className="catalog-tools">
          <div className="category-chips">
            {categoryOptions.map((option) => (
              <Link key={option} className="chip" to={`/categories?type=${encodeURIComponent(option)}`}>
                {option}
              </Link>
            ))}
          </div>

          <div className="filter-grid">
            <label>
              Rating
              <select value={ratingFilter} onChange={(event) => setRatingFilter(event.target.value)}>
                <option value="all">All Ratings</option>
                <option value="7">7.0+</option>
                <option value="8">8.0+</option>
                <option value="9">9.0+</option>
              </select>
            </label>

            <label>
              Year
              <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
                <option value="all">All Years</option>
                <option value="2026">2026</option>
                <option value="2025">2025</option>
                <option value="2024">2024</option>
                <option value="2023">2023</option>
              </select>
            </label>

            <label>
              Sort by
              <select value={sortBy} onChange={(event) => setSortBy(event.target.value)}>
                <option value="latest">Latest</option>
                <option value="oldest">Oldest</option>
                <option value="highest-rated">Highest Rated</option>
                <option value="a-z">A-Z</option>
                <option value="z-a">Z-A</option>
              </select>
            </label>
          </div>
        </div>

        {loading ? (
          <div className="status-banner">Loading movies...</div>
        ) : filteredMovies.length > 0 ? (
          <div className="movie-grid">
            {filteredMovies.map((movie) => (
              <MovieCard key={movie.id} movie={movie} />
            ))}
          </div>
        ) : (
          <div className="status-banner">No movies found for this section.</div>
        )}

        <AdBanner placement="Between Movie Rows" />
      </div>
    </div>
  );
}
