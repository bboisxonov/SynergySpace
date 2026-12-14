import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../api";
import SpaceRow from "../components/SpaceRow";
import { WORKSPACE_TYPES } from "../data/spacePresentation";

export default function Spaces() {
  const [searchParams] = useSearchParams();
  const [spaces, setSpaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({ q: searchParams.get("q") || "", city: searchParams.get("city") || "", workspace_type: "", sort: "newest", mine: false });
  const [error, setError] = useState("");

  // reload the list every time a filter changes
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const params = new URLSearchParams({ sort: filters.sort });
    if (filters.q) params.set("q", filters.q);
    if (filters.city) params.set("city", filters.city);
    if (filters.workspace_type) params.set("workspace_type", filters.workspace_type);
    if (filters.mine) params.set("mine", "1");

    api(`/spaces/?${params}`)
      .then((data) => { if (active) setSpaces(data); })
      .catch((err) => { if (active) setError(err.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters]);

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters({ ...filters, [name]: type === "checkbox" ? checked : value });
  };

  return (
    <>
      <div className="page-head">
          <div><span className="eyebrow">Find your next workday</span><h1>Spaces</h1><p className="muted">Explore coworking spaces across Hangzhou, Shanghai and Beijing.</p></div>
        <Link to="/spaces/new" className="btn">List your space</Link>
      </div>

      <div className="with-sidebar">
        <aside className="filters">
          <label>
            Search
            <input name="q" value={filters.q} onChange={update} placeholder="Name or description…" />
          </label>
          <label>
            City
            <select name="city" value={filters.city} onChange={update}>
              <option value="">All cities</option>
              <option value="Hangzhou">Hangzhou</option>
              <option value="Shanghai">Shanghai</option>
              <option value="Beijing">Beijing</option>
            </select>
          </label>
          <label>
            Workspace type
            <select name="workspace_type" value={filters.workspace_type} onChange={update}>
              <option value="">All workspace types</option>
              {WORKSPACE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
          <label>
            Sort by
            <select name="sort" value={filters.sort} onChange={update}>
              <option value="newest">Newest</option>
              <option value="rating">Best rated</option>
              <option value="price_low">Price, low to high</option>
              <option value="price_high">Price, high to low</option>
            </select>
          </label>
          <label className="checkbox">
            <input type="checkbox" name="mine" checked={filters.mine} onChange={update} />
            Only my spaces
          </label>
          <button type="button" className="filter-clear" onClick={() => setFilters({ q: "", city: "", workspace_type: "", sort: "newest", mine: false })}>Clear filters</button>
        </aside>

        <div>
          {error && <p className="error">{error}</p>}
          {loading ? <p className="muted" role="status">Loading spaces…</p> : error ? null : spaces.length === 0 ? (
            <p className="muted">No spaces match. Try another city or clear the search.</p>
          ) : (
            <>
              <div className="results-summary">{spaces.length} {spaces.length === 1 ? "space" : "spaces"} found</div>
              <div className="space-list">
                {spaces.map((s) => <SpaceRow key={s.id} space={s} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}
