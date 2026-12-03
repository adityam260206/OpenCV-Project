import { useThemeSettings } from '../../context/ThemeContext';
import { isSpeechSupported } from '../../utils/speech';

export function SettingsSection() {
  const { theme, toggleTheme, autoSpeak, setAutoSpeak } = useThemeSettings();
  const speechAvailable = isSpeechSupported();

  return (
    <section className="card" style={{ maxWidth: 680 }}>
      <h2 className="card-title">Preferences &amp; Accessibility Settings</h2>
      <p className="muted" style={{ margin: '0 0 12px', fontSize: '0.9rem' }}>
        All settings on this page take effect immediately and persist in browser localStorage.
      </p>

      <div className="toggle-row">
        <div>
          <strong>Theme Appearance</strong>
          <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.86rem' }}>
            Current mode: <strong>{theme === 'dark' ? 'Dark' : 'Light'}</strong>
          </p>
        </div>
        <button type="button" className="btn btn-secondary btn-sm" onClick={toggleTheme}>
          Switch to {theme === 'dark' ? 'Light' : 'Dark'} Theme
        </button>
      </div>

      <div className="toggle-row">
        <div>
          <strong>Auto-Speak Queued Signs</strong>
          <p className="muted" style={{ margin: '2px 0 0', fontSize: '0.86rem' }}>
            {speechAvailable
              ? 'When enabled, newly queued static signs in Live Translation are read aloud via Speech Synthesis.'
              : 'Browser Speech Synthesis API is not supported in this browser.'}
          </p>
        </div>
        <button
          type="button"
          className={`btn btn-sm ${autoSpeak ? 'btn-primary' : 'btn-secondary'}`}
          aria-pressed={autoSpeak}
          disabled={!speechAvailable}
          onClick={() => setAutoSpeak((prev) => !prev)}
        >
          {autoSpeak ? 'Auto-Speech: ON' : 'Auto-Speech: OFF'}
        </button>
      </div>

      <div className="notice-box" style={{ marginTop: 14 }}>
        <strong>Camera Privacy Note:</strong> Webcam frames are processed locally inside your
        browser for MediaPipe landmark detection. No camera video, images, or biometric templates
        are sent to or stored by the VisiGesture backend.
      </div>
    </section>
  );
}
