// About this data page renderer (C1, C5)
function renderAboutPage(about) {
  const root = document.getElementById('aboutContent');
  if (!root || !about) return;

  const sourcesHtml = (about.officialSources || []).map(s => `
    <div style="margin-top:14px;">
      <h3>${escapeHtml(s.name)}</h3>
      <p style="margin:4px 0 0 0;color:var(--ink-muted);">${escapeHtml(s.description)}</p>
    </div>
  `).join('');

  const breaksHtml = (about.breaks || []).map(b => `
    <li><strong>${escapeHtml(b.country)} · ${escapeHtml(b.period)} (${escapeHtml(b.label)}):</strong> ${escapeHtml(b.description)}</li>
  `).join('');

  const limitsHtml = (about.limits || []).map(l => `<li>${escapeHtml(l)}</li>`).join('');
  const attrHtml = (about.attributions || []).map(a => `<li>${escapeHtml(a)}</li>`).join('');

  root.innerHTML = `
    <article class="about-card">
      <h2>Official statistics (what each series measures)</h2>
      ${sourcesHtml}
    </article>

    <article class="about-card">
      <h2>${escapeHtml(about.adCounting?.title || 'How job ads are counted')}</h2>
      <p style="margin:8px 0 0 0;color:var(--ink-muted);">${escapeHtml(about.adCounting?.summary || '')}</p>
    </article>

    <article class="about-card">
      <h2>Method breaks</h2>
      <ul class="about-list">${breaksHtml}</ul>
    </article>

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
