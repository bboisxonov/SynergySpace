import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { api } from "../api";
import LeaseStatus from "../components/LeaseStatus";
import SeatMap from "../components/SeatMap";
import { RatingForm, Stars } from "../components/Stars";
import {
  getDisplayAmenities,
  getSpaceGallery,
  getWorkspaceType,
  isDemoSpace,
} from "../data/spacePresentation";

const AMENITY_MARKS = {
  wifi: "⌁",
  coffee: "☕",
  "meeting room": "▤",
  "phone booth": "▣",
  printer: "▧",
  parking: "P",
  lounge: "◒",
  lockers: "▥",
  daylight: "☼",
  workshop: "⚒",
  "event space": "☆",
  whiteboards: "▤",
  "private office": "▰",
  reception: "◉",
  "quiet zone": "◌",
  "standing desks": "↟",
  "shared table": "▱",
};

function getLocalToday() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

function LeaseRequestForm({ space, availableSeats }) {
  const [form, setForm] = useState({ start_date: "", end_date: "", message: "" });
  const [error, setError] = useState("");
  const [request, setRequest] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const today = getLocalToday();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    setError("");
    setRequest(null);
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const created = await api(`/spaces/${space.id}/lease/`, { method: "POST", body: form });
      setRequest(created);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (request) {
    return (
      <div className="booking-feedback" role="status">
        <div className="booking-feedback-mark">✓</div>
        <div>
          <strong>Request submitted</strong>
          <p>Your request is <LeaseStatus status={request.status} />. It is not confirmed until the owner approves it.</p>
          <p className="small muted">{request.start_date} to {request.end_date}</p>
          <Link to="/leases">View booking status →</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="booking-request">
      <div className="booking-price-summary">
        <span><strong>¥{Number(space.price_per_day).toFixed(0)}</strong> <span className="muted">/ seat / day</span></span>
        <span className={`availability-pill ${availableSeats === 0 ? "availability-full" : ""}`}>
          {availableSeats > 0 ? `${availableSeats} free today` : "Full today"}
        </span>
      </div>
      <p className="small muted booking-rule">Choose the requested dates. The owner reviews availability and approves the booking.</p>
      {error && <p className="error booking-error" role="alert">{error}</p>}
      <form className="form" onSubmit={handleSubmit}>
        <div className="form-row">
          <label>From<input type="date" name="start_date" value={form.start_date} min={today} onChange={handleChange} required /></label>
          <label>To<input type="date" name="end_date" value={form.end_date} min={form.start_date || today} onChange={handleChange} required /></label>
        </div>
        <label>Message to the owner<textarea name="message" rows={3} value={form.message} onChange={handleChange} placeholder="Share a little about your visit or team." /></label>
        <button className="btn booking-submit" disabled={submitting}>{submitting ? "Sending request…" : "Request to book"}</button>
      </form>
    </div>
  );
}

function AmenityCard({ name }) {
  const icon = AMENITY_MARKS[name.toLowerCase()] || "✦";
  return <li className="amenity-card"><span aria-hidden="true">{icon}</span><strong>{name}</strong></li>;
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
    loadSpace();
  }

  if (error) return <p className="error">{error}</p>;
  if (!space) return <p className="muted">Loading…</p>;

  const availableSeats = Math.max(0, Number(space.capacity) - (space.current_tenants?.length ?? Number(space.seats_taken || 0)));
  const workspaceType = getWorkspaceType(space);
  const amenities = getDisplayAmenities(space);
  const gallery = getSpaceGallery(space);
  const district = space.address?.split("—").pop()?.trim();

  return (
    <div className="space-detail-page">
      <div className="detail-title-row">
        <div>
          <div className="detail-kicker">{space.city}{district ? ` · ${district}` : ""}</div>
          <h1>{space.title}</h1>
          <div className="detail-title-meta">
            {workspaceType && <span className="workspace-type">{workspaceType}</span>}
            <Stars value={space.avg_rating} count={space.rating_count} />
          </div>
          {isDemoSpace(space) && <p className="demo-notice">Fictional demo listing · This concept and address do not represent an operating venue.</p>}
        </div>
        {space.is_owner && <div className="actions"><Link to={`/spaces/${id}/edit`} className="btn btn-quiet">Edit listing</Link><button className="btn btn-danger" onClick={handleDelete}>Delete</button></div>}
      </div>

      <section className={`detail-gallery ${gallery.length > 1 ? "detail-gallery-multi" : ""}`} aria-label="Illustrative workspace photo gallery">
        {gallery.map((image, index) => <figure className={`gallery-photo gallery-photo-${index + 1}`} key={image}>
          <img src={image} alt={`Illustrative ${workspaceType || "coworking"} workspace view ${index + 1} for ${space.title}`} fetchPriority={index === 0 ? "high" : "auto"} loading={index === 0 ? "eager" : "lazy"} />
        </figure>)}
        {isDemoSpace(space) && <span className="photo-disclaimer">Illustrative photography · not a verified venue photo</span>}
      </section>

      <div className="detail-content-grid">
        <div className="detail-main-column">
          <section className="detail-owner-row">
            <div><span className="eyebrow">Hosted by</span><h2><Link to={`/users/${space.owner.id}`}>{space.owner.first_name || space.owner.username}</Link></h2><p className="muted small">{space.city}{district ? ` · ${district}` : ""}</p></div>
            <Link className="owner-avatar" to={`/users/${space.owner.id}`} aria-label={`View ${space.owner.first_name || space.owner.username}'s profile`}>{(space.owner.first_name || space.owner.username)[0].toUpperCase()}</Link>
          </section>

          <section className="detail-section">
            <div className="detail-section-heading"><span className="section-index">01</span><div><h2>About this workspace</h2><p className="muted small">{space.address || space.city}</p></div></div>
            <p className="detail-description">{space.description || "No description provided."}</p>
          </section>

          <section className="detail-section">
            <div className="detail-section-heading"><span className="section-index">02</span><div><h2>What this space offers</h2><p className="muted small">Amenities listed by the host</p></div></div>
            {amenities.length ? <ul className="amenity-grid">{amenities.map((amenity) => <AmenityCard name={amenity} key={amenity} />)}</ul> : <p className="muted">No amenities listed.</p>}
          </section>

          <section className="detail-section capacity-section">
            <div className="detail-section-heading"><span className="section-index">03</span><div><h2>Capacity and today</h2><p className="muted small">Availability is based on approved bookings active today.</p></div></div>
            <div className="capacity-summary"><div><strong>{space.capacity}</strong><span>Total seats</span></div><div><strong>{availableSeats}</strong><span>Free today</span></div></div>
            <SeatMap capacity={space.capacity} people={space.current_tenants} large />
          </section>

          <section className="detail-section reviews-section">
            <div className="detail-section-heading"><span className="section-index">04</span><div><h2>Ratings and reviews</h2><Stars value={space.avg_rating} count={space.rating_count} /></div></div>
            {space.can_rate && <div className="rate-box"><p className="small">You have worked here. How was it?</p><RatingForm onSubmit={rateSpace} /></div>}
            {space.ratings.length === 0 ? <p className="muted">No ratings yet.</p> : <ul className="reviews">{space.ratings.map((rating) => <li key={rating.id}><Stars value={rating.score} /><span className="muted small"> by </span><Link to={`/users/${rating.tenant.id}`}>{rating.tenant.first_name || rating.tenant.username}</Link>{rating.comment && <p>{rating.comment}</p>}</li>)}</ul>}
          </section>
        </div>

        <aside className="detail-booking-aside">
          <div className="detail-booking-card">
            <div className="booking-card-price"><strong>¥{Number(space.price_per_day).toFixed(0)}</strong><span>/ day</span></div>
            <p className="small muted">{space.capacity} total seats · {availableSeats} available today</p>
            {space.is_owner ? <p className="notice">This is your listing. Booking requests appear in <Link to="/leases">Bookings</Link>.</p> : <><h2>Request a booking</h2><LeaseRequestForm space={space} availableSeats={availableSeats} /></>}
          </div>
        </aside>
      </div>
    </div>
  );
}
