import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  clearDetections,
  fetchDetections,
  fetchProgress,
  postDetection,
  recordPracticePose,
  recordQuizScore,
} from '../api';
import { BrandMark } from '../components/BrandMark';
import { ExperimentalDemosSection } from '../components/dashboard/ExperimentalDemosSection';
import { LiveTranslationSection } from '../components/dashboard/LiveTranslationSection';
import { ModelLabSection } from '../components/dashboard/ModelLabSection';
import { OverviewSection } from '../components/dashboard/OverviewSection';
import { ProfileSection } from '../components/dashboard/ProfileSection';
import { ProgressSection } from '../components/dashboard/ProgressSection';
import { SettingsSection } from '../components/dashboard/SettingsSection';
import { SignReferenceSection } from '../components/dashboard/SignReferenceSection';
import { TutoringHubSection } from '../components/dashboard/TutoringHubSection';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview' },
  { id: 'live', label: 'Live Translation' },
  { id: 'reference', label: 'Sign Reference' },
  { id: 'tutoring', label: 'Tutoring Hub' },
  { id: 'lab', label: 'Model Lab (Train AI)' },
  { id: 'progress', label: 'Achievements / Progress' },
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' },
  { id: 'demos', label: 'Simulated Demos' },
];

/** Maps a server DetectionResponse to the shape the dashboard widgets display. */
function toDetectionEntry(d) {
  return {
    id: String(d.id),
    sign: d.sign,
    heuristicScore: d.heuristicScore,
    engine: d.engine,
    timestamp: new Date(d.createdAt).toLocaleString(),
  };
}

