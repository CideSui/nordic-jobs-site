// Renders the "What we know now" comparison block (C4)
function renderWhatWeKnowNow(containerId, block) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!block || !Array.isArray(block.cards)) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = '';
  const cardsHtml = block.cards.map(c => {
    if (!c.available) {
      return `
        <article class="stat-card">
          <div class="card-top">
            <span class="card-country">${escapeHtml(c.name)}</span>
            <span class="status-pill unavailable">Unavailable</span>
          </div>
          <div class="card-meta">${escapeHtml(c.source || '')}</div>
        </article>
      `;
    }

    const statusCls = escapeHtml(c.status || 'stable');
    const jobAdsHtml = c.jobAds ? `
      <div class="card-ads-line">
        <strong>Job ads: ${escapeHtml(fmtSignedPct(c.jobAds.changePct))}</strong>
        <span class="ads-agree">${escapeHtml(c.jobAds.agreementLabel)} (${escapeHtml(c.jobAds.source)})</span>
      </div>
    ` : '';

    return `
      <article class="stat-card">
        <div class="card-top">
          <span class="card-country">${escapeHtml(c.name)}</span>
          <span class="status-pill ${statusCls}">${escapeHtml(c.statusLabel)}</span>
        </div>
        <div class="big-pct ${statusCls}">${escapeHtml(fmtSignedPct(c.changePct))}</div>
        <div class="card-values">${fmtNum(c.fromValue)} → ${fmtNum(c.toValue)} ${escapeHtml(c.unit || '')}</div>
        <div class="card-meta">${escapeHtml(c.periodLabel)} · ${escapeHtml(c.source)}</div>
        ${jobAdsHtml}
      </article>
    `;
  }).join('');

  container.innerHTML = `
    <h2>What we know now</h2>
    <p class="what-headline">${escapeHtml(block.headline || '')}</p>
    <div class="cards-grid">${cardsHtml}</div>
  `;
}
