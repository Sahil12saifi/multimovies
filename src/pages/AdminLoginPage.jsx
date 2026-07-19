import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { auth } from "../firebase";

export default function AdminLoginPage({ currentUser }) {
  const navigate = useNavigate();

  const [email, setEmail] = useState(import.meta.env.VITE_ADMIN_EMAIL || "");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  if (currentUser) {
    const isAdmin =
      (currentUser.email || "").toLowerCase() ===
      (import.meta.env.VITE_ADMIN_EMAIL || "").toLowerCase();

    if (isAdmin) {
      return <Navigate to="/admin" replace />;
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setErrorMessage("");

    try {
      console.log("Admin Email:", import.meta.env.VITE_ADMIN_EMAIL);
      console.log("Login Email:", email);

      const credential = await signInWithEmailAndPassword(
        auth,
        email.trim(),
        password
      );

      const adminEmail = (import.meta.env.VITE_ADMIN_EMAIL || "")
        .trim()
        .toLowerCase();

      const userEmail = (credential.user.email || "")
        .trim()
        .toLowerCase();

      if (userEmail !== adminEmail) {
        await signOut(auth);
        setErrorMessage("This account is not authorized.");
        return;
      }

      navigate("/admin");
    } catch (error) {
      console.error(error);

      switch (error.code) {
        case "auth/invalid-credential":
          setErrorMessage("Wrong email or password.");
          break;
        case "auth/user-not-found":
          setErrorMessage("User not found.");
          break;
        case "auth/wrong-password":
          setErrorMessage("Wrong password.");
          break;
        case "auth/invalid-email":
          setErrorMessage("Invalid email.");
          break;
        default:
          setErrorMessage(error.message);
      }
    }

    setLoading(false);
  };

  return (
    <div className="admin-page-shell">
      <div className="admin-auth-card">
        <div className="login-brand">🎬 Admin Portal</div>

        <h1>Secure Admin Login</h1>

        <p className="muted-text">
          Sign in to manage movie uploads.
        </p>

        <form onSubmit={handleSubmit} className="admin-form">

          <label>
            Admin Email
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </label>

          <label>
            Password
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>

          {errorMessage && (
            <div className="error-banner">
              {errorMessage}
            </div>
          )}

          <button
            type="submit"
            className="primary-button"
            disabled={loading}
          >
            {loading ? "Signing In..." : "Login to Dashboard"}
          </button>
        </form>

        <div className="admin-login-links">
          <Link to="/">Back to public site</Link>
        </div>
      </div>
    </div>
  );
}