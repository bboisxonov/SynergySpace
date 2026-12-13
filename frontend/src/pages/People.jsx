import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import { Stars } from "../components/Stars";

export default function People() {
  const [friends, setFriends] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [recommendationError, setRecommendationError] = useState("");
  const [error, setError] = useState("");
  const [filters, setFilters] = useState({ q: "", skill: "", interest: "", city: "", workspace: "" });
  useEffect(() => {
    api("/friends/").then(setFriends).catch((err) => setError(err.message));
    api("/recommendations/").then((data) => setRecommendations(data.people || [])).catch((err) => setRecommendationError(err.message));
  }, []);
  const visible = useMemo(() => (friends || []).filter(({ user, space }) => {
    const name = `${user.first_name} ${user.last_name} ${user.username}`.toLowerCase();
    const includes = (field, value) => (field || "").toLowerCase().includes(value.toLowerCase());
    return includes(name, filters.q) && includes(user.profile.skills, filters.skill) && includes(user.profile.interests, filters.interest) && includes(user.profile.city, filters.city) && includes(space.title, filters.workspace);
  }), [friends, filters]);
  if (error) return <p className="error">{error}</p>;
  if (!friends) return <p className="muted">Loading…</p>;
  return <>
    <h1>People</h1><p className="muted">Meet tenants connected through overlapping approved bookings.</p>
    <div className="filters" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(160px,1fr))", gap: ".7rem", margin: "1rem 0" }}>
      {[["q", "Search people"], ["skill", "Skill"], ["interest", "Interest"], ["city", "City"], ["workspace", "Shared workspace"]].map(([key, label]) => <input key={key} aria-label={label} placeholder={label} value={filters[key]} onChange={(e) => setFilters({ ...filters, [key]: e.target.value })} />)}
    </div>
    {!visible.length ? <p className="muted">{friends.length ? "No people match these filters." : <>Your network is empty. <Link to="/spaces">Book a space</Link> to start meeting people.</>}</p> : <ul className="people-list people-grid">{visible.map((f) => <li key={f.user.id}><Link to={`/users/${f.user.id}`} className="person"><span className={`avatar ${f.current ? "avatar-here" : ""}`}>{(f.user.first_name || f.user.username)[0].toUpperCase()}</span><span><strong>{f.user.first_name || f.user.username} {f.user.last_name}</strong><br/><span className="small muted">{f.user.profile.city || "City not listed"} · {f.current ? "Currently sharing" : "Shared"} {f.space.title} · {f.start_date}–{f.end_date}</span><br/><span className="small">{f.user.profile.skills || "No skills listed"}</span><br/><span className="small muted">{f.user.profile.interests || "No interests listed"}</span><br/><Stars value={f.reputation.average} count={f.reputation.count}/></span></Link></li>)}</ul>}
    <section className="section" aria-labelledby="recommended-people-heading">
      <div className="home-section-head"><div><span className="eyebrow">A good fit</span><h2 id="recommended-people-heading">Recommended people</h2><p className="muted">New people with shared skills or interests come first; your network fills the list when there are no profile matches.</p></div></div>
      {recommendationError ? <p className="error">Could not load recommendations: {recommendationError}</p> : recommendations === null ? <p className="muted">Loading recommendations…</p> : !recommendations.length ? <p className="muted">No recommendations yet. Add skills and interests to your profile to find people with shared interests.</p> : <ul className="people-list people-grid">{recommendations.map((rec) => <li key={rec.user.id}><Link to={`/users/${rec.user.id}`} className="person"><span className="avatar">{(rec.user.first_name || rec.user.username)[0].toUpperCase()}</span><span><strong>{rec.user.first_name || rec.user.username} {rec.user.last_name}</strong><br/>{rec.reasons.map((reason) => <span className="small muted" key={reason} style={{ display: "block", marginTop: ".3rem" }}>{reason}</span>)}<br/><Stars value={rec.reputation.average} count={rec.reputation.count}/></span></Link></li>)}</ul>}
    </section>
  </>;
}
