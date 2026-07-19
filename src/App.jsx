import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { lazy, Suspense, useEffect, useState } from "react";
import { onAuthStateChanged, signOut } from "firebase/auth";
import { auth } from "./firebase";

const HomePage = lazy(() => import("./pages/HomePage.jsx"));
const MovieDetailsPage = lazy(() => import("./pages/MovieDetailsPage.jsx"));
const AdminLoginPage = lazy(() => import("./pages/AdminLoginPage.jsx"));
const AdminDashboardPage = lazy(() => import("./pages/AdminDashboardPage.jsx"));
const CatalogPage = lazy(() => import("./components/CatalogPage.jsx"));
const Footer = lazy(() => import("./components/Footer.jsx"));
const InfoPage = lazy(() => import("./components/InfoPage.jsx"));
const BackToTopButton = lazy(() => import("./components/BackToTopButton.jsx"));
const NotFoundPage = lazy(() => import("./pages/NotFoundPage.jsx"));

const routeMeta = {
  "/": {
    title: "MultiMovies | Premium Streaming Discovery",
    description: "Explore a premium movie discovery portal powered by React, Vite, and Firebase Firestore."
  },
  "/movies": {
    title: "Movies | MultiMovies",
    description: "Browse the full movie catalog with filters, live search, and premium streaming-style cards."
  },
  "/latest": {
    title: "Latest Movies | MultiMovies",
    description: "Find the newest movie additions and latest trending picks curated for your next watch."
  },
  "/trending": {
    title: "Trending Movies | MultiMovies",
    description: "Discover trending films and high-interest picks from the latest movie catalog."
  },
  "/top-rated": {
    title: "Top Rated Movies | MultiMovies",
    description: "Explore the top-rated titles and best-performing movie picks from the portal."
  },
  "/categories": {
    title: "Categories | MultiMovies",
    description: "Browse movie categories such as Bollywood, Hollywood, Action, Comedy, Horror, and more."
  },
  "/search": {
    title: "Search Results | MultiMovies",
    description: "Search the portal for movies by title, category, or overview."
  },
  "/about": {
    title: "About Us | MultiMovies",
    description: "Learn more about the MultiMovies streaming portal and its mission."
  },
  "/contact": {
    title: "Contact | MultiMovies",
    description: "Contact the MultiMovies team for support, updates, or partnership opportunities."
  },
  "/privacy-policy": {
    title: "Privacy Policy | MultiMovies",
    description: "Read the privacy policy for the MultiMovies movie discovery portal."
  },
  "/terms": {
    title: "Terms & Conditions | MultiMovies",
    description: "Read the terms and conditions for using the MultiMovies platform."
  },
  "/disclaimer": {
    title: "Disclaimer | MultiMovies",
    description: "Review the platform disclaimer and legal information before browsing."
  },
  "/dmca": {
    title: "DMCA Policy | MultiMovies",
    description: "Understand the DMCA policy and reporting process for the MultiMovies site."
  },
  "/admin/login": {
    title: "Admin Login | MultiMovies",
    description: "Secure Firebase authentication for authorized administrators."
  },
  "/admin": {
    title: "Admin Dashboard | MultiMovies",
    description: "Manage the movie catalog using the protected admin dashboard."
  }
};

function ProtectedAdminRoute({ user, children }) {
  if (!user) {
    return <Navigate to="/admin/login" replace />;
  }

  const isAdmin = (user.email || "").toLowerCase() === (import.meta.env.VITE_ADMIN_EMAIL || "").toLowerCase();

  if (!isAdmin) {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}

export default function App() {
  const [currentUser, setCurrentUser] = useState(null);
  const [authReady, setAuthReady] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setCurrentUser(user);
      setAuthReady(true);
    });

    return () => unsubscribe;
  }, []);

  useEffect(() => {
    const meta = routeMeta[location.pathname] || routeMeta["/"];
    document.title = meta.title;

    let descriptionTag = document.querySelector('meta[name="description"]');
    if (!descriptionTag) {
      descriptionTag = document.createElement("meta");
      descriptionTag.setAttribute("name", "description");
      document.head.appendChild(descriptionTag);
    }

    descriptionTag.setAttribute("content", meta.description);

    const existingScript = document.getElementById("multimovies-json-ld");
    if (existingScript) {
      existingScript.remove();
    }

    const schema = {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: "MultiMovies",
      url: `${window.location.origin}${location.pathname}`
    };

    const schemaScript = document.createElement("script");
    schemaScript.id = "multimovies-json-ld";
    schemaScript.type = "application/ld+json";
    schemaScript.textContent = JSON.stringify(schema);
    document.head.appendChild(schemaScript);
  }, [location.pathname]);

  const handleSignOut = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return <div className="app-loading">Loading movie portal...</div>;
  }

  return (
    <>
      <Suspense fallback={<div className="app-loading">Loading movie portal...</div>}>
        <Routes>
          <Route path="/" element={<HomePage currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/movies" element={<CatalogPage title="Movies" filterKey="all" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/latest" element={<CatalogPage title="Latest" filterKey="latest" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/trending" element={<CatalogPage title="Trending" filterKey="trending" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/top-rated" element={<CatalogPage title="Top Rated" filterKey="top-rated" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/categories" element={<CatalogPage title="Categories" filterKey="all" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/search" element={<CatalogPage title="Search Results" filterKey="all" currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/movie/:id" element={<MovieDetailsPage currentUser={currentUser} onSignOut={handleSignOut} />} />
          <Route path="/about" element={<InfoPage title="About Us" intro="Welcome to MultiMovies, your premium destination for Netflix-style streaming discovery." bodyLines={["We focus on modern browsing, responsive design, and a clean Firestore-first content workflow.", "This project keeps authentication secure while allowing public users to explore movie pages and admins to manage the catalog."]} />} />
          <Route path="/contact" element={<InfoPage title="Contact Us" intro="Reach out to the team for support, content updates, or partnership requests." bodyLines={["Email: support@multimovies.example", "Response time: within 24 hours."]} />} />
          <Route path="/privacy-policy" element={<InfoPage title="Privacy Policy" intro="We respect privacy and protect account and browsing information." bodyLines={["Only necessary authentication details are used for admin access.", "Movie content is stored in Firebase Firestore and available publicly on the front end."]} />} />
          <Route path="/terms" element={<InfoPage title="Terms & Conditions" intro="By browsing this platform, you agree to use the content responsibly." bodyLines={["All content rights belong to their respective owners.", "The admin panel is restricted to authenticated administrators only."]} />} />
          <Route path="/dmca" element={<InfoPage title="DMCA Policy" intro="If you believe a copyright issue exists, please contact our enforcement team." bodyLines={["Provide proof of ownership and the affected content URL.", "We review and address takedown requests promptly."]} />} />
          <Route path="/disclaimer" element={<InfoPage title="Disclaimer" intro="This site is a movie discovery portal and informational showcase." bodyLines={["Some movie metadata and media links may be updated by the admin dashboard at any time.", "Users are responsible for complying with their local laws and the rights of the original content creators."]} />} />
          <Route path="/404" element={<NotFoundPage />} />
          <Route path="/admin/login" element={<AdminLoginPage currentUser={currentUser} />} />
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute user={currentUser}>
                <AdminDashboardPage currentUser={currentUser} onSignOut={handleSignOut} />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
        <Footer />
        <BackToTopButton />
      </Suspense>
    </>
  );
}
