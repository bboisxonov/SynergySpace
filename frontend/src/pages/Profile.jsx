import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";

// Edit your own profile
export default function Profile() {
  const { user, refreshUser } = useAuth();
  const [form, setForm] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    setForm({
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      ...user.profile, // bio, city, skills, interests
    });
  }, [user]);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setMessage("");
  };

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api("/auth/me/", { method: "PUT", body: form });
      await refreshUser();
      setError("");
      setMessage("Profile saved");
    } catch (err) {
      setError(err.message);
    }
  }

  if (!form) return null;

  return (
    <div className="narrow">
      <div className="page-head">
        <h1>Your profile</h1>
        <Link to={`/users/${user.id}`}>See public profile</Link>
      </div>
      <form className="form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>
            First name
            <input name="first_name" value={form.first_name} onChange={handleChange} />
          </label>
          <label>
            Last name
            <input name="last_name" value={form.last_name} onChange={handleChange} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Email
            <input type="email" name="email" value={form.email} onChange={handleChange} />
          </label>
          <label>
            City
            <input name="city" value={form.city} onChange={handleChange} placeholder="Hangzhou" />
          </label>
        </div>
        <label>
          Skills <span className="muted small">(separate with commas, used to suggest collaborators)</span>
          <input name="skills" value={form.skills} onChange={handleChange} placeholder="react, python, design" />
        </label>
        <label>
          Projects you're interested in
          <input name="interests" value={form.interests} onChange={handleChange} />
        </label>
        <label>
          About you
          <textarea name="bio" rows={4} value={form.bio} onChange={handleChange} />
        </label>
        {error && <p className="error">{error}</p>}
        {message && <p className="notice">{message}</p>}
        <button className="btn">Save profile</button>
      </form>
    </div>
  );
}
