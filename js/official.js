// Official statistics page renderer (Round C.4 — SE, NO, DK quarterly employer surveys)
function renderOfficialPage(official, copy) {
  const root = document.getElementById('officialContent');
  if (!root || !official) return;

  const titles = (copy && copy.chartTitles) || {};
  const abouts = (copy && copy.aboutCharts) || {};
  const countries = Array.isArray(official.countries) ? official.countries : [];

  const sectionsHtml = countries.map(c => {
    const code = escapeHtml(c.code);
    return `
      <section class="country-section" id="official-${code}">
        <h2>${escapeHtml(c.name)}</h2>
        <div class="chart-stack">
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(titles[c.copyKey] || c.copyKey)}</h3>
            </div>
            ${renderHistoryMiniCardHtml(c.card, copy, 0, c.source)}
            <div class="chart-box">
              <canvas id="chart-official-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.freshness)}
            ${renderAboutDetails(abouts[c.copyKey])}
          </article>
        </div>
      </section>
    `;
  }).join('');

  root.innerHTML = `
    <p class="window-label">${escapeHtml(official.windowLabel || '')}</p>
    ${sectionsHtml}
  `;

  countries.forEach(c => {
    renderOfficialQuarterlyChart('chart-official-' + c.code, c, c.code);
  });
}
