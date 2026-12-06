// About this data page renderer (renders from site_copy.json + breaks/attributions)
function renderAboutPage(about, copy) {
  const root = document.getElementById('aboutContent');
  if (!root) return;
  const aboutCopy = (copy && copy.aboutPage) || {};

  const sources = aboutCopy.officialSources || [];
  const sourcesHtml = sources.map(s => `
    <div style="margin-top:14px;">
      <h3>${escapeHtml(s.name)}</h3>
      <p style="margin:4px 0 0 0;color:var(--ink-muted);">${escapeHtml(s.description)}</p>
    </div>
  `).join('');

  const breaksHtml = (about && Array.isArray(about.breaks) ? about.breaks : []).map(b => `
    <li><strong>${escapeHtml(b.country)} · ${escapeHtml(b.period)} (${escapeHtml(b.label)}):</strong> ${escapeHtml(b.description)}</li>
  `).join('');

  const limitsHtml = (aboutCopy.limits || []).map(l => `<li>${escapeHtml(l)}</li>`).join('');
  const attrHtml = (about && Array.isArray(about.attributions) ? about.attributions : []).map(a => `<li>${escapeHtml(a)}</li>`).join('');

  root.innerHTML = `
    <article class="about-card">
      <h2>Official statistics</h2>
      ${sourcesHtml}
    </article>

    <article class="about-card">
      <h2>${escapeHtml(aboutCopy.adCountingTitle || 'How job ads are counted')}</h2>
      <p style="margin:8px 0 0 0;color:var(--ink-muted);">${escapeHtml(aboutCopy.adCountingSummary || '')}</p>
    </article>

    ${breaksHtml ? `
    <article class="about-card">
      <h2>Method breaks</h2>
      <ul class="about-list">${breaksHtml}</ul>
    </article>` : ''}

    <article class="about-card">
      <h2>Limits and coverage</h2>
      <ul class="about-list">${limitsHtml}</ul>
    </article>

    <article class="about-card">
      <h2>Sources and attributions</h2>
      <ul class="about-list">${attrHtml}</ul>
    </article>
  `;
}
