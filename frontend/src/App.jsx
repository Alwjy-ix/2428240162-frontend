import { lazy, Suspense, useEffect, useState } from 'react';
import AuthScreen from './AuthScreen';
import { requestJson } from './api';
import OrganizerForm from './OrganizerForm';
import ScholarshipForm from './ScholarshipForm';
import './App.css';

const Dashboard = lazy(() => import('./Dashboard'));
const PAGE_SIZES = [2, 5, 10];

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function formatDate(value) {
  if (!value) return 'Belum ditentukan';

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Belum ditentukan';

  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

function App() {
  const [auth, setAuth] = useState(null);
  const [authLoading, setAuthLoading] = useState(() => Boolean(localStorage.getItem('ruang-beasiswa-token')));
  const [activeView, setActiveView] = useState('dashboard');
  const [scholarships, setScholarships] = useState([]);
  const [dashboardScholarships, setDashboardScholarships] = useState([]);
  const [organizers, setOrganizers] = useState([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(5);
  const [level, setLevel] = useState('');
  const [search, setSearch] = useState('');
  const [pagination, setPagination] = useState({ page: 1, limit: 5 });
  const [scholarshipsLoading, setScholarshipsLoading] = useState(true);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [organizersLoading, setOrganizersLoading] = useState(true);
  const [scholarshipsError, setScholarshipsError] = useState('');
  const [dashboardError, setDashboardError] = useState('');
  const [organizersError, setOrganizersError] = useState('');
  const [refreshKey, setRefreshKey] = useState(0);
  const [editorScholarship, setEditorScholarship] = useState(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorOrganizer, setEditorOrganizer] = useState(null);
  const [organizerEditorOpen, setOrganizerEditorOpen] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [mutationBusy, setMutationBusy] = useState(false);
  const [deletingId, setDeletingId] = useState('');
  const [deletingOrganizerId, setDeletingOrganizerId] = useState('');

  useEffect(() => {
    const savedToken = localStorage.getItem('ruang-beasiswa-token');
    if (!savedToken) return undefined;

    let active = true;
    requestJson('/auth/me', { token: savedToken })
      .then((user) => {
        if (active) setAuth({ token: savedToken, user });
      })
      .catch(() => {
        localStorage.removeItem('ruang-beasiswa-token');
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => { active = false; };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadDashboardScholarships() {
      setDashboardLoading(true);
      setDashboardError('');
      try {
        const result = await requestJson('/scholarships?page=1&limit=1000', { signal: controller.signal });
        if (active) setDashboardScholarships(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setDashboardError(error.message || 'Data dashboard gagal dimuat.');
          setDashboardScholarships([]);
        }
      } finally {
        if (active) setDashboardLoading(false);
      }
    }

    loadDashboardScholarships();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadScholarships() {
      setScholarshipsLoading(true);
      setScholarshipsError('');

      const params = new URLSearchParams({ page: String(page), limit: String(limit) });
      if (level) params.set('jenjang', level);

      try {
        const result = await requestJson(`/scholarships?${params}`, { signal: controller.signal });
        if (!active) return;

        setScholarships(Array.isArray(result.data) ? result.data : []);
        setPagination(result.pagination || { page, limit });
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setScholarshipsError(error.message || 'Data beasiswa gagal dimuat.');
          setScholarships([]);
        }
      } finally {
        if (active) setScholarshipsLoading(false);
      }
    }

    loadScholarships();
    return () => {
      active = false;
      controller.abort();
    };
  }, [page, limit, level, refreshKey]);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function loadOrganizers() {
      setOrganizersLoading(true);
      setOrganizersError('');

      try {
        const result = await requestJson('/organizers', { signal: controller.signal });
        if (active) setOrganizers(Array.isArray(result.data) ? result.data : []);
      } catch (error) {
        if (active && error.name !== 'AbortError') {
          setOrganizersError(error.message || 'Data penyelenggara gagal dimuat.');
          setOrganizers([]);
        }
      } finally {
        if (active) setOrganizersLoading(false);
      }
    }

    loadOrganizers();
    return () => {
      active = false;
      controller.abort();
    };
  }, [refreshKey]);

  const visibleScholarships = scholarships.filter((scholarship) => {
    const searchText = search.trim().toLocaleLowerCase('id-ID');
    if (!searchText) return true;

    return [scholarship.namaBeasiswa, scholarship.penyelenggara, scholarship.jenjang]
      .filter(Boolean)
      .some((value) => value.toLocaleLowerCase('id-ID').includes(searchText));
  });

  const canGoNext = scholarships.length === pagination.limit;
  const isAdmin = auth?.user?.role === 'admin';
  const apiHasError = Boolean(scholarshipsError || dashboardError || organizersError);
  const apiIsLoading = scholarshipsLoading || dashboardLoading || organizersLoading;

  function changeLevel(event) {
    setLevel(event.target.value);
    setPage(1);
  }

  function changeLimit(event) {
    setLimit(Number(event.target.value));
    setPage(1);
  }

  function completeAuthentication(session) {
    localStorage.setItem('ruang-beasiswa-token', session.token);
    setAuth(session);
    setActiveView('dashboard');
  }

  function signOut() {
    localStorage.removeItem('ruang-beasiswa-token');
    setAuth(null);
  }

  function openEditor(scholarship = null) {
    setEditorScholarship(scholarship);
    setMutationError('');
    setEditorOpen(true);
  }

  async function saveScholarship(data) {
    setMutationBusy(true);
    setMutationError('');

    try {
      const path = editorScholarship
        ? `/scholarships/${editorScholarship._id}`
        : '/scholarships';
      await requestJson(path, {
        method: editorScholarship ? 'PUT' : 'POST',
        token: auth.token,
        body: data,
      });
      setEditorOpen(false);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMutationError(error.message || 'Data beasiswa gagal disimpan.');
    } finally {
      setMutationBusy(false);
    }
  }

  function openOrganizerEditor(organizer = null) {
    setEditorOrganizer(organizer);
    setMutationError('');
    setOrganizerEditorOpen(true);
  }

  async function saveOrganizer(data) {
    setMutationBusy(true);
    setMutationError('');

    try {
      const path = editorOrganizer ? `/organizers/${editorOrganizer._id}` : '/organizers';
      await requestJson(path, {
        method: editorOrganizer ? 'PUT' : 'POST',
        token: auth.token,
        body: data,
      });
      setOrganizerEditorOpen(false);
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMutationError(error.message || 'Data penyelenggara gagal disimpan.');
    } finally {
      setMutationBusy(false);
    }
  }

  async function deleteOrganizer(organizer) {
    const confirmed = window.confirm(`Hapus penyelenggara "${organizer.namaOrganisasi}"?`);
    if (!confirmed) return;

    setDeletingOrganizerId(organizer._id);
    setMutationError('');
    try {
      await requestJson(`/organizers/${organizer._id}`, {
        method: 'DELETE',
        token: auth.token,
      });
      setRefreshKey((current) => current + 1);
    } catch (error) {
      setMutationError(error.message || 'Penyelenggara gagal dihapus.');
    } finally {
      setDeletingOrganizerId('');
    }
  }

  async function deleteScholarship(scholarship) {
    const confirmed = window.confirm(`Hapus "${scholarship.namaBeasiswa}"?`);
    if (!confirmed) return;

    setDeletingId(scholarship._id);
    setMutationError('');
    try {
      await requestJson(`/scholarships/${scholarship._id}`, {
        method: 'DELETE',
        token: auth.token,
      });
      if (scholarships.length === 1 && page > 1) setPage((current) => current - 1);
      else setRefreshKey((current) => current + 1);
    } catch (error) {
      setMutationError(error.message || 'Beasiswa gagal dihapus.');
    } finally {
      setDeletingId('');
    }
  }

  if (authLoading) {
    return (
      <main className="auth-loading">
        <span className="loading-mark" />
        <span>Memeriksa sesi</span>
      </main>
    );
  }

  if (!auth) return <AuthScreen onAuthenticated={completeAuthentication} />;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand brand-button" onClick={() => setActiveView('dashboard')} type="button">
            <span className="brand-mark" aria-hidden="true">RB</span>
            <span className="brand-wordmark"><span>Ruang</span><span className="brand-light">Beasiswa</span></span>
          </button>
          <nav className="main-nav" aria-label="Navigasi utama">
            <button
              className={activeView === 'dashboard' ? 'nav-item active' : 'nav-item'}
              onClick={() => setActiveView('dashboard')}
              type="button"
            >
              Dashboard
            </button>
            <button
              className={activeView === 'scholarships' ? 'nav-item active' : 'nav-item'}
              onClick={() => setActiveView('scholarships')}
              type="button"
            >
              Beasiswa
            </button>
            <button
              className={activeView === 'organizers' ? 'nav-item active' : 'nav-item'}
              onClick={() => setActiveView('organizers')}
              type="button"
            >
              Penyelenggara
            </button>
          </nav>
          <div className="account-actions">
            <div className="account-identity">
              <span className="account-name">{auth.user.username}</span>
              <span className={isAdmin ? 'role-label admin' : 'role-label'}>
                {isAdmin ? 'Admin' : 'User'}
              </span>
            </div>
            <button
              className="refresh-button"
              onClick={() => setRefreshKey((current) => current + 1)}
              type="button"
              title="Muat ulang data"
            >
              <span aria-hidden="true">↻</span>
              <span className="refresh-label">Muat ulang</span>
            </button>
            <button className="logout-button" onClick={signOut} type="button">Keluar</button>
          </div>
        </div>
      </header>

      <main className="content">
        <section className="page-heading">
          <div>
            <p className="eyebrow">PUSAT INFORMASI PENDIDIKAN</p>
            <h1>{activeView === 'dashboard' ? 'Dashboard beasiswa' : activeView === 'scholarships' ? 'Jelajahi beasiswa' : 'Daftar penyelenggara'}</h1>
            <p className="heading-copy">
              {activeView === 'dashboard'
                ? 'Ringkasan peluang, penyelenggara, dan nilai bantuan pendidikan.'
                : activeView === 'scholarships'
                ? 'Temukan dukungan pendidikan yang sesuai dengan langkahmu berikutnya.'
                : 'Lembaga yang menghadirkan kesempatan pendidikan.'}
            </p>
          </div>
          <div className={`api-status${apiHasError ? ' unavailable' : ''}${apiIsLoading ? ' pending' : ''}`}>
            <span className="status-dot" aria-hidden="true" />
            <span>{apiHasError ? 'Koneksi API bermasalah' : apiIsLoading ? 'Memuat data API' : 'Data API diperbarui'}</span>
          </div>
        </section>

        {activeView === 'dashboard' ? (
          <Suspense fallback={<div className="loading-state"><span className="loading-mark" /><span>Menyiapkan dashboard</span></div>}>
            <Dashboard
              scholarships={dashboardScholarships}
              organizers={organizers}
              loading={dashboardLoading || organizersLoading}
              error={dashboardError || organizersError}
            />
          </Suspense>
        ) : activeView === 'scholarships' ? (
          <>
            <section className="summary-strip" aria-label="Ringkasan data">
              <div className="summary-item">
                <span className="summary-value">{scholarshipsLoading ? '—' : visibleScholarships.length}</span>
                <span className="summary-label">hasil di halaman ini</span>
              </div>
              <div className="summary-divider" />
              <div className="summary-item">
                <span className="summary-value">{organizersLoading ? '—' : organizers.length}</span>
                <span className="summary-label">penyelenggara terdaftar</span>
              </div>
              <div className="summary-divider" />
              <div className="summary-item summary-page">
                <span className="summary-label">Halaman</span>
                <span className="summary-value">{pagination.page}</span>
                <span className="summary-label">· {pagination.limit} per halaman</span>
              </div>
            </section>

            <section className="data-section">
              <div className="section-toolbar">
                <div>
                  <h2>Daftar beasiswa</h2>
                  <p className="section-subtitle">Peluang aktif dari berbagai penyelenggara</p>
                </div>
                <div className="toolbar-controls">
                  {isAdmin && (
                    <button className="primary-button create-button" onClick={() => openEditor()} type="button">
                      <span aria-hidden="true">+</span>
                      Tambah beasiswa
                    </button>
                  )}
                  <label className="search-control">
                    <span className="search-icon" aria-hidden="true">⌕</span>
                    <input
                      type="search"
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Cari pada halaman"
                      aria-label="Cari beasiswa pada halaman ini"
                    />
                  </label>
                  <label className="compact-select">
                    <span className="visually-hidden">Filter jenjang</span>
                    <select value={level} onChange={changeLevel}>
                      <option value="">Semua jenjang</option>
                      <option value="D3">D3</option>
                      <option value="S1">S1</option>
                      <option value="S2">S2</option>
                      <option value="S3">S3</option>
                    </select>
                  </label>
                </div>
              </div>

              {mutationError && (
                <div className="message-panel error-panel" role="alert">
                  <span className="message-symbol" aria-hidden="true">!</span>
                  <div><strong>Perubahan gagal</strong><p>{mutationError}</p></div>
                </div>
              )}

              {scholarshipsError && (
                <div className="message-panel error-panel" role="alert">
                  <span className="message-symbol" aria-hidden="true">!</span>
                  <div>
                    <strong>Data belum dapat dimuat</strong>
                    <p>{scholarshipsError}</p>
                    <button className="text-button" onClick={() => setRefreshKey((current) => current + 1)} type="button">
                      Coba lagi
                    </button>
                  </div>
                </div>
              )}

              {!scholarshipsError && scholarshipsLoading && (
                <div className="loading-state" aria-live="polite">
                  <span className="loading-mark" />
                  <span>Memuat daftar beasiswa</span>
                </div>
              )}

              {!scholarshipsError && !scholarshipsLoading && visibleScholarships.length === 0 && (
                <div className="empty-state">
                  <span className="empty-mark" aria-hidden="true">0</span>
                  <h3>{search ? 'Tidak ada hasil yang cocok' : 'Belum ada beasiswa di halaman ini'}</h3>
                  <p>{search ? 'Coba kata kunci lain.' : 'Ubah filter atau periksa halaman berikutnya.'}</p>
                </div>
              )}

              {!scholarshipsError && !scholarshipsLoading && visibleScholarships.length > 0 && (
                <div className="scholarship-list">
                  {visibleScholarships.map((scholarship, index) => (
                    <article className="scholarship-row" key={scholarship._id} style={{ '--row-index': index }}>
                      <div className="row-main">
                        <div className="row-heading">
                          <span className="level-mark">{scholarship.jenjang || 'BEASISWA'}</span>
                          <span className="row-deadline">Batas {formatDate(scholarship.batasPendaftaran)}</span>
                        </div>
                        <h3>{scholarship.namaBeasiswa}</h3>
                        <p className="organizer-name">
                          <span className="organizer-dot" aria-hidden="true" />
                          {scholarship.organizer?.namaOrganisasi || scholarship.penyelenggara || 'Penyelenggara belum tersedia'}
                        </p>
                        {Array.isArray(scholarship.persyaratan) && scholarship.persyaratan.length > 0 && (
                          <div className="requirement-list">
                            {scholarship.persyaratan.slice(0, 3).map((requirement) => (
                              <span className="requirement-tag" key={requirement}>{requirement}</span>
                            ))}
                            {scholarship.persyaratan.length > 3 && (
                              <span className="requirement-more">+{scholarship.persyaratan.length - 3}</span>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="row-side">
                        <div className="row-amount">
                          <span className="amount-label">Nilai bantuan</span>
                          <strong>{formatCurrency(scholarship.nominal)}</strong>
                        </div>
                        {isAdmin && (
                          <div className="row-admin-actions">
                            <button
                              className="row-action edit-action"
                              onClick={() => openEditor(scholarship)}
                              type="button"
                            >
                              Ubah
                            </button>
                            <button
                              className="row-action delete-action"
                              disabled={deletingId === scholarship._id}
                              onClick={() => deleteScholarship(scholarship)}
                              type="button"
                            >
                              {deletingId === scholarship._id ? 'Menghapus…' : 'Hapus'}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              )}

              {!scholarshipsError && !scholarshipsLoading && (
                <div className="pagination-bar">
                  <label className="page-size-control">
                    <span>Tampilkan</span>
                    <select value={limit} onChange={changeLimit}>
                      {PAGE_SIZES.map((size) => <option key={size} value={size}>{size}</option>)}
                    </select>
                    <span>per halaman</span>
                  </label>
                  <div className="pagination-actions">
                    <span className="page-indicator">Halaman <strong>{pagination.page}</strong></span>
                    <button
                      className="page-button"
                      disabled={pagination.page <= 1}
                      onClick={() => setPage((current) => Math.max(1, current - 1))}
                      type="button"
                      aria-label="Halaman sebelumnya"
                    >
                      ←
                    </button>
                    <button
                      className="page-button"
                      disabled={!canGoNext}
                      onClick={() => setPage((current) => current + 1)}
                      type="button"
                      aria-label="Halaman berikutnya"
                    >
                      →
                    </button>
                  </div>
                </div>
              )}
            </section>
          </>
        ) : (
          <section className="data-section organizer-section">
            <div className="section-toolbar">
              <div>
                <h2>Penyelenggara beasiswa</h2>
                <p className="section-subtitle">{organizersLoading ? 'Memuat data' : `${organizers.length} lembaga terdaftar`}</p>
              </div>
              {isAdmin && (
                <button className="primary-button create-button" onClick={() => openOrganizerEditor()} type="button">
                  <span aria-hidden="true">+</span>
                  Tambah penyelenggara
                </button>
              )}
            </div>

            {mutationError && (
              <div className="message-panel error-panel" role="alert">
                <span className="message-symbol" aria-hidden="true">!</span>
                <div><strong>Perubahan gagal</strong><p>{mutationError}</p></div>
              </div>
            )}

            {organizersError && (
              <div className="message-panel error-panel" role="alert">
                <span className="message-symbol" aria-hidden="true">!</span>
                <div>
                  <strong>Data belum dapat dimuat</strong>
                  <p>{organizersError}</p>
                  <button className="text-button" onClick={() => setRefreshKey((current) => current + 1)} type="button">
                    Coba lagi
                  </button>
                </div>
              </div>
            )}

            {!organizersError && organizersLoading && (
              <div className="loading-state" aria-live="polite">
                <span className="loading-mark" />
                <span>Memuat penyelenggara</span>
              </div>
            )}

            {!organizersError && !organizersLoading && organizers.length === 0 && (
              <div className="empty-state">
                <span className="empty-mark" aria-hidden="true">0</span>
                <h3>Belum ada penyelenggara</h3>
                <p>Data akan muncul di sini setelah tersedia.</p>
              </div>
            )}

            {!organizersError && !organizersLoading && organizers.length > 0 && (
              <div className="organizer-list">
                {organizers.map((organizer, index) => (
                  <article className="organizer-row" key={organizer._id} style={{ '--row-index': index }}>
                    <span className="organizer-monogram" aria-hidden="true">
                      {(organizer.namaOrganisasi || 'O').slice(0, 1).toLocaleUpperCase('id-ID')}
                    </span>
                    <div className="organizer-info">
                      <h3>{organizer.namaOrganisasi}</h3>
                      <p>{organizer.jenisOrganisasi}</p>
                    </div>
                    <span className="organizer-address">{organizer.alamat}</span>
                    {isAdmin && (
                      <div className="row-admin-actions organizer-admin-actions">
                        <button
                          className="row-action edit-action"
                          onClick={() => openOrganizerEditor(organizer)}
                          type="button"
                        >Ubah</button>
                        <button
                          className="row-action delete-action"
                          disabled={deletingOrganizerId === organizer._id}
                          onClick={() => deleteOrganizer(organizer)}
                          type="button"
                        >{deletingOrganizerId === organizer._id ? 'Menghapus…' : 'Hapus'}</button>
                      </div>
                    )}
                  </article>
                ))}
              </div>
            )}
          </section>
        )}

        <footer className="page-footer">
          <span>RUANG BEASISWA</span>
          <span>Informasi pendidikan · Indonesia</span>
        </footer>
      </main>
      {editorOpen && (
        <ScholarshipForm
          busy={mutationBusy}
          error={mutationError}
          onClose={() => setEditorOpen(false)}
          onSave={saveScholarship}
          organizers={organizers}
          scholarship={editorScholarship}
        />
      )}
      {organizerEditorOpen && (
        <OrganizerForm
          busy={mutationBusy}
          error={mutationError}
          onClose={() => setOrganizerEditorOpen(false)}
          onSave={saveOrganizer}
          organizer={editorOrganizer}
        />
      )}
    </div>
  );
}

export default App;