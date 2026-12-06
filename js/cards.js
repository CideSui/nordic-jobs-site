// Shared card renderers for Now main cards and History chart mini-cards (Round C.3)
function renderCountryCardHtml(c, copy) {
  const code = escapeHtml(c.country || '');
  const labels = (copy && copy.cardLabels) || {};
  const sourceText = (code === 'SE' && labels.seMainSource) ? labels.seMainSource : (c.source || '');

  if (!c.available) {
    const naText = labels.notAvailable || c.unavailableReason || 'Not available for this period';
    return `
      <article class="stat-card country-${code}">
        <div class="card-top">
          <span class="card-country">${escapeHtml(c.name)}</span>
          <span class="status-pill unavailable">Unavailable</span>
        </div>
        <div class="card-meta">${escapeHtml(naText)}</div>
        <div class="card-meta">${escapeHtml(sourceText)}</div>
      </article>
    `;
  }

  const statusCls = escapeHtml(c.status || 'stable');
  const badgeText = `${statusArrow(c.status)} ${c.statusLabel}`.trim();

  let secondLineHtml = '';
  if (c.secondaryLine && c.secondaryLine.available) {
    const s = c.secondaryLine;
    const note = labels[s.noteKey] || s.note || '';
    secondLineHtml = `
      <div class="card-ads-line">
        <strong>${escapeHtml(s.source)}: <span class="num">${escapeHtml(fmtSignedPct(s.changePct))}</span></strong>
        <div class="card-meta"><span class="num">${fmtNum(s.fromValue)} → ${fmtNum(s.toValue)}</span> ${escapeHtml(s.unit || '')}</div>
        <span class="ads-agree">${escapeHtml(note)}</span>
      </div>
    `;
  } else if (c.jobAds && c.jobAds.available) {
    const a = c.jobAds;
    const agreeText = a.agree ? (labels.adsAgree || a.agreementLabel) : (labels.adsDifferent || a.agreementLabel);
    secondLineHtml = `
      <div class="card-ads-line">
        <strong>${escapeHtml(a.source)}: <span class="num">${escapeHtml(fmtSignedPct(a.changePct))}</span></strong>
        <div class="card-meta"><span class="num">${fmtNum(a.fromValue)} → ${fmtNum(a.toValue)}</span> ${escapeHtml(a.unit || '')}</div>
        <span class="ads-agree">${escapeHtml(agreeText)}</span>
      </div>
    `;
  }

  // Item 5: per-card period text removed; window is printed once above the cards.
  return `
    <article class="stat-card country-${code}">
      <div class="card-top">
        <span class="card-country">${escapeHtml(c.name)}</span>
        <span class="status-pill ${statusCls}">${escapeHtml(badgeText)}</span>
      </div>
      <div class="big-pct ${statusCls}">${escapeHtml(fmtSignedPct(c.changePct))}</div>
      <div class="card-values"><span class="num">${fmtNum(c.fromValue)} → ${fmtNum(c.toValue)}</span> ${escapeHtml(c.unit || '')}</div>
      <div class="card-meta">${escapeHtml(sourceText)}</div>
      ${secondLineHtml}
    </article>
  `;
}

function renderHistoryMiniCardHtml(card, copy, decimals = 0) {
  if (!card) return '';
  const labels = (copy && copy.cardLabels) || {};
  const latestStr = (card.latestValue !== null && card.latestValue !== undefined && card.latestPeriod)
    ? `Latest: <span class="num">${fmtNum(card.latestValue, decimals)}</span> ${escapeHtml(card.unit || '')} (${escapeHtml(card.latestPeriod)})`
    : '';

  if (!card.available) {
    const naText = labels.notAvailable || card.unavailableReason || 'Not available for this period';
    return `
      <div class="history-mini-card">
        <div class="mini-card-left">
          <span class="status-pill unavailable">Unavailable</span>
          <span class="card-meta">${escapeHtml(naText)}</span>
        </div>
        <div class="card-meta">${latestStr}</div>
      </div>
    `;
  }

  const statusCls = escapeHtml(card.status || 'stable');
  const badgeText = `${statusArrow(card.status)} ${card.statusLabel}`.trim();
  return `
    <div class="history-mini-card">
      <div class="mini-card-left">
        <span class="mini-pct ${statusCls}">${escapeHtml(fmtSignedPct(card.changePct))}</span>
        <span class="status-pill ${statusCls}">${escapeHtml(badgeText)}</span>
        <span class="card-meta"><span class="num">${fmtNum(card.fromValue, decimals)} → ${fmtNum(card.toValue, decimals)}</span> ${escapeHtml(card.unit || '')}</span>
      </div>
      <div class="card-meta">${latestStr}</div>
    </div>
  `;
}

function renderManualHeadlineHtml(copy) {
  const headline = copy && typeof copy.headline === 'string' ? copy.headline.trim() : '';
  if (!headline) return '';
  return `<p class="manual-headline">${escapeHtml(headline)}</p>`;
}

function renderWhatWeKnowNow(containerId, block, copy) {
  const container = document.getElementById(containerId);
  if (!container) return;
  if (!block || !Array.isArray(block.cards)) {
    container.style.display = 'none';
    container.innerHTML = '';
    return;
  }

  container.style.display = '';
  const cardsHtml = block.cards.map(c => renderCountryCardHtml(c, copy)).join('');
  container.innerHTML = `
    <h2>What we know now</h2>
    ${renderManualHeadlineHtml(copy)}
    <p class="window-label">${escapeHtml(block.windowLabel || '')}</p>
    <div class="cards-grid">${cardsHtml}</div>
  `;
}
