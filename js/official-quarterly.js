// Page 6: Official Quarterly (SE, NO, DK — Counts & Vacancy Rate)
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

function initOfficialQuarterlyPage(ow) {
  const updEl = document.getElementById('officialQuarterlyUpdated');
  if (!ow) {
    if (updEl) updEl.textContent = 'Official windows unavailable';
    return;
  }
  const latestFetch = (officialData.series || []).map(s => s.fetchedAt).filter(Boolean).sort().pop();
  updEl.textContent = `Data in DB · Last fetched: ${fmtDateShort(latestFetch)}`;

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
