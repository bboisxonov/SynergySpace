import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Stars } from "../components/Stars";

export default function People() {
  const [friends, setFriends] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api("/friends/").then(setFriends).catch((err) => setError(err.message));
  }, []);

  if (error) return <p className="error">{error}</p>;
  if (!friends) return <p className="muted">Loading…</p>;

  return (
    <>
      <h1>People</h1>
      <p className="muted">
        Everyone who has worked in the same space as you on the same days.
      </p>

      {friends.length === 0 ? (
        <p className="muted">
          Your network is empty for now. <Link to="/spaces">Book a space</Link> to start meeting people.
        </p>
      ) : (
        <ul className="people-list people-grid">
          {friends.map((f) => (
            <li key={f.user.id}>
              <Link to={`/users/${f.user.id}`} className="person">
                <span className={`avatar ${f.current ? "avatar-here" : ""}`}>
                  {(f.user.first_name || f.user.username)[0].toUpperCase()}
                </span>
                <span>
                  <strong>{f.user.first_name || f.user.username}</strong>
                  <br />
                  <span className="small muted">
                    {f.current ? `Working at ${f.space.title} today` : `Met at ${f.space.title}`}
                  </span>
                  <br />
                  <Stars value={f.reputation.average} count={f.reputation.count} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
