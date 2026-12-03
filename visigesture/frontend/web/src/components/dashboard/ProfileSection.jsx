export function ProfileSection({ user, onLogout }) {
  const createdDisplay = user?.createdAt
    ? new Date(user.createdAt).toLocaleString()
    : 'Unavailable';

  return (
    <section className="card" style={{ maxWidth: 680 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div>
          <span className="badge badge-teal">Authenticated via Backend JWT</span>
          <h2 className="card-title" style={{ marginTop: 10, marginBottom: 4 }}>
            Account Profile
          </h2>
        </div>
        <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
          Sign Out
        </button>
      </div>

      <dl style={{ display: 'grid', gridTemplateColumns: '150px 1fr', gap: '10px 16px', margin: '18px 0' }}>
        <dt className="muted">User ID</dt>
        <dd style={{ margin: 0 }}>{user?.id ?? '—'}</dd>

        <dt className="muted">Full Name</dt>
        <dd style={{ margin: 0 }}>{user?.name || '—'}</dd>

        <dt className="muted">Email</dt>
        <dd style={{ margin: 0 }}>{user?.email || '—'}</dd>

        <dt className="muted">Mobile Number</dt>
        <dd style={{ margin: 0 }}>{user?.mobile || '—'}</dd>

        <dt className="muted">Created At</dt>
        <dd style={{ margin: 0 }}>{createdDisplay}</dd>
      </dl>

      <div className="notice-box" role="note">
        <strong>Read-Only Profile &amp; Storage Note:</strong> Account fields come directly from{' '}
        <code>GET /auth/me</code> and are read-only because no profile-update API endpoint is
        implemented yet. The local H2 database is in-memory, so accounts reset whenever the
        backend server stops.
      </div>
    </section>
  );
}
