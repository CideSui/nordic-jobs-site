// Now page renderer (Round C.3)
function renderNowPage(nowData, copy) {
  const nowCopy = (copy && copy.nowPage) || {};
  const titles = (copy && copy.chartTitles) || {};
  const abouts = (copy && copy.aboutCharts) || {};
  const preNoteEl = document.getElementById('nowPreStartNote');
  const summarySection = document.getElementById('nowSummaryAndCountries');
  const liveContainer = document.getElementById('nowLiveContent');

  if (preNoteEl) {
    if (!nowData.hasLive2027Data) {
      preNoteEl.style.display = '';
      preNoteEl.textContent = nowCopy.preStartNote || nowData.preStartMessage || 'Live weekly data starts 1 January 2027.';
    } else {
      preNoteEl.style.display = 'none';
    }
  }

  if (nowData.showWhatWeKnowNow && nowData.whatWeKnowNow) {
    summarySection.style.display = '';
    const cards = Array.isArray(nowData.whatWeKnowNow.cards) ? nowData.whatWeKnowNow.cards : [];
    const chartsByCountry = nowData.officialCharts || {};

    const rowsHtml = cards.map(c => {
      const code = escapeHtml(c.country);
      const chart = chartsByCountry[c.country];
      const title = chart ? (titles[chart.copyKey] || chart.copyKey) : '';
      return `
        <div class="country-row">
          ${renderCountryCardHtml(c, copy)}
          ${chart ? `
          <article class="chart-panel">
            <div class="chart-head">
              <h3>${escapeHtml(title)}</h3>
            </div>
            <div class="chart-box">
              <canvas id="chart-now-official-${code}"></canvas>
            </div>
            ${renderFreshnessLine(chart.freshness)}
            ${renderAboutDetails(abouts[chart.copyKey])}
          </article>` : ''}
        </div>
      `;
    }).join('');

    summarySection.innerHTML = `
      ${renderManualHeadlineHtml(copy)}
      <p class="window-label">${escapeHtml(nowData.whatWeKnowNow.windowLabel || '')}</p>
      ${rowsHtml}
    `;

    cards.forEach(c => {
      const chart = chartsByCountry[c.country];
      if (chart) {
        renderOfficialQuarterlyChart('chart-now-official-' + c.country, chart, c.country);
      }
    });
  } else {
    summarySection.style.display = 'none';
    summarySection.innerHTML = '';
  }

  if (!nowData.hasLive2027Data) {
    liveContainer.innerHTML = renderDenmarkStatusPanel(nowData.denmark, copy);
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
        <div class="card-values">Active stock: <span class="num">${fmtNum(c.latestActiveStock)}</span> ads</div>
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
          </div>
          <div class="chart-box"><canvas id="chart-now-se-added"></canvas></div>
          ${renderFreshnessLine(se.freshness)}
          ${renderAboutDetails('Weekly new job ads in Sweden from JobTech JobStream, starting 1 January 2027. Reposts within 30 days are counted once.')}
        </article>
        <article class="chart-panel">
          <div class="chart-head">
            <h3>Active IT and Cyber-Physical job ads (weekly stock)</h3>
          </div>
          <div class="chart-box"><canvas id="chart-now-se-stock"></canvas></div>
          ${renderFreshnessLine(se.freshness)}
          ${renderAboutDetails('Number of active IT and Cyber-Physical job ads open at the end of each week in Sweden.')}
        </article>
      </div>
    </section>
    ${renderDenmarkStatusPanel(nowData.denmark, copy)}
  `;

  renderSwedenLiveCharts(se);
}

function renderDenmarkStatusPanel(dk, copy) {
  const nowCopy = (copy && copy.nowPage) || {};
  const title = nowCopy.denmarkWaitingTitle || 'Denmark: live weekly data';
  const msg = (dk && dk.statusMessage) || nowCopy.denmarkWaitingStatus || 'Waiting for data access';
  const text = nowCopy.denmarkWaitingText || 'Weekly job-ad data for Denmark will appear here once access to Jobnet is approved.';
  return `
    <section class="country-section">
      <div class="stat-card country-DK">
        <div class="card-top">
          <span class="card-country">${escapeHtml(title)}</span>
          <span class="status-pill unavailable">${escapeHtml(msg)}</span>
        </div>
        <p class="card-meta" style="margin:0;">${escapeHtml(text)}</p>
      </div>
    </section>
  `;
}

function renderSwedenLiveCharts(se) {
  const itWeekly = (se.it && se.it.weekly) || [];
  const cpWeekly = (se.cp && se.cp.weekly) || [];
  const cpByWeek = new Map(cpWeekly.map(p => [p.isoWeek, p]));
  const labels = itWeekly.map(p => p.isoWeek);

  const addedIt = itWeekly.map(p => p.added);
  const addedCp = labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).added : null));
  const lastAddedIt = itWeekly.length ? itWeekly[itWeekly.length - 1].added : null;
  const lastAddedCp = labels.length && cpByWeek.has(labels[labels.length - 1]) ? cpByWeek.get(labels[labels.length - 1]).added : null;

  const addedCanvas = document.getElementById('chart-now-se-added');
  if (addedCanvas) {
    destroyChart('chart-now-se-added');
    charts['chart-now-se-added'] = new Chart(addedCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'IT overall',
            yAxisID: 'y',
            data: addedIt,
            borderColor: COUNTRY_COLORS.SE,
            backgroundColor: COUNTRY_COLORS.SE,
            borderWidth: 2,
            pointRadius: emphasizeLastPoint(addedIt, 2),
            tension: 0.15
          },
          {
            label: 'Cyber-Physical',
            yAxisID: 'y',
            data: addedCp,
            borderColor: COUNTRY_COLORS.SE_CP,
            backgroundColor: COUNTRY_COLORS.SE_CP,
            borderWidth: 2,
            pointRadius: emphasizeLastPoint(addedCp, 2),
            tension: 0.15
          }
        ]
      },
      options: baseChartOptions({
        unit: 'ads / week',
        maxVal: maxFromValues(addedIt),
        showLegend: false,
        endLabels: lastAddedIt !== null ? [
          { datasetIndex: 0, text: `IT ${fmtNum(lastAddedIt)}`, color: COUNTRY_COLORS.SE },
          ...(lastAddedCp !== null ? [{ datasetIndex: 1, text: `CP ${fmtNum(lastAddedCp)}`, color: COUNTRY_COLORS.SE_CP }] : [])
        ] : [],
        rightPad: 110
      })
    });
  }

  const stockIt = itWeekly.map(p => p.activeStock);
  const stockCp = labels.map(w => (cpByWeek.has(w) ? cpByWeek.get(w).activeStock : null));
  const lastStockIt = itWeekly.length ? itWeekly[itWeekly.length - 1].activeStock : null;
  const lastStockCp = labels.length && cpByWeek.has(labels[labels.length - 1]) ? cpByWeek.get(labels[labels.length - 1]).activeStock : null;

  const stockCanvas = document.getElementById('chart-now-se-stock');
  if (stockCanvas) {
    destroyChart('chart-now-se-stock');
    charts['chart-now-se-stock'] = new Chart(stockCanvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'IT overall',
            yAxisID: 'y',
            data: stockIt,
            borderColor: COUNTRY_COLORS.SE,
            backgroundColor: COUNTRY_COLORS.SE,
            borderWidth: 2,
            pointRadius: emphasizeLastPoint(stockIt, 2),
            tension: 0.15
          },
          {
            label: 'Cyber-Physical',
            yAxisID: 'y',
            data: stockCp,
            borderColor: COUNTRY_COLORS.SE_CP,
            backgroundColor: COUNTRY_COLORS.SE_CP,
            borderWidth: 2,
            pointRadius: emphasizeLastPoint(stockCp, 2),
            tension: 0.15
          }
        ]
      },
      options: baseChartOptions({
        unit: 'active ads',
        maxVal: maxFromValues(stockIt),
        showLegend: false,
        endLabels: lastStockIt !== null ? [
          { datasetIndex: 0, text: `IT ${fmtNum(lastStockIt)}`, color: COUNTRY_COLORS.SE },
          ...(lastStockCp !== null ? [{ datasetIndex: 1, text: `CP ${fmtNum(lastStockCp)}`, color: COUNTRY_COLORS.SE_CP }] : [])
        ] : [],
        rightPad: 110
      })
    });
  }
}
