// History 2023-2026 page renderer (Round C.4 — job-ad series only; official surveys on Official page)
function renderHistoryPage(history, copy) {
  const titles = (copy && copy.chartTitles) || {};
  const abouts = (copy && copy.aboutCharts) || {};
  const labels = (copy && copy.cardLabels) || {};

  const root = document.getElementById('historyCountries');
  if (!root) return;
  const countries = Array.isArray(history.countries) ? history.countries : [];

  const sectionsHtml = countries.map(c => {
    const code = escapeHtml(c.code);
    const hasWeekly = Boolean(c.weeklyAds && Array.isArray(c.weeklyAds.points) && c.weeklyAds.points.length);
    const hasMonthly = Boolean(c.monthlyAds && Array.isArray(c.monthlyAds.points) && c.monthlyAds.points.length);
    const hasShare = Boolean(c.itShare && Array.isArray(c.itShare.points) && c.itShare.points.length);

    return `
      <section class="country-section" id="history-${code}">
        <h2>${escapeHtml(c.name)}</h2>
        <div class="chart-stack">
          ${hasWeekly ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(titles[c.weeklyAds.copyKey] || c.weeklyAds.copyKey)}</h3>
            </div>
            <div class="mini-cards-pair">
              ${renderHistoryMiniCardHtml(c.weeklyAds.card, copy, 0, labels.seSource || 'New IT job ads (JobTech)')}
              ${renderHistoryMiniCardHtml(c.weeklyAds.cpCard, copy, 0, labels.cpSource || 'Cyber-Physical job ads (JobTech)')}
            </div>
            <div class="chart-box">
              <canvas id="chart-ads-weekly-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.weeklyAds.freshness)}
            ${renderAboutDetails(abouts[c.weeklyAds.copyKey])}
          </article>` : ''}
          ${hasMonthly ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(titles[c.monthlyAds.copyKey] || c.monthlyAds.copyKey)}</h3>
            </div>
            ${renderHistoryMiniCardHtml(c.monthlyAds.card, copy, 0, labels.noSource || 'New IT job ads (NAV, incl. FINN.no)')}
            <div class="chart-box">
              <canvas id="chart-ads-monthly-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.monthlyAds.freshness)}
            ${renderAboutDetails(abouts[c.monthlyAds.copyKey])}
          </article>` : ''}
          ${hasShare ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(titles[c.itShare.copyKey] || 'Is IT falling faster than the job market as a whole?')}</h3>
            </div>
            ${renderHistoryMiniCardHtml(c.itShare.card, copy, 1)}
            <div class="chart-box">
              <canvas id="chart-it-share-${code}"></canvas>
            </div>
            ${renderFreshnessLine(c.itShare.freshness)}
            ${renderAboutDetails(abouts[c.itShare.copyKey])}
          </article>` : ''}
        </div>
      </section>
    `;
  }).join('');

  root.innerHTML = `
    <p class="window-label">${escapeHtml(history.windowLabel || '')}</p>
    ${sectionsHtml}
  `;

  countries.forEach(c => {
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
  const itVals = pts.map(p => p.it4wMa);
  const cpVals = pts.map(p => p.cp4wMa);
  const lastPt = pts[pts.length - 1];

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.isoWeek),
      datasets: [
        {
          label: 'IT overall',
          yAxisID: 'y',
          data: itVals,
          borderColor: COUNTRY_COLORS.SE,
          backgroundColor: COUNTRY_COLORS.SE,
          borderWidth: 2,
          pointRadius: emphasizeLastPoint(itVals, 0),
          pointHoverRadius: 4,
          tension: 0.2
        },
        {
          label: 'Cyber-Physical',
          yAxisID: 'y',
          data: cpVals,
          borderColor: COUNTRY_COLORS.SE_CP,
          backgroundColor: COUNTRY_COLORS.SE_CP,
          borderWidth: 2,
          pointRadius: emphasizeLastPoint(cpVals, 0),
          pointHoverRadius: 4,
          tension: 0.2
        }
      ]
    },
    options: baseChartOptions({
      unit: weeklyAds.unit,
      yAxis: weeklyAds.yAxis || null,
      maxVal: maxFromValues(itVals),
      showLegend: false,
      endLabels: lastPt ? [
        { datasetIndex: 0, text: `IT ${fmtNum(lastPt.it4wMa)}`, color: COUNTRY_COLORS.SE },
        { datasetIndex: 1, text: `CP ${fmtNum(lastPt.cp4wMa)}`, color: COUNTRY_COLORS.SE_CP }
      ] : [],
      rightPad: 112
    })
  });
}

function formatThreeMonthSpan(pts, idx) {
  const abbr = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const mStart = parseInt(String(pts[idx - 2].period).slice(5, 7), 10);
  const mEnd = parseInt(String(pts[idx].period).slice(5, 7), 10);
  return `${abbr[mStart - 1] || ''}–${abbr[mEnd - 1] || ''}`;
}

function renderMonthlyHistoryChart(code, monthlyAds) {
  const canvasId = 'chart-ads-monthly-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = monthlyAds.points || [];
  const rawVals = pts.map(p => p.value);
  const maVals = pts.map(p => p.ma3m);
  const lastPt = pts[pts.length - 1];

  const opts = baseChartOptions({
    unit: monthlyAds.unit,
    yAxis: monthlyAds.yAxis || null,
    maxVal: maxFromValues(rawVals),
    showLegend: true,
    endLabels: lastPt ? [
      { datasetIndex: 0, text: `${fmtNum(lastPt.ma3m)} (3-mo avg)`, color: COUNTRY_COLORS.NO_MA }
    ] : [],
    rightPad: 136
  });
  opts.plugins.legend.labels.boxWidth = 22;
  opts.plugins.tooltip.itemSort = (a, b) => b.datasetIndex - a.datasetIndex;
  opts.plugins.tooltip.callbacks = {
    label(ctx) {
      const idx = ctx.dataIndex;
      if (ctx.datasetIndex === 1) {
        return `Single month: ${fmtNum(ctx.parsed.y)}`;
      }
      if (ctx.parsed.y === null || ctx.parsed.y === undefined || idx < 2) {
        return null;
      }
      return `Average of the last 3 months (${formatThreeMonthSpan(pts, idx)}): ${fmtNum(ctx.parsed.y)}`;
    },
    afterBody(items) {
      if (!items || !items.length) return [];
      const idx = items[0].dataIndex;
      if (idx < 2 || maVals[idx] === null || maVals[idx] === undefined) {
        return ['Average: not enough months yet'];
      }
      return [];
    }
  };

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.period),
      datasets: [
        {
          label: 'Average of the last 3 months',
          yAxisID: 'y',
          order: 0,
          data: maVals,
          borderColor: COUNTRY_COLORS.NO_MA,
          backgroundColor: COUNTRY_COLORS.NO_MA,
          borderWidth: 2.4,
          borderDash: [],
          pointRadius: emphasizeLastPoint(maVals, 0),
          pointHoverRadius: 4,
          tension: 0.2
        },
        {
          label: 'Single month',
          yAxisID: 'y',
          order: 1,
          data: rawVals,
          borderColor: COUNTRY_COLORS.NO_RAW,
          backgroundColor: COUNTRY_COLORS.NO_RAW,
          borderWidth: 1.2,
          borderDash: [4, 4],
          pointRadius: 0,
          pointHoverRadius: 4,
          tension: 0.15
        }
      ]
    },
    options: opts
  });
}

function renderItShareChart(code, itShare) {
  const canvasId = 'chart-it-share-' + code;
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  destroyChart(canvasId);

  const pts = itShare.points || [];
  const vals = pts.map(p => p.sharePct);
  const color = COUNTRY_COLORS[code] || ACCENT_TERRACOTTA;
  const lastPt = pts[pts.length - 1];

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: {
      labels: pts.map(p => p.period),
      datasets: [
        {
          label: 'IT share',
          yAxisID: 'y',
          data: vals,
          borderColor: color,
          backgroundColor: color,
          borderWidth: 2,
          pointRadius: emphasizeLastPoint(vals, 2.5),
          pointHoverRadius: 5,
          tension: 0.15
        }
      ]
    },
    options: baseChartOptions({
      unit: itShare.unit,
      yAxis: itShare.yAxis || null,
      maxVal: maxFromValues(vals),
      valueDecimals: 1,
      showLegend: false,
      endLabels: lastPt ? [
        { datasetIndex: 0, text: `${fmtNum(lastPt.sharePct, 1)}% · ${lastPt.period}`, color }
      ] : [],
      rightPad: 124
    })
  });
}
