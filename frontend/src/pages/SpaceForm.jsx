import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { api } from "../api";

const EMPTY = {
  title: "", description: "", city: "", address: "",
  price_per_day: "", capacity: 1, amenities: "",
};

// Used for both "List your space" (/spaces/new) and "Edit" (/spaces/:id/edit)
export default function SpaceForm() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(isEdit);

  useEffect(() => {
    if (!isEdit) return;
    api(`/spaces/${id}/`).then((space) => {
      // only copy the fields the form knows about
      const values = {};
      for (const key of Object.keys(EMPTY)) values[key] = space[key];
      setForm(values);
    }).catch((err) => setError(err.message)).finally(() => setLoading(false));
  }, [id]);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const space = isEdit
        ? await api(`/spaces/${id}/`, { method: "PUT", body: form })
        : await api("/spaces/", { method: "POST", body: form });
      navigate(`/spaces/${space.id}`);
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="narrow">
      {loading && <p className="muted" role="status">Loading listing…</p>}
      {error && isEdit && !form.title && <p className="error" role="alert">{error}</p>}
      <h1>{isEdit ? "Edit your space" : "List your space"}</h1>
      {!loading && !(error && isEdit && !form.title) && <form className="form" onSubmit={handleSubmit}>
        <label>
          Name
          <input name="title" value={form.title} onChange={handleChange} required />
        </label>
        <div className="form-row">
          <label>
            City
            <input name="city" value={form.city} onChange={handleChange} required />
          </label>
          <label>
            Address
            <input name="address" value={form.address} onChange={handleChange} />
          </label>
        </div>
        <div className="form-row">
          <label>
            Price per day (¥)
            <input type="number" min="0" step="1" name="price_per_day" value={form.price_per_day} onChange={handleChange} required />
          </label>
          <label>
            Seats
            <input type="number" min="1" name="capacity" value={form.capacity} onChange={handleChange} required />
          </label>
        </div>
        <label>
          Amenities <span className="muted small">(separate with commas)</span>
          <input name="amenities" value={form.amenities} onChange={handleChange} placeholder="wifi, coffee, printer" />
        </label>
        <label>
          Description
          <textarea name="description" rows={4} value={form.description} onChange={handleChange} />
        </label>
        {error && <p className="error">{error}</p>}
        <button className="btn">{isEdit ? "Save changes" : "List space"}</button>
      </form>}
    </div>
  );
}
