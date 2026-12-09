import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api";
import LeaseStatus from "../components/LeaseStatus";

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

  const allLeases = [...leases.as_owner, ...leases.as_tenant];
  const pendingCount = allLeases.filter((lease) => lease.status === "pending").length;
  const approvedCount = allLeases.filter((lease) => lease.status === "approved").length;

  return (
    <>
      <div className="page-head booking-heading"><div><span className="eyebrow">Your workspace plans</span><h1>Bookings</h1><p className="muted">Keep track of requests and the spaces you’ve booked.</p></div><Link to="/spaces" className="btn">Find a space</Link></div>
      {error && <p className="error">{error}</p>}

      <section className="booking-stats" aria-label="Booking summary">
        <article className="booking-stat"><span className="booking-stat-icon">▤</span><span className="small muted">Total bookings</span><strong>{allLeases.length}</strong><span className="small muted">Across your spaces and stays</span></article>
        <article className="booking-stat"><span className="booking-stat-icon booking-icon-pending">◷</span><span className="small muted">Pending requests</span><strong>{pendingCount}</strong><span className="small muted">Awaiting a decision</span></article>
        <article className="booking-stat"><span className="booking-stat-icon booking-icon-approved">✓</span><span className="small muted">Approved bookings</span><strong>{approvedCount}</strong><span className="small muted">Confirmed stays</span></article>
      </section>

      <section className="section">
        <h2>Requests for your spaces</h2>
        {leases.as_owner.length === 0 ? (
          <p className="muted">No requests yet. They appear here when someone books one of your spaces.</p>
        ) : (
          <div className="table-wrap"><table className="table">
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
                  <td><LeaseStatus status={l.status} /></td>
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
          </table></div>
        )}
      </section>

      <section className="section">
        <h2>Your bookings</h2>
        {leases.as_tenant.length === 0 ? (
          <p className="muted">You haven't booked anything yet. <Link to="/spaces">Find a space</Link></p>
        ) : (
          <div className="table-wrap"><table className="table">
            <thead>
              <tr><th>Space</th><th>Dates</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {leases.as_tenant.map((l) => (
                <tr key={l.id}>
                  <td><Link to={`/spaces/${l.space.id}`}>{l.space.title}</Link> <span className="muted small">{l.space.city}</span></td>
                  <td>{formatDates(l)}</td>
                  <td><LeaseStatus status={l.status} /></td>
                  <td>
                    {(l.status === "pending" || l.status === "approved") && (
                      <button className="btn btn-small btn-quiet" onClick={() => changeStatus(l, "cancelled")}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </>
  );
}
