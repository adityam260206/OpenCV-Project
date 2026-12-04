import { SUPPORTED_SIGNS } from '../../utils/signCatalog';

export function OverviewSection({
  user,
  onNavigateSection,
  recentDetections,
  demoXp,
  practicedPoses,
  quizBestScore,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
          <div>
            <span className="badge badge-teal">Session Active</span>
            <h2 style={{ margin: '8px 0 4px' }}>Welcome, {user?.name || 'Learner'}</h2>
            <p className="muted" style={{ margin: 0 }}>
              Practice static ASL hand shapes, test browser landmark rules, and review the sign catalog.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onNavigateSection('live')}
            >
              Live Translation
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigateSection('tutoring')}
            >
              Tutoring Hub
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => onNavigateSection('reference')}
            >
              Sign Reference
            </button>
          </div>
        </div>
      </section>

      <div className="grid-3">
        <article className="card">
          <span className="badge badge-teal">Synced Progress</span>
          <h3 className="card-title" style={{ marginTop: 10 }}>
            {demoXp} Demo XP
          </h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Saved to your account ({practicedPoses.length} signs verified in practice).
          </p>
        </article>

        <article className="card">
          <span className="badge badge-indigo">Built-in Recognizers</span>
          <h3 className="card-title" style={{ marginTop: 10 }}>
            {SUPPORTED_SIGNS.length} Supported Signs
          </h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Static rules, J/Z motion tracking and two-hand HELP. Add E, M, N, T or words in the Model Lab.
          </p>
        </article>

        <article className="card">
          <span className="badge">Quiz Snapshot</span>
          <h3 className="card-title" style={{ marginTop: 10 }}>
            {quizBestScore !== null ? `${quizBestScore}/5 Best Score` : 'Not Taken Yet'}
          </h3>
          <p className="muted" style={{ margin: 0, fontSize: '0.88rem' }}>
            Demo quiz progress resets when you reload or sign out.
          </p>
        </article>
      </div>

      <section className="card" aria-labelledby="recent-detections-title">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <h3 id="recent-detections-title" className="card-title" style={{ margin: 0 }}>
            Recent Session Detections
          </h3>
          <span className="badge">Latest from your account</span>
        </div>

        {recentDetections.length === 0 ? (
          <p className="muted" style={{ marginTop: 12, marginBottom: 0 }}>
            No signs queued yet. Open <strong>Live Translation</strong> and enable your camera to
            start recognizing signs.
          </p>
        ) : (
          <ul style={{ margin: '12px 0 0', paddingLeft: 18 }}>
            {recentDetections.slice(0, 8).map((entry) => (
              <li key={entry.id} style={{ marginBottom: 6 }}>
                <strong>{entry.sign}</strong>{' '}
                <span className="muted">
                  (heuristic {entry.heuristicScore.toFixed(2)} — {entry.timestamp})
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="notice-box" role="note">
        <strong>Honest Reporting:</strong> VisiGesture intentionally omits fabricated accuracy
        percentages, latency benchmarks, and active user counters. All camera detections are
        experimental single-frame approximations.
      </div>
    </div>
  );
}
