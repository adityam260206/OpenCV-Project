const SAMPLE_BADGES = [
  {
    id: 'badge-first-pose',
    title: 'First Verified Pose',
    criteria: 'Verify 1 supported static pose in Practice mode.',
    check: ({ practicedPoses }) => practicedPoses.length >= 1,
  },
  {
    id: 'badge-five-poses',
    title: 'Five-Pose Explorer',
    criteria: 'Verify 5 distinct static poses in Practice mode.',
    check: ({ practicedPoses }) => practicedPoses.length >= 5,
  },
  {
    id: 'badge-queue-starter',
    title: 'Queue Communicator',
    criteria: 'Collect 3 detections in Live Translation.',
    check: ({ detectionCount }) => detectionCount >= 3,
  },
  {
    id: 'badge-quiz-ace',
    title: 'Quiz Explorer',
    criteria: 'Complete the Tutoring Hub quiz with 4/5 or higher.',
    check: ({ quizBestScore }) => quizBestScore !== null && quizBestScore >= 4,
  },
];

export function ProgressSection({
  demoXp,
  practicedPoses,
  recentDetections,
  detectionCount = recentDetections.length,
  quizBestScore,
  syncState = 'synced',
  onClearHistory,
}) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <span className={`badge ${syncState === 'synced' ? 'badge-teal' : 'badge-amber'}`}>
          {syncState === 'synced' ? 'Synced to your account' : syncState === 'loading' ? 'Loading…' : 'Offline — changes may not be saved'}
        </span>
        <h2 className="card-title" style={{ marginTop: 10 }}>
          Achievements &amp; Demo Progress
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          XP, verified poses, best quiz score and detection history are stored on the backend
          and follow your account across sessions and devices (including the mobile companion).
        </p>

        <div className="grid-3" style={{ marginTop: 16 }}>
          <div className="notice-box">
            <strong style={{ fontSize: '1.35rem', color: 'var(--accent-teal)' }}>{demoXp}</strong>
            <div className="muted" style={{ fontSize: '0.86rem' }}>Demo XP earned</div>
          </div>
          <div className="notice-box">
            <strong style={{ fontSize: '1.35rem', color: 'var(--accent-indigo)' }}>
              {detectionCount}
            </strong>
            <div className="muted" style={{ fontSize: '0.86rem' }}>Total detections</div>
          </div>
          <div className="notice-box">
            <strong style={{ fontSize: '1.35rem', color: 'var(--accent-amber)' }}>
              {practicedPoses.length}
            </strong>
            <div className="muted" style={{ fontSize: '0.86rem' }}>Verified practice poses</div>
          </div>
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <h3 className="card-title" style={{ margin: 0 }}>
            Milestone Badges
          </h3>
        </div>

        <div className="grid-2">
          {SAMPLE_BADGES.map((badge) => {
            const unlocked = badge.check({ practicedPoses, recentDetections, detectionCount, quizBestScore });
            return (
              <article key={badge.id} className="notice-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{badge.title}</strong>
                  <span className={`badge ${unlocked ? 'badge-teal' : ''}`}>
                    {unlocked ? 'Unlocked' : 'Locked'}
                  </span>
                </div>
                <p className="muted" style={{ margin: '6px 0 0', fontSize: '0.86rem' }}>
                  {badge.criteria}
                </p>
              </article>
            );
          })}
        </div>
      </section>

      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 12 }}>
          <h3 className="card-title" style={{ margin: 0 }}>
            Detection History
          </h3>
          {onClearHistory && recentDetections.length > 0 && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={onClearHistory}>
              Clear History
            </button>
          )}
        </div>
        {recentDetections.length === 0 ? (
          <p className="muted" style={{ margin: 0 }}>No detections yet.</p>
        ) : (
          <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: '0.88rem' }}>
            {recentDetections.slice(0, 30).map((entry) => (
              <li key={entry.id}>
                <strong style={{ color: 'var(--text-primary)' }}>{entry.sign}</strong> — score{' '}
                {entry.heuristicScore.toFixed(2)} via {entry.engine || 'rules'} ({entry.timestamp})
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
