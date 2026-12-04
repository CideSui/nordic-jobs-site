// Navigation and page module bootstrap (per-page logic lives in ./js/*.js)
document.querySelectorAll('.nav-item:not(.disabled-stage)').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
  });
});

document.querySelectorAll('.jump-btn[data-jump-page]').forEach(btn => {
  btn.addEventListener('click', () => {
    const nav = document.querySelector(`.nav-item[data-page="${btn.dataset.jumpPage}"]`);
    if (nav) nav.click();
  });
});

async function bootstrap() {
  const [volData, ovData, offData, methData] = await Promise.all([
    fetchDataset('volume').catch(() => null),
    fetchDataset('overview'),
    fetchDataset('official-stats'),
    fetchDataset('methodology')
  ]);
  volumeData = volData;
  overviewData = ovData;
  officialData = offData;

  initVolumePage(volumeData);
  renderOverview(overviewData, officialData);
  initOfficialQuarterlyPage(officialData.officialWindows || null);
  initJvsOjaPage(officialData.officialWindows || null);
  initOfficialStatsPage(officialData);
  renderMethodology(methData);
}

bootstrap().catch(err => {
  console.error('Failed to load dashboard data:', err);
  document.getElementById('overviewGeneratedAt').textContent = 'Error loading data: ' + err.message;
});
