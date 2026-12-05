// Now (2027+ live weekly data) page renderer (C6)
function renderNowPage(nowData) {
  const banner = document.getElementById('nowNoticeBanner');
  const liveContainer = document.getElementById('nowLiveContent');

  if (nowData.showWhatWeKnowNow && nowData.whatWeKnowNow) {
    renderWhatWeKnowNow('nowWhatWeKnow', nowData.whatWeKnowNow);
  } else {
    renderWhatWeKnowNow('nowWhatWeKnow', null);
  }

  if (!nowData.hasLive2027Data) {
    banner.style.display = '';
    banner.innerHTML = `
      <strong>${escapeHtml(nowData.preStartMessage || 'Live weekly data starts 1 January 2027')}</strong>
      <p>Until live 2027 weekly data arrives, the summary above shows the latest break-free official records.</p>
    `;
    liveContainer.innerHTML = renderDenmarkStatusPanel(nowData.denmark);
    return;
  }

  banner.style.display = 'none';
  const se = nowData.sweden || {};
  const cards = Array.isArray(se.cards) ? se.cards : [];
  const cardsHtml = cards.map(c => {
    const statusCls = escapeHtml(c.status || 'stable');
    const detail = c.changePct !== null && c.changePct !== undefined
      ? `Last 4 weeks: ${fmtNum(c.last4wAdded)} vs previous 4 weeks: ${fmtNum(c.prev4wAdded)}`
      : `Weeks collected: ${fmtNum(c.weeksAvailable)} (8 weeks needed for 4w comparison)`;
    return `
      <article class="stat-card">
        <div class="card-top">
          <span class="card-country">${escapeHtml(c.title)}</span>
          <span class="status-pill ${statusCls}">${escapeHtml(c.statusLabel)}</span>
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
          ${renderAboutDetails('Weekly new job ads in Sweden from JobTech JobStream, starting 1 January 2027. Reposts within 30 days are counted once.')}
        </article>
        <article class="chart-panel">
          <div class="chart-head">
            <h3>Active IT and Cyber-Physical job ads (weekly stock)</h3>
            <span class="chart-unit">active ads</span>
          </div>
          <div class="chart-box"><canvas id="chart-now-se-stock"></canvas></div>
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
      <h2>Denmark</h2>
      <div class="stat-card">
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
            borderColor: INK_DARK,
            backgroundColor: INK_DARK,
            borderWidth: 2,
            pointRadius: 2,
            tension: 0.15
          },
          {
            label: 'Cyber-Physical, part of IT (added / week)',
            data: labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).added : null)),
            borderColor: ACCENT_CLAY,
            backgroundColor: ACCENT_CLAY,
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
            borderColor: INK_DARK,
            backgroundColor: INK_DARK,
            borderWidth: 2,
            pointRadius: 2,
            tension: 0.15
          },
          {
            label: 'Cyber-Physical, part of IT (active stock)',
            data: labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).activeStock : null)),
            borderColor: ACCENT_CLAY,
            backgroundColor: ACCENT_CLAY,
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
