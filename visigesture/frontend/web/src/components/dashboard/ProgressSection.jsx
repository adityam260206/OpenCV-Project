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
    criteria: 'Collect 3 detections in a Live Translation session.',
    check: ({ recentDetections }) => recentDetections.length >= 3,
  },
  {
    id: 'badge-quiz-ace',
    title: 'Quiz Explorer',
    criteria: 'Complete the Tutoring Hub quiz with 4/5 or higher.',
    check: ({ quizBestScore }) => quizBestScore !== null && quizBestScore >= 4,
  },
];

export function ProgressSection({ demoXp, practicedPoses, recentDetections, quizBestScore }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <section className="card">
        <span className="badge badge-amber">Local Browser Session Only</span>
        <h2 className="card-title" style={{ marginTop: 10 }}>
          Achievements &amp; Demo Progress
        </h2>
        <p className="muted" style={{ margin: 0 }}>
          Progress shown here is stored only in your active browser session and does not sync
          across devices or persist on the backend.
        </p>

        <div className="grid-3" style={{ marginTop: 16 }}>
          <div className="notice-box">
            <strong style={{ fontSize: '1.35rem', color: 'var(--accent-teal)' }}>{demoXp}</strong>
            <div className="muted" style={{ fontSize: '0.86rem' }}>Demo XP earned</div>
          </div>
          <div className="notice-box">
            <strong style={{ fontSize: '1.35rem', color: 'var(--accent-indigo)' }}>
              {recentDetections.length}
            </strong>
            <div className="muted" style={{ fontSize: '0.86rem' }}>Session detections</div>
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
            Example Milestone Badges
          </h3>
          <span className="badge">Sample Demo Badges</span>
        </div>

        <div className="grid-2">
          {SAMPLE_BADGES.map((badge) => {
            const unlocked = badge.check({ practicedPoses, recentDetections, quizBestScore });
            return (
              <article key={badge.id} className="notice-box">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                  <strong>{badge.title}</strong>
                  <span className={`badge ${unlocked ? 'badge-teal' : ''}`}>
                    {unlocked ? 'Unlocked (Session)' : 'Example Locked'}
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
    </div>
  );
}
