// Page 1: Volume (SE 2023->)
function initVolumePage(vol) {
  renderVolume(vol);

  document.querySelectorAll('#volumeBroadModeTabs .tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#volumeBroadModeTabs .tab-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderVolumeBroadChart(btn.dataset.mode);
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
  const vs = vol.cyberPhysicalVsIt || {};
  genEl.textContent = s.hasData
    ? `Latest ISO week: ${s.latestWeek} · Built: ${vol.generatedAtCopenhagen || fmtDateShort(vol.generatedAtUtc)}`
    : `Built: ${vol.generatedAtCopenhagen || fmtDateShort(vol.generatedAtUtc)} · Awaiting backfill`;

  if (!s.hasData) {
    emptyEl.style.display = 'block';
    emptyEl.textContent = 'No weekly posting aggregates are in the database yet. Once the cloud JobTech Historical backfill or reclassify completes and uploads the updated DB to R2, weekly Sweden Broad IT and Cyber-Physical (2023+) counts will render here automatically. Zero estimated values are shown.';
  } else {
    emptyEl.style.display = 'none';
  }

  const revEl = document.getElementById('volumeUnderReviewBanner');
  if (revEl) {
    if (s.underReview2026 && s.underReviewBanner) {
      revEl.style.display = 'block';
      revEl.innerHTML = '<strong>⚠ Under Review:</strong> ' + s.underReviewBanner;
    } else {
      revEl.style.display = 'none';
    }
  }

  const yoyHtml = s.broadIt4WeekYoyPct != null
    ? fmtYoy(s.broadIt4WeekYoyPct) + `<div class="card-source">${s.broadItYoyWeeksCompared || ''}</div>`
    : `<span class="yoy-na">Needs ≥52w history</span>`;

  const rText = vs.pearsonRMonthlyChanges != null
    ? `r = ${fmtNum(vs.pearsonRMonthlyChanges, 3)} (n = ${vs.monthlyChangesCount || 0} mo)`
    : `Needs ≥3 paired months (n = ${vs.monthlyChangesCount || 0})`;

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
      <div class="card-source">${fmtNum(s.broadItWeeksCount)} ISO weeks tracked (JobTech CC0)</div>
    </div>
    <div class="country-card" style="border-top-color:#059669">
      <div class="card-top"><span class="card-country">Cyber-Physical</span><span class="card-period">2023→</span></div>
      <div class="card-metric">${fmtNum(s.cyberPhysicalTotalAdded)}</div>
      <div class="card-source">4-wk avg: ${s.cyberPhysicalLatest4wAvgAdded != null ? fmtNum(s.cyberPhysicalLatest4wAvgAdded, 1) + '/wk' : '—'}</div>
    </div>
    <div class="country-card" style="border-top-color:#EA580C">
      <div class="card-top"><span class="card-country">CP Share of IT &amp; Δ r</span><span class="card-period">${vs.baseWeek ? 'Base ' + vs.baseWeek : 'Monthly Δ'}</span></div>
      <div class="card-metric">${s.cpShareOfItPct != null ? fmtNum(s.cpShareOfItPct, 2) + '%' : '—'}</div>
      <div class="card-source">Monthly % Δ corr: <strong>${rText}</strong></div>
    </div>
    <div class="country-card" style="border-top-color:#64748b">
      <div class="card-top"><span class="card-country">Evergreen Excluded</span><span class="card-period">Fix 5.2</span></div>
      <div class="card-metric">${fmtNum(s.evergreenExcludedTotal)}</div>
      <div class="card-source">${s.evergreenSharePct != null ? fmtNum(s.evergreenSharePct, 2) + '% of gross IT postings' : 'Excluded from all headlines'}</div>
    </div>
  `;

  renderVolumeBroadChart('added');
  renderVolumeCpVsItCharts(vol);

  const years = vol.perYearSummary || [];
  document.querySelector('#volumeYearlyTable tbody').innerHTML = years.length
    ? years.map(y => `
      <tr>
        <td><strong>${y.year}</strong></td>
        <td class="num">${fmtNum(y.weeks)}</td>
        <td class="num"><strong>${fmtNum(y.broadItAdded)}</strong></td>
        <td class="num">${fmtNum(y.broadItAvgActive)}</td>
        <td class="num"><strong>${fmtNum(y.cyberPhysicalAdded)}</strong></td>
        <td class="num">${y.cyberPhysicalSharePct != null ? fmtNum(y.cyberPhysicalSharePct, 2) + '%' : '—'}</td>
        <td class="num">${fmtNum(y.evergreenExcluded)}</td>
      </tr>
    `).join('')
    : '<tr><td colspan="7" style="text-align:center;color:#64748b">No weekly Sweden posting data loaded yet.</td></tr>';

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
    `Source: Arbetsförmedlingen JobTech Historical + JobStream (CC0 1.0) · ${pts.length} ISO weeks · Evergreen postings excluded · Initial snapshots never counted as added`;
}

function renderVolumeCpVsItCharts(vol) {
  const vs = vol?.cyberPhysicalVsIt || {};
  const pts = vs.weeklyPoints || [];
  const labels = pts.map(p => p.isoWeek);

  const subEl = document.getElementById('volumeCpVsItSub');
  const rDisplay = vs.pearsonRMonthlyChanges != null
    ? `r = ${fmtNum(vs.pearsonRMonthlyChanges, 3)} (n = ${vs.monthlyChangesCount} monthly % changes)`
    : `insufficient paired months (n = ${vs.monthlyChangesCount || 0})`;
  if (subEl) {
    subEl.innerHTML = `Both series indexed (<strong>100 = ${vs.baseWeek || 'first full week'}</strong>) with 4-week moving averages (bold) over raw weekly indexes, Cyber-Physical share of Broad IT (%), and correlation on <strong>monthly % changes</strong> (not levels): <strong>${rDisplay}</strong>.`;
  }

  destroyChart('volumeCpVsIt');
  charts.volumeCpVsIt = new Chart(document.getElementById('chartVolumeCpVsIt'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Broad IT Index (4-wk MA)',
          data: pts.map(p => p.broadItIndex4wMa),
          borderColor: '#2563EB',
          borderWidth: 2.6,
          pointRadius: 0,
          tension: 0.2,
          spanGaps: true
        },
        {
          label: 'Cyber-Physical Index (4-wk MA)',
          data: pts.map(p => p.cyberPhysicalIndex4wMa),
          borderColor: '#059669',
          borderWidth: 2.6,
          pointRadius: 0,
          tension: 0.2,
          spanGaps: true
        },
        {
          label: 'Broad IT Index (weekly)',
          data: pts.map(p => p.broadItIndex),
          borderColor: 'rgba(37, 99, 235, 0.28)',
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          tension: 0.1
        },
        {
          label: 'Cyber-Physical Index (weekly)',
          data: pts.map(p => p.cyberPhysicalIndex),
          borderColor: 'rgba(5, 150, 105, 0.28)',
          borderWidth: 1,
          borderDash: [3, 3],
          pointRadius: 0,
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: `Index (100 = ${vs.baseWeek || '1st full week'})` } }
      }
    }
  });

  destroyChart('volumeCpShare');
  charts.volumeCpShare = new Chart(document.getElementById('chartVolumeCpShare'), {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: 'Cyber-Physical Share of Broad IT % (4-wk MA)',
          data: pts.map(p => p.cpShareOfIt4wMaPct),
          borderColor: '#EA580C',
          backgroundColor: 'rgba(234, 88, 12, 0.12)',
          fill: true,
          borderWidth: 2.3,
          pointRadius: 0,
          tension: 0.2,
          spanGaps: true
        },
        {
          label: 'Weekly Share (%)',
          data: pts.map(p => p.cpShareOfItPct),
          borderColor: 'rgba(234, 88, 12, 0.30)',
          borderWidth: 1,
          pointRadius: 0,
          tension: 0.1
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      scales: {
        y: { beginAtZero: true, title: { display: true, text: 'Cyber-Physical / Broad IT (%)' } }
      }
    }
  });

  const fnEl = document.getElementById('footnoteVolumeCpVsIt');
  if (fnEl) {
    fnEl.textContent = `Base week: ${vs.baseWeek || '—'} (Broad IT = ${fmtNum(vs.baseBroadItAdded)}, Cyber-Physical = ${fmtNum(vs.baseCyberPhysicalAdded)}) · Mean CP share of Broad IT: ${vs.avgCpShareOfItPct != null ? fmtNum(vs.avgCpShareOfItPct, 2) + '%' : '—'} · Monthly % change correlation: ${rDisplay}`;
  }
}
