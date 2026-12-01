import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import SpaceRow from "../components/SpaceRow";
import { Stars } from "../components/Stars";

export default function Home() {
  const { user } = useAuth();
  const [friends, setFriends] = useState([]);
  const [recs, setRecs] = useState({ spaces: [], people: [] });
  const [error, setError] = useState("");

  useEffect(() => {
    // load both at the same time
    Promise.all([api("/friends/"), api("/recommendations/")])
      .then(([friendsData, recsData]) => {
        setFriends(friendsData);
        setRecs(recsData);
      })
      .catch((err) => setError(err.message));
  }, []);

  const hereToday = friends.filter((f) => f.current);

  return (
    <>
      <h1>Hi {user.first_name || user.username}</h1>
      {error && <p className="error">{error}</p>}

      <section className="section">
        <h2>Sharing a space with you today</h2>
        {hereToday.length === 0 ? (
          <p className="muted">
            Nobody yet. When you book a space, everyone working there on the same days
            appears here. <Link to="/spaces">Browse spaces</Link>
          </p>
        ) : (
          <ul className="people-list">
            {hereToday.map((f) => (
              <li key={f.user.id}>
                <Link to={`/users/${f.user.id}`} className="person">
                  <span className="avatar avatar-here">{(f.user.first_name || f.user.username)[0].toUpperCase()}</span>
                  <span>
                    <strong>{f.user.first_name || f.user.username}</strong>
                    <span className="muted small"> at {f.space.title}</span>
                    <br />
                    <span className="small">{f.user.profile.skills || "No skills listed"}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      {recs.people.length > 0 && (
        <section className="section">
          <h2>People worth working with</h2>
          <p className="muted small">From your network, ranked by rating and shared skills.</p>
          <ul className="people-list">
            {recs.people.map((p) => (
              <li key={p.user.id}>
                <Link to={`/users/${p.user.id}`} className="person">
                  <span className="avatar">{(p.user.first_name || p.user.username)[0].toUpperCase()}</span>
                  <span>
                    <strong>{p.user.first_name || p.user.username}</strong>{" "}
                    <Stars value={p.reputation.average} count={p.reputation.count} />
                    <br />
                    <span className="small">
                      {p.shared_skills.length > 0
                        ? `You both know ${p.shared_skills.join(", ")}`
                        : "No shared skills yet"}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section">
        <h2>Recommended spaces{user.profile.city && ` in ${user.profile.city}`}</h2>
        {recs.spaces.length === 0 ? (
          <p className="muted">No spaces listed yet. <Link to="/spaces/new">List the first one</Link></p>
        ) : (
          <div className="space-list">
            {recs.spaces.map((s) => <SpaceRow key={s.id} space={s} />)}
          </div>
        )}
      </section>
    </>
  );
}
