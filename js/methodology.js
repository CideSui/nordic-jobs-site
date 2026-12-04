// Page 10: Methodology, Breaks & Blind Spots
function renderMethodology(data) {
  document.getElementById('methodologyVersions').innerHTML = `
    <div class="country-card" style="border-top-color:#2563EB">
      <div class="card-country">IT &amp; ESCO Taxonomy</div>
      <div class="card-metric" style="font-size:17px">${data.taxonomyVersion}</div>
    </div>
    <div class="country-card" style="border-top-color:#059669">
      <div class="card-country">Niche Classification Rules</div>
      <div class="card-metric" style="font-size:17px">${data.rulesVersion}</div>
    </div>
    <div class="country-card" style="border-top-color:#7C3AED">
      <div class="card-country">Skills Dictionary (ESCO + Lightcast)</div>
      <div class="card-metric" style="font-size:17px">${data.skillsVersion}</div>
    </div>
  `;

  document.querySelector('#breaksTable tbody').innerHTML = (data.breaks || []).map(b => `
    <tr>
      <td><strong>${b.country}</strong></td>
      <td><code>${b.sourceId}</code></td>
      <td><strong>${b.period}</strong></td>
      <td>${b.label}</td>
      <td>${b.verifiedOn === 'UNVERIFIED' ? '<span class="badge warn">UNVERIFIED</span>' : b.verifiedOn}</td>
      <td>${b.description}</td>
    </tr>
  `).join('');

  document.querySelector('#blindSpotsTable tbody').innerHTML = (data.blindSpots || []).map(bs => `
    <tr>
      <td><strong>${bs.category}</strong></td>
      <td><code>${bs.status}</code></td>
      <td>${bs.note}</td>
    </tr>
  `).join('');

  document.querySelector('#changelogTable tbody').innerHTML = (data.changelog || []).map(c => `
    <tr>
      <td>${c.date}</td>
      <td><code>${c.component}</code></td>
      <td><strong>${c.version}</strong></td>
      <td>${c.summary}</td>
      <td>${c.rationale}</td>
    </tr>
  `).join('');

  document.getElementById('attributionsList').innerHTML = (data.attributions || []).map(a => `<li>${a}</li>`).join('');
}
