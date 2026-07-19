import { Link } from "react-router-dom";

const categories = [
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

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-grid">
        <div>
          <div className="footer-brand">🎬 MultiMovies</div>
          <p className="footer-copy">Stream a premium, curated movie experience built on Firebase Firestore.</p>
        </div>

        <div>
          <h4>About</h4>
          <ul>
            <li><Link to="/about">About Us</Link></li>
            <li><Link to="/contact">Contact</Link></li>
            <li><Link to="/privacy-policy">Privacy Policy</Link></li>
          </ul>
        </div>

        <div>
          <h4>Quick Links</h4>
          <ul>
            <li><Link to="/movies">Movies</Link></li>
            <li><Link to="/latest">Latest</Link></li>
            <li><Link to="/trending">Trending</Link></li>
            <li><Link to="/top-rated">Top Rated</Link></li>
          </ul>
        </div>

        <div>
          <h4>Categories</h4>
          <ul>
            {categories.slice(0, 6).map((category) => (
              <li key={category}><Link to={`/categories?type=${encodeURIComponent(category)}`}>{category}</Link></li>
            ))}
          </ul>
        </div>

        <div>
          <h4>Legal</h4>
          <ul>
            <li><Link to="/terms">Terms</Link></li>
            <li><Link to="/dmca">DMCA</Link></li>
            <li><Link to="/disclaimer">Disclaimer</Link></li>
          </ul>
        </div>
      </div>

      <div className="footer-bottom">© 2026 MultiMovies. All rights reserved.</div>
    </footer>
  );
}
