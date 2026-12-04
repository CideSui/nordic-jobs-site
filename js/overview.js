// Page 2: Overview (5 Countries)
function renderOverview(ov, off) {
  document.getElementById('overviewPhaseEyebrow').textContent = ov.phase || 'Phase 1 · Overview v1';
  document.getElementById('overviewGeneratedAt').textContent =
    `Built: ${ov.generatedAtCopenhagen || fmtDateShort(ov.generatedAtUtc)}`;

  const q1 = ov.question1 || {};
  const q2 = ov.question2 || {};
  const linesHtml = (q1.countryLines || []).map(l => `
    <li>
      <span class="dot" style="background:${COUNTRY_COLORS[l.country] || '#64748b'};margin-right:5px"></span>
      ${l.renderedLine}
    </li>
  `).join('');

  document.getElementById('overviewAnswerCards').innerHTML = `
    <div class="answer-card">
      <div class="answer-q">${q1.question || '1. Is the number of IT vacancies falling?'}</div>
      <div class="answer-headline">${q1.headline || '—'}</div>
      <ul class="country-lines-list">${linesHtml}</ul>
      <div class="answer-detail" style="font-size:12px"><em>${q1.nicheStatus || ''}</em></div>
      <div class="badge-group">
        <span class="badge tier1">Tier 1 Official Surveys</span>
        <span class="badge tier2">Tier 2 Eurostat OJA (Exp.)</span>
      </div>
    </div>
    <div class="answer-card pending">
      <div class="answer-q">${q2.question || '2. Are candidate requirements rising?'}</div>
      <div class="answer-headline">${q2.headline || 'Pending Phase 5'}</div>
      <div class="answer-detail">${q2.detail || ''}</div>
      <div class="badge-group">
        <span class="badge neutral">Zero fabricated numbers · Mix-adjusted index starts Phase 5</span>
      </div>
    </div>
  `;

  const grid = document.getElementById('overviewCountryGrid');
  const countries = ov.countries || [];
  grid.innerHTML = countries.map(c => {
    const color = COUNTRY_COLORS[c.code] || '#1d4ed8';
    return `
      <div class="country-card" style="border-top-color:${color}">
        <div class="card-top">
          <span class="card-country">${c.code} · ${c.name}</span>
          <span class="card-period">${c.nationalLatestPeriod || '—'}</span>
        </div>
        <div class="card-metric">${fmtNum(c.nationalLatestValue)}</div>
        <div class="card-yoy">${fmtYoy(c.nationalLatestYoyPct, c.nationalLatestYoyNote)}</div>
        <div class="agreement-pill ${c.agreementStatus || 'mixed'}">${c.agreementLabel || '—'}</div>
        <div class="spark-wrap"><canvas id="spark-${c.code}"></canvas></div>
        <div class="card-secondary">
          <div><strong>${c.measurementType || ''}</strong></div>
          <div>Tier 1 period: ${c.nationalPeriodsCompared || '—'}</div>
          <div>Tier 2 OJA: <strong>${c.tier2OjaDisplay || 'n/a'}</strong></div>
        </div>
        <div class="card-source">
          ${c.nationalSource || '—'}<br/>
          Fetched: ${fmtDateShort(c.nationalFetchedAt)}
        </div>
      </div>
    `;
  }).join('');

  countries.forEach(c => {
    const pts = c.sparkPoints || [];
    const canvas = document.getElementById('spark-' + c.code);
    if (!canvas || !pts.length) return;
    destroyChart('spark-' + c.code);
    charts['spark-' + c.code] = new Chart(canvas, {
      type: 'line',
      data: {
        labels: pts.map(p => p.period),
        datasets: [{
          data: pts.map(p => p.value),
          borderColor: COUNTRY_COLORS[c.code],
          backgroundColor: COUNTRY_COLORS[c.code] + '1f',
          fill: true,
          borderWidth: 2,
          pointRadius: 1.5,
          tension: 0.2
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { x: { display: false }, y: { display: false } }
      }
    });
  });

  renderEurostatIndex(off.series || [], off.breaks || [], 'chartOverviewHarmonized', 'overviewHarmonized', 'footnoteOverviewHarmonized');
}
