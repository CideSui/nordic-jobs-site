// Consistent country colors across every page (Iteration 1 Section 9 + Iteration 2)
const COUNTRY_COLORS = {
  DK: '#E63946',
  SE: '#2563EB',
  NO: '#059669',
  FI: '#7C3AED',
  IS: '#EA580C'
};

const COUNTRY_NAMES = {
  DK: 'Denmark',
  SE: 'Sweden',
  NO: 'Norway',
  FI: 'Finland',
  IS: 'Iceland'
};

// Chart.js plugin to draw vertical dashed lines at documented series breaks (breaks.yaml — NEVER spliced)
const verticalBreakPlugin = {
  id: 'verticalBreakLines',
  afterDatasetsDraw(chart) {
    const breaks = chart.options.plugins?.verticalBreakLines?.breaks || [];
    if (!breaks.length) return;
    const { ctx, chartArea: { top, bottom }, scales: { x } } = chart;
    if (!x) return;

    ctx.save();
    breaks.forEach(b => {
      const idx = chart.data.labels.indexOf(b.period);
      if (idx === -1) return;
      const xPos = x.getPixelForValue(idx);
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = b.color || '#d97706';
      ctx.lineWidth = 1.8;
      ctx.moveTo(xPos, top);
      ctx.lineTo(xPos, bottom);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#92400e';
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
      const label = b.label || ('Break: ' + b.period);
      const textWidth = ctx.measureText(label).width;
      const drawX = (xPos + textWidth + 12 > chart.chartArea.right) ? (xPos - textWidth - 8) : (xPos + 6);
      ctx.fillText(label, drawX, top + 14);
    });
    ctx.restore();
  }
};

Chart.register(verticalBreakPlugin);

let overviewData = null;
let officialData = null;
let volumeData = null;
let charts = {};

function destroyChart(id) {
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
}

// Dual-mode loader: works via live local server (`/api/...`) OR static GitHub Pages (`./data/*.json`)
async function fetchDataset(name) {
  try {
    const res = await fetch('/api/' + name);
    if (res.ok) return await res.json();
  } catch (_) {
    // fall back to static JSON files
  }
  const staticRes = await fetch('./data/' + name + '.json');
  if (!staticRes.ok) throw new Error('Could not load dataset ' + name);
  return await staticRes.json();
}

function fmtNum(v, decimals = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return Number(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtYoy(v, note = null) {
  if (v === null || v === undefined || Number.isNaN(v)) {
    return `<span class="yoy-na">${note || 'YoY n/a'}</span>`;
  }
  const sign = v > 0 ? '+' : '';
  const cls = v < 0 ? 'yoy-neg' : 'yoy-pos';
  return `<span class="${cls}">${sign}${Number(v).toFixed(1)}% YoY</span>`;
}

function fmtDateShort(iso) {
  if (!iso) return '—';
  return iso.replace('T', ' ').slice(0, 16) + ' UTC';
}

function tierBadge(tier) {
  if (tier === 1) return '<span class="badge tier1">Tier 1</span>';
  if (tier === 2) return '<span class="badge tier2">Tier 2</span>';
  return '<span class="badge tier3">Tier 3</span>';
}

// Navigation switching
document.querySelectorAll('.nav-item:not(.disabled-stage)').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('page-' + btn.dataset.page).classList.add('active');
  });
});

// Cross-links from Official Statistics to the Iteration 4 windows
document.querySelectorAll('.jump-btn[data-jump-page]').forEach(btn => {
  btn.addEventListener('click', () => {
    const nav = document.querySelector(`.nav-item[data-page="${btn.dataset.jumpPage}"]`);
    if (nav) nav.click();
  });
});

async function bootstrap() {
  const [volData, ovData, offData, srcData, methData] = await Promise.all([
    fetchDataset('volume').catch(() => null),
    fetchDataset('overview'),
    fetchDataset('official-stats'),
    fetchDataset('sources'),
    fetchDataset('methodology')
  ]);
  volumeData = volData;
  overviewData = ovData;
  officialData = offData;

  renderVolume(volumeData);
  renderOverview(overviewData, officialData);
  renderCountryCards(officialData.countrySummaries || []);
  renderEurostatIndex(officialData.series || [], officialData.breaks || [], 'chartEurostatIndex', 'eurostatIndex', 'footnoteEurostatIndex');
  renderNationalSeries('DK');
  renderEurostatOja('yoy');
  renderDkTightness(officialData.tightness?.denmarkItTightness || []);
  renderFiTightness(officialData.tightness?.finlandSeekersPerVacancy || {});
  renderFiFilled(officialData.tightness?.finlandIctFilledFlow || []);
  renderOfficialRegistry(officialData.series || []);
  renderSourcesHealth(srcData.sources || [], srcData.freeTierLimits || {});
  renderMethodology(methData);
  renderOfficialWindows(officialData.officialWindows || null);

  const latestFetch = (officialData.series || []).map(s => s.fetchedAt).filter(Boolean).sort().pop();
  document.getElementById('officialLastUpdated').textContent =
    latestFetch ? `Last fetched: ${fmtDateShort(latestFetch)} · ${(officialData.series || []).length} series` : 'No data ingested yet';

  document.querySelectorAll('#volumeBroadModeTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#volumeBroadModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderVolumeBroadChart(btn.dataset.mode);
    });
  });

  document.querySelectorAll('#volumeNicheModeTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#volumeNicheModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderVolumeNicheChart(btn.dataset.mode);
    });
  });

  document.querySelectorAll('#nationalCountryTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#nationalCountryTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderNationalSeries(btn.dataset.country);
    });
  });

  document.querySelectorAll('#ojaModeTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#ojaModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderEurostatOja(btn.dataset.mode);
    });
  });
}

