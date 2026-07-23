import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { bulkUpdateMovies, deleteMovie, loadCustomMovies, saveMovie, validateMovieDocument } from "../services/movieService";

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
  "Family",
  "Documentary"
];

const PAGE_SIZE = 8;

const blankForm = {
  title: "",
  overview: "",
  release_date: "",
  vote_average: "",
  posterUrl: "",
  videoUrl: "",
  trailerUrl: "",
  streamingUrl: "",
  downloadUrl: "",
  downloadOptions: "",
  screenshots: "",
  fileSize: "",
  language: "English",
  sourceLabel: "",
  rightsStatus: "rights-cleared",
  category: "Hollywood",
  featured: false,
  trending: false,
  latest: false,
  published: true
};

export default function AdminDashboardPage({ currentUser, onSignOut }) {
  const [movies, setMovies] = useState([]);
  const [form, setForm] = useState(blankForm);
  const [editingId, setEditingId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState("");
  const [search, setSearch] = useState("");
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCategory, setBulkCategory] = useState("Hollywood");
  const [issues, setIssues] = useState({ duplicates: [], brokenPoster: [], brokenVideo: [] });
  const [importing, setImporting] = useState(false);
  const [page, setPage] = useState(1);
  const fileInputRef = useRef(null);

  const adminEmail = currentUser?.email || "";

  const loadMovies = async () => {
    setLoading(true);

    try {
      const customMovies = await loadCustomMovies();
      setMovies(customMovies);

      const validations = await Promise.all(customMovies.map(async (movie) => ({
        id: movie.id,
        ...(await validateMovieDocument(movie.id))
      })));

      const brokenPoster = validations.filter((item) => item.brokenPoster).map((item) => item.id);
      const brokenVideo = validations.filter((item) => item.brokenVideo).map((item) => item.id);
      const duplicateTitles = customMovies
        .map((movie) => (movie.title || "").trim())
        .filter(Boolean)
        .reduce((accumulator, title) => {
          accumulator[title] = (accumulator[title] || 0) + 1;
          return accumulator;
        }, {});

      setIssues({
        duplicates: Object.entries(duplicateTitles).filter(([, count]) => count > 1).map(([title]) => title),
        brokenPoster,
        brokenVideo
      });
    } catch (error) {
      setMovies([]);
      setIssues({ duplicates: [], brokenPoster: [], brokenVideo: [] });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovies();
  }, []);

  const filteredMovies = useMemo(() => {
    const query = search.trim().toLowerCase();

    const result = !query
      ? movies
      : movies.filter((movie) => `${movie.title || ""} ${movie.category || ""} ${movie.overview || ""}`.toLowerCase().includes(query));

    return [...result].sort((a, b) => Number(b.createdAt?.seconds || 0) - Number(a.createdAt?.seconds || 0));
  }, [movies, search]);

  const paginatedMovies = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filteredMovies.slice(start, start + PAGE_SIZE);
  }, [filteredMovies, page]);

  const pageCount = Math.max(1, Math.ceil(filteredMovies.length / PAGE_SIZE));

  const stats = useMemo(() => {
    const featured = movies.filter((movie) => movie.featured).length;
    const trending = movies.filter((movie) => movie.trending).length;
    const latest = movies.filter((movie) => movie.latest).length;
    const categories = new Set(movies.map((movie) => movie.category).filter(Boolean)).size;
    return { total: movies.length, featured, trending, latest, categories };
  }, [movies]);

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    setForm((current) => ({
      ...current,
      [name]: type === "checkbox" ? checked : value
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setFeedback("");

    try {
      if (!form.title.trim()) {
        setFeedback("Movie Title is required.");
        return;
      }

      const downloadOptions = (form.downloadOptions || "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => {
          const [quality, server, size, language, url] = line.split("|").map((part) => part.trim());
          return { quality: quality || "Default", server: server || "Server", size: size || "Unknown", language: language || "N/A", url: url || "" };
        })
        .filter((item) => item.url);

      const screenshots = (form.screenshots || "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean);

      await saveMovie(
        {
          ...form,
          title: form.title.trim(),
          overview: form.overview.trim(),
          release_date: form.release_date || "",
          vote_average: Number(form.vote_average || 0),
          posterUrl: form.posterUrl.trim(),
          videoUrl: form.videoUrl.trim(),
          trailerUrl: form.trailerUrl.trim(),
          streamingUrl: form.streamingUrl.trim(),
          downloadUrl: form.downloadUrl.trim(),
          downloadOptions: downloadOptions.length > 0 ? downloadOptions : (form.downloadUrl.trim() ? [{ quality: "Default", server: "Direct", size: form.fileSize || "Unknown", language: form.language || "N/A", url: form.downloadUrl.trim() }] : []),
          screenshots,
          fileSize: form.fileSize.trim(),
          language: form.language.trim() || "English",
          sourceLabel: form.sourceLabel.trim(),
          rightsStatus: form.rightsStatus || "rights-cleared",
          category: form.category || "General",
          featured: Boolean(form.featured),
          trending: Boolean(form.trending),
          latest: Boolean(form.latest),
          published: Boolean(form.published !== false),
          updatedBy: adminEmail
        },
        editingId || null
      );

      setFeedback(
        editingId
          ? "Movie updated successfully."
          : "Movie added successfully."
      );

      setForm(blankForm);
      setEditingId("");
      await loadMovies();
    } catch (error) {
      setFeedback(error.message || "Unable to save movie.");
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (movie) => {
    setEditingId(movie.id);
    setForm({
      title: movie.title || "",
      overview: movie.overview || "",
      release_date: movie.release_date || "",
      vote_average: String(movie.vote_average || ""),
      posterUrl: movie.posterUrl || "",
      videoUrl: movie.videoUrl || "",
      trailerUrl: movie.trailerUrl || "",
      streamingUrl: movie.streamingUrl || "",
      downloadUrl: movie.downloadUrl || "",
      downloadOptions: Array.isArray(movie.downloadOptions) ? movie.downloadOptions.map((item) => `${item.quality || "Default"}|${item.server || "Server"}|${item.size || "Unknown"}|${item.language || "N/A"}|${item.url || ""}`).join("\n") : "",
      screenshots: Array.isArray(movie.screenshots) ? movie.screenshots.join("\n") : "",
      fileSize: movie.fileSize || "",
      language: movie.language || "English",
      sourceLabel: movie.sourceLabel || "",
      rightsStatus: movie.rightsStatus || "rights-cleared",
      category: movie.category || "Hollywood",
      featured: Boolean(movie.featured),
      trending: Boolean(movie.trending),
      latest: Boolean(movie.latest),
      published: Boolean(movie.published !== false)
    });
    setFeedback("Editing selected movie.");
  };

  const removeMovie = async (movieId) => {
    const confirmed = window.confirm("Delete this movie from Firestore?");
    if (!confirmed) {
      return;
    }

    try {
      await deleteMovie(movieId);
      setFeedback("Movie deleted successfully.");
      if (editingId === movieId) {
        setEditingId("");
        setForm(blankForm);
      }
      setSelectedIds((current) => current.filter((id) => id !== movieId));
      await loadMovies();
    } catch (error) {
      setFeedback(error.message || "Unable to delete movie.");
    }
  };

  const toggleMovieSelection = (movieId) => {
    setSelectedIds((current) => current.includes(movieId)
      ? current.filter((id) => id !== movieId)
      : [...current, movieId]);
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) {
      setFeedback("Select one or more movies to delete.");
      return;
    }

    const confirmed = window.confirm(`Delete ${selectedIds.length} selected movie(s)?`);
    if (!confirmed) {
      return;
    }

    try {
      await Promise.all(selectedIds.map((movieId) => deleteMovie(movieId)));
      setSelectedIds([]);
      setFeedback("Selected movies deleted successfully.");
      await loadMovies();
    } catch (error) {
      setFeedback(error.message || "Unable to delete selected movies.");
    }
  };

  const handleBulkEdit = async () => {
    if (selectedIds.length === 0) {
      setFeedback("Select one or more movies to update.");
      return;
    }

    try {
      await bulkUpdateMovies(selectedIds, { category: bulkCategory });
      setFeedback("Selected movies updated successfully.");
      setSelectedIds([]);
      await loadMovies();
    } catch (error) {
      setFeedback(error.message || "Unable to update selected movies.");
    }
  };

  const handleExportCsv = () => {
    const rows = filteredMovies.map((movie) => ({
      title: movie.title || "",
      overview: movie.overview || "",
      release_date: movie.release_date || "",
      vote_average: movie.vote_average || 0,
      category: movie.category || "",
      posterUrl: movie.posterUrl || "",
      videoUrl: movie.videoUrl || "",
      downloadUrl: movie.downloadUrl || "",
      sourceLabel: movie.sourceLabel || "",
      rightsStatus: movie.rightsStatus || "rights-cleared",
      featured: Boolean(movie.featured),
      trending: Boolean(movie.trending),
      latest: Boolean(movie.latest)
    }));

    const header = Object.keys(rows[0] || {}).join(",");
    const csv = [header, ...rows.map((row) => Object.values(row).map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "multimovies-export.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (event) => {
    const file = event.target.files?.[0];
    if (!file) {
      return;
    }

    setImporting(true);
    setFeedback("Importing CSV...");

    try {
      const text = await file.text();
      const rows = text.trim().split(/\r?\n/).filter(Boolean);
      const [headers, ...values] = rows;
      const headerList = headers.split(",").map((value) => value.trim());

      for (const line of values) {
        const valuesList = line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map((value) => value.trim().replace(/^"|"$/g, ""));
        const payload = Object.fromEntries(headerList.map((header, index) => [header, valuesList[index] ?? ""]));

        await saveMovie({
          title: payload.title || "",
          overview: payload.overview || "",
          release_date: payload.release_date || "",
          vote_average: Number(payload.vote_average || 0),
          category: payload.category || "Hollywood",
          posterUrl: payload.posterUrl || "",
          videoUrl: payload.videoUrl || "",
          downloadUrl: payload.downloadUrl || "",
          sourceLabel: payload.sourceLabel || "CSV Import",
          rightsStatus: payload.rightsStatus || "rights-cleared",
          featured: String(payload.featured || "").toLowerCase() === "true",
          trending: String(payload.trending || "").toLowerCase() === "true",
          latest: String(payload.latest || "").toLowerCase() === "true"
        });
      }

      setFeedback("CSV import completed.");
      event.target.value = "";
      await loadMovies();
    } catch (error) {
      setFeedback(error.message || "Unable to import CSV.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="page-shell">
      <header className="navbar">
        <div className="logo">🎬 MultiMovies</div>
        <nav className="nav-links">
          <Link to="/">Home</Link>
          <Link to="/admin">Dashboard</Link>
          <button className="secondary-button slim" type="button" onClick={onSignOut}>Sign Out</button>
        </nav>
      </header>

      <div className="container">
        <div className="dashboard-stats">
          <div className="stat-card"><span>Total Movies</span><strong>{stats.total}</strong></div>
          <div className="stat-card"><span>Featured Movies</span><strong>{stats.featured}</strong></div>
          <div className="stat-card"><span>Trending Movies</span><strong>{stats.trending}</strong></div>
          <div className="stat-card"><span>Latest Movies</span><strong>{stats.latest}</strong></div>
          <div className="stat-card"><span>Category Count</span><strong>{stats.categories}</strong></div>
        </div>

        <div className="dashboard-grid">
          <div className="card">
            <div className="hero-badge">ADMIN DASHBOARD</div>
            <h2>{editingId ? "Edit Movie" : "Add New Movie"}</h2>

            <form className="admin-form" onSubmit={handleSubmit}>
              <label>
                Movie Title
                <input name="title" value={form.title} onChange={handleChange} placeholder="Enter movie title" required />
              </label>

              <label>
                Overview
                <textarea name="overview" value={form.overview} onChange={handleChange} placeholder="Enter overview" rows="4" />
              </label>

              <div className="split-fields">
                <label>
                  Release Date
                  <input name="release_date" value={form.release_date} onChange={handleChange} placeholder="YYYY-MM-DD" />
                </label>

                <label>
                  IMDb Rating
                  <input name="vote_average" type="number" min="0" max="10" step="0.1" value={form.vote_average} onChange={handleChange} placeholder="7.8" />
                </label>
              </div>

              <label>
                Category
                <select name="category" value={form.category} onChange={handleChange}>
                  {categoryOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>

              <label>
                Poster URL
                <input name="posterUrl" value={form.posterUrl} onChange={handleChange} placeholder="https://example.com/poster.jpg" />
              </label>

              <label>
                Main Video URL / Direct Stream
                <input name="videoUrl" value={form.videoUrl} onChange={handleChange} placeholder="https://example.com/video.mp4 or YouTube embed URL" />
              </label>

              <label>
                Trailer URL
                <input name="trailerUrl" value={form.trailerUrl} onChange={handleChange} placeholder="https://www.youtube.com/embed/..." />
              </label>

              <label>
                Streaming URL
                <input name="streamingUrl" value={form.streamingUrl} onChange={handleChange} placeholder="https://example.com/live-stream.mp4" />
              </label>

              <div className="split-fields">
                <label>
                  Approved Source Label
                  <input name="sourceLabel" value={form.sourceLabel} onChange={handleChange} placeholder="Mega.nz, MediaFire, YouTube, etc." />
                </label>

                <label>
                  Rights Status
                  <select name="rightsStatus" value={form.rightsStatus} onChange={handleChange}>
                    <option value="rights-cleared">Rights-cleared</option>
                    <option value="owner-submitted">Owner-submitted</option>
                    <option value="review-pending">Review pending</option>
                  </select>
                </label>
              </div>

              <label>
                Approved External Download URL
                <input name="downloadUrl" value={form.downloadUrl} onChange={handleChange} placeholder="https://example.com/approved-link" />
              </label>

              <label>
                Download Options (one per line)
                <textarea name="downloadOptions" value={form.downloadOptions} onChange={handleChange} rows="4" placeholder="480p|Server 1|350MB|English|https://example.com/file.mp4" />
              </label>

              <div className="split-fields">
                <label>
                  File Size
                  <input name="fileSize" value={form.fileSize} onChange={handleChange} placeholder="350MB" />
                </label>

                <label>
                  Language
                  <input name="language" value={form.language} onChange={handleChange} placeholder="English" />
                </label>
              </div>

              <label>
                Screenshots (one per line)
                <textarea name="screenshots" value={form.screenshots} onChange={handleChange} rows="3" placeholder="https://example.com/screen-1.jpg" />
              </label>

              <div className="toggle-grid">
                <label><input type="checkbox" name="featured" checked={form.featured} onChange={handleChange} /> Featured</label>
                <label><input type="checkbox" name="trending" checked={form.trending} onChange={handleChange} /> Trending</label>
                <label><input type="checkbox" name="latest" checked={form.latest} onChange={handleChange} /> Latest</label>
                <label><input type="checkbox" name="published" checked={form.published} onChange={handleChange} /> Publish</label>
              </div>

              <div className="hero-actions">
                <button className="primary-button" type="submit" disabled={submitting}>
                  {submitting ? "Saving..." : editingId ? "Save Changes" : "Add Movie"}
                </button>
                {editingId ? (
                  <button className="secondary-button" type="button" onClick={() => { setEditingId(""); setForm(blankForm); setFeedback("Edit cancelled."); }}>
                    Cancel
                  </button>
                ) : null}
              </div>
            </form>

            {feedback ? <div className="status-banner">{feedback}</div> : null}
          </div>

          <div className="card">
            <div className="hero-badge">FIRESTORE MOVIES</div>
            <h2>Manage Existing Movies</h2>

            <div className="search-row">
              <input type="text" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search movie by title or category..." />
            </div>

            <div className="hero-actions">
              <button className="primary-button slim" type="button" onClick={handleBulkDelete}>Bulk Delete</button>
              <button className="secondary-button slim" type="button" onClick={handleExportCsv}>Export CSV</button>
              <button className="secondary-button slim" type="button" onClick={() => fileInputRef.current?.click()} disabled={importing}>
                {importing ? "Importing..." : "Import CSV"}
              </button>
            </div>

            <input ref={fileInputRef} type="file" accept=".csv" hidden onChange={handleImportCsv} />

            <div className="split-fields">
              <label>
                Bulk category
                <select value={bulkCategory} onChange={(event) => setBulkCategory(event.target.value)}>
                  {categoryOptions.map((option) => (
                    <option key={option} value={option}>{option}</option>
                  ))}
                </select>
              </label>
              <div className="hero-actions align-end">
                <button className="secondary-button slim" type="button" onClick={handleBulkEdit}>Bulk Edit</button>
              </div>
            </div>

            <div className="status-banner">Broken poster: {issues.brokenPoster.length} • Broken video: {issues.brokenVideo.length} • Duplicates: {issues.duplicates.length}</div>
            {issues.duplicates.length > 0 ? (
              <div className="error-banner">Duplicate titles detected: {issues.duplicates.join(", ")}</div>
            ) : null}

            {loading ? (
              <div className="status-banner">Loading dashboard movies...</div>
            ) : filteredMovies.length === 0 ? (
              <div className="status-banner">No movies saved yet in Firestore.</div>
            ) : (
              <>
                <div className="movie-grid compact-grid">
                  {paginatedMovies.map((movie) => (
                    <div className="card" key={movie.id}>
                      <label className="selection-label">
                        <input type="checkbox" checked={selectedIds.includes(movie.id)} onChange={() => toggleMovieSelection(movie.id)} />
                        Select
                      </label>
                      <img src={movie.posterUrl || "https://via.placeholder.com/500x750?text=No+Image"} alt={movie.title} />
                      <div className="card-info">
                        <h3>{movie.title}</h3>
                        <p>⭐ {Number(movie.vote_average || 0).toFixed(1)}</p>
                        <p>📅 {movie.release_date || "N/A"}</p>
                        <p>🎭 {movie.category || "General"}</p>
                        <p>{movie.published === false ? "Draft" : "Published"}</p>
                        <div className="hero-actions">
                          <button className="primary-button slim" type="button" onClick={() => startEdit(movie)}>Edit Movie</button>
                          <button className="secondary-button slim" type="button" onClick={() => removeMovie(movie.id)}>Delete Movie</button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="page-controls">
                  <button className="secondary-button slim" type="button" disabled={page === 1} onClick={() => setPage((current) => Math.max(1, current - 1))}>Previous</button>
                  <span>Page {page} of {pageCount}</span>
                  <button className="secondary-button slim" type="button" disabled={page >= pageCount} onClick={() => setPage((current) => Math.min(pageCount, current + 1))}>Next</button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}