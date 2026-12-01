import { Link, Navigate, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { useAuth } from "./AuthContext";
import Home from "./pages/Home";
import Leases from "./pages/Leases";
import Login from "./pages/Login";
import People from "./pages/People";
import Profile from "./pages/Profile";
import Register from "./pages/Register";
import SpaceDetail from "./pages/SpaceDetail";
import SpaceForm from "./pages/SpaceForm";
import Spaces from "./pages/Spaces";
import UserPage from "./pages/UserPage";

// Sends logged-out visitors to the login page.
function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

function NavBar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  async function handleLogout() {
    await logout();
    navigate("/login");
  }

  return (
    <header className="topbar">
      <Link to="/" className="logo">SynergySpace</Link>
      {user && (
        <nav className="nav">
          <NavLink to="/" end>Today</NavLink>
          <NavLink to="/spaces">Spaces</NavLink>
          <NavLink to="/leases">Bookings</NavLink>
          <NavLink to="/people">People</NavLink>
          <NavLink to="/profile">{user.first_name || user.username}</NavLink>
          <button className="link-button" onClick={handleLogout}>Log out</button>
        </nav>
      )}
    </header>
  );
}

export default function App() {
  return (
    <>
      <NavBar />
      <main className="page">
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/" element={<RequireAuth><Home /></RequireAuth>} />
          <Route path="/spaces" element={<RequireAuth><Spaces /></RequireAuth>} />
          <Route path="/spaces/new" element={<RequireAuth><SpaceForm /></RequireAuth>} />
          <Route path="/spaces/:id" element={<RequireAuth><SpaceDetail /></RequireAuth>} />
          <Route path="/spaces/:id/edit" element={<RequireAuth><SpaceForm /></RequireAuth>} />
          <Route path="/leases" element={<RequireAuth><Leases /></RequireAuth>} />
          <Route path="/people" element={<RequireAuth><People /></RequireAuth>} />
          <Route path="/users/:id" element={<RequireAuth><UserPage /></RequireAuth>} />
          <Route path="/profile" element={<RequireAuth><Profile /></RequireAuth>} />
          <Route path="*" element={<p>Page not found. <Link to="/">Go to Today</Link></p>} />
        </Routes>
      </main>
    </>
  );
}
