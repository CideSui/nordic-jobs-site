// Shared formatting, country pastel palette, dotted break bridge, and Chart.js helpers
const ACCENT_TERRACOTTA = '#D97757';
const INK_DARK = '#141413';
const INK_MUTED = '#5C5750';
const RULE_LINE = '#E3DDD2';

const COUNTRY_COLORS = {
  DK: '#E07A72', // pastel red
  SE: '#6E9ECF', // pastel blue
  NO: '#BC906A'  // light brown
};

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
    // Fall back to static JSON files
  }
  const staticRes = await fetch('./data/' + name + '.json');
  if (!staticRes.ok) throw new Error('Could not load ' + name);
  return await staticRes.json();
}

function fmtNum(v, decimals = 0) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  return Number(v).toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
}

function fmtSignedPct(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  const num = Number(v);
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(1)}%`;
}

function statusArrow(status) {
  if (status === 'falling') return '↓';
  if (status === 'rising') return '↑';
  if (status === 'stable') return '→';
  return '';
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderFreshnessLine(freshness) {
  if (!freshness) return '';
  return `<div class="chart-freshness">${escapeHtml(freshness)}</div>`;
}

function renderAboutDetails(text) {
  if (!text) return '';
  return `
    <details class="chart-about">
      <summary>About this chart</summary>
      <p>${escapeHtml(text)}</p>
    </details>
  `;
}

const verticalBreakPlugin = {
  id: 'verticalBreakLines',
  afterDatasetsDraw(chart) {
    const breaks = chart.options.plugins?.verticalBreakLines?.breaks || [];
    if (!breaks.length) return;
    const { ctx, chartArea: { top, bottom, right }, scales: { x } } = chart;
    if (!x) return;

    ctx.save();
    breaks.forEach(b => {
      const idx = chart.data.labels.indexOf(b.period);
      if (idx === -1) return;
      const xPos = x.getPixelForValue(idx);
      ctx.beginPath();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = ACCENT_TERRACOTTA;
      ctx.lineWidth = 1.5;
      ctx.moveTo(xPos, top);
      ctx.lineTo(xPos, bottom);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = ACCENT_TERRACOTTA;
      ctx.font = '500 11px "DM Mono", monospace';
      const label = b.label || ('Break: ' + b.period);
      const width = ctx.measureText(label).width;
      const drawX = (xPos + width + 10 > right) ? (xPos - width - 6) : (xPos + 6);
      ctx.fillText(label, drawX, top + 14);
    });
    ctx.restore();
  }
};

Chart.register(verticalBreakPlugin);

function baseChartOptions({ unit, yMax = null, breaks = [], valueDecimals = 0 }) {
  return {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: true,
        position: 'top',
        align: 'start',
        labels: {
          color: INK_DARK,
          boxWidth: 14,
          boxHeight: 2,
          font: { family: '"Schibsted Grotesk", sans-serif', size: 12 },
          filter: item => !item.text.startsWith('__bridge')
        }
      },
      tooltip: {
        backgroundColor: '#FFFFFF',
        titleColor: INK_DARK,
        bodyColor: INK_DARK,
        borderColor: RULE_LINE,
        borderWidth: 1,
        titleFont: { family: '"DM Mono", monospace', size: 12 },
        bodyFont: { family: '"DM Mono", monospace', size: 12 },
        filter: item => !String(item.dataset.label || '').startsWith('__bridge'),
        callbacks: {
          label(ctx) {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return null;
            return `${ctx.dataset.label}: ${fmtNum(ctx.parsed.y, valueDecimals)} ${unit}`;
          }
        }
      },
      verticalBreakLines: { breaks }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: INK_MUTED,
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 8,
          font: { family: '"DM Mono", monospace', size: 11 }
        }
      },
      y: {
        beginAtZero: true,
        suggestedMax: yMax || undefined,
        max: yMax || undefined,
        grid: { color: RULE_LINE },
        ticks: {
          color: INK_MUTED,
          font: { family: '"DM Mono", monospace', size: 11 },
          callback: v => fmtNum(v, valueDecimals)
        }
      }
    }
  };
}

function renderOfficialQuarterlyChart(canvasId, official, sharedYMax, countryCode) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !official) return;
  destroyChart(canvasId);

  const segments = official.segments || [];
  const labelSet = new Set();
  segments.forEach(seg => (seg.points || []).forEach(p => labelSet.add(p.period)));
  const labels = Array.from(labelSet).sort();

  const color = COUNTRY_COLORS[countryCode] || ACCENT_TERRACOTTA;
  const datasets = [];

  segments.forEach((seg, idx) => {
    const byPeriod = new Map((seg.points || []).map(p => [p.period, p.value]));
    datasets.push({
      label: seg.label,
      data: labels.map(p => (byPeriod.has(p) ? byPeriod.get(p) : null)),
      borderColor: color,
      backgroundColor: color,
      borderWidth: 2.4,
      borderDash: idx === 0 && segments.length > 1 ? [6, 3] : [],
      pointRadius: 3,
      pointHoverRadius: 5,
      spanGaps: false,
      tension: 0.15
    });

    // Item 6: Join last point before break and first point after break with a thin dotted bridge
    if (idx < segments.length - 1) {
      const currPts = seg.points || [];
      const nextPts = segments[idx + 1].points || [];
      if (currPts.length && nextPts.length) {
        const lastBefore = currPts[currPts.length - 1];
        const firstAfter = nextPts[0];
        datasets.push({
          label: '__bridge_' + idx,
          data: labels.map(p => {
            if (p === lastBefore.period) return lastBefore.value;
            if (p === firstAfter.period) return firstAfter.value;
            return null;
          }),
          borderColor: color,
          borderWidth: 1.5,
          borderDash: [2, 4],
          pointRadius: 0,
          pointHoverRadius: 0,
          spanGaps: true,
          tension: 0
        });
      }
    }
  });

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: { labels, datasets },
    options: baseChartOptions({
      unit: official.unit,
      yMax: sharedYMax,
      breaks: official.breaks || []
    })
  });
}
