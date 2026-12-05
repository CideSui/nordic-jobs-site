// Renders seasonal-fair country comparison cards and 3-4 sentence summary (C4 / C.1)
function renderCountryCardHtml(c) {
  const code = escapeHtml(c.country || '');
  if (!c.available) {
    return `
      <article class="stat-card country-${code}">
        <div class="card-top">
          <span class="card-country">${escapeHtml(c.name)}</span>
          <span class="status-pill unavailable">Unavailable</span>
        </div>
        <div class="card-meta">${escapeHtml(c.source || '')}</div>
      </article>
    `;
  }

  const statusCls = escapeHtml(c.status || 'stable');
  const arrow = statusArrow(c.status);
  const badgeText = `${arrow} ${c.statusLabel}`.trim();
  const methodNote = c.comparisonLabel ? ` (${c.comparisonLabel})` : '';
  const jobAdsHtml = c.jobAds ? `
    <div class="card-ads-line">
      <strong>Job ads: ${escapeHtml(fmtSignedPct(c.jobAds.changePct))}</strong>
      <span class="card-meta">${fmtNum(c.jobAds.fromValue)} → ${fmtNum(c.jobAds.toValue)} · ${escapeHtml(c.jobAds.source)}</span>
      <span class="ads-agree">${escapeHtml(c.jobAds.agreementLabel)}</span>
    </div>
  ` : '';

  return `
    <article class="stat-card country-${code}">
      <div class="card-top">
        <span class="card-country">${escapeHtml(c.name)}</span>
        <span class="status-pill ${statusCls}">${escapeHtml(badgeText)}</span>
      </div>
      <div class="big-pct ${statusCls}">${escapeHtml(fmtSignedPct(c.changePct))}</div>
      <div class="card-values">${fmtNum(c.fromValue)} → ${fmtNum(c.toValue)} ${escapeHtml(c.unit || '')}</div>
      <div class="card-meta">${escapeHtml(c.periodLabel)}${escapeHtml(methodNote)} · ${escapeHtml(c.source)}</div>
      ${jobAdsHtml}
    </article>
  `;
}

function renderSummaryParagraphHtml(block) {
  if (!block) return '';
  const sentences = Array.isArray(block.summarySentences) && block.summarySentences.length
    ? block.summarySentences.join(' ')
    : (block.headline || '');
  return `<p class="summary-prose">${escapeHtml(sentences)}</p>`;
}

function renderWhatWeKnowNow(containerId, block) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!block || !Array.isArray(block.cards)) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = '';
  const cardsHtml = block.cards.map(renderCountryCardHtml).join('');
  container.innerHTML = `
    <h2>What we know now</h2>
    ${renderSummaryParagraphHtml(block)}
    <div class="cards-grid">${cardsHtml}</div>
  `;
}
