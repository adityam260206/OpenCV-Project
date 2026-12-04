import { useState } from 'react';
import { Link } from 'react-router-dom';
import { confirmPasswordReset, requestPasswordReset } from '../api';
import { BrandMark } from '../components/BrandMark';

/**
 * Two-step password reset: request a one-time code, then set a new password with it.
 * This project has no e-mail/SMS service, so in local development the backend returns
 * the code in the response (app.password-reset.expose-code=true) and it is shown here.
 */
export function ForgotPasswordPage() {
  const [step, setStep] = useState('request'); // 'request' | 'confirm' | 'done'
  const [identifier, setIdentifier] = useState('');
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [info, setInfo] = useState('');
  const [devCode, setDevCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function handleRequest(event) {
    event.preventDefault();
    setError('');
    if (!identifier.trim()) {
      setError('Enter the email or mobile number of your account.');
      return;
    }
    setBusy(true);
    try {
      const res = await requestPasswordReset(identifier.trim());
      setInfo(res.message);
      setDevCode(res.devCode || '');
      setStep('confirm');
    } catch (err) {
      setError(err.message || 'Could not request a reset code.');
    } finally {
      setBusy(false);
    }
  }

  async function handleConfirm(event) {
    event.preventDefault();
    setError('');
    if (!/^\d{8}$/.test(code.trim())) {
      setError('Enter the 8-digit reset code.');
      return;
    }
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await confirmPasswordReset({ code: code.trim(), newPassword });
      setStep('done');
    } catch (err) {
      setError(err.message || 'Reset failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link to="/" className="brand-link" style={{ marginBottom: 18 }}>
          <BrandMark />
          <span>VisiGesture</span>
        </Link>
        <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem' }}>Reset Password</h1>

        {error && (
          <div className="notice-box notice-error" role="alert" style={{ marginBottom: 16 }}>
            {error}
          </div>
        )}

        {step === 'request' && (
          <form onSubmit={handleRequest} noValidate>
            <p className="muted" style={{ margin: '0 0 16px' }}>
              Enter your email or mobile number to receive a one-time reset code.
            </p>
            <div className="form-field">
              <label htmlFor="reset-identifier">Email or Mobile Number</label>
              <input
                id="reset-identifier"
                type="text"
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Requesting…' : 'Send Reset Code'}
            </button>
          </form>
        )}

        {step === 'confirm' && (
          <form onSubmit={handleConfirm} noValidate>
            <div className="notice-box" role="status" style={{ marginBottom: 16, fontSize: '0.86rem' }}>
              {info}
              {devCode && (
                <p style={{ margin: '8px 0 0' }}>
                  <strong>Local development code:</strong> <code>{devCode}</code> (no e-mail/SMS
                  service is configured, so the backend returns it directly).
                </p>
              )}
            </div>
            <div className="form-field">
              <label htmlFor="reset-code">Reset Code</label>
              <input
                id="reset-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                value={code}
                onChange={(e) => setCode(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="reset-new">New Password</label>
              <input
                id="reset-new"
                type="password"
                autoComplete="new-password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="reset-confirm">Confirm New Password</label>
              <input
                id="reset-confirm"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
              {busy ? 'Saving…' : 'Set New Password'}
            </button>
          </form>
        )}

        {step === 'done' && (
          <div className="notice-box notice-success" role="status">
            Your password has been reset. You can now sign in with the new password.
          </div>
        )}

        <div className="auth-footer">
          <Link to="/login" className="inline-link">
            Back to sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
