import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import SpaceRow from "../components/SpaceRow";
import { Stars } from "../components/Stars";
import { CITY_DISCOVERY } from "../data/spacePresentation";

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [friends, setFriends] = useState([]);
  const [recs, setRecs] = useState({ spaces: [], people: [] });
  const [cityCounts, setCityCounts] = useState({});
  const [error, setError] = useState("");
  const [query, setQuery] = useState(user.profile?.city || "");

  useEffect(() => {
    Promise.all([api("/friends/"), api("/recommendations/")])
      .then(([friendsData, recsData]) => { setFriends(friendsData); setRecs(recsData); })
      .catch((err) => setError(err.message));
  }, []);

  useEffect(() => {
    Promise.all(CITY_DISCOVERY.map(async ({ name }) => {
      const spaces = await api(`/spaces/?city=${encodeURIComponent(name)}&demo=1`);
      return [name, spaces.filter((space) => Number(space.capacity) > Number(space.seats_taken || 0)).length];
    }))
      .then((entries) => setCityCounts(Object.fromEntries(entries)))
      .catch((err) => setError(err.message));
  }, []);

  function search(e) {
    e.preventDefault();
    const params = new URLSearchParams();
    if (query.trim()) params.set("q", query.trim());
    navigate(`/spaces${params.size ? `?${params}` : ""}`);
  }

  const hereToday = friends.filter((f) => f.current);
  return <>
    <section className="home-hero">
      <div className="home-hero-content">
        <span className="eyebrow">A better way to work together</span>
        <h1>Find your place to do great work.</h1>
        <p>Discover thoughtful workspaces and meet the people who make every workday more inspiring.</p>
        <form className="home-search" onSubmit={search}>
          <input aria-label="Search workspaces" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="City, neighborhood or workspace" />
          <button className="btn">Explore spaces</button>
        </form>
        <div className="hero-actions"><Link to="/spaces" className="btn btn-quiet">Browse all spaces</Link><Link to="/spaces/new" className="small" style={{color:"white"}}>List your space →</Link></div>
      </div>
    </section>
    {error && <p className="error">{error}</p>}

    <section className="section">
      <div className="home-section-head"><div><span className="eyebrow">Picked for you</span><h2>Spaces to settle into{user.profile?.city ? ` in ${user.profile.city}` : ""}</h2><p className="muted">A few good places to make today count.</p></div><Link to="/spaces">See all spaces →</Link></div>
      {recs.spaces.length ? <div className="space-list">{recs.spaces.map((s) => <SpaceRow key={s.id} space={s} />)}</div> : <div className="empty-card"><p className="muted">No recommended spaces yet. <Link to="/spaces">Explore the marketplace</Link> or <Link to="/spaces/new">list the first one</Link>.</p></div>}
    </section>

    <section className="section city-discovery">
      <div className="home-section-head"><div><span className="eyebrow">Explore the region</span><h2>Work well, wherever you are</h2><p className="muted">Discover fictional demo spaces across three cities.</p></div></div>
      <div className="city-grid">{CITY_DISCOVERY.map((city) => <article className="city-card" key={city.name} style={{ "--city-image": `url("${city.image}")`, "--city-position": city.imagePosition }}>
        <div className="city-card-content"><span className="city-demo-count">{cityCounts[city.name] ?? "—"} available demo spaces</span><h3>{city.name}</h3><Link className="city-explore" to={`/spaces?city=${encodeURIComponent(city.name)}`}>Explore spaces <span aria-hidden="true">↗</span></Link></div>
      </article>)}</div>
    </section>

    <section className="section section-panel">
      <div className="home-section-head"><div><span className="eyebrow">Your community</span><h2>Good people make good work</h2><p className="muted">People you’ve crossed paths with, and collaborators worth meeting.</p></div><Link to="/people">Discover people →</Link></div>
      {hereToday.length > 0 && <><h3 className="community-subhead">Working alongside you today</h3><ul className="people-list people-grid">{hereToday.map((f) => <li key={f.user.id}><Link to={`/users/${f.user.id}`} className="person community-person"><span className="avatar avatar-here">{(f.user.first_name || f.user.username)[0].toUpperCase()}</span><span className="community-person-content"><strong>{f.user.first_name || f.user.username}</strong><span className="community-location">At {f.space.title}</span><span className="community-skills">{(f.user.profile.skills || "No skills listed").split(",").slice(0, 3).map((skill) => <span className="profile-chip" key={skill}>{skill.trim()}</span>)}</span></span><span className="community-arrow">↗</span></Link></li>)}</ul></>}
      {recs.people.length > 0 && <><h3 className="community-subhead">Recommended collaborators</h3><ul className="people-list people-grid">{recs.people.map((p) => <li key={p.user.id}><Link to={`/users/${p.user.id}`} className="person community-person"><span className="avatar">{(p.user.first_name || p.user.username)[0].toUpperCase()}</span><span className="community-person-content"><strong>{p.user.first_name || p.user.username}</strong><span className="community-rating"><Stars value={p.reputation.average} count={p.reputation.count}/></span><span className="community-skills">{p.shared_skills.length ? p.shared_skills.slice(0, 3).map((skill) => <span className="profile-chip" key={skill}>{skill}</span>) : <span className="small muted">New connection</span>}</span></span><span className="community-arrow">↗</span></Link></li>)}</ul></>}
      {hereToday.length === 0 && recs.people.length === 0 && <p className="muted">Your network is just getting started. Book a space and meet people working nearby.</p>}
    </section>
  </>;
}
