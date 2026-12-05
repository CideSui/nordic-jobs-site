// History 2023-2026 page renderer (C5 / C.1)
function renderHistoryPage(history) {
  renderWhatWeKnowNow('historyWhatWeKnow', history.whatWeKnowNow);

  const root = document.getElementById('historyCountries');
  if (!root) return;
  const countries = Array.isArray(history.countries) ? history.countries : [];
  const sharedYMax = history.sharedOfficialQuarterlyYMax || null;

  root.innerHTML = countries.map(c => {
    const code = escapeHtml(c.code);
    const hasWeekly = Boolean(c.weeklyAds && Array.isArray(c.weeklyAds.points) && c.weeklyAds.points.length);
    const hasMonthly = Boolean(c.monthlyAds && Array.isArray(c.monthlyAds.points) && c.monthlyAds.points.length);
    const hasShare = Boolean(c.itShare && Array.isArray(c.itShare.points) && c.itShare.points.length);

    return `
      <section class="country-section" id="history-${code}">
        <h2>${escapeHtml(c.name)}</h2>
        <div class="chart-stack">
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(c.officialQuarterly.title)}</h3>
              <span class="chart-unit">${escapeHtml(c.officialQuarterly.unit)}</span>
            </div>
            <div class="chart-box">
              <canvas id="chart-official-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.officialQuarterly.freshness)}
            ${renderAboutDetails(c.officialQuarterly.aboutChart)}
          </article>
          ${hasWeekly ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(c.weeklyAds.title)}</h3>
              <span class="chart-unit">${escapeHtml(c.weeklyAds.unit)}</span>
            </div>
            <div class="chart-box">
              <canvas id="chart-ads-weekly-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.weeklyAds.freshness)}
            ${renderAboutDetails(c.weeklyAds.aboutChart)}
          </article>` : ''}
          ${hasMonthly ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(c.monthlyAds.title)}</h3>
              <span class="chart-unit">${escapeHtml(c.monthlyAds.unit)}</span>
            </div>
            <div class="chart-box">
              <canvas id="chart-ads-monthly-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.monthlyAds.freshness)}
            ${renderAboutDetails(c.monthlyAds.aboutChart)}
          </article>` : ''}
          ${hasShare ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(c.itShare.title)}</h3>
              <span class="chart-unit">${escapeHtml(c.itShare.unit)}</span>
            </div>
            <div class="chart-box">
              <canvas id="chart-it-share-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.itShare.freshness)}
            ${renderAboutDetails(c.itShare.aboutChart)}
          </article>` : ''}
        </div>
      </section>
    `;
  }).join('');

  countries.forEach(c => {
    renderOfficialQuarterlyChart('chart-official-' + c.code, c.officialQuarterly, sharedYMax, c.code);
    if (c.weeklyAds && Array.isArray(c.weeklyAds.points) && c.weeklyAds.points.length) {
      renderWeeklyHistoryChart(c.code, c.weeklyAds);
    }
    if (c.monthlyAds && Array.isArray(c.monthlyAds.points) && c.monthlyAds.points.length) {
      renderMonthlyHistoryChart(c.code, c.monthlyAds);
    }
    if (c.itShare && Array.isArray(c.itShare.points) && c.itShare.points.length) {
      renderItShareChart(c.code, c.itShare);
    }
  });
}

function renderWeeklyHistoryChart(code, weeklyAds) {
  const canvasId = 'chart-ads-weekly-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = weeklyAds.points || [];
  const color = COUNTRY_COLORS[code] || INK_DARK;
  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.isoWeek),
      datasets: [
        {
          label: 'IT overall (4-week average)',
          data: pts.map(p => p.it4wMa),
          borderColor: color,
          backgroundColor: color,
          borderWidth: 2.2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.2
        },
        {
          label: 'Cyber-Physical, part of IT (4-week average)',
          data: pts.map(p => p.cp4wMa),
          borderColor: ACCENT_TERRACOTTA,
          backgroundColor: ACCENT_TERRACOTTA,
          borderWidth: 2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.2
        }
      ]
    },
    options: baseChartOptions({ unit: weeklyAds.unit })
  });
}

function renderMonthlyHistoryChart(code, monthlyAds) {
  const canvasId = 'chart-ads-monthly-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = monthlyAds.points || [];
  const color = COUNTRY_COLORS[code] || INK_DARK;
  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.period),
      datasets: [
        {
          label: 'NAV Ikt-yrker (monthly)',
          data: pts.map(p => p.value),
          borderColor: color,
          backgroundColor: color,
          borderWidth: 1.8,
          pointRadius: 2,
          pointHoverRadius: 4,
          tension: 0.15
        },
        {
          label: '3-month moving average',
          data: pts.map(p => p.ma3m),
          borderColor: INK_DARK,
          backgroundColor: INK_DARK,
          borderWidth: 1.5,
          borderDash: [4, 3],
          pointRadius: 0,
          pointHoverRadius: 3,
          tension: 0.2
        }
      ]
    },
    options: baseChartOptions({ unit: monthlyAds.unit })
  });
}

function renderItShareChart(code, itShare) {
  const canvasId = 'chart-it-share-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = itShare.points || [];
  const color = COUNTRY_COLORS[code] || ACCENT_TERRACOTTA;
  const datasets = [
    {
      label: 'IT share of all job ads (%)',
      data: pts.map(p => p.sharePct),
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.2,
      pointRadius: pts.length <= 10 ? 4 : 1.5,
      pointHoverRadius: 5,
      tension: 0.15
    }
  ];
  if (pts.some(p => p.ma3m !== undefined && p.ma3m !== null)) {
    datasets.push({
      label: '3-month moving average (%)',
      data: pts.map(p => p.ma3m),
      borderColor: INK_DARK,
      backgroundColor: INK_DARK,
      borderWidth: 1.5,
      borderDash: [4, 3],
      pointRadius: 0,
      pointHoverRadius: 3,
      tension: 0.2
    });
  }

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: { labels: pts.map(p => p.period), datasets },
    options: baseChartOptions({ unit: '%', valueDecimals: 1 })
  });
}
