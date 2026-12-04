// Page 8: Official Statistics (Harmonized index, un-spliced national series, OJA, market tightness, registry)
function initOfficialStatsPage(offData) {
  renderCountryCards(offData.countrySummaries || []);
  renderEurostatIndex(offData.series || [], offData.breaks || [], 'chartEurostatIndex', 'eurostatIndex', 'footnoteEurostatIndex');
  renderNationalSeries('DK');
  renderEurostatOja('yoy');
  renderDkTightness(offData.tightness?.denmarkItTightness || []);
  renderOfficialRegistry(offData.series || []);

  const latestFetch = (offData.series || []).map(s => s.fetchedAt).filter(Boolean).sort().pop();
  document.getElementById('officialLastUpdated').textContent =
    latestFetch ? `Last fetched: ${fmtDateShort(latestFetch)} · ${(offData.series || []).length} series` : 'No data ingested yet';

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

  const datasets = ['DK', 'SE', 'NO'].map(code => {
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
  }

  const sourceIds = new Set(selected.map(s => s.sourceId));
  const countryBreaks = allBreaks
    .filter(b => b.country === countryCode && sourceIds.has(b.sourceId))
    .map(b => ({ period: b.period, label: b.label, description: b.description, color: '#dc2626' }));

  const bannerEl = document.getElementById('nationalBreakBanner');
  if (countryBreaks.length) {
    bannerEl.style.display = 'block';
    bannerEl.textContent = countryBreaks.map(b => `${b.period} — ${b.label}: ${b.description}`).join(' | ');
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

  const datasets = ['DK', 'SE', 'NO'].map(c => {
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
