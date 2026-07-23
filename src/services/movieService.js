import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  updateDoc,
  where
} from "firebase/firestore";
import { db } from "../firebase";

const MOVIE_COLLECTION = "movies";
const RATING_COLLECTION = "ratings";
const COMMENT_COLLECTION = "comments";
const CONTACT_COLLECTION = "contacts";
const NEWSLETTER_COLLECTION = "newsletter";

function slugify(value = "") {
  return value
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normalizeMovieRecord(document) {
  const data = document.data() || {};

  return {
    id: document.id,
    source: "custom",
    title: data.title || "Untitled",
    overview: data.overview || "No overview available.",
    release_date: data.release_date || "",
    vote_average: Number(data.vote_average || 0),
    posterUrl: data.posterUrl || "",
    videoUrl: data.videoUrl || "",
    downloadUrl: data.downloadUrl || "",
    sourceLabel: data.sourceLabel || "",
    rightsStatus: data.rightsStatus || "rights-cleared",
    category: data.category || "Hollywood",
    featured: Boolean(data.featured),
    trending: Boolean(data.trending),
    latest: Boolean(data.latest),
    published: Boolean(data.published !== false),
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
    ...data
  };
}

export async function loadCustomMovies() {
  const snapshot = await getDocs(collection(db, MOVIE_COLLECTION));

  return snapshot.docs.map((document) => normalizeMovieRecord(document));
}

export async function saveMovie(movieData, editingId = null) {
  const payload = {
    ...movieData,
    title: String(movieData.title || "").trim(),
    overview: String(movieData.overview || "").trim(),
    slug: slugify(movieData.title || ""),
    release_date: movieData.release_date || "",
    vote_average: Number(movieData.vote_average || 0),
    posterUrl: movieData.posterUrl || "",
    videoUrl: movieData.videoUrl || "",
    downloadUrl: movieData.downloadUrl || "",
    sourceLabel: movieData.sourceLabel || "",
    rightsStatus: movieData.rightsStatus || "rights-cleared",
    published: Boolean(movieData.published !== false),
    updatedAt: serverTimestamp()
  };

  if (editingId) {
    await updateDoc(doc(db, MOVIE_COLLECTION, editingId), payload);
    return editingId;
  }

  const created = await addDoc(collection(db, MOVIE_COLLECTION), {
    ...payload,
    createdAt: serverTimestamp()
  });

  return created.id;
}

export async function deleteMovie(movieId) {
  await deleteDoc(doc(db, MOVIE_COLLECTION, movieId));
}

export async function saveMovieRating(movieId, userId, rating) {
  const existing = await getDocs(
    query(collection(db, RATING_COLLECTION), where("movieId", "==", movieId), where("userId", "==", userId))
  );

  if (!existing.empty) {
    const ratingDoc = existing.docs[0];
    await updateDoc(doc(db, RATING_COLLECTION, ratingDoc.id), {
      rating: Number(rating),
      updatedAt: serverTimestamp()
    });
    return;
  }

  await addDoc(collection(db, RATING_COLLECTION), {
    movieId,
    userId,
    rating: Number(rating),
    createdAt: serverTimestamp()
  });
}

export async function loadMovieRatings(movieId) {
  const snapshot = await getDocs(
    query(collection(db, RATING_COLLECTION), where("movieId", "==", movieId))
  );

  return snapshot.docs.map((document) => ({ id: document.id, ...document.data() }));
}

export async function saveMovieComment(movieId, userId, userEmail, text) {
  await addDoc(collection(db, COMMENT_COLLECTION), {
    movieId,
    userId,
    userEmail,
    text: text.trim(),
    createdAt: serverTimestamp()
  });
}

export async function loadMovieComments(movieId) {
  const snapshot = await getDocs(
    query(collection(db, COMMENT_COLLECTION), where("movieId", "==", movieId))
  );

  return snapshot.docs.map((document) => ({ id: document.id, ...document.data() }));
}

export async function deleteMovieComment(commentId) {
  await deleteDoc(doc(db, COMMENT_COLLECTION, commentId));
}

export async function saveContactMessage(data) {
  await addDoc(collection(db, CONTACT_COLLECTION), {
    ...data,
    createdAt: serverTimestamp()
  });
}

export async function saveNewsletterSignup(data) {
  await addDoc(collection(db, NEWSLETTER_COLLECTION), {
    ...data,
    createdAt: serverTimestamp()
  });
}

export async function detectDuplicateMovie(title) {
  const snapshot = await getDocs(collection(db, MOVIE_COLLECTION));
  return snapshot.docs.some((document) => (document.data().title || "").toLowerCase() === title.toLowerCase());
}

export async function getMovieForSlug(slug) {
  const snapshot = await getDocs(collection(db, MOVIE_COLLECTION));
  const match = snapshot.docs.find((document) => (document.data().slug || "") === slug);
  return match ? { id: match.id, ...match.data() } : null;
}

export async function validateMovieDocument(movieId) {
  const document = await getDoc(doc(db, MOVIE_COLLECTION, movieId));
  if (!document.exists()) {
    return { brokenPoster: true, brokenVideo: true };
  }

  const data = document.data();
  return {
    brokenPoster: !data.posterUrl,
    brokenVideo: !data.videoUrl
  };
}

export async function bulkUpdateMovies(movieIds, updates) {
  const operations = movieIds.map((movieId) => updateDoc(doc(db, MOVIE_COLLECTION, movieId), {
    ...updates,
    updatedAt: serverTimestamp()
  }));

  await Promise.all(operations);
}
