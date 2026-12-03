import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { isAuthenticated, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destination = location.state?.from || '/dashboard';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function validate() {
    const errors = {};
    if (!identifier.trim()) {
      errors.identifier = 'Enter your email address or mobile number.';
    }
    if (!password) {
      errors.password = 'Enter your password.';
    }
    return errors;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitError('');
    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      return;
    }

    setSubmitting(true);
    try {
      await login({ identifier: identifier.trim(), password });
      navigate(destination, { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Sign in failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-card">
        <Link to="/" className="brand-link" style={{ marginBottom: 18 }}>
          <BrandMark />
          <span>VisiGesture</span>
        </Link>

        <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem' }}>Sign In</h1>
        <p className="muted" style={{ margin: '0 0 20px' }}>
          Use the email or mobile number you registered with.
        </p>

        {submitError && (
          <div className="notice-box notice-error" role="alert" style={{ marginBottom: 16 }}>
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="login-identifier">Email or Mobile Number</label>
            <input
              id="login-identifier"
              name="identifier"
              type="text"
              autoComplete="username"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              aria-invalid={Boolean(fieldErrors.identifier)}
              placeholder="avery@example.com or +15550102020"
            />
            {fieldErrors.identifier && (
              <span className="field-error" role="alert">
                {fieldErrors.identifier}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="login-password">Password</label>
            <input
              id="login-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              placeholder="Enter your password"
            />
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        <div className="auth-footer">
          <div className="notice-box" style={{ fontSize: '0.84rem' }}>
            <strong>Password Reset Unavailable:</strong> Self-service &ldquo;Forgot password&rdquo;
            email recovery is not configured in this local H2 demo. If the backend restarted,
            please register a fresh account.
          </div>
          <span>
            Need an account?{' '}
            <Link to="/signup" className="inline-link">
              Create an account
            </Link>
          </span>
          <Link to="/" className="inline-link">
            Back to landing page
          </Link>
        </div>
      </div>
    </main>
  );
}
