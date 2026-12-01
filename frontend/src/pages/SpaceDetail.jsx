import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import SeatMap from "../components/SeatMap";
import { RatingForm, Stars } from "../components/Stars";

function LeaseRequestForm({ spaceId }) {
  const [form, setForm] = useState({ start_date: "", end_date: "", message: "" });
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      await api(`/spaces/${spaceId}/lease/`, { method: "POST", body: form });
      setSent(true);
    } catch (err) {
      setError(err.message);
    }
  }

  if (sent) {
    return (
      <p className="notice">
        Request sent. The owner will approve or reject it, check <Link to="/leases">Bookings</Link>.
      </p>
    );
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <div className="form-row">
        <label>
          From
          <input type="date" name="start_date" value={form.start_date} onChange={handleChange} required />
        </label>
        <label>
          To
          <input type="date" name="end_date" value={form.end_date} onChange={handleChange} required />
        </label>
      </div>
      <label>
        Message to the owner
        <textarea name="message" rows={2} value={form.message} onChange={handleChange} />
      </label>
      {error && <p className="error">{error}</p>}
      <button className="btn">Request to book</button>
    </form>
  );
}

export default function SpaceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [space, setSpace] = useState(null);
  const [error, setError] = useState("");

  const loadSpace = () => api(`/spaces/${id}/`).then(setSpace).catch((err) => setError(err.message));
  useEffect(() => { loadSpace(); }, [id]);

  async function handleDelete() {
    if (!window.confirm("Delete this space? Its bookings and ratings are deleted too.")) return;
    await api(`/spaces/${id}/`, { method: "DELETE" });
    navigate("/spaces");
  }

  async function rateSpace(rating) {
    await api(`/spaces/${id}/rate/`, { method: "POST", body: rating });
    loadSpace(); // refresh the average and the review list
  }

  if (error) return <p className="error">{error}</p>;
  if (!space) return <p className="muted">Loading…</p>;

  return (
    <>
      <div className="page-head">
        <div>
          <h1>{space.title}</h1>
          <p className="muted">
            {space.city}{space.address && `, ${space.address}`}. Listed by{" "}
            <Link to={`/users/${space.owner.id}`}>{space.owner.first_name || space.owner.username}</Link>
          </p>
        </div>
        {space.is_owner && (
          <div className="actions">
            <Link to={`/spaces/${id}/edit`} className="btn btn-quiet">Edit</Link>
            <button className="btn btn-danger" onClick={handleDelete}>Delete</button>
          </div>
        )}
      </div>

      <section className="seat-panel">
        <h2>Who's here today</h2>
        <SeatMap capacity={space.capacity} people={space.current_tenants} large />
      </section>

      <div className="two-col">
        <section>
          <p className="price big">¥{Number(space.price_per_day).toFixed(0)}<span className="small muted"> per day</span></p>
          <Stars value={space.avg_rating} count={space.rating_count} />
          {space.description && <p>{space.description}</p>}
          {space.amenities && (
            <ul className="tags">
              {space.amenities.split(",").map((a) => <li key={a}>{a.trim()}</li>)}
            </ul>
          )}
        </section>

        <section>
          {space.is_owner ? (
            <p className="muted">This is your space. Booking requests show up under <Link to="/leases">Bookings</Link>.</p>
          ) : (
            <>
              <h2>Book a seat</h2>
              <LeaseRequestForm spaceId={id} />
            </>
          )}
        </section>
      </div>

      <section className="section">
        <h2>Reviews</h2>
        {space.can_rate && (
          <div className="rate-box">
            <p className="small">You've worked here. How was it?</p>
            <RatingForm onSubmit={rateSpace} />
          </div>
        )}
        {space.ratings.length === 0 ? (
          <p className="muted">No reviews yet. Tenants can review a space once their booking starts.</p>
        ) : (
          <ul className="reviews">
            {space.ratings.map((r) => (
              <li key={r.id}>
                <Stars value={r.score} />{" "}
                <Link to={`/users/${r.tenant.id}`}>{r.tenant.first_name || r.tenant.username}</Link>
                {r.comment && <p>{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
