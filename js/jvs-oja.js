// Page 7: Eurostat JVS vs OJA (5 Countries — Index & YoY %)
let jvsOjaMode = 'yoy';
let jvsOjaCountry = 'DK';

function initJvsOjaPage(ow) {
  const jvsUpd = document.getElementById('jvsOjaUpdated');
  const jo = ow?.eurostatJvsVsOja;
  if (!jo) {
    if (jvsUpd) jvsUpd.textContent = 'Eurostat windows unavailable';
    return;
  }
  const latestFetch = (officialData.series || []).map(s => s.fetchedAt).filter(Boolean).sort().pop();
  jvsUpd.textContent = `Data in DB · Last fetched: ${fmtDateShort(latestFetch)}`;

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
