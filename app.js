// Navigation and dataset bootstrap for the 2-page + About site
function showPage(pageName) {
  const target = document.getElementById('page-' + pageName) ? pageName : 'now';
  document.querySelectorAll('.nav-link, .footer-link').forEach(el => {
    el.classList.toggle('active', el.dataset.page === target);
  });
  document.querySelectorAll('.page').forEach(p => {
    p.classList.toggle('active', p.id === 'page-' + target);
  });
  if (window.location.hash !== '#' + target) {
    history.replaceState(null, '', '#' + target);
  }
}

document.querySelectorAll('[data-page]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showPage(el.dataset.page);
    window.scrollTo({ top: 0, behavior: 'auto' });
  });
});

async function bootstrap() {
  const [nowData, historyData, aboutData] = await Promise.all([
    fetchDataset('now'),
    fetchDataset('history'),
    fetchDataset('about')
  ]);

  renderNowPage(nowData);
  renderHistoryPage(historyData);
  renderAboutPage(aboutData);

  const footerUpdated = document.getElementById('footerUpdated');
  if (footerUpdated) {
    footerUpdated.textContent = `Updated ${nowData.generatedAtCopenhagen || nowData.generatedAtUtc || '—'}`;
  }

  const initialHash = (window.location.hash || '#now').replace('#', '');
  showPage(initialHash);
}

bootstrap().catch(err => {
  console.error('Failed to load site data:', err);
  const footerUpdated = document.getElementById('footerUpdated');
  if (footerUpdated) {
    footerUpdated.textContent = 'Error loading data';
  }
});
