import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import SpaceRow from "../components/SpaceRow";
import { RatingForm, Stars } from "../components/Stars";

// Public profile of another user
export default function UserPage() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [person, setPerson] = useState(null);
  const [error, setError] = useState("");

  const load = () => api(`/users/${id}/`).then(setPerson).catch((err) => setError(err.message));
  useEffect(() => { load(); }, [id]);

  async function ratePerson(rating) {
    await api(`/users/${id}/rate/`, { method: "POST", body: rating });
    load();
  }

  if (error) return <p className="error">{error}</p>;
  if (!person) return <p className="muted">Loading…</p>;

  const name = person.first_name || person.username;
  const isMe = me.id === person.id;

  return (
    <>
      <div className="profile-head">
        <span className="avatar avatar-big">{name[0].toUpperCase()}</span>
        <div>
          <h1>{name}</h1>
          <p className="muted">
            @{person.username}{person.profile.city && `, ${person.profile.city}`}
            {person.is_friend && <span className="badge">In your network</span>}
          </p>
          <Stars value={person.reputation.average} count={person.reputation.count} />
        </div>
      </div>

      {isMe && <p className="notice">This is how others see you. <Link to="/profile">Edit your profile</Link></p>}

      {person.profile.bio && <p className="bio">{person.profile.bio}</p>}
      {person.profile.skills && (
        <ul className="tags">
          {person.profile.skills.split(",").map((s) => <li key={s}>{s.trim()}</li>)}
        </ul>
      )}

      {person.spaces.length > 0 && (
        <section className="section">
          <h2>Spaces {name} lists</h2>
          <div className="space-list">
            {person.spaces.map((s) => <SpaceRow key={s.id} space={s} />)}
          </div>
        </section>
      )}

      <section className="section">
        <h2>What people say</h2>
        {person.can_rate && (
          <div className="rate-box">
            <p className="small">You've worked with {name}. Rate them:</p>
            <RatingForm onSubmit={ratePerson} />
          </div>
        )}
        {person.ratings.length === 0 ? (
          <p className="muted">No ratings yet.</p>
        ) : (
          <ul className="reviews">
            {person.ratings.map((r) => (
              <li key={r.id}>
                <Stars value={r.score} />{" "}
                <Link to={`/users/${r.rater.id}`}>{r.rater.first_name || r.rater.username}</Link>
                {r.comment && <p>{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
