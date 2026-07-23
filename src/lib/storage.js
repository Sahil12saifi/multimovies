const FAVORITES_KEY = "multimovies-favorites";
const WATCH_HISTORY_KEY = "multimovies-watch-history";
const CONTINUE_WATCH_KEY = "multimovies-continue-watching";
const THEME_KEY = "multimovies-theme";
const LANGUAGE_KEY = "multimovies-language";

export function getStoredJSON(key, fallback = []) {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) {
      return fallback;
    }

    return JSON.parse(raw);
  } catch (error) {
    return fallback;
  }
}

export function setStoredJSON(key, value) {
  window.localStorage.setItem(key, JSON.stringify(value));
  window.dispatchEvent(new CustomEvent("multimovies-storage", { detail: key }));
}

export function getFavorites() {
  return getStoredJSON(FAVORITES_KEY, []);
}

export function toggleFavorite(movieId) {
  const favorites = new Set(getFavorites());
  if (favorites.has(movieId)) {
    favorites.delete(movieId);
  } else {
    favorites.add(movieId);
  }

  setStoredJSON(FAVORITES_KEY, Array.from(favorites));
  return Array.from(favorites);
}

export function isFavorite(movieId) {
  return getFavorites().includes(movieId);
}

export function addToWatchHistory(movie) {
  const history = getStoredJSON(WATCH_HISTORY_KEY, []);
  const next = [movie, ...history.filter((item) => item.id !== movie.id)].slice(0, 12);
  setStoredJSON(WATCH_HISTORY_KEY, next);
}

export function getWatchHistory() {
  return getStoredJSON(WATCH_HISTORY_KEY, []);
}

export function saveContinueWatching(movieId, progress, duration, title) {
  const entries = getStoredJSON(CONTINUE_WATCH_KEY, []);
  const next = [
    { movieId, progress, duration, title, updatedAt: Date.now() },
    ...entries.filter((item) => item.movieId !== movieId)
  ].slice(0, 10);

  setStoredJSON(CONTINUE_WATCH_KEY, next);
}

export function getContinueWatching() {
  return getStoredJSON(CONTINUE_WATCH_KEY, []);
}

export function getThemePreference() {
  return window.localStorage.getItem(THEME_KEY) || "system";
}

export function setThemePreference(theme) {
  window.localStorage.setItem(THEME_KEY, theme);
}

export function getLanguagePreference() {
  return window.localStorage.getItem(LANGUAGE_KEY) || "en";
}

export function setLanguagePreference(language) {
  window.localStorage.setItem(LANGUAGE_KEY, language);
}
