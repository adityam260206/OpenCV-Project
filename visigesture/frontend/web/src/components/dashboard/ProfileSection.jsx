import { useState } from 'react';
import { changePassword, updateProfile } from '../../api';
import { useAuth } from '../../context/AuthContext';

export function ProfileSection({ user, onLogout }) {
  const { setUser } = useAuth();
  const [form, setForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
  });
  const [profileMsg, setProfileMsg] = useState(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [pw, setPw] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [pwMsg, setPwMsg] = useState(null);
  const [savingPw, setSavingPw] = useState(false);

  const createdDisplay = user?.createdAt ? new Date(user.createdAt).toLocaleString() : 'Unavailable';

  async function handleSaveProfile(event) {
    event.preventDefault();
    setProfileMsg(null);
    setSavingProfile(true);
    try {
      const updated = await updateProfile({
        name: form.name.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      });
      setUser(updated);
      setProfileMsg({ kind: 'success', text: 'Profile saved.' });
    } catch (err) {
      setProfileMsg({ kind: 'error', text: err.message || 'Could not save profile.' });
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event) {
    event.preventDefault();
    setPwMsg(null);
    if (pw.newPassword.length < 8) {
      setPwMsg({ kind: 'error', text: 'New password must be at least 8 characters.' });
      return;
    }
    if (pw.newPassword !== pw.confirm) {
      setPwMsg({ kind: 'error', text: 'New passwords do not match.' });
      return;
    }
    setSavingPw(true);
    try {
      await changePassword({ currentPassword: pw.currentPassword, newPassword: pw.newPassword });
      setPw({ currentPassword: '', newPassword: '', confirm: '' });
      setPwMsg({ kind: 'success', text: 'Password updated.' });
    } catch (err) {
      setPwMsg({ kind: 'error', text: err.message || 'Could not change password.' });
    } finally {
      setSavingPw(false);
    }
  }

  const field = (key) => ({
    value: form[key],
    onChange: (e) => setForm((prev) => ({ ...prev, [key]: e.target.value })),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 720 }}>
      <section className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <span className="badge badge-teal">Authenticated via Backend JWT</span>
            <h2 className="card-title" style={{ marginTop: 10, marginBottom: 4 }}>
              Account Profile
            </h2>
            <p className="muted" style={{ margin: 0, fontSize: '0.86rem' }}>
              User #{user?.id ?? '—'} · created {createdDisplay}
            </p>
          </div>
          <button type="button" className="btn btn-danger btn-sm" onClick={onLogout}>
            Sign Out
          </button>
        </div>

        <form className="form-grid" style={{ marginTop: 18 }} onSubmit={handleSaveProfile} noValidate>
          <label>
            Full Name
            <input type="text" autoComplete="name" {...field('name')} />
          </label>
          <label>
            Email
            <input type="email" autoComplete="email" {...field('email')} />
          </label>
          <label>
            Mobile Number
            <input type="tel" autoComplete="tel" {...field('mobile')} />
          </label>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save Profile'}
            </button>
          </div>
          {profileMsg && (
            <div className={`notice-box notice-${profileMsg.kind}`} role="status">
              {profileMsg.text}
            </div>
          )}
        </form>
      </section>

      <section className="card">
        <h2 className="card-title">Change Password</h2>
        <form className="form-grid" onSubmit={handleChangePassword} noValidate>
          <label>
            Current Password
            <input
              type="password"
              autoComplete="current-password"
              value={pw.currentPassword}
              onChange={(e) => setPw((p) => ({ ...p, currentPassword: e.target.value }))}
            />
          </label>
          <label>
            New Password
            <input
              type="password"
              autoComplete="new-password"
              value={pw.newPassword}
              onChange={(e) => setPw((p) => ({ ...p, newPassword: e.target.value }))}
            />
          </label>
          <label>
            Confirm New Password
            <input
              type="password"
              autoComplete="new-password"
              value={pw.confirm}
              onChange={(e) => setPw((p) => ({ ...p, confirm: e.target.value }))}
            />
          </label>
          <div>
            <button type="submit" className="btn btn-primary btn-sm" disabled={savingPw}>
              {savingPw ? 'Updating…' : 'Update Password'}
            </button>
          </div>
          {pwMsg && (
            <div className={`notice-box notice-${pwMsg.kind}`} role="status">
              {pwMsg.text}
            </div>
          )}
        </form>
      </section>

      <div className="notice-box" role="note">
        <strong>Data stored about you:</strong> name, email, mobile, a BCrypt password hash, learning
        progress and the labels of signs you queued. No camera images, landmarks or audio are ever
        stored on the server.
      </div>
    </div>
  );
}
