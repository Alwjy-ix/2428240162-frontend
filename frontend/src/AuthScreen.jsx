import { useState } from 'react';
import { requestJson } from './api';

function AuthScreen({ onAuthenticated }) {
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({
    credentials: { username: '', password: '', confirmPassword: '' },
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const { username, password, confirmPassword } = form.credentials;

  function updateCredential(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      credentials: { ...current.credentials, [name]: value },
    }));
    setFieldErrors((current) => ({ ...current, [name]: '' }));
  }

  function validateCredentials() {
    const errors = {};
    const normalizedUsername = username.trim();

    if (!normalizedUsername) errors.username = 'Username wajib diisi.';
    else if (normalizedUsername.length < 3) errors.username = 'Username minimal 3 karakter.';

    if (!password) errors.password = 'Password wajib diisi.';
    else if (mode === 'register' && password.length < 8) {
      errors.password = 'Password minimal 8 karakter.';
    } else if (mode === 'register' && new TextEncoder().encode(password).length > 72) {
      errors.password = 'Password maksimal 72 byte.';
    }

    if (mode === 'register' && password !== confirmPassword) {
      errors.confirmPassword = 'Konfirmasi password belum sama.';
    }

    return errors;
  }

  async function submit(event) {
    event.preventDefault();
    const validationErrors = validateCredentials();
    setFieldErrors(validationErrors);
    if (Object.values(validationErrors).some(Boolean)) return;

    setBusy(true);
    setError('');
    setNotice('');

    try {
      if (mode === 'register') {
        await requestJson('/auth/register', {
          method: 'POST',
          body: { username: username.trim(), password },
        });
        setMode('login');
        setNotice('Akun berhasil dibuat. Silakan masuk dengan akun barumu.');
        setForm((current) => ({
          ...current,
          credentials: { ...current.credentials, password: '', confirmPassword: '' },
        }));
        return;
      }

      const result = await requestJson('/auth/login', {
        method: 'POST',
        body: { username: username.trim(), password },
      });
      const user = await requestJson('/auth/me', { token: result.token });
      onAuthenticated({ token: result.token, user });
    } catch (requestError) {
      setError(requestError.message || 'Tidak dapat memproses permintaan.');
    } finally {
      setBusy(false);
    }
  }

  function switchMode(nextMode) {
    setMode(nextMode);
    setFieldErrors({});
    setError('');
    setNotice('');
  }

  return (
    <main className="auth-screen">
      <section className="auth-panel">
        <a className="brand auth-brand" href="#beranda">
          <span className="brand-mark" aria-hidden="true">R</span>
          <span>Ruang<span className="brand-light">Beasiswa</span></span>
        </a>
        <p className="eyebrow">AKSES ANGGOTA</p>
        <h1>{mode === 'login' ? 'Selamat datang kembali' : 'Buat akun baru'}</h1>
        <p className="auth-description">
          {mode === 'login'
            ? 'Masuk untuk melihat peluang beasiswa dan mengelola akunmu.'
            : 'Daftar untuk menyimpan akses ke informasi beasiswa.'}
        </p>

        <div className="auth-switch" role="group" aria-label="Pilih akses akun">
          <button
            className={mode === 'login' ? 'selected' : ''}
            onClick={() => switchMode('login')}
            type="button"
          >
            Masuk
          </button>
          <button
            className={mode === 'register' ? 'selected' : ''}
            onClick={() => switchMode('register')}
            type="button"
          >
            Daftar
          </button>
        </div>

        {notice && <p className="auth-notice" role="status">{notice}</p>}
        {error && <p className="auth-error" role="alert">{error}</p>}

        <form className="auth-form" noValidate onSubmit={submit}>
          <label className="auth-field">
            <span>Username</span>
            <input
              autoComplete="username"
              aria-describedby={fieldErrors.username ? 'username-error' : undefined}
              aria-invalid={Boolean(fieldErrors.username)}
              minLength={3}
              name="username"
              onChange={updateCredential}
              required
              value={username}
            />
            {fieldErrors.username && <small className="field-error" id="username-error">{fieldErrors.username}</small>}
          </label>
          <label className="auth-field">
            <span>Password</span>
            <input
              aria-describedby={fieldErrors.password ? 'password-error' : undefined}
              aria-invalid={Boolean(fieldErrors.password)}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              minLength={mode === 'register' ? 8 : undefined}
              name="password"
              onChange={updateCredential}
              required
              type="password"
              value={password}
            />
            {fieldErrors.password && <small className="field-error" id="password-error">{fieldErrors.password}</small>}
          </label>
          {mode === 'register' && (
            <label className="auth-field">
              <span>Konfirmasi password</span>
              <input
                aria-describedby={fieldErrors.confirmPassword ? 'confirm-password-error' : undefined}
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                autoComplete="new-password"
                name="confirmPassword"
                onChange={updateCredential}
                required
                type="password"
                value={confirmPassword}
              />
              {fieldErrors.confirmPassword && (
                <small className="field-error" id="confirm-password-error">{fieldErrors.confirmPassword}</small>
              )}
            </label>
          )}
          {mode === 'register' && <p className="field-hint">Password 8–72 byte. Akun baru otomatis ber-role user.</p>}
          <button className="primary-button auth-submit" disabled={busy} type="submit">
            {busy ? 'Memproses…' : mode === 'login' ? 'Masuk ke akun' : 'Buat akun'}
          </button>
        </form>
        <p className="auth-footnote">Pendaftaran baru mendapatkan role user.</p>
      </section>
      <aside className="auth-aside" aria-label="Informasi beasiswa">
        <div className="aside-index" aria-hidden="true">01</div>
        <div className="aside-copy">
          <span className="aside-kicker">RUANG UNTUK BERTUMBUH</span>
          <p>Kesempatan belajar yang tepat bisa mengubah arah perjalanan.</p>
          <span className="aside-rule" />
          <span className="aside-caption">Informasi beasiswa, dalam satu tempat.</span>
        </div>
      </aside>
    </main>
  );
}

export default AuthScreen;
