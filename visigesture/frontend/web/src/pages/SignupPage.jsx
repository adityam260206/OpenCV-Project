import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { BrandMark } from '../components/BrandMark';
import { useAuth } from '../context/AuthContext';

export function SignupPage() {
  const { isAuthenticated, register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    name: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to="/dashboard" replace />;
  }

  function updateField(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  function validate() {
    const errors = {};
    if (!form.name.trim() || form.name.trim().length < 2) {
      errors.name = 'Full name must be at least 2 characters.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
    const compactMobile = form.mobile.trim().replace(/[\s\-()]/g, '');
    if (!/^[+]?[0-9]{7,15}$/.test(compactMobile)) {
      errors.mobile = 'Enter a valid mobile number (7 to 15 digits).';
    }
    if (form.password.length < 8) {
      errors.password = 'Password must be at least 8 characters.';
    }
    if (form.confirmPassword !== form.password) {
      errors.confirmPassword = 'Passwords do not match.';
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
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setSubmitError(err.message || 'Registration failed. Please check your details.');
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors((prev) => ({ ...prev, ...err.fieldErrors }));
      }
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

        <h1 style={{ margin: '0 0 6px', fontSize: '1.55rem' }}>Create Account</h1>
        <p className="muted" style={{ margin: '0 0 18px' }}>
          Accounts are stored in the VisiGesture backend database (H2 file by default, PostgreSQL optional).
        </p>

        {submitError && (
          <div className="notice-box notice-error" role="alert" style={{ marginBottom: 16 }}>
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate>
          <div className="form-field">
            <label htmlFor="signup-name">Full Name</label>
            <input
              id="signup-name"
              name="name"
              type="text"
              autoComplete="name"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
              aria-invalid={Boolean(fieldErrors.name)}
              placeholder="Avery Quinn"
            />
            {fieldErrors.name && (
              <span className="field-error" role="alert">
                {fieldErrors.name}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="signup-email">Email Address</label>
            <input
              id="signup-email"
              name="email"
              type="email"
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              placeholder="avery@example.com"
            />
            {fieldErrors.email && (
              <span className="field-error" role="alert">
                {fieldErrors.email}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="signup-mobile">Mobile Number</label>
            <input
              id="signup-mobile"
              name="mobile"
              type="tel"
              autoComplete="tel"
              value={form.mobile}
              onChange={(e) => updateField('mobile', e.target.value)}
              aria-invalid={Boolean(fieldErrors.mobile)}
              placeholder="+1 555 010 2020"
            />
            {fieldErrors.mobile && (
              <span className="field-error" role="alert">
                {fieldErrors.mobile}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="signup-password">Password</label>
            <input
              id="signup-password"
              name="password"
              type="password"
              autoComplete="new-password"
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              placeholder="At least 8 characters"
            />
            {fieldErrors.password && (
              <span className="field-error" role="alert">
                {fieldErrors.password}
              </span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="signup-confirm">Confirm Password</label>
            <input
              id="signup-confirm"
              name="confirmPassword"
              type="password"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(e) => updateField('confirmPassword', e.target.value)}
              aria-invalid={Boolean(fieldErrors.confirmPassword)}
              placeholder="Re-enter your password"
            />
            {fieldErrors.confirmPassword && (
              <span className="field-error" role="alert">
                {fieldErrors.confirmPassword}
              </span>
            )}
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={submitting}>
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="auth-footer">
          <span>
            Already registered?{' '}
            <Link to="/login" className="inline-link">
              Sign in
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
