import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext";

export default function Login() {
  const { user, login } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  if (user) return <Navigate to="/" replace />;

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await login(username, password);
      navigate("/");
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="auth-page">
      <h1>Find a desk. Meet the people next to it.</h1>
      <p className="muted">
        Rent a coworking seat by the day. Everyone sharing the space with you
        shows up in your network automatically.
      </p>
      {location.state?.registrationSuccess && (
        <p className="notice" role="status">Account created successfully. Please log in.</p>
      )}
      <form className="form" onSubmit={handleSubmit}>
        <label>
          Email or username
          <input value={username} onChange={(e) => setUsername(e.target.value)} autoFocus required />
        </label>
        <label>
          Password
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn">Log in</button>
      </form>
      <p className="small">New here? <Link to="/register">Create an account</Link></p>
    </div>
  );
}