function renderVolume(vol) {
  const genEl = document.getElementById('volumeGeneratedAt');
  const emptyEl = document.getElementById('volumeEmptyBanner');
  if (!vol || !vol.summary) {
    genEl.textContent = 'Volume dataset unavailable';
    emptyEl.style.display = 'block';
    emptyEl.textContent = 'Volume aggregates have not been generated yet. Run the JobTech Historical backfill in GitHub Actions to populate Sweden 2023–present weekly series.';
    return;
  }

  const s = vol.summary;
  genEl.textContent = s.hasData
    ? `Latest ISO week: ${s.latestWeek} · Built: ${vol.generatedAtCopenhagen || fmtDateShort(vol.generatedAtUtc)}`
    : `Built: ${vol.generatedAtCopenhagen || fmtDateShort(vol.generatedAtUtc)} · Awaiting backfill`;

  if (!s.hasData) {
    emptyEl.style.display = 'block';
    emptyEl.textContent = 'No weekly posting aggregates are in the database yet. Once the cloud JobTech Historical backfill completes and uploads the updated DB to R2, weekly Sweden Broad IT (2023+) and Niche (2025+) counts will render here automatically. Zero estimated values are shown.';
  } else {
    emptyEl.style.display = 'none';
  }

  const revEl = document.getElementById('volumeUnderReviewBanner');
  if (revEl) {
    if (s.underReview2026 && s.underReviewBanner) {
      revEl.style.display = 'block';
      revEl.innerHTML = '<strong>⚠ 2026 Under Review:</strong> ' + s.underReviewBanner;
    } else {
      revEl.style.display = 'none';
    }
  }

  const nt = s.nicheTotals2025Plus || {};
  const yoyHtml = s.broadIt4WeekYoyPct != null
    ? fmtYoy(s.broadIt4WeekYoyPct) + `<div class="card-source">${s.broadItYoyWeeksCompared || ''}</div>`
    : `<span class="yoy-na">Needs ≥52w history</span>`;

  document.getElementById('volumeKpiCards').innerHTML = `
    <div class="country-card" style="border-top-color:#2563EB">
      <div class="card-top"><span class="card-country">SE Broad IT (4-wk avg)</span><span class="card-period">${s.latestCompleteWeek || s.latestWeek || '—'}</span></div>
      <div class="card-metric">${s.broadIt4WeekAvgAdded != null ? fmtNum(s.broadIt4WeekAvgAdded, 1) + '/wk' : '—'}</div>
      <div class="card-yoy">${yoyHtml}</div>
      <div class="card-source">Latest week (${s.latestWeek || '—'}): ${fmtNum(s.broadItLatestAdded)} added · ${fmtNum(s.broadItLatestActive)} active</div>
    </div>
    <div class="country-card" style="border-top-color:#1d4ed8">
      <div class="card-top"><span class="card-country">SE Broad IT Total</span><span class="card-period">2023→</span></div>
      <div class="card-metric">${fmtNum(s.broadItTotalAdded)}</div>
      <div class="card-source">${fmtNum(s.broadItWeeksCount)} ISO weeks tracked (Tier 1 CC0)</div>
    </div>
    <div class="country-card" style="border-top-color:#059669">
      <div class="card-top"><span class="card-country">Embedded &amp; C++</span><span class="card-period">2025→</span></div>
      <div class="card-metric">${fmtNum(nt.embedded)} / ${fmtNum(nt.cpp)}</div>
      <div class="card-source">Embedded (${fmtNum(nt.embedded)}) · C++ (${fmtNum(nt.cpp)})</div>
    </div>
    <div class="country-card" style="border-top-color:#EA580C">
      <div class="card-top"><span class="card-country">Hardware &amp; IoT</span><span class="card-period">2025→</span></div>
      <div class="card-metric">${fmtNum(nt.hardware)} / ${fmtNum(nt.iot)}</div>
      <div class="card-source">Hardware (${fmtNum(nt.hardware)}) · IoT (${fmtNum(nt.iot)}) · Any niche: ${fmtNum(nt.all)}</div>
    </div>
    <div class="country-card" style="border-top-color:#64748b">
      <div class="card-top"><span class="card-country">Evergreen Excluded</span><span class="card-period">Fix 5.2</span></div>
      <div class="card-metric">${fmtNum(s.evergreenExcludedTotal)}</div>
      <div class="card-source">${s.evergreenSharePct != null ? fmtNum(s.evergreenSharePct, 2) + '% of gross postings' : 'Excluded from all headlines'}</div>
    </div>
  `;

  renderVolumeBroadChart('added');
  renderVolumeNicheChart('added');

  const years = vol.perYearSummary || [];
  document.querySelector('#volumeYearlyTable tbody').innerHTML = years.length
    ? years.map(y => `
      <tr>
        <td><strong>${y.year}</strong></td>
        <td class="num">${fmtNum(y.weeks)}</td>
        <td class="num"><strong>${fmtNum(y.broadItAdded)}</strong></td>
        <td class="num">${fmtNum(y.broadItAvgActive)}</td>
        <td class="num">${y.nicheActive ? fmtNum(y.nicheAllAdded) : '<span class="yoy-na">2025+</span>'}</td>
        <td class="num">${y.nicheActive ? fmtNum(y.embeddedAdded) : '<span class="yoy-na">—</span>'}</td>
        <td class="num">${y.nicheActive ? fmtNum(y.iotAdded) : '<span class="yoy-na">—</span>'}</td>
        <td class="num">${y.nicheActive ? fmtNum(y.hardwareAdded) : '<span class="yoy-na">—</span>'}</td>
        <td class="num">${y.nicheActive ? fmtNum(y.cppAdded) : '<span class="yoy-na">—</span>'}</td>
        <td class="num">${fmtNum(y.evergreenExcluded)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="10" style="text-align:center;color:#64748b">No weekly Sweden posting data loaded yet.</td></tr>';

  document.getElementById('volumeMethodNotes').innerHTML = (vol.methodNotes || [])
    .map(n => `<li><strong>${n.title}:</strong> ${n.detail}</li>`)
    .join('');
}

function renderVolumeBroadChart(mode) {
  const pts = volumeData?.swedenBroadIt || [];
  const labels = pts.map(p => p.isoWeek);
  const values = pts.map(p => mode === 'active' ? p.activeCount : (mode === 'net' ? p.netChange : p.addedCount));
  const labelText = mode === 'active'
    ? 'SE Broad IT — Active Weekly Stock'
    : (mode === 'net' ? 'SE Broad IT — Net Weekly Flow (Added − Removed)' : 'SE Broad IT — New Weekly Postings (Added)');

  destroyChart('volumeBroadIt');
  charts.volumeBroadIt = new Chart(document.getElementById('chartVolumeBroadIt'), {
    type: mode === 'net' ? 'bar' : 'line',
    data: {
      labels,
      datasets: [{
        label: labelText,
        data: values,
        borderColor: '#2563EB',
        backgroundColor: mode === 'net'
          ? values.map(v => v >= 0 ? 'rgba(5,150,105,0.6)' : 'rgba(220,38,38,0.6)')
          : 'rgba(37, 99, 235, 0.14)',
        fill: mode !== 'net',
        borderWidth: 2,
        pointRadius: labels.length > 60 ? 1.5 : 3,
        tension: 0.15,
        spanGaps: false
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        verticalBreakLines: {
          breaks: [
            ...(mode === 'active'
              ? [{ period: '2023-W09', label: 'Warm-up ends (W01-W08 hidden)', color: '#64748b' }]
              : []),
            { period: '2025-W01', label: 'Niche tracking starts (2025-W01)', color: '#059669' },
            ...(volumeData?.summary?.underReview2026
              ? [{ period: '2026-W01', label: '2026 under review (Iter 4 §2)', color: '#d97706' }]
              : [])
          ]
        }
      },
      scales: {
        y: { beginAtZero: mode !== 'net', title: { display: true, text: 'Postings / Week (Evergreen Excluded)' } }
      }
    }
  });

  document.getElementById('footnoteVolumeBroadIt').textContent =
    `Tier 1 · Source: Arbetsförmedlingen JobTech Historical + JobStream (CC0 1.0) · ${pts.length} ISO weeks · Evergreen postings excluded (Method Fix 5.2) · Initial snapshots never counted as added (Method Fix 5.1)`;
}

function renderVolumeNicheChart(mode) {
  const niche = volumeData?.swedenNiche || {};
  const tagSpecs = [
    { key: 'embedded', label: 'Embedded', color: '#2563EB' },
    { key: 'cpp', label: 'C++', color: '#059669' },
    { key: 'hardware', label: 'Hardware', color: '#EA580C' },
    { key: 'iot', label: 'IoT', color: '#7C3AED' }
  ];
  const weekSet = new Set();
  tagSpecs.forEach(t => (niche[t.key] || []).forEach(p => weekSet.add(p.isoWeek)));
  const labels = Array.from(weekSet).sort();

  const datasets = tagSpecs.map(t => {
    const byWeek = {};
    (niche[t.key] || []).forEach(p => { byWeek[p.isoWeek] = mode === 'active' ? p.activeCount : p.addedCount; });
    return {
      label: t.label,
      data: labels.map(w => byWeek[w] ?? 0),
      borderColor: t.color,
      backgroundColor: t.color,
      borderWidth: 2.2,
      pointRadius: labels.length > 60 ? 1.5 : 3,
      tension: 0.15
    };
  });

  destroyChart('volumeNiche');
  charts.volumeNiche = new Chart(document.getElementById('chartVolumeNiche'), {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: mode === 'active' ? 'Active Niche Postings / Week' : 'New Niche Postings / Week' } }
      }
    }
  });

  document.getElementById('footnoteVolumeNiche').textContent =
    `Tier 1 · Source: Arbetsförmedlingen JobTech Historical + JobStream (2025-W01 → present, CC0 1.0) · Multi-tag postings count in each matching niche group · Evergreen excluded`;
}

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

  // Render sparklines for each country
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

  // Render harmonized index on Overview as well
  renderEurostatIndex(off.series || [], off.breaks || [], 'chartOverviewHarmonized', 'overviewHarmonized', 'footnoteOverviewHarmonized');
}

function renderCountryCards(summaries) {
  const container = document.getElementById('countrySummaryCards');
  container.innerHTML = summaries.map(c => {
    const color = COUNTRY_COLORS[c.code] || '#1d4ed8';
    const ojaYoy = c.ojaYoyPct !== undefined && c.ojaYoyPct !== null
      ? `${c.ojaYoyPct > 0 ? '+' : ''}${Number(c.ojaYoyPct).toFixed(1)}% (${c.ojaYoyPeriod})`
      : 'n/a';
    const ojaShare = c.ojaSharePct !== undefined && c.ojaSharePct !== null
      ? `${Number(c.ojaSharePct).toFixed(1)}% (${c.ojaSharePeriod})`
      : 'n/a';
    return `
      <div class="country-card" style="border-top-color:${color}">
        <div class="card-top">
          <span class="card-country">${c.code} · ${c.name}</span>
          <span class="card-period">${c.nationalLatestPeriod || '—'}</span>
        </div>
        <div class="card-metric">${fmtNum(c.nationalLatestValue)}</div>
        <div class="card-yoy">${fmtYoy(c.nationalLatestYoyPct, c.nationalLatestYoyNote)}</div>
        <div class="card-secondary">
          <div>Tier 2 OJA YoY (exp.): <strong>${ojaYoy}</strong></div>
          <div>Tier 2 OJA Share (exp.): <strong>${ojaShare}</strong></div>
        </div>
        <div class="card-source">
          ${c.nationalSource || '—'}<br/>
          Fetched: ${fmtDateShort(c.nationalFetchedAt)}
        </div>
      </div>
    `;
  }).join('');
}

function renderEurostatIndex(allSeries, allBreaks, canvasId, chartKey, footnoteId) {
  const euSeries = allSeries.filter(s => s.seriesCode === 'EUROSTAT_JVS_J_JOBVAC');
  const periodSet = new Set();
  euSeries.forEach(s => s.points.forEach(p => periodSet.add(p.period)));
  const labels = Array.from(periodSet).sort();

  const euBreaks = allBreaks
    .filter(b => b.sourceId === 'eurostat_jvs')
    .map(b => ({ period: b.period, label: b.label, color: COUNTRY_COLORS[b.country] || '#d97706' }));

  const datasets = ['DK', 'SE', 'NO', 'FI', 'IS'].map(code => {
    const s = euSeries.find(x => x.country === code);
    const byPeriod = {};
    if (s) s.points.forEach(p => { byPeriod[p.period] = p; });
    return {
      label: `${code} · ${COUNTRY_NAMES[code]}`,
      data: labels.map(q => byPeriod[q]?.index2023 ?? null),
      metaPoints: labels.map(q => byPeriod[q] || null),
      sourceMeta: s,
      borderColor: COUNTRY_COLORS[code],
      backgroundColor: COUNTRY_COLORS[code],
      borderWidth: 2.3,
      pointRadius: 3.5,
      tension: 0.15,
      spanGaps: false
    };
  });

  destroyChart(chartKey);
  charts[chartKey] = new Chart(document.getElementById(canvasId), {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        verticalBreakLines: { breaks: euBreaks },
        tooltip: {
          callbacks: {
            label(ctx) {
              const pt = ctx.dataset.metaPoints[ctx.dataIndex];
              if (!pt) return `${ctx.dataset.label}: no data`;
              const yoy = pt.yoyPct !== null ? ` (${pt.yoyPct > 0 ? '+' : ''}${pt.yoyPct.toFixed(1)}% YoY)` : '';
              return `${ctx.dataset.label}: idx ${fmtNum(pt.index2023, 1)} | ${fmtNum(pt.value)} vac${yoy}`;
            },
            afterBody(items) {
              const s = items[0]?.dataset?.sourceMeta;
              return s ? [`Tier ${s.tier} · Source: ${s.sourceName}`, `Fetched: ${fmtDateShort(s.fetchedAt)}`] : [];
            }
          }
        }
      },
      scales: {
        y: { title: { display: true, text: 'Index (2023 avg = 100)' }, grid: { color: '#f1f5f9' } }
      }
    }
  });

  const fetched = euSeries[0]?.fetchedAt;
  document.getElementById(footnoteId).textContent =
    `Tier 1 · Source: Eurostat jvs_q_nace2 (NACE Rev. 2 Section J, NSA, Base 2023 = 100) · License: CC BY 4.0 · Fetched: ${fmtDateShort(fetched)}`;
}

function renderNationalSeries(countryCode) {
  const all = officialData.series || [];
  const allBreaks = officialData.breaks || [];
  let selected = [];

  if (countryCode === 'DK') {
    selected = all.filter(s => s.country === 'DK' && (s.seriesCode === 'LSK15_K_LS_SA' || s.seriesCode === 'LSK15_K_LS_NSA'));
  } else if (countryCode === 'SE') {
    selected = all.filter(s => s.country === 'SE' && (s.seriesCode === 'SCB_KV_J_OPENINGS' || s.seriesCode === 'SCB_LOR_J_LJtot' || s.seriesCode === 'SCB_LOR_J_LJannons'));
  } else if (countryCode === 'NO') {
    selected = all.filter(s => s.country === 'NO' && s.seriesCode === 'SSB_08771_J_VAC');
  } else if (countryCode === 'FI') {
    selected = all.filter(s => s.country === 'FI' && s.seriesCode === 'STATFIN_ATP_J_K_VAC');
  } else if (countryCode === 'IS') {
    selected = all.filter(s => s.country === 'IS' && s.seriesCode === 'HAGSTOFA_JVS_J_VAC');
  }

  const sourceIds = new Set(selected.map(s => s.sourceId));
  const countryBreaks = allBreaks
    .filter(b => b.country === countryCode && sourceIds.has(b.sourceId))
    .map(b => ({ period: b.period, label: b.label, description: b.description, color: '#dc2626' }));

  const bannerEl = document.getElementById('nationalBreakBanner');
  if (countryBreaks.length) {
    bannerEl.style.display = 'block';
    bannerEl.textContent = countryBreaks.map(b => `${b.period} — ${b.label}: ${b.description}`).join(' | ');
  } else if (countryCode === 'IS') {
    bannerEl.style.display = 'block';
    bannerEl.textContent = 'Small-market note: Iceland Hagstofa JVS00001 samples ~620 organizations; quarterly ICT figures are small and volatile.';
  } else {
    bannerEl.style.display = 'none';
  }

  const periodSet = new Set();
  selected.forEach(s => s.points.forEach(p => periodSet.add(p.period)));
  const labels = Array.from(periodSet).sort();

  const palette = [COUNTRY_COLORS[countryCode], '#64748b', '#0ea5e9'];
  const datasets = selected.map((s, idx) => {
    const byPeriod = {};
    s.points.forEach(p => { byPeriod[p.period] = p; });
    const isLegacyKv = s.seriesCode.startsWith('SCB_KV_');
    return {
      label: s.seriesName,
      data: labels.map(q => byPeriod[q]?.value ?? null),
      metaPoints: labels.map(q => byPeriod[q] || null),
      sourceMeta: s,
      borderColor: isLegacyKv ? '#64748b' : palette[idx % palette.length],
      backgroundColor: isLegacyKv ? '#64748b' : palette[idx % palette.length],
      borderDash: isLegacyKv || s.seriesCode.endsWith('_NSA') ? [6, 4] : [],
      borderWidth: 2.4,
      pointRadius: 4,
      tension: 0.12,
      spanGaps: false
    };
  });

  destroyChart('nationalSeries');
  charts.nationalSeries = new Chart(document.getElementById('chartNationalSeries'), {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        verticalBreakLines: { breaks: countryBreaks },
        tooltip: {
          callbacks: {
            label(ctx) {
              const pt = ctx.dataset.metaPoints[ctx.dataIndex];
              if (!pt) return `${ctx.dataset.label}: no data`;
              const yoy = pt.yoyPct !== null ? ` (${pt.yoyPct > 0 ? '+' : ''}${pt.yoyPct.toFixed(1)}% YoY)` : '';
              return `${ctx.dataset.label}: ${fmtNum(pt.value)} ${ctx.dataset.sourceMeta.unit}${yoy}`;
            },
            afterBody(items) {
              const s = items[0]?.dataset?.sourceMeta;
              if (!s) return [];
              const lines = [`Tier ${s.tier} · Source: ${s.sourceName}`, `Classification: ${s.classification}`, `Fetched: ${fmtDateShort(s.fetchedAt)}`];
              const pt = items[0]?.dataset?.metaPoints[items[0].dataIndex];
              if (pt?.breakNote) lines.push(`⚠ ${pt.breakNote}`);
              return lines;
            }
          }
        }
      },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Vacancies / Openings' } } }
    }
  });

  const sources = [...new Set(selected.map(s => `${s.sourceName} (${s.license})`))].join(' · ');
  document.getElementById('footnoteNationalSeries').textContent =
    `Tier 1 · Source: ${sources} · Fetched: ${fmtDateShort(selected[0]?.fetchedAt)}`;
}

function renderEurostatOja(mode) {
  const code = mode === 'share' ? 'EUROSTAT_OJA1_ICT_SHARE' : 'EUROSTAT_OJA3_ICT_YOY';
  const list = (officialData.series || []).filter(s => s.seriesCode === code);
  const periodSet = new Set();
  list.forEach(s => s.points.forEach(p => periodSet.add(p.period)));
  const labels = Array.from(periodSet).sort();

  const datasets = ['DK', 'SE', 'NO', 'FI', 'IS'].map(c => {
    const s = list.find(x => x.country === c);
    const byPeriod = {};
    if (s) s.points.forEach(p => { byPeriod[p.period] = p; });
    return {
      label: `${c} · ${COUNTRY_NAMES[c]} (Tier 2 Exp.)`,
      data: labels.map(q => byPeriod[q]?.value ?? null),
      metaPoints: labels.map(q => byPeriod[q] || null),
      sourceMeta: s,
      borderColor: COUNTRY_COLORS[c],
      backgroundColor: COUNTRY_COLORS[c],
      borderDash: [6, 4],
      borderWidth: 2,
      pointRadius: 3,
      tension: 0.15,
      spanGaps: false
    };
  });

  destroyChart('eurostatOja');
  charts.eurostatOja = new Chart(document.getElementById('chartEurostatOja'), {
    type: 'line',
    data: { labels, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          callbacks: {
            label(ctx) {
              const v = ctx.parsed.y;
              if (v === null || v === undefined) return `${ctx.dataset.label}: no data`;
              const suffix = mode === 'share' ? '% of online ads' : '% YoY';
              const prefix = (mode === 'yoy' && v > 0) ? '+' : '';
              return `${ctx.dataset.label}: ${prefix}${v.toFixed(1)}${suffix}`;
            },
            afterBody(items) {
              const s = items[0]?.dataset?.sourceMeta;
              return s ? ['⚠ Tier 2 Experimental Statistics', `Source: ${s.sourceName}`, `Fetched: ${fmtDateShort(s.fetchedAt)}`] : [];
            }
          }
        }
      },
      scales: { y: { title: { display: true, text: mode === 'share' ? 'Share of Online Job Ads (%)' : 'YoY Change (%)' } } }
    }
  });

  document.getElementById('footnoteEurostatOja').textContent =
    `Tier 2 · Source: Eurostat Experimental (${mode === 'share' ? 'isoc_sk_oja1' : 'isoc_sk_oja3'}) · Dashed lines denote experimental statistics · Fetched: ${fmtDateShort(list[0]?.fetchedAt)}`;
}

function renderDkTightness(rows) {
  destroyChart('dkTight');
  charts.dkTight = new Chart(document.getElementById('chartDkTightness'), {
    type: 'line',
    data: {
      labels: rows.map(r => r.period),
      datasets: [
        {
          label: 'Vacancies per 1,000 IT Employees',
          data: rows.map(r => r.vacanciesPer1000Employees),
          borderColor: COUNTRY_COLORS.DK,
          backgroundColor: 'rgba(230,57,70,0.12)',
          fill: true,
          yAxisID: 'y',
          tension: 0.2
        },
        {
          label: 'IT Employees (DB25 K, thousands)',
          data: rows.map(r => r.employees ? +(r.employees / 1000).toFixed(1) : null),
          borderColor: '#334155',
          borderDash: [4, 4],
          yAxisID: 'y1',
          tension: 0.2
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { verticalBreakLines: { breaks: [{ period: '2026-Q1', label: 'DB25', color: '#d97706' }] } },
      scales: {
        y: { position: 'left', title: { display: true, text: 'Vacancies / 1,000 Emp.' } },
        y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Employees (k)' } }
      }
    }
  });
}

function renderFiTightness(byOcc) {
  const s251 = byOcc['251'] || [], s215 = byOcc['215'] || [], s351 = byOcc['351'] || [];
  const labels = s251.map(x => x.period);
  const mapByPeriod = arr => Object.fromEntries(arr.map(x => [x.period, x.seekersPerVacancy]));
  const m251 = mapByPeriod(s251), m215 = mapByPeriod(s215), m351 = mapByPeriod(s351);

  destroyChart('fiTight');
  charts.fiTight = new Chart(document.getElementById('chartFiTightness'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'ISCO 251 · Software Developers', data: labels.map(p => m251[p] ?? null), borderColor: COUNTRY_COLORS.FI, borderWidth: 2.2, pointRadius: 2, tension: 0.15 },
        { label: 'ISCO 215 · Electrotechnology Engineers', data: labels.map(p => m215[p] ?? null), borderColor: '#059669', borderWidth: 2, pointRadius: 2, tension: 0.15 },
        { label: 'ISCO 351 · ICT Operations Technicians', data: labels.map(p => m351[p] ?? null), borderColor: '#64748b', borderDash: [5, 4], borderWidth: 1.8, pointRadius: 2, tension: 0.15 }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Jobseekers per Vacancy' } } }
    }
  });
}

function renderFiFilled(rows) {
  destroyChart('fiFilled');
  charts.fiFilled = new Chart(document.getElementById('chartFiFilled'), {
    type: 'bar',
    data: {
      labels: rows.map(r => r.period),
      datasets: [
        { type: 'bar', label: 'New ICT Vacancies (ISCO 25)', data: rows.map(r => r.newVacancies), backgroundColor: 'rgba(124, 58, 237, 0.55)', yAxisID: 'y' },
        { type: 'bar', label: 'Filled ICT Vacancies (Official)', data: rows.map(r => r.filled ? -r.filled : null), backgroundColor: 'rgba(5, 150, 105, 0.55)', yAxisID: 'y' },
        { type: 'line', label: 'Avg Filled Duration (days)', data: rows.map(r => r.avgDurationDays), borderColor: '#EA580C', borderWidth: 2.2, pointRadius: 2.5, yAxisID: 'y1' }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        tooltip: {
          callbacks: {
            label(ctx) {
              let v = ctx.parsed.y;
              if (ctx.dataset.label.includes('Filled ICT Vacancies') && v !== null) v = Math.abs(v);
              return `${ctx.dataset.label}: ${fmtNum(v, ctx.dataset.yAxisID === 'y1' ? 1 : 0)}`;
            }
          }
        }
      },
      scales: {
        y: { title: { display: true, text: 'New (+) / Filled (−) Vacancies' } },
        y1: { position: 'right', grid: { drawOnChartArea: false }, title: { display: true, text: 'Avg Duration (days)' } }
      }
    }
  });
}

function renderOfficialRegistry(seriesList) {
  document.querySelector('#officialRegistryTable tbody').innerHTML = seriesList.map(s => `
    <tr>
      <td><span class="dot" style="background:${COUNTRY_COLORS[s.country] || '#64748b'};margin-right:6px"></span><strong>${s.country}</strong></td>
      <td>${tierBadge(s.tier)}</td>
      <td>${s.seriesName}</td>
      <td><code>${s.classification}</code></td>
      <td>${s.latestPeriod || '—'}</td>
      <td class="num">${fmtNum(s.latestValue, s.unit === 'percent' || s.unit === 'yoy_percent' ? 1 : 0)} ${s.unit}</td>
      <td class="num">${fmtYoy(s.latestYoyPct, s.latestYoyNote)}</td>
      <td><a href="${s.sourceUrl}" target="_blank" rel="noopener">${s.sourceName}</a><br/><span class="card-source">${s.license}</span></td>
      <td>${fmtDateShort(s.fetchedAt)}</td>
    </tr>
  `).join('');
}

function renderSourcesHealth(sources, quotas) {
  document.getElementById('freeTierQuotaCards').innerHTML = `
    <div class="country-card" style="border-top-color:#2563EB">
      <div class="card-country">GitHub Actions Free Limit (Private)</div>
      <div class="card-metric" style="font-size:18px">${fmtNum(quotas.githubActionsPrivateFreeLimitMinutes || 2000)} min / mo</div>
      <div class="card-source">Spending limit set to $0 (Option A)</div>
    </div>
    <div class="country-card" style="border-top-color:#059669">
      <div class="card-country">Cloudflare R2 Free Storage</div>
      <div class="card-metric" style="font-size:18px">${quotas.cloudflareR2FreeLimitGb || 10} GB-mo · Free Egress</div>
      <div class="card-source">1M Class A writes / 10M Class B reads</div>
    </div>
    <div class="country-card" style="border-top-color:#7C3AED">
      <div class="card-country">Operational Mode</div>
      <div class="card-metric" style="font-size:14px;line-height:1.4">${quotas.status || 'Local'}</div>
    </div>
  `;

  document.querySelector('#sourcesHealthTable tbody').innerHTML = sources.map(s => {
    const statusBadge = s.lastStatus === 'success'
      ? '<span class="badge ok">success</span>'
      : (s.lastStatus === 'anomaly' ? '<span class="badge warn">anomaly</span>'
        : (s.lastStatus === 'error' ? '<span class="badge err">error</span>' : '<span class="badge neutral">not yet run</span>'));
    const range = (s.expectedMinRows != null && s.expectedMaxRows != null)
      ? `${fmtNum(s.expectedMinRows)}–${fmtNum(s.expectedMaxRows)}` : '—';
    const owner = s.ownerActionNeeded ? '<span class="badge warn">Owner action</span>' : '<span class="card-source">No</span>';
    return `
      <tr>
        <td>${tierBadge(s.tier)}</td>
        <td><code>${s.id}</code><br/><span class="card-source">${s.type}</span></td>
        <td>${s.country}</td>
        <td>${s.verifiedOn === 'UNVERIFIED' ? '<span class="badge warn">UNVERIFIED</span>' : (s.verifiedOn || '—')}</td>
        <td>${range}</td>
        <td>${statusBadge}</td>
        <td class="num">${s.lastCount != null ? fmtNum(s.lastCount) : '—'}</td>
        <td class="num">${fmtNum(s.snapshotCount)}</td>
        <td>${s.latestPeriod || '—'}</td>
        <td>${owner}</td>
      </tr>
    `;
  }).join('');
}

function renderMethodology(data) {
  document.getElementById('methodologyVersions').innerHTML = `
    <div class="country-card" style="border-top-color:#2563EB">
      <div class="card-country">IT &amp; ESCO Taxonomy</div>
      <div class="card-metric" style="font-size:17px">${data.taxonomyVersion}</div>
    </div>
    <div class="country-card" style="border-top-color:#059669">
      <div class="card-country">Niche Classification Rules</div>
      <div class="card-metric" style="font-size:17px">${data.rulesVersion}</div>
    </div>
    <div class="country-card" style="border-top-color:#7C3AED">
      <div class="card-country">Skills Dictionary (ESCO + Lightcast)</div>
      <div class="card-metric" style="font-size:17px">${data.skillsVersion}</div>
    </div>
  `;

  document.querySelector('#breaksTable tbody').innerHTML = (data.breaks || []).map(b => `
    <tr>
      <td><strong>${b.country}</strong></td>
      <td><code>${b.sourceId}</code></td>
      <td><strong>${b.period}</strong></td>
      <td>${b.label}</td>
      <td>${b.verifiedOn === 'UNVERIFIED' ? '<span class="badge warn">UNVERIFIED</span>' : b.verifiedOn}</td>
      <td>${b.description}</td>
    </tr>
  `).join('');

  document.querySelector('#blindSpotsTable tbody').innerHTML = (data.blindSpots || []).map(bs => `
    <tr>
      <td><strong>${bs.category}</strong></td>
      <td><code>${bs.status}</code></td>
      <td>${bs.note}</td>
    </tr>
  `).join('');

  document.querySelector('#studentThesisConditionsTable tbody').innerHTML = (data.generalStudentThesisConditions || []).map(gc => `
    <tr>
      <td><strong>${gc.topic}</strong></td>
      <td>${gc.rule}</td>
      <td><a href="${gc.sourceUrl}" target="_blank" rel="noopener">${gc.sourceName}</a></td>
    </tr>
  `).join('');

  const seed = data.companiesSeedSummary || {};
  document.getElementById('companiesSeedSummaryBox').innerHTML =
    `<strong>${fmtNum(seed.totalCompanies)} seed employers</strong> (${fmtNum(seed.denmarkCount)} Denmark · ${fmtNum(seed.swedenCount)} Sweden) — ` +
    `${fmtNum(seed.studentJobYesSeen)} flagged "Yes, seen" for student jobs · ${fmtNum(seed.thesisSeasonEligible)} eligible for Oct 1 / Nov 1 thesis-season alerts · ${fmtNum(seed.watchedCount)} ticked on personal watchlist.<br/>` +
    `<span class="card-source">${seed.note || ''}</span>`;

  document.querySelector('#changelogTable tbody').innerHTML = (data.changelog || []).map(c => `
    <tr>
      <td>${c.date}</td>
      <td><code>${c.component}</code></td>
      <td><strong>${c.version}</strong></td>
      <td>${c.summary}</td>
      <td>${c.rationale}</td>
    </tr>
  `).join('');

  document.getElementById('attributionsList').innerHTML = (data.attributions || []).map(a => `<li>${a}</li>`).join('');
}

// ===================== Iteration 4 §6: Official Quarterly + Eurostat JVS vs OJA windows =====================
let officialWindowsData = null;
let jvsOjaMode = 'yoy';
let jvsOjaCountry = 'DK';

function fmtPct(v, decimals = 1, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const sign = signed && v > 0 ? '+' : '';
  return `${sign}${Number(v).toFixed(decimals)}%`;
}

function segmentStyle(seg) {
  const color = COUNTRY_COLORS[seg.country] || '#64748b';
  const style = seg.lineStyle || 'solid';
  return {
    borderColor: color,
    backgroundColor: color,
    borderDash: style === 'dashed_detail' ? [6, 4] : (style === 'solid_legacy' || style === 'solid_pre_break' ? [2, 3] : []),
    borderWidth: seg.primary ? 2.4 : 1.6,
    pointRadius: seg.primary ? 3.5 : 2.5,
    pointStyle: style === 'solid_legacy' || style === 'solid_pre_break' ? 'rectRot' : 'circle'
  };
}

// Each segment = its own dataset with nulls outside its range -> no line ever crosses a break.
function segmentsToDatasets(segments, labels) {
  return segments.map(seg => {
    const byP = {};
    (seg.points || []).forEach(p => { byP[p.period] = p; });
    return {
      label: seg.label,
      data: labels.map(q => byP[q]?.value ?? null),
      metaPoints: labels.map(q => byP[q] || null),
      segMeta: seg,
      tension: 0.12,
      spanGaps: false,
      ...segmentStyle(seg)
    };
  });
}

function windowBreakLines(win) {
  return (win.breaks || []).map(b => ({ period: b.period, label: b.label, color: COUNTRY_COLORS[b.country] || '#d97706' }));
}

function renderOfficialWindows(ow) {
  officialWindowsData = ow;
  const updEl = document.getElementById('officialQuarterlyUpdated');
  const jvsUpd = document.getElementById('jvsOjaUpdated');
  if (!ow) {
    if (updEl) updEl.textContent = 'Official windows unavailable';
    if (jvsUpd) jvsUpd.textContent = 'Eurostat windows unavailable';
    return;
  }
  const latestFetch = (officialData.series || []).map(s => s.fetchedAt).filter(Boolean).sort().pop();
  updEl.textContent = `Data in DB · Last fetched: ${fmtDateShort(latestFetch)}`;
  jvsUpd.textContent = `Data in DB · Last fetched: ${fmtDateShort(latestFetch)}`;

  renderSeNoDkCards(ow.seNoDkCountryCards || []);
  renderQuarterlyRateChart(ow.quarterlyVacancyRate);
  renderQuarterlyCountsChart(ow.quarterlyCounts, 'primary');
  renderSeNoDkTable(ow.seNoDkQuarterlyTable || []);

  document.querySelectorAll('#quarterlyCountsModeTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#quarterlyCountsModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderQuarterlyCountsChart(ow.quarterlyCounts, btn.dataset.mode);
    });
  });

  const jo = ow.eurostatJvsVsOja;
  if (jo) {
    document.getElementById('jvsOjaMethodologyBanner').innerHTML =
      `<div><strong>Divergence rule:</strong> ${jo.divergenceRule}</div>` +
      `<div style="margin-top:5px"><strong>Index method:</strong> ${jo.indexMethodologyNote}</div>` +
      `<div style="margin-top:5px"><strong>No Nordic aggregate:</strong> each country is shown separately; countries are never added or averaged.</div>`;
    renderJvsOjaSmallMultiples(jo);
    renderJvsOjaSummary(jo);
    renderJvsOjaInspector(jo, jvsOjaCountry);

    document.querySelectorAll('#jvsOjaGlobalModeTabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#jvsOjaGlobalModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        jvsOjaMode = btn.dataset.mode;
        renderJvsOjaSmallMultiples(jo);
        renderJvsOjaInspector(jo, jvsOjaCountry);
      });
    });
    document.querySelectorAll('#jvsOjaCountryTabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#jvsOjaCountryTabs .tab-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        jvsOjaCountry = btn.dataset.country;
        renderJvsOjaInspector(jo, jvsOjaCountry);
      });
    });
  }
}

function renderSeNoDkCards(cards) {
  document.getElementById('seNoDkQuarterlyCards').innerHTML = cards.map(c => `
    <div class="country-card" style="border-top-color:${COUNTRY_COLORS[c.country]}">
      <div class="card-top">
        <span class="card-country">${c.country} · ${c.name} (${c.institution})</span>
        <span class="card-period">${c.rateLatestPeriod || c.countLatestPeriod || '—'}</span>
      </div>
      <div class="card-metric">${fmtPct(c.rateLatestValue)} <span style="font-size:12px;font-weight:500;color:#64748b">vacancy rate</span></div>
      <div class="card-yoy">${fmtNum(c.countLatestValue)} vacancies/openings (${c.countLatestPeriod || '—'}) · ${fmtYoy(c.countLatestYoyPct, c.countLatestYoyNote)}</div>
      <div class="card-secondary">
        <div><strong>${c.classificationLabel}</strong></div>
        <div>${c.scopeNote}</div>
        <div>⚠ ${c.breakSummary}</div>
      </div>
      <div class="card-source">Counts: ${c.countSourceName || '—'}<br/>Rate: ${c.rateSourceName || '—'}<br/>Fetched: ${fmtDateShort(c.fetchedAt)}</div>
    </div>
  `).join('');
}

function segTooltip(unitSuffix) {
  return {
    callbacks: {
      label(ctx) {
        const pt = ctx.dataset.metaPoints?.[ctx.dataIndex];
        if (!pt || pt.value === null || pt.value === undefined) return null;
        const yoy = pt.yoyPct !== null && pt.yoyPct !== undefined
          ? ` (${pt.yoyPct > 0 ? '+' : ''}${pt.yoyPct.toFixed(1)}% YoY)`
          : (pt.yoyNote ? ` (YoY ${pt.yoyNote})` : '');
        return `${ctx.dataset.label}: ${fmtNum(pt.value, unitSuffix === '%' ? 1 : 0)}${unitSuffix}${yoy}`;
      },
      afterBody(items) {
        const s = items[0]?.dataset?.segMeta;
        return s ? [`Section ${s.sectionCode}: ${s.industryDefinition}`, `Source: ${s.sourceName}`] : [];
      }
    }
  };
}

function renderQuarterlyRateChart(win) {
  if (!win) return;
  const labels = win.periods || [];
  destroyChart('officialQuarterlyRate');
  charts.officialQuarterlyRate = new Chart(document.getElementById('chartOfficialQuarterlyRate'), {
    type: 'line',
    data: { labels, datasets: segmentsToDatasets(win.segments || [], labels) },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { verticalBreakLines: { breaks: windowBreakLines(win) }, tooltip: segTooltip('%') },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Vacancy rate (% of occupied + vacant posts)' } } }
    }
  });
  document.getElementById('footnoteOfficialQuarterlyRate').textContent =
    `Tier 1 · ${win.seRateProvenanceNote} DK: DST LSK15 ALS (actual figures), split at 2026-Q1. NO: SSB 08771 LedigeStillingerPros. Dotted = pre-break segment. No Nordic aggregate.`;
}

function renderQuarterlyCountsChart(win, mode) {
  if (!win) return;
  const labels = win.periods || [];
  const segs = (win.segments || []).filter(s => mode === 'all' || s.primary);
  destroyChart('officialQuarterlyCounts');
  charts.officialQuarterlyCounts = new Chart(document.getElementById('chartOfficialQuarterlyCounts'), {
    type: 'line',
    data: { labels, datasets: segmentsToDatasets(segs, labels) },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: { verticalBreakLines: { breaks: windowBreakLines(win) }, tooltip: segTooltip('') },
      scales: { y: { beginAtZero: true, title: { display: true, text: 'Vacancies / job openings per quarter' } } }
    }
  });
  document.getElementById('footnoteOfficialQuarterlyCounts').textContent =
    `Tier 1 · SE: SCB KV job openings (≤2024-Q1) and SCB LOR total openings (2024-Q2+) as separate un-spliced segments · NO: SSB 08771 · DK: DST LSK15 actual figures (DB25 K; ≤2025-Q4 back-converted via allocation key, 2026-Q1+ native) · ${win.noNordicTotalRule}`;
}

function renderSeNoDkTable(rows) {
  const yo = v => (v === null || v === undefined) ? '<span class="yoy-na">—</span>' : fmtYoy(v);
  document.querySelector('#seNoDkQuarterlyTable tbody').innerHTML = rows.map(r => `
    <tr class="${(r.breaksInQuarter || []).length ? 'break-row' : ''}" title="${(r.breaksInQuarter || []).join(' · ')}">
      <td><strong>${r.period}</strong>${(r.breaksInQuarter || []).length ? ' <span class="badge break">break</span>' : ''}</td>
      <td>${r.seRegime}</td>
      <td class="num">${fmtNum(r.seCount)}</td>
      <td class="num">${yo(r.seCountYoyPct)}</td>
      <td class="num">${fmtPct(r.seRatePct)}</td>
      <td class="num">${fmtNum(r.noCount)}</td>
      <td class="num">${yo(r.noCountYoyPct)}</td>
      <td class="num">${fmtPct(r.noRatePct)}</td>
      <td>${r.dkRegime}</td>
      <td class="num">${fmtNum(r.dkCount)}</td>
      <td class="num">${yo(r.dkCountYoyPct)}</td>
      <td class="num">${fmtPct(r.dkRatePct)}</td>
    </tr>
  `).join('');
}

function jvsOjaDatasets(c, mode, compact) {
  const q = c.quarters || [];
  const color = COUNTRY_COLORS[c.country] || '#1d4ed8';
  const base = { tension: 0.15, spanGaps: false, pointRadius: compact ? 1.8 : 3.2 };
  if (mode === 'index') {
    const ds = [
      { ...base, label: 'JVS vacancies index (2023=100)', data: q.map(r => r.jvsIndex2023PreBreak), borderColor: color, backgroundColor: color, borderWidth: 2.3 },
      { ...base, label: 'OJA ICT volume chain index (from oja3)', data: q.map(r => r.ojaVolumeChainIndex2023Q), borderColor: '#64748b', backgroundColor: '#64748b', borderDash: [6, 4], borderWidth: 1.8 },
      { ...base, label: 'OJA ICT share index (oja1, 2023=100)', data: q.map(r => r.ojaShareIndex2023), borderColor: '#a855f7', backgroundColor: '#a855f7', borderDash: [2, 3], borderWidth: 1.6 }
    ];
    if (c.jvsBreakPeriod) {
      ds.splice(1, 0, { ...base, label: `JVS index after ${c.jvsBreakPeriod} break (not spliced)`, data: q.map(r => r.jvsIndex2023PostBreak), borderColor: color, backgroundColor: color, borderWidth: 2.3, pointStyle: 'rectRot' });
    }
    return ds;
  }
  return [
    { ...base, label: 'JVS YoY % (jvs_q_nace2)', data: q.map(r => r.jvsYoyPct), borderColor: color, backgroundColor: color, borderWidth: 2.3 },
    { ...base, label: 'OJA ICT YoY % (isoc_sk_oja3, exp.)', data: q.map(r => r.ojaYoyPct), borderColor: '#64748b', backgroundColor: '#64748b', borderDash: [6, 4], borderWidth: 1.8 }
  ];
}

function jvsOjaBreakLines(c) {
  return c.jvsBreakPeriod ? [{ period: c.jvsBreakPeriod, label: c.jvsBreakLabel || ('Break ' + c.jvsBreakPeriod), color: '#d97706' }] : [];
}

function renderJvsOjaSmallMultiples(jo) {
  const grid = document.getElementById('jvsOjaSmallMultiplesGrid');
  grid.innerHTML = (jo.countries || []).map(c => `
    <div class="mini-chart-card" style="border-top-color:${COUNTRY_COLORS[c.country]}">
      <div class="card-top"><span class="card-country">${c.country} · ${c.name}</span><span class="card-period">${c.latestOverlapPeriod || '—'}</span></div>
      <div class="agreement-pill ${c.latestOverlapStatus || 'mixed'}">${c.latestOverlapLabel || '—'}</div>
      <div class="mini-chart-wrap"><canvas id="jvsOjaMini-${c.country}"></canvas></div>
      <div class="card-source">JVS ${fmtPct(c.latestOverlapJvsYoyPct, 1, true)} vs OJA ${fmtPct(c.latestOverlapOjaYoyPct, 1, true)} (${c.latestOverlapPeriodsCompared || '—'})</div>
    </div>
  `).join('');
  (jo.countries || []).forEach(c => {
    const key = 'jvsOjaMini-' + c.country;
    destroyChart(key);
    charts[key] = new Chart(document.getElementById(key), {
      type: 'line',
      data: { labels: (c.quarters || []).map(r => r.period), datasets: jvsOjaDatasets(c, jvsOjaMode, true) },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: { legend: { display: false }, verticalBreakLines: { breaks: jvsOjaBreakLines(c) } },
        scales: { x: { ticks: { maxTicksLimit: 4, font: { size: 9 } } }, y: { ticks: { font: { size: 9 } } } }
      }
    });
  });
}

function renderJvsOjaSummary(jo) {
  document.querySelector('#jvsOjaSummaryTable tbody').innerHTML = (jo.countries || []).map(c => `
    <tr>
      <td><span class="dot" style="background:${COUNTRY_COLORS[c.country]};margin-right:6px"></span><strong>${c.country} · ${c.name}</strong></td>
      <td>${c.latestOverlapPeriodsCompared || '—'}</td>
      <td class="num">${fmtNum(c.jvsLatestVacancies)} <span class="card-source">(${c.jvsLatestPeriod || '—'})</span></td>
      <td class="num">${fmtYoy(c.latestOverlapJvsYoyPct, c.latestOverlapJvsYoyNote)}</td>
      <td class="num">${fmtYoy(c.latestOverlapOjaYoyPct)}</td>
      <td class="num">${c.latestOverlapGapPp != null ? fmtNum(c.latestOverlapGapPp, 1) + ' pp' : '—'}</td>
      <td><span class="agreement-pill ${c.latestOverlapStatus || 'mixed'}">${c.latestOverlapLabel || '—'}</span></td>
      <td>${c.ojaLatestPeriod || '—'}</td>
      <td class="num">${fmtYoy(c.ojaLatestYoyPct)}</td>
      <td class="num">${fmtNum(c.divergingQuartersCount)} / ${fmtNum(c.comparableQuartersCount)}</td>
    </tr>
  `).join('');
}

function renderJvsOjaInspector(jo, code) {
  const c = (jo.countries || []).find(x => x.country === code);
  if (!c) return;
  const banner = document.getElementById('jvsOjaBreakBanner');
  if (c.jvsBreakPeriod) {
    banner.style.display = 'block';
    banner.textContent = `${c.jvsBreakPeriod} — ${c.jvsBreakLabel}: JVS index is split into two un-spliced segments and JVS YoY is suppressed until the break is comparable.`;
  } else {
    banner.style.display = 'none';
  }
  const q = c.quarters || [];
  destroyChart('jvsOjaInspector');
  charts.jvsOjaInspector = new Chart(document.getElementById('chartJvsOjaInspector'), {
    type: 'line',
    data: { labels: q.map(r => r.period), datasets: jvsOjaDatasets(c, jvsOjaMode, false) },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        verticalBreakLines: { breaks: jvsOjaBreakLines(c) },
        tooltip: {
          callbacks: {
            afterBody(items) {
              const r = q[items[0]?.dataIndex];
              if (!r) return [];
              const lines = [`Status: ${r.agreementLabel}`];
              if (r.jvsYoyNote) lines.push(`JVS YoY ${r.jvsYoyNote}`);
              return lines;
            }
          }
        }
      },
      scales: { y: { title: { display: true, text: jvsOjaMode === 'index' ? 'Index (2023 = 100)' : 'YoY change (%)' } } }
    }
  });
  document.getElementById('footnoteJvsOjaInspector').textContent =
    `Tier 1: Eurostat jvs_q_nace2 (NACE Rev. 2 J, NSA, fetched ${fmtDateShort(c.jvsFetchedAt)}) · Tier 2 Experimental: Eurostat isoc_sk_oja1 / isoc_sk_oja3 (ICT specialists, fetched ${fmtDateShort(c.ojaFetchedAt)}) · Dashed = experimental.`;

  document.getElementById('jvsOjaQuarterTableTitle').textContent = `Quarter-by-Quarter Alignment — ${c.name} (${c.country})`;
  document.querySelector('#jvsOjaCountryQuartersTable tbody').innerHTML = q.map(r => `
    <tr class="${r.isBreak ? 'break-row' : ''}">
      <td><strong>${r.period}</strong>${r.isBreak ? ' <span class="badge break">break</span>' : ''}</td>
      <td class="num">${fmtNum(r.jvsVacancies)}</td>
      <td class="num">${fmtNum(r.jvsIndex2023PreBreak ?? r.jvsIndex2023PostBreak, 1)}</td>
      <td class="num">${fmtYoy(r.jvsYoyPct, r.jvsYoyNote)}</td>
      <td class="num">${fmtNum(r.ojaVolumeChainIndex2023Q, 1)}</td>
      <td class="num">${fmtPct(r.ojaSharePct)}</td>
      <td class="num">${fmtNum(r.ojaShareIndex2023, 1)}</td>
      <td class="num">${fmtYoy(r.ojaYoyPct)}</td>
      <td class="num">${r.gapPp != null ? fmtNum(r.gapPp, 1) : '—'}</td>
      <td><span class="agreement-pill ${r.agreementStatus || 'mixed'}">${r.agreementLabel || '—'}</span></td>
    </tr>
  `).join('');
}

bootstrap().catch(err => {
  console.error('Failed to load dashboard data:', err);
  document.getElementById('overviewGeneratedAt').textContent = 'Error loading data: ' + err.message;
});
