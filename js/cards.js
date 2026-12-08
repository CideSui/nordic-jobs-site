// Shared card renderers for Now cards, History mini-cards, and Official cards (Round C.4)
function renderCountryCardHtml(c, copy) {
  const code = escapeHtml(c.country || '');
  const labels = (copy && copy.cardLabels) || {};
  const nowCopy = (copy && copy.nowPage) || {};

  if (c.waiting) {
    return `
      <article class="stat-card country-${code}">
        <div class="card-top">
          <span class="card-country">${escapeHtml(nowCopy.denmarkWaitingTitle || c.name)}</span>
          <span class="status-pill unavailable">${escapeHtml(nowCopy.denmarkWaitingStatus || c.statusLabel)}</span>
        </div>
        <p class="card-meta" style="margin:0;">${escapeHtml(nowCopy.denmarkWaitingText || '')}</p>
      </article>
    `;
  }

  let sourceText = c.source || '';
  if (c.sourceKey && labels[c.sourceKey]) {
    sourceText = labels[c.sourceKey];
  }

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
  const unitText = c.unit || (copy && copy.units && copy.units.jobAds) || 'new job ads';

  return `
    <article class="stat-card country-${code}">
      <div class="card-top">
        <span class="card-country">${escapeHtml(c.name)}</span>
        <span class="status-pill ${statusCls}">${escapeHtml(badgeText)}</span>
      </div>
      <div class="big-pct ${statusCls}">${escapeHtml(fmtSignedPct(c.changePct))}</div>
      <div class="card-values"><span class="num">${fmtNum(c.fromValue)} → ${fmtNum(c.toValue)}</span> ${escapeHtml(unitText)}</div>
      <div class="card-meta">${escapeHtml(sourceText)}</div>
    </article>
  `;
}

function renderHistoryMiniCardHtml(card, copy, decimals = 0, labelOverride = null) {
  if (!card) return '';
  const labels = (copy && copy.cardLabels) || {};
  const units = (copy && copy.units) || {};
  const labelText = labelOverride || (card.labelKey && labels[card.labelKey]) || card.label || '';

  if (card.isShareCard) {
    const shareUnit = units.share || card.unit || '% of all new job ads';
    const ppUnit = units.shareChange || card.changeUnit || 'percentage points';
    const latestStr = (card.latestValue !== null && card.latestValue !== undefined && card.latestPeriod)
      ? `Latest: <span class="num">${fmtNum(card.latestValue, 1)}%</span> (${escapeHtml(card.latestPeriod)})`
      : '';
    if (!card.available) {
      return `
        <div class="history-mini-card">
          <div class="mini-card-left">
            <span class="card-meta">${escapeHtml(labels.notAvailable || 'Not available for this period')}</span>
          </div>
          <div class="card-meta">${latestStr}</div>
        </div>
      `;
    }
    const pp = Number(card.changePp || 0);
    const ppSign = pp > 0 ? '+' : '';
    return `
      <div class="history-mini-card">
        <div class="mini-card-left">
          <span class="mini-pct">${escapeHtml(ppSign + pp.toFixed(1))} ${escapeHtml(ppUnit)}</span>
          <span class="card-meta"><span class="num">${fmtNum(card.fromValue, 1)}% → ${fmtNum(card.toValue, 1)}%</span> ${escapeHtml(shareUnit)}</span>
        </div>
        <div class="card-meta">${latestStr}</div>
      </div>
    `;
  }

  const latestStr = (card.latestValue !== null && card.latestValue !== undefined && card.latestPeriod)
    ? `Latest: <span class="num">${fmtNum(card.latestValue, decimals)}</span> (${escapeHtml(card.latestPeriod)})`
    : '';

  if (!card.available) {
    const naText = labels.notAvailable || card.unavailableReason || 'Not available for this period';
    return `
      <div class="history-mini-card">
        <div class="mini-card-left">
          ${labelText ? `<span class="mini-card-label">${escapeHtml(labelText)}</span>` : ''}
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
        ${labelText ? `<span class="mini-card-label">${escapeHtml(labelText)}</span>` : ''}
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