const SYNC_LABELS = {
  loading: 'Loading progress…',
  synced: 'Progress synced',
  offline: 'Sync failed — backend unreachable',
};

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Learning & detection state, persisted on the backend (GET/POST /progress/*)
  const [recentDetections, setRecentDetections] = useState([]);
  const [practicedPoses, setPracticedPoses] = useState([]);
  const [demoXp, setDemoXp] = useState(0);
  const [quizBestScore, setQuizBestScore] = useState(null);
  const [detectionCount, setDetectionCount] = useState(0);
  const [syncState, setSyncState] = useState('loading'); // 'loading' | 'synced' | 'offline'
  const [practiceTarget, setPracticeTarget] = useState(null);

  const applyProgress = useCallback((progress) => {
    setDemoXp(progress.demoXp);
    setPracticedPoses(progress.practicedPoses || []);
    setQuizBestScore(progress.quizBestScore ?? null);
    setDetectionCount(progress.detectionCount ?? 0);
  }, []);

  useEffect(() => {
    let active = true;
    Promise.all([fetchProgress(), fetchDetections(30)])
      .then(([progress, detections]) => {
        if (!active) return;
        applyProgress(progress);
        setRecentDetections(detections.map(toDetectionEntry));
        setSyncState('synced');
      })
      .catch(() => active && setSyncState('offline'));
    return () => {
      active = false;
    };
  }, [applyProgress]);

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    setMobileMenuOpen(false);
  };

  const handleRecordDetection = useCallback((entry) => {
    setRecentDetections((prev) => [entry, ...prev].slice(0, 30));
    setDetectionCount((count) => count + 1);
    postDetection({ sign: entry.sign, heuristicScore: entry.heuristicScore, engine: entry.engine || 'rules' })
      .then(() => setSyncState('synced'))
      .catch(() => setSyncState('offline'));
  }, []);

  const handleClearHistory = useCallback(() => {
    clearDetections()
      .then(() => {
        setRecentDetections([]);
        setDetectionCount(0);
      })
      .catch(() => setSyncState('offline'));
  }, []);

  const handleAwardPracticePose = useCallback((poseName) => {
    // Optimistic local update; the server is the source of truth for XP (25 per new pose).
    setPracticedPoses((prev) => {
      if (prev.includes(poseName)) {
        return prev;
      }
      setDemoXp((xp) => xp + 25);
      return [...prev, poseName];
    });
    recordPracticePose(poseName)
      .then((progress) => {
        applyProgress(progress);
        setSyncState('synced');
      })
      .catch(() => setSyncState('offline'));
  }, [applyProgress]);

  const handleSaveQuizScore = useCallback((scoreValue, totalQuestions) => {
    setQuizBestScore((prev) => (prev === null ? scoreValue : Math.max(prev, scoreValue)));
    recordQuizScore(scoreValue, totalQuestions)
      .then((progress) => {
        applyProgress(progress);
        setSyncState('synced');
      })
      .catch(() => setSyncState('offline'));
  }, [applyProgress]);

  const handlePracticeFromReference = (poseTarget) => {
    setPracticeTarget(poseTarget);
    setActiveSection('tutoring');
    setMobileMenuOpen(false);
  };

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const activeTitle = NAV_ITEMS.find((item) => item.id === activeSection)?.label || 'Dashboard';

  return (
    <div className="dash-shell">
      <aside
        id="dashboard-sidebar"
        className={`dash-sidebar ${mobileMenuOpen ? 'is-open' : ''}`}
        aria-label="Dashboard navigation"
      >
        <Link to="/" className="brand-link">
          <BrandMark />
          <span>VisiGesture</span>
        </Link>

        <nav className="dash-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="dash-nav-btn"
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={() => handleSelectSection(item.id)}
            >
              <span>{item.label}</span>
              {item.id === 'progress' && <span className="badge badge-teal">{demoXp} XP</span>}
            </button>
          ))}
        </nav>

        <div className="notice-box" style={{ marginTop: 'auto', fontSize: '0.82rem' }}>
          <span className={`badge ${syncState === 'synced' ? 'badge-teal' : syncState === 'offline' ? 'badge-red' : ''}`}>
            {SYNC_LABELS[syncState]}
          </span>
          <p style={{ margin: '8px 0 0' }}>
            <strong>Prototype scope:</strong> camera processing stays in your browser. Not for
            clinical, legal or emergency communication.
          </p>
        </div>
      </aside>

      <div className="dash-main-col">
        <header className="dash-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm mobile-menu-toggle"
              aria-expanded={mobileMenuOpen}
              aria-controls="dashboard-sidebar"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
            >
              {mobileMenuOpen ? 'Close Menu' : 'Menu'}
            </button>
            <h1 style={{ margin: 0, fontSize: '1.2rem' }}>{activeTitle}</h1>
          </div>

          <div className="dash-topbar-actions">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleSelectSection('profile')}
            >
              Profile ({user?.name || 'User'})
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => handleSelectSection('settings')}
            >
              Settings
            </button>
            <button type="button" className="btn btn-danger btn-sm" onClick={handleLogout}>
              Logout
            </button>
          </div>
        </header>

        <main className="dash-content">
          {activeSection === 'overview' && (
            <OverviewSection
              user={user}
              onNavigateSection={handleSelectSection}
              recentDetections={recentDetections}
              demoXp={demoXp}
              practicedPoses={practicedPoses}
              quizBestScore={quizBestScore}
            />
          )}

          {activeSection === 'live' && (
            <LiveTranslationSection onRecordDetection={handleRecordDetection} />
          )}

          {activeSection === 'reference' && (
            <SignReferenceSection onPracticeSign={handlePracticeFromReference} />
          )}

          {activeSection === 'tutoring' && (
            <TutoringHubSection
              initialTargetPose={practiceTarget}
              practicedPoses={practicedPoses}
              onAwardPracticePose={handleAwardPracticePose}
              onSaveQuizScore={handleSaveQuizScore}
            />
          )}

          {activeSection === 'progress' && (
            <ProgressSection
              demoXp={demoXp}
              practicedPoses={practicedPoses}
              recentDetections={recentDetections}
              detectionCount={detectionCount}
              quizBestScore={quizBestScore}
              syncState={syncState}
              onClearHistory={handleClearHistory}
            />
          )}

          {activeSection === 'lab' && <ModelLabSection />}

          {activeSection === 'profile' && <ProfileSection user={user} onLogout={handleLogout} />}

          {activeSection === 'settings' && <SettingsSection />}

          {activeSection === 'demos' && <ExperimentalDemosSection />}
        </main>
      </div>
    </div>
  );
}
