import Highcharts from 'highcharts';
import { HighchartsReact } from 'highcharts-react-official';
import { useMemo } from 'react';

const CHART_COLORS = ['#174b3d', '#e7ae4c', '#c85f43', '#6a9c7d', '#7b8ea8', '#b7c8ba'];

function formatCurrency(value) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value || 0);
}

function Dashboard({ scholarships, organizers, loading, error }) {
  const summary = useMemo(() => {
    const levels = new Map();
    const organizerCounts = new Map();
    let totalAid = 0;
    let activeCount = 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    scholarships.forEach((scholarship) => {
      const level = scholarship.jenjang || 'Lainnya';
      levels.set(level, (levels.get(level) || 0) + 1);
      totalAid += Number(scholarship.nominal) || 0;

      const organizerName = scholarship.organizer?.namaOrganisasi
        || scholarship.penyelenggara
        || 'Belum ditentukan';
      organizerCounts.set(organizerName, (organizerCounts.get(organizerName) || 0) + 1);

      if (!scholarship.batasPendaftaran || new Date(scholarship.batasPendaftaran) >= today) {
        activeCount += 1;
      }
    });

    return {
      totalAid,
      activeCount,
      levelData: [...levels.entries()].map(([name, y]) => ({ name, y })),
      organizerData: [...organizerCounts.entries()]
        .sort((left, right) => right[1] - left[1])
        .slice(0, 8),
    };
  }, [scholarships]);

  const levelChartOptions = {
    chart: { type: 'column', height: 310, backgroundColor: 'transparent', style: { fontFamily: 'DM Sans, sans-serif' } },
    title: { text: undefined },
    credits: { enabled: false },
    xAxis: {
      categories: summary.levelData.map((item) => item.name),
      lineColor: '#dce5de',
      tickColor: '#dce5de',
      labels: { style: { color: '#64746d' } },
    },
    yAxis: {
      min: 0,
      allowDecimals: false,
      title: { text: 'Jumlah beasiswa', style: { color: '#64746d', fontSize: '11px' } },
      gridLineColor: '#e8eee9',
      labels: { style: { color: '#64746d' } },
    },
    legend: { enabled: false },
    tooltip: { pointFormat: '<b>{point.y}</b> beasiswa' },
    plotOptions: { column: { borderRadius: 4, pointPadding: 0.18, borderWidth: 0 } },
    series: [{
      name: 'Beasiswa',
      data: summary.levelData.map((item, index) => ({
        y: item.y,
        color: CHART_COLORS[index % CHART_COLORS.length],
      })),
    }],
  };

  const organizerChartOptions = {
    chart: { type: 'bar', height: 310, backgroundColor: 'transparent', style: { fontFamily: 'DM Sans, sans-serif' } },
    title: { text: undefined },
    credits: { enabled: false },
    xAxis: {
      categories: summary.organizerData.map(([name]) => name),
      lineColor: '#dce5de',
      labels: { style: { color: '#64746d' } },
    },
    yAxis: {
      min: 0,
      allowDecimals: false,
      title: { text: 'Jumlah beasiswa', style: { color: '#64746d', fontSize: '11px' } },
      gridLineColor: '#e8eee9',
      labels: { style: { color: '#64746d' } },
    },
    legend: { enabled: false },
    tooltip: { pointFormat: '<b>{point.y}</b> beasiswa' },
    plotOptions: { bar: { borderRadius: 4, color: '#6a9c7d', borderWidth: 0 } },
    series: [{ name: 'Beasiswa', data: summary.organizerData.map(([, count]) => count) }],
  };

  return (
    <>
      {error && (
        <div className="message-panel error-panel" role="alert">
          <span className="message-symbol" aria-hidden="true">!</span>
          <div><strong>Ringkasan belum dapat dimuat</strong><p>{error}</p></div>
        </div>
      )}
      {loading ? (
        <div className="loading-state" aria-live="polite">
          <span className="loading-mark" />
          <span>Memuat ringkasan dashboard</span>
        </div>
      ) : (
        <>
          <section className="dashboard-stats" aria-label="Statistik beasiswa">
            <article className="dashboard-stat-card">
              <span className="dashboard-stat-icon" aria-hidden="true">B</span>
              <div><span className="dashboard-stat-label">Total beasiswa</span><strong>{scholarships.length}</strong></div>
              <span className="dashboard-stat-note">seluruh program</span>
            </article>
            <article className="dashboard-stat-card">
              <span className="dashboard-stat-icon organizer-stat-icon" aria-hidden="true">P</span>
              <div><span className="dashboard-stat-label">Penyelenggara</span><strong>{organizers.length}</strong></div>
              <span className="dashboard-stat-note">lembaga terdaftar</span>
            </article>
            <article className="dashboard-stat-card">
              <span className="dashboard-stat-icon active-stat-icon" aria-hidden="true">↗</span>
              <div><span className="dashboard-stat-label">Pendaftaran aktif</span><strong>{summary.activeCount}</strong></div>
              <span className="dashboard-stat-note">belum melewati tenggat</span>
            </article>
            <article className="dashboard-stat-card aid-stat-card">
              <span className="dashboard-stat-icon aid-stat-icon" aria-hidden="true">Rp</span>
              <div><span className="dashboard-stat-label">Total nilai bantuan</span><strong>{formatCurrency(summary.totalAid)}</strong></div>
              <span className="dashboard-stat-note">akumulasi nominal</span>
            </article>
          </section>

          {scholarships.length === 0 ? (
            <section className="empty-state dashboard-empty">
              <span className="empty-mark" aria-hidden="true">0</span>
              <h3>Belum ada data beasiswa untuk ditampilkan</h3>
              <p>Grafik akan terisi setelah data beasiswa tersedia.</p>
            </section>
          ) : (
            <section className="dashboard-chart-grid" aria-label="Grafik beasiswa">
              <article className="dashboard-chart-card">
                <div className="dashboard-chart-heading">
                  <div><p className="eyebrow">SEBARAN PROGRAM</p><h2>Beasiswa per jenjang</h2></div>
                  <span className="chart-badge">{summary.levelData.length} jenjang</span>
                </div>
                <HighchartsReact highcharts={Highcharts} options={levelChartOptions} />
              </article>
              <article className="dashboard-chart-card">
                <div className="dashboard-chart-heading">
                  <div><p className="eyebrow">KONTRIBUSI LEMBAGA</p><h2>Beasiswa per penyelenggara</h2></div>
                  <span className="chart-badge">Top {summary.organizerData.length}</span>
                </div>
                <HighchartsReact highcharts={Highcharts} options={organizerChartOptions} />
              </article>
            </section>
          )}
        </>
      )}
    </>
  );
}

export default Dashboard;
