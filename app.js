// Navigation, hash routing (/#now, /#history, /#official, /#about), site_copy.json loader, and bootstrap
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

function applyCopyLabels(copy) {
  if (!copy) return;
  if (copy.siteTitle) {
    const el = document.getElementById('siteTitleLink');
    if (el) el.textContent = copy.siteTitle;
  }
  if (copy.siteSubtitle) {
    const el = document.getElementById('siteSubtitleText');
    if (el) el.textContent = copy.siteSubtitle;
  }
  if (copy.nav) {
    const nowBtn = document.getElementById('navNowBtn');
    const histBtn = document.getElementById('navHistoryBtn');
    const offBtn = document.getElementById('navOfficialBtn');
    const aboutBtn = document.getElementById('navAboutBtn');
    if (nowBtn && copy.nav.now) nowBtn.textContent = copy.nav.now;
    if (histBtn && copy.nav.history) histBtn.textContent = copy.nav.history;
    if (offBtn && copy.nav.official) offBtn.textContent = copy.nav.official;
    if (aboutBtn && copy.nav.about) aboutBtn.textContent = copy.nav.about;
  }
  if (copy.nowPage && copy.nowPage.heading) {
    const el = document.getElementById('nowHeading');
    if (el) el.textContent = copy.nowPage.heading;
  }
  if (copy.historyPage) {
    const h = document.getElementById('historyHeading');
    const l = document.getElementById('historyLead');
    if (h && copy.historyPage.heading) h.textContent = copy.historyPage.heading;
    if (l && copy.historyPage.lead) l.textContent = copy.historyPage.lead;
  }
  if (copy.officialPage) {
    const h = document.getElementById('officialHeading');
    const l = document.getElementById('officialLead');
    if (h && copy.officialPage.heading) h.textContent = copy.officialPage.heading;
    if (l && copy.officialPage.lead) l.textContent = copy.officialPage.lead;
  }
  if (copy.aboutPage) {
    const h = document.getElementById('aboutHeading');
    const l = document.getElementById('aboutLead');
    if (h && copy.aboutPage.heading) h.textContent = copy.aboutPage.heading;
    if (l && copy.aboutPage.lead) l.textContent = copy.aboutPage.lead;
  }
}

async function bootstrap() {
  showPage(resolvePageFromHash(), false);

  const [copyData, nowData, historyData, officialData, aboutData] = await Promise.all([
    fetch('./site_copy.json').then(r => (r.ok ? r.json() : {})).catch(() => ({})),
    fetchDataset('now'),
    fetchDataset('history'),
    fetchDataset('official'),
    fetchDataset('about')
  ]);

  applyCopyLabels(copyData);
  renderNowPage(nowData, copyData);
  renderHistoryPage(historyData, copyData);
  renderOfficialPage(officialData, copyData);
  renderAboutPage(aboutData, copyData);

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
