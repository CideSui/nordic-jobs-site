// Now page renderer (Round C.4): manual headline, computed YoY window, 3 country cards, SE & NO grouped bar charts
function renderNowPage(nowData, copy) {
  const nowCopy = (copy && copy.nowPage) || {};
  const titles = (copy && copy.chartTitles) || {};
  const abouts = (copy && copy.aboutCharts) || {};
  const preNoteEl = document.getElementById('nowPreStartNote');
  const summarySection = document.getElementById('nowSummaryAndCountries');

  if (preNoteEl) {
    preNoteEl.style.display = '';
    preNoteEl.textContent = nowCopy.preStartNote || nowData.preStartMessage || 'Live weekly data starts 1 January 2027.';
  }

  const cards = Array.isArray(nowData.cards) ? nowData.cards : [];
  const barCharts = nowData.barCharts || {};

  const rowsHtml = cards.map(c => {
    const code = escapeHtml(c.country);
    const chart = barCharts[c.country];
    if (!chart) {
      return `
        <div class="country-row" style="grid-template-columns:1fr;">
          ${renderCountryCardHtml(c, copy)}
        </div>
      `;
    }
    const title = titles[chart.copyKey] || chart.copyKey;
    return `
      <div class="country-row">
        ${renderCountryCardHtml(c, copy)}
        <article class="chart-panel">
          <div class="chart-head">
            <h3>${escapeHtml(title)}</h3>
          </div>
          <div class="chart-box">
            <canvas id="chart-now-bar-${code}"></canvas>
          </div>
          ${renderFreshnessLine(chart.freshness)}
          ${renderAboutDetails(abouts[chart.copyKey])}
        </article>
      </div>
    `;
  }).join('');

  summarySection.innerHTML = `
    ${renderManualHeadlineHtml(copy)}
    <p class="window-label">${escapeHtml(nowData.windowLabel || '')}</p>
    ${rowsHtml}
  `;

  cards.forEach(c => {
    const chart = barCharts[c.country];
    if (chart) {
      renderGroupedBarChart('chart-now-bar-' + c.country, chart, c.country);
    }
  });
}
