// Shared formatting, chart rules (Item 5), direct end labels, and break-line plugin
const ACCENT_TERRACOTTA = '#D97757';
const INK_DARK = '#141413';
const INK_MUTED = '#5C5750';
const RULE_LINE = '#E3DDD2';

const COUNTRY_COLORS = {
  DK: '#C95A52',     // darkened pastel red for crisp 2 px lines on cream
  SE: '#4A7FB5',     // darkened pastel blue
  SE_PRE: '#9FB9D6', // muted blue for pre-break solid line
  SE_CP: '#2B547E',  // second shade of Sweden's blue for Cyber-Physical
  NO: '#9B6F4B',     // light brown darkened one step
  NO_RAW: '#C8A586', // lighter brown for raw monthly line
  NO_MA: '#6E492D'   // darker brown for solid moving average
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

// Compute next clean round ceiling ~10-20% above series maximum
function niceYMax(maxVal) {
  if (!maxVal || maxVal <= 0) return 100;
  const target = maxVal * 1.15;
  const mag = Math.pow(10, Math.floor(Math.log10(target)));
  const norm = target / mag;
  let step;
  if (norm <= 1.2) step = 1.2;
  else if (norm <= 1.5) step = 1.5;
  else if (norm <= 2.0) step = 2.0;
  else if (norm <= 2.5) step = 2.5;
  else if (norm <= 3.0) step = 3.0;
  else if (norm <= 4.0) step = 4.0;
  else if (norm <= 5.0) step = 5.0;
  else if (norm <= 6.0) step = 6.0;
  else if (norm <= 8.0) step = 8.0;
  else step = 10.0;
  return step * mag;
}

function maxFromValues(arr) {
  let m = 0;
  for (const v of arr) {
    if (v !== null && v !== undefined && Number(v) > m) m = Number(v);
  }
  return m;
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
      ctx.font = '500 11px "Schibsted Grotesk", sans-serif';
      const label = b.label || ('Break: ' + b.period);
      const width = ctx.measureText(label).width;
      const drawX = (xPos + width + 10 > right) ? (xPos - width - 6) : (xPos + 6);
      ctx.fillText(label, drawX, top + 14);
    });
    ctx.restore();
  }
};

const directEndLabelsPlugin = {
  id: 'directEndLabels',
  afterDatasetsDraw(chart) {
    const cfg = chart.options.plugins?.directEndLabels;
    if (!cfg || !cfg.enabled) return;
    const { ctx, chartArea: { top, bottom } } = chart;
    const items = cfg.items || [];
    if (!items.length) return;

    ctx.save();
    ctx.font = '500 11px "DM Mono", monospace';
    ctx.textBaseline = 'middle';

    const placedY = [];
    items.forEach(item => {
      const meta = chart.getDatasetMeta(item.datasetIndex);
      if (!meta || meta.hidden || !meta.data || !meta.data.length) return;
      const data = chart.data.datasets[item.datasetIndex].data || [];
      let lastIdx = -1;
      for (let i = data.length - 1; i >= 0; i--) {
        if (data[i] !== null && data[i] !== undefined) {
          lastIdx = i;
          break;
        }
      }
      if (lastIdx < 0 || !meta.data[lastIdx]) return;
      const pt = meta.data[lastIdx];
      let y = pt.y;
      for (const prevY of placedY) {
        if (Math.abs(y - prevY) < 14) {
          y = prevY + 14;
        }
      }
      y = Math.max(top + 8, Math.min(bottom - 8, y));
      placedY.push(y);

      ctx.fillStyle = item.color || INK_DARK;
      ctx.fillText(item.text, pt.x + 8, y);
    });
    ctx.restore();
  }
};

Chart.register(verticalBreakPlugin, directEndLabelsPlugin);

function emphasizeLastPoint(dataArr, baseRadius = 2) {
  let lastIdx = -1;
  for (let i = dataArr.length - 1; i >= 0; i--) {
    if (dataArr[i] !== null && dataArr[i] !== undefined) {
      lastIdx = i;
      break;
    }
  }
  return dataArr.map((_, idx) => (idx === lastIdx ? 4.5 : baseRadius));
}

