// Shared constants, formatting helpers, Chart.js break-line plugin, and dataset loader
const COUNTRY_COLORS = {
  DK: '#E63946',
  SE: '#2563EB',
  NO: '#059669'
};

const COUNTRY_NAMES = {
  DK: 'Denmark',
  SE: 'Sweden',
  NO: 'Norway'
};

const verticalBreakPlugin = {
  id: 'verticalBreakLines',
  afterDatasetsDraw(chart) {
    const breaks = chart.options.plugins?.verticalBreakLines?.breaks || [];
    if (!breaks.length) return;
    const { ctx, chartArea: { top, bottom }, scales: { x } } = chart;
    if (!x) return;

    ctx.save();
    breaks.forEach(b => {
      const idx = chart.data.labels.indexOf(b.period);
      if (idx === -1) return;
      const xPos = x.getPixelForValue(idx);
      ctx.beginPath();
      ctx.setLineDash([5, 5]);
      ctx.strokeStyle = b.color || '#d97706';
      ctx.lineWidth = 1.8;
      ctx.moveTo(xPos, top);
      ctx.lineTo(xPos, bottom);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = '#92400e';
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
      const label = b.label || ('Break: ' + b.period);
      const textWidth = ctx.measureText(label).width;
      const drawX = (xPos + textWidth + 12 > chart.chartArea.right) ? (xPos - textWidth - 8) : (xPos + 6);
      ctx.fillText(label, drawX, top + 14);
    });
    ctx.restore();
  }
};

Chart.register(verticalBreakPlugin);

let overviewData = null;
let officialData = null;
let volumeData = null;
const charts = {};

function destroyChart(id) {
  if (charts[id]) {
    charts[id].destroy();
    delete charts[id];
  }
}

async function fetchDataset(name) {
  try {
    const res = await fetch('/api/' + name);
    if (res.ok) return await res.json();
  } catch (_) {
    // fall back to static JSON files
  }
  const staticRes = await fetch('./data/' + name + '.json');
  if (!staticRes.ok) throw new Error('Could not load dataset ' + name);
  return await staticRes.json();
}

function fmtNum(v, decimals = 0) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  return Number(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtPct(v, decimals = 1, signed = false) {
  if (v === null || v === undefined || Number.isNaN(v)) return '—';
  const sign = signed && v > 0 ? '+' : '';
  return `${sign}${Number(v).toFixed(decimals)}%`;
}

function fmtYoy(v, note = null) {
  if (v === null || v === undefined || Number.isNaN(v)) {
    return `<span class="yoy-na">${note || 'YoY n/a'}</span>`;
  }
  const sign = v > 0 ? '+' : '';
  const cls = v < 0 ? 'yoy-neg' : 'yoy-pos';
  return `<span class="${cls}">${sign}${Number(v).toFixed(1)}% YoY</span>`;
}

function fmtDateShort(iso) {
  if (!iso) return '—';
  return iso.replace('T', ' ').slice(0, 16) + ' UTC';
}

function tierBadge(tier) {
  if (tier === 1) return '<span class="badge tier1">Tier 1</span>';
  if (tier === 2) return '<span class="badge tier2">Tier 2</span>';
  return '<span class="badge tier3">Tier 3</span>';
}
