import { useCallback, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { ExperimentalDemosSection } from '../components/dashboard/ExperimentalDemosSection';
import { LiveTranslationSection } from '../components/dashboard/LiveTranslationSection';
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
  { id: 'progress', label: 'Achievements / Progress' },
  { id: 'profile', label: 'Profile' },
  { id: 'settings', label: 'Settings' },
  { id: 'demos', label: 'Simulated Demos' },
];

export function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Session-only learning & detection state
  const [recentDetections, setRecentDetections] = useState([]);
  const [practicedPoses, setPracticedPoses] = useState([]);
  const [demoXp, setDemoXp] = useState(0);
  const [quizBestScore, setQuizBestScore] = useState(null);
  const [practiceTarget, setPracticeTarget] = useState(null);

  const handleSelectSection = (sectionId) => {
    setActiveSection(sectionId);
    setMobileMenuOpen(false);
  };

  const handleRecordDetection = useCallback((entry) => {
    setRecentDetections((prev) => [entry, ...prev].slice(0, 30));
  }, []);

  const handleAwardPracticePose = useCallback((poseName) => {
    setPracticedPoses((prev) => {
      if (prev.includes(poseName)) {
        return prev;
      }
      setDemoXp((xp) => xp + 25);
      return [...prev, poseName];
    });
  }, []);

  const handleSaveQuizScore = useCallback((scoreValue) => {
    setQuizBestScore((prev) => (prev === null ? scoreValue : Math.max(prev, scoreValue)));
  }, []);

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
          <strong>Demo Scope:</strong> Browser-side static pose heuristics only. Not for clinical
          or emergency use.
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
              quizBestScore={quizBestScore}
            />
          )}

          {activeSection === 'profile' && <ProfileSection user={user} onLogout={handleLogout} />}

          {activeSection === 'settings' && <SettingsSection />}

          {activeSection === 'demos' && <ExperimentalDemosSection />}
        </main>
      </div>
    </div>
  );
}
