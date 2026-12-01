import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";

function formatDates(lease) {
  return `${lease.start_date} to ${lease.end_date}`;
}

export default function Leases() {
  const [leases, setLeases] = useState({ as_tenant: [], as_owner: [] });
  const [error, setError] = useState("");

  const load = () => api("/leases/").then(setLeases).catch((err) => setError(err.message));
  useEffect(() => { load(); }, []);

  async function changeStatus(lease, status) {
    try {
      await api(`/leases/${lease.id}/`, { method: "PATCH", body: { status } });
      setError("");
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h1>Bookings</h1>
      {error && <p className="error">{error}</p>}

      <section className="section">
        <h2>Requests for your spaces</h2>
        {leases.as_owner.length === 0 ? (
          <p className="muted">No requests yet. They appear here when someone books one of your spaces.</p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Tenant</th><th>Dates</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {leases.as_owner.map((l) => (
                <tr key={l.id}>
                  <td><Link to={`/spaces/${l.space.id}`}>{l.space.title}</Link></td>
                  <td>
                    <Link to={`/users/${l.tenant.id}`}>{l.tenant.first_name || l.tenant.username}</Link>
                    {l.message && <div className="small muted">“{l.message}”</div>}
                  </td>
                  <td>{formatDates(l)}</td>
                  <td><span className={`status status-${l.status}`}>{l.status}</span></td>
                  <td>
                    {l.status === "pending" && (
                      <div className="actions">
                        <button className="btn btn-small" onClick={() => changeStatus(l, "approved")}>Approve</button>
                        <button className="btn btn-small btn-quiet" onClick={() => changeStatus(l, "rejected")}>Reject</button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="section">
        <h2>Your bookings</h2>
        {leases.as_tenant.length === 0 ? (
          <p className="muted">You haven't booked anything yet. <Link to="/spaces">Find a space</Link></p>
        ) : (
          <table className="table">
            <thead>
              <tr><th>Space</th><th>Dates</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {leases.as_tenant.map((l) => (
                <tr key={l.id}>
                  <td><Link to={`/spaces/${l.space.id}`}>{l.space.title}</Link> <span className="muted small">{l.space.city}</span></td>
                  <td>{formatDates(l)}</td>
                  <td><span className={`status status-${l.status}`}>{l.status}</span></td>
                  <td>
                    {(l.status === "pending" || l.status === "approved") && (
                      <button className="btn btn-small btn-quiet" onClick={() => changeStatus(l, "cancelled")}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  );
}
