import { Link } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/AuthContext';
import { SUPPORTED_SIGNS } from '../utils/signCatalog';

export function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="landing-shell">
      <header className="site-header">
        <Link to="/" className="brand-link">
          <BrandMark />
          <span>VisiGesture</span>
        </Link>

        <nav className="header-nav" aria-label="Primary navigation">
          <a href="#features" className="nav-link">
            Features
          </a>
          <a href="#how-it-works" className="nav-link">
            How It Works
          </a>
          {isAuthenticated ? (
            <Link to="/dashboard" className="btn btn-primary btn-sm">
              Open Dashboard
            </Link>
          ) : (
            <>
              <Link to="/login" className="nav-link">
                Sign In
              </Link>
              <Link to="/signup" className="btn btn-primary btn-sm">
                Get Started
              </Link>
            </>
          )}
        </nav>
      </header>

      <main className="landing-main">
        <section className="hero-grid" aria-labelledby="hero-heading">
          <div>
            <span className="badge badge-teal">Accessibility Learning &amp; Pose Demo</span>
            <h1 id="hero-heading" className="hero-title">
              Explore sign language interactively in your browser.
            </h1>
            <p className="hero-lead">
              VisiGesture helps learners browse ASL signs, test a static webcam hand-pose
              classifier, build a spoken text queue, and practice with interactive quizzes.
            </p>

            <div className="hero-actions">
              <Link to={isAuthenticated ? '/dashboard' : '/signup'} className="btn btn-primary">
                Launch App
              </Link>
              <a href="#how-it-works" className="btn btn-secondary">
                Learn More
              </a>
            </div>

            <div className="notice-box notice-warning" role="note">
              <strong>Experimental Demo Notice:</strong> Recognition uses a browser-side
              rule-based classifier for {SUPPORTED_SIGNS.length} selected static hand poses.
              It is not a trained neural translator and is not suitable for medical,
              emergency, security, or safety-critical communication.
            </div>
          </div>

          <div className="hero-visual" aria-label="Supported static pose preview">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <strong>Sample Static Poses</strong>
              <span className="badge badge-indigo">Rule-Based Demo</span>
            </div>
            <div className="pose-preview-grid">
              {[
                { label: 'A', sub: 'Fist + side thumb' },
                { label: 'B', sub: 'Flat 4 fingers' },
                { label: 'F', sub: 'Thumb-index pinch' },
                { label: 'L', sub: 'Thumb + index L' },
                { label: 'V', sub: 'Spread 2 fingers' },
                { label: 'ILY', sub: 'I Love You pose' },
              ].map((item) => (
                <div className="pose-chip" key={item.label}>
                  <strong>{item.label}</strong>
                  <span>{item.sub}</span>
                </div>
              ))}
            </div>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              Motion-dependent letters like <strong>J</strong> and <strong>Z</strong> require
              temporal tracking and are marked reference-only.
            </p>
          </div>
        </section>

        <section id="features" aria-labelledby="features-heading">
          <h2 id="features-heading" className="section-heading">
            Core Features
          </h2>
          <p className="section-sub">
            Built with transparent browser APIs, explicit permissions, and local learning tools.
          </p>

          <div className="grid-4">
            <article className="card">
              <span className="badge badge-teal">MediaPipe Hands</span>
              <h3 className="card-title" style={{ marginTop: 12 }}>
                Web Camera Demo
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Start and stop your webcam on demand, inspect 21 hand landmarks, and test
                static rule matching with stability cooldowns.
              </p>
            </article>

            <article className="card">
              <span className="badge badge-indigo">ASL Catalog</span>
              <h3 className="card-title" style={{ marginTop: 12 }}>
                Sign Reference
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Browse the full ASL A–Z alphabet and common words with clear flags showing
                which static poses the classifier supports.
              </p>
            </article>

            <article className="card">
              <span className="badge badge-amber">Guided Study</span>
              <h3 className="card-title" style={{ marginTop: 12 }}>
                Practice &amp; Quiz
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Practice supported hand shapes with optional webcam checks and test your
                knowledge with an interactive quiz.
              </p>
            </article>

            <article className="card">
              <span className="badge badge-teal">Web Speech API</span>
              <h3 className="card-title" style={{ marginTop: 12 }}>
                Text-to-Speech Queue
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Collect steady detections into a phrase queue and read them aloud using your
                browser&apos;s built-in Speech Synthesis API.
              </p>
            </article>
          </div>
        </section>

        <section id="how-it-works" aria-labelledby="how-heading">
          <h2 id="how-heading" className="section-heading">
            How It Works
          </h2>
          <p className="section-sub">
            Everything runs transparently between your browser and a local Spring Boot auth API.
          </p>

          <div className="grid-3">
            <article className="card">
              <span className="badge">Step 1</span>
              <h3 className="card-title" style={{ marginTop: 10 }}>
                Create a Local Account
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Register with BCrypt-hashed credentials and JWT session authentication on the
                local Spring Boot + H2 backend.
              </p>
            </article>

            <article className="card">
              <span className="badge">Step 2</span>
              <h3 className="card-title" style={{ marginTop: 10 }}>
                Enable Camera When Ready
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Camera frames stay in your browser. MediaPipe extracts hand landmarks locally
                and passes them to our documented rule classifier.
              </p>
            </article>

            <article className="card">
              <span className="badge">Step 3</span>
              <h3 className="card-title" style={{ marginTop: 10 }}>
                Queue, Speak &amp; Practice
              </h3>
              <p className="muted" style={{ margin: 0 }}>
                Steady poses append to your text queue for optional speech playback, or earn
                local demo XP inside the Tutoring Hub.
              </p>
            </article>
          </div>
        </section>
      </main>
    </div>
  );
}
