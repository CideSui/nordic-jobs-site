// Now page renderer (C6 / C.1)
function renderNowPage(nowData) {
  const banner = document.getElementById('nowNoticeBanner');
  const summarySection = document.getElementById('nowSummaryAndCountries');
  const liveContainer = document.getElementById('nowLiveContent');

  if (!nowData.hasLive2027Data) {
    banner.style.display = '';
    banner.innerHTML = `
      <strong>${escapeHtml(nowData.preStartMessage || 'Live weekly data starts 1 January 2027')}</strong>
      <p>Until live 2027 weekly data arrives, the cards and charts below show the latest official records.</p>
    `;
  } else {
    banner.style.display = 'none';
  }

  if (nowData.showWhatWeKnowNow && nowData.whatWeKnowNow) {
    summarySection.style.display = '';
    const cards = Array.isArray(nowData.whatWeKnowNow.cards) ? nowData.whatWeKnowNow.cards : [];
    const chartsByCountry = nowData.officialCharts || {};
    const sharedYMax = nowData.sharedOfficialQuarterlyYMax || null;

    const rowsHtml = cards.map(c => {
      const code = escapeHtml(c.country);
      const chart = chartsByCountry[c.country];
      return `
        <div class="country-row">
          ${renderCountryCardHtml(c)}
          ${chart ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(chart.title)}</h3>
              <span class="chart-unit">${escapeHtml(chart.unit)}</span>
            </div>
            <div class="chart-box">
              <canvas id="chart-now-official-${code}"></canvas>
            </div>
            ${renderFreshnessLine(chart.freshness)}
            ${renderAboutDetails(chart.aboutChart)}
          </article>` : ''}
        </div>
      `;
    }).join('');

    summarySection.innerHTML = `
      ${renderSummaryParagraphHtml(nowData.whatWeKnowNow)}
      ${rowsHtml}
    `;

    cards.forEach(c => {
      const chart = chartsByCountry[c.country];
      if (chart) {
        renderOfficialQuarterlyChart('chart-now-official-' + c.country, chart, sharedYMax, c.country);
      }
    });
  } else {
    summarySection.style.display = 'none';
    summarySection.innerHTML = '';
  }

  if (!nowData.hasLive2027Data) {
    liveContainer.innerHTML = renderDenmarkStatusPanel(nowData.denmark);
    return;
  }

  const se = nowData.sweden || {};
  const cards = Array.isArray(se.cards) ? se.cards : [];
  const cardsHtml = cards.map(c => {
    const statusCls = escapeHtml(c.status || 'stable');
    const arrow = statusArrow(c.status);
    const badgeText = arrow ? `${arrow} ${c.statusLabel}` : c.statusLabel;
    const detail = c.changePct !== null && c.changePct !== undefined
      ? `Last 4 weeks: ${fmtNum(c.last4wAdded)} vs previous 4 weeks: ${fmtNum(c.prev4wAdded)}`
      : `Weeks collected: ${fmtNum(c.weeksAvailable)} (8 weeks needed for 4w comparison)`;
    return `
      <article class="stat-card country-SE">
        <div class="card-top">
          <span class="card-country">${escapeHtml(c.title)}</span>
          <span class="status-pill ${statusCls}">${escapeHtml(badgeText)}</span>
        </div>
        <div class="big-pct ${statusCls}">${escapeHtml(fmtSignedPct(c.changePct))}</div>
        <div class="card-values">Active stock: ${fmtNum(c.latestActiveStock)} ads</div>
        <div class="card-meta">${escapeHtml(detail)}</div>
      </article>
    `;
  }).join('');

  liveContainer.innerHTML = `
    <section class="country-section">
      <h2>Sweden — Weekly job ads (from 1 January 2027)</h2>
      <div class="cards-grid two-col" style="margin-bottom:24px;">${cardsHtml}</div>
      <div class="chart-stack">
        <article class="chart-panel">
          <div class="chart-head">
            <h3>New IT and Cyber-Physical job ads added per week</h3>
            <span class="chart-unit">ads added / week</span>
          </div>
          <div class="chart-box"><canvas id="chart-now-se-added"></canvas></div>
          ${renderFreshnessLine(se.freshness)}
          ${renderAboutDetails('Weekly new job ads in Sweden from JobTech JobStream, starting 1 January 2027. Reposts within 30 days are counted once.')}
        </article>
        <article class="chart-panel">
          <div class="chart-head">
            <h3>Active IT and Cyber-Physical job ads (weekly stock)</h3>
            <span class="chart-unit">active ads</span>
          </div>
          <div class="chart-box"><canvas id="chart-now-se-stock"></canvas></div>
          ${renderFreshnessLine(se.freshness)}
          ${renderAboutDetails('Number of active IT and Cyber-Physical job ads open at the end of each week in Sweden.')}
        </article>
      </div>
    </section>
    ${renderDenmarkStatusPanel(nowData.denmark)}
  `;

  renderSwedenLiveCharts(se);
}

function renderDenmarkStatusPanel(dk) {
  const msg = dk && dk.statusMessage ? dk.statusMessage : 'Waiting for data access';
  return `
    <section class="country-section">
      <h2>Denmark (live weekly feed)</h2>
      <div class="stat-card country-DK">
        <div class="card-top">
          <span class="card-country">Denmark (Jobnet)</span>
          <span class="status-pill unavailable">${escapeHtml(msg)}</span>
        </div>
        <p class="card-meta" style="margin:0;">Live weekly collection for Denmark will appear here once Jobnet access is enabled.</p>
      </div>
    </section>
  `;
}

function renderSwedenLiveCharts(se) {
  const itWeekly = (se.it && se.it.weekly) || [];
  const cpWeekly = (se.cp && se.cp.weekly) || [];
  const cpByWeek = new Map(cpWeekly.map(p => [p.isoWeek, p]));
  const labels = itWeekly.map(p => p.isoWeek);

  const addedCanvas = document.getElementById('chart-now-se-added');
  if (addedCanvas) {
    destroyChart('chart-now-se-added');
    charts['chart-now-se-added'] = new Chart(addedCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'IT overall (added / week)',
            data: itWeekly.map(p => p.added),
            borderColor: COUNTRY_COLORS.SE,
            backgroundColor: COUNTRY_COLORS.SE,
            borderWidth: 2.2,
            pointRadius: 2,
            tension: 0.15
          },
          {
            label: 'Cyber-Physical, part of IT (added / week)',
            data: labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).added : null)),
            borderColor: ACCENT_TERRACOTTA,
            backgroundColor: ACCENT_TERRACOTTA,
            borderWidth: 2,
            pointRadius: 2,
            tension: 0.15
          }
        ]
      },
      options: baseChartOptions({ unit: 'ads / week' })
    });
  }

  const stockCanvas = document.getElementById('chart-now-se-stock');
  if (stockCanvas) {
    destroyChart('chart-now-se-stock');
    charts['chart-now-se-stock'] = new Chart(stockCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'IT overall (active stock)',
            data: itWeekly.map(p => p.activeStock),
            borderColor: COUNTRY_COLORS.SE,
            backgroundColor: COUNTRY_COLORS.SE,
            borderWidth: 2.2,
            pointRadius: 2,
            tension: 0.15
          },
          {
            label: 'Cyber-Physical, part of IT (active stock)',
            data: labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).activeStock : null)),
            borderColor: ACCENT_TERRACOTTA,
            backgroundColor: ACCENT_TERRACOTTA,
            borderWidth: 2,
            pointRadius: 2,
            tension: 0.15
          }
        ]
      },
      options: baseChartOptions({ unit: 'active ads' })
    });
  }
}