function baseChartOptions({
  unit,
  yMax = null,
  breaks = [],
  valueDecimals = 0,
  showLegend = false,
  endLabels = [],
  rightPad = 95
}) {
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 500;
  return {
    responsive: true,
    maintainAspectRatio: false,
    layout: {
      padding: { right: endLabels.length ? rightPad : 12, top: 8 }
    },
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: {
        display: showLegend,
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
        yAlign: 'bottom',
        caretPadding: 10,
        titleFont: { family: '"Literata", Georgia, serif', size: 12 },
        bodyFont: { family: '"DM Mono", monospace', size: 12 },
        filter: item => !String(item.dataset.label || '').startsWith('__bridge'),
        callbacks: {
          label(ctx) {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return null;
            return `${fmtNum(ctx.parsed.y, valueDecimals)} ${unit}`;
          }
        }
      },
      verticalBreakLines: { breaks },
      directEndLabels: { enabled: endLabels.length > 0, items: endLabels }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: {
          color: INK_MUTED,
          maxRotation: 0,
          minRotation: 0,
          autoSkip: true,
          maxTicksLimit: isMobile ? 4 : 7,
          font: { family: '"DM Mono", monospace', size: 11 }
        }
      },
      y: {
        beginAtZero: true,
        max: yMax || undefined,
        grid: { color: RULE_LINE },
        title: {
          display: true,
          text: unit,
          color: INK_MUTED,
          font: { family: '"Literata", Georgia, serif', size: 11 }
        },
        ticks: {
          color: INK_MUTED,
          maxTicksLimit: 5,
          font: { family: '"DM Mono", monospace', size: 11 },
          callback: v => fmtNum(v, valueDecimals)
        }
      }
    }
  };
}

function renderOfficialQuarterlyChart(canvasId, official, countryCode) {
  const canvas = document.getElementById(canvasId);
  if (!canvas || !official) return;
  destroyChart(canvasId);

  const segments = official.segments || [];
  const labelSet = new Set();
  const allVals = [];
  segments.forEach(seg => (seg.points || []).forEach(p => {
    labelSet.add(p.period);
    allVals.push(p.value);
  }));
  const labels = Array.from(labelSet).sort();

  const mainColor = COUNTRY_COLORS[countryCode] || ACCENT_TERRACOTTA;
  const datasets = [];
  let lastSeriesDatasetIndex = 0;
  let lastPointInfo = null;

  segments.forEach((seg, idx) => {
    const byPeriod = new Map((seg.points || []).map(p => [p.period, p.value]));
    const dataArr = labels.map(p => (byPeriod.has(p) ? byPeriod.get(p) : null));
    const isPreBreak = segments.length > 1 && idx === 0;
    const segColor = isPreBreak ? COUNTRY_COLORS.SE_PRE : mainColor;

    lastSeriesDatasetIndex = datasets.length;
    datasets.push({
      label: seg.label,
      data: dataArr,
      borderColor: segColor,
      backgroundColor: segColor,
      borderWidth: 2,
      borderDash: [], // Pre-break series is SOLID muted, never dashed
      pointRadius: emphasizeLastPoint(dataArr, 2),
      pointHoverRadius: 5,
      spanGaps: false,
      tension: 0.15
    });

    const pts = seg.points || [];
    if (pts.length) {
      const lp = pts[pts.length - 1];
      lastPointInfo = { period: lp.period, value: lp.value };
    }

    // Dotted connector across a method break (SE KV -> LOR)
    if (idx < segments.length - 1) {
      const nextPts = segments[idx + 1].points || [];
      if (pts.length && nextPts.length) {
        const lastBefore = pts[pts.length - 1];
        const firstAfter = nextPts[0];
        datasets.push({
          label: '__bridge_' + idx,
          data: labels.map(p => {
            if (p === lastBefore.period) return lastBefore.value;
            if (p === firstAfter.period) return firstAfter.value;
            return null;
          }),
          borderColor: mainColor,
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

  const endLabels = lastPointInfo
    ? [{
        datasetIndex: lastSeriesDatasetIndex,
        text: `${fmtNum(lastPointInfo.value)} · ${lastPointInfo.period}`,
        color: mainColor
      }]
    : [];

  charts[canvasId] = new Chart(canvas.getContext('2d'), {
    type: 'line',
    data: { labels, datasets },
    options: baseChartOptions({
      unit: official.unit,
      yMax: niceYMax(maxFromValues(allVals)),
      breaks: official.breaks || [],
      showLegend: false,
      endLabels,
      rightPad: 118
    })
  });
}
