const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

const BASE_URL = "https://api.themoviedb.org/3";
const IMAGE_URL = "https://image.tmdb.org/t/p/w500";
const CACHE_TTL_MS = 1000 * 60 * 30;
const CACHE_KEY = "multimovies-tmdb-cache";

const GENRE_ID_MAP = {
  28: "Action",
  35: "Comedy",
  27: "Horror",
  10749: "Romance",
  53: "Thriller",
  80: "Crime",
  878: "Sci-Fi",
  16: "Animation",
  12: "Adventure",
  10751: "Family",
  18: "Drama"
};

function getLocalStorage() {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage;
}

function readCache() {
  const storage = getLocalStorage();
  if (!storage) {
    return null;
  }

  try {
    const raw = storage.getItem(CACHE_KEY);
    if (!raw) {
      return null;
    }

    const parsed = JSON.parse(raw);
    if (!parsed?.time || Date.now() - parsed.time > CACHE_TTL_MS) {
      storage.removeItem(CACHE_KEY);
      return null;
    }

    return parsed.data || null;
  } catch (error) {
    return null;
  }
}

function writeCache(data) {
  const storage = getLocalStorage();
  if (!storage) {
    return;
  }

  try {
    storage.setItem(
      CACHE_KEY,
      JSON.stringify({
        time: Date.now(),
        data
      })
    );
  } catch (error) {
    // Ignore cache write failures silently.
  }
}

async function fetchData(url) {
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("API Error");
  }

  return await response.json();
}

function formatTmdbMovie(movie, collectionKey) {
  const primaryGenre = (movie.genre_ids || [])
    .map((genreId) => GENRE_ID_MAP[genreId])
    .find(Boolean) || "Hollywood";

  return {
    id: String(movie.id),
    source: "tmdb",
    title: movie.title || movie.name || "Untitled",
    overview: movie.overview || "No overview available.",
    release_date: movie.release_date || movie.first_air_date || "",
    vote_average: Number(movie.vote_average || 0),
    posterUrl: getImage(movie.poster_path),
    videoUrl: "",
    downloadUrl: "",
    category: primaryGenre,
    featured: collectionKey === "popular",
    trending: collectionKey === "trending",
    latest: collectionKey === "upcoming" || collectionKey === "now_playing",
    createdAt: null,
    collectionKey
  };
}

export async function getTrendingMovies() {
  const data = await fetchData(
    `${BASE_URL}/trending/movie/week?api_key=${API_KEY}`
  );

  return data.results;
}

export async function loadTmdbMovieCollections() {
  if (!API_KEY) {
    return {
      popular: [],
      trending: [],
      top_rated: [],
      upcoming: [],
      now_playing: []
    };
  }

  const cached = readCache();
  if (cached) {
    return cached;
  }

  const collectionMap = {
    popular: `${BASE_URL}/movie/popular?api_key=${API_KEY}&page=1`,
    trending: `${BASE_URL}/trending/movie/week?api_key=${API_KEY}&page=1`,
    top_rated: `${BASE_URL}/movie/top_rated?api_key=${API_KEY}&page=1`,
    upcoming: `${BASE_URL}/movie/upcoming?api_key=${API_KEY}&page=1`,
    now_playing: `${BASE_URL}/movie/now_playing?api_key=${API_KEY}&page=1`
  };

  const responses = await Promise.allSettled(
    Object.entries(collectionMap).map(async ([collectionKey, url]) => {
      const data = await fetchData(url);
      return {
        collectionKey,
        results: (data.results || []).map((movie) => formatTmdbMovie(movie, collectionKey))
      };
    })
  );

  const data = {
    popular: [],
    trending: [],
    top_rated: [],
    upcoming: [],
    now_playing: []
  };

  responses.forEach((response) => {
    if (response.status === "fulfilled") {
      data[response.value.collectionKey] = response.value.results;
    }
  });

  writeCache(data);
  return data;
}

export async function getMovieDetails(id) {
  return await fetchData(
    `${BASE_URL}/movie/${id}?api_key=${API_KEY}`
  );
}

export async function getMovieVideos(id) {
  const data = await fetchData(
    `${BASE_URL}/movie/${id}/videos?api_key=${API_KEY}`
  );

  return data.results;
}

export async function getMovieSimilar(id) {
  const data = await fetchData(
    `${BASE_URL}/movie/${id}/similar?api_key=${API_KEY}`
  );

  return data;
}

export async function getMovieRecommendations(id) {
  const data = await fetchData(
    `${BASE_URL}/movie/${id}/recommendations?api_key=${API_KEY}`
  );

  return data;
}

export function getImage(path, width = "w500") {
  if (!path) {
    return "https://via.placeholder.com/500x750?text=No+Image";
  }

  return `https://image.tmdb.org/t/p/${width}${path}`;
}