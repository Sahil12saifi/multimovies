import {
  getTrendingMovies,
  getImage,
  getMovieDetails
} from "./api";

export async function loadMovies(movieBox, search = "") {
  try {
    let movies = [];

    if (search.trim() === "") {
      movies = await getTrendingMovies();
    } else {
      const API_KEY = import.meta.env.VITE_TMDB_API_KEY;

      const response = await fetch(
        `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(search)}`
      );

      const data = await response.json();
      movies = data.results;
    }

    if (!movies.length) {
      movieBox.innerHTML = "<h2>No movies found.</h2>";
      return;
    }

    movieBox.innerHTML = movies
      .map(
        (movie) => `
        <div class="card" data-id="${movie.id}">
          <img src="${getImage(movie.poster_path)}" alt="${movie.title}">
          <div class="card-info">
            <h3>${movie.title}</h3>
            <p>⭐ ${movie.vote_average.toFixed(1)}</p>
            <p>📅 ${movie.release_date || "N/A"}</p>
          </div>
        </div>
      `
      )
      .join("");

    document.querySelectorAll(".card").forEach((card) => {
      card.addEventListener("click", async () => {
        const movie = await getMovieDetails(card.dataset.id);

        document.getElementById("modalBody").innerHTML = `
          <img src="${getImage(movie.poster_path)}" style="width:220px;border-radius:10px;">
          <h2>${movie.title}</h2>
          <p><b>⭐ Rating:</b> ${movie.vote_average}</p>
          <p><b>📅 Release:</b> ${movie.release_date}</p>
          <p>${movie.overview}</p>
        `;

        document.getElementById("movieModal").style.display = "flex";
      });
    });

  } catch (error) {
    movieBox.innerHTML =
      "<h2>Movies load nahi ho paayin.</h2>";
  }
}