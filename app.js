// Navigation, hash routing (/#now, /#history, /#about), and dataset bootstrap
function resolvePageFromHash() {
  const raw = (window.location.hash || '#now').replace(/^#/, '').trim().toLowerCase();
  return document.getElementById('page-' + raw) ? raw : 'now';
}

function showPage(pageName, updateHash = true) {
  const target = document.getElementById('page-' + pageName) ? pageName : 'now';
  document.querySelectorAll('.nav-btn, .footer-link').forEach(el => {
    el.classList.toggle('active', el.dataset.page === target);
  });
  document.querySelectorAll('.page').forEach(p => {
    p.classList.toggle('active', p.id === 'page-' + target);
  });
  if (updateHash && window.location.hash !== '#' + target) {
    window.location.hash = '#' + target;
  }
}

document.querySelectorAll('[data-page]').forEach(el => {
  el.addEventListener('click', e => {
    e.preventDefault();
    showPage(el.dataset.page, true);
    window.scrollTo({ top: 0, behavior: 'auto' });
  });
});

window.addEventListener('hashchange', () => {
  showPage(resolvePageFromHash(), false);
});

async function bootstrap() {
  showPage(resolvePageFromHash(), false);

  const [nowData, historyData, aboutData] = await Promise.all([
    fetchDataset('now'),
    fetchDataset('history'),
    fetchDataset('about')
  ]);

  if (nowData.siteTitle) {
    const titleEl = document.getElementById('siteTitleLink');
    if (titleEl) titleEl.textContent = nowData.siteTitle;
  }
  if (nowData.siteSubtitle) {
    const subEl = document.getElementById('siteSubtitleText');
    if (subEl) subEl.textContent = nowData.siteSubtitle;
  }

  renderNowPage(nowData);
  renderHistoryPage(historyData);
  renderAboutPage(aboutData);

  const footerUpdated = document.getElementById('footerUpdated');
  if (footerUpdated) {
    footerUpdated.textContent = `Updated ${nowData.generatedAtCopenhagen || nowData.generatedAtUtc || '—'}`;
  }
}

bootstrap().catch(err => {
  console.error('Failed to load site data:', err);
  const footerUpdated = document.getElementById('footerUpdated');
  if (footerUpdated) {
    footerUpdated.textContent = 'Error loading data';
  }
});
