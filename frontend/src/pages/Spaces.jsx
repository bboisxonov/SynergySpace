import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import SpaceRow from "../components/SpaceRow";

export default function Spaces() {
  const [spaces, setSpaces] = useState([]);
  const [filters, setFilters] = useState({ q: "", city: "", sort: "newest", mine: false });
  const [error, setError] = useState("");

  // reload the list every time a filter changes
  useEffect(() => {
    const params = new URLSearchParams({ sort: filters.sort });
    if (filters.q) params.set("q", filters.q);
    if (filters.city) params.set("city", filters.city);
    if (filters.mine) params.set("mine", "1");

    api(`/spaces/?${params}`)
      .then(setSpaces)
      .catch((err) => setError(err.message));
  }, [filters]);

  const update = (e) => {
    const { name, value, type, checked } = e.target;
    setFilters({ ...filters, [name]: type === "checkbox" ? checked : value });
  };

  return (
    <>
      <div className="page-head">
        <h1>Spaces</h1>
        <Link to="/spaces/new" className="btn">List your space</Link>
      </div>

      <div className="with-sidebar">
        <aside className="filters">
          <label>
            Search
            <input name="q" value={filters.q} onChange={update} placeholder="Quiet, river view…" />
          </label>
          <label>
            City
            <input name="city" value={filters.city} onChange={update} placeholder="Hangzhou" />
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
        </aside>

        <div>
          {error && <p className="error">{error}</p>}
          {spaces.length === 0 ? (
            <p className="muted">No spaces match. Try another city or clear the search.</p>
          ) : (
            <div className="space-list">
              {spaces.map((s) => <SpaceRow key={s.id} space={s} />)}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
