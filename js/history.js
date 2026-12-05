// History 2023-2026 page renderer (C5)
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
            ${renderAboutDetails(c.monthlyAds.aboutChart)}
          </article>` : ''}
        </div>
      </section>
    `;
  }).join('');

  countries.forEach(c => {
    renderOfficialQuarterlyChart(c.code, c.officialQuarterly, sharedYMax);
    if (c.weeklyAds && Array.isArray(c.weeklyAds.points) && c.weeklyAds.points.length) {
      renderWeeklyHistoryChart(c.code, c.weeklyAds);
    }
    if (c.monthlyAds && Array.isArray(c.monthlyAds.points) && c.monthlyAds.points.length) {
      renderMonthlyHistoryChart(c.code, c.monthlyAds);
    }
  });
}

function renderOfficialQuarterlyChart(code, official, sharedYMax) {
  const canvasId = 'chart-official-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const segments = official.segments || [];
  const labelSet = new Set();
  segments.forEach(seg => (seg.points || []).forEach(p => labelSet.add(p.period)));
  const labels = Array.from(labelSet).sort();

  const colors = [INK_MUTED, ACCENT_CLAY];
  const datasets = segments.map((seg, idx) => {
    const byPeriod = new Map((seg.points || []).map(p => [p.period, p.value]));
    const color = segments.length === 1 ? ACCENT_CLAY : colors[idx % colors.length];
    return {
      label: seg.label,
      data: labels.map(p => (byPeriod.has(p) ? byPeriod.get(p) : null)),
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.2,
      pointRadius: 3,
      pointHoverRadius: 5,
      spanGaps: false,
      tension: 0.15
    };
  });

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: { labels, datasets },
    options: baseChartOptions({
      unit: official.unit,
      yMax: sharedYMax,
      breaks: official.breaks || []
    })
  });
}

function renderWeeklyHistoryChart(code, weeklyAds) {
  const canvasId = 'chart-ads-weekly-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = weeklyAds.points || [];
  const labels = pts.map(p => p.isoWeek);
  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'IT overall (4-week average)',
          data: pts.map(p => p.it4wMa),
          borderColor: INK_DARK,
          backgroundColor: INK_DARK,
          borderWidth: 2.2,
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.2
        },
        {
          label: 'Cyber-Physical, part of IT (4-week average)',
          data: pts.map(p => p.cp4wMa),
          borderColor: ACCENT_CLAY,
          backgroundColor: ACCENT_CLAY,
          borderWidth: 2.2,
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
  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.period),
      datasets: [
        {
          label: 'NAV Ikt-yrker (new IT vacancies)',
          data: pts.map(p => p.value),
          borderColor: GREEN_MUTED,
          backgroundColor: GREEN_MUTED,
          borderWidth: 2.2,
          pointRadius: 2,
          pointHoverRadius: 4,
          tension: 0.15
        }
      ]
    },
    options: baseChartOptions({ unit: monthlyAds.unit })
  });
}
