// Shared formatting, chart helpers, break-line plugin, and dataset loader
const ACCENT_CLAY = '#C4633E';
const INK_DARK = '#1A1918';
const INK_MUTED = '#6B655E';
const RULE_LINE = '#E4DDD2';
const GREEN_MUTED = '#2F6E49';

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

function fmtNum(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  return Number(v).toLocaleString('en-US', { maximumFractionDigits: 0 });
}

function fmtSignedPct(v) {
  if (v === null || v === undefined || Number.isNaN(Number(v))) return '—';
  const num = Number(v);
  const sign = num > 0 ? '+' : '';
  return `${sign}${num.toFixed(1)}%`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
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
      ctx.strokeStyle = ACCENT_CLAY;
      ctx.lineWidth = 1.5;
      ctx.moveTo(xPos, top);
      ctx.lineTo(xPos, bottom);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.fillStyle = ACCENT_CLAY;
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, sans-serif';
      const label = b.label || ('Method break: ' + b.period);
      const width = ctx.measureText(label).width;
      const drawX = (xPos + width + 10 > right) ? (xPos - width - 6) : (xPos + 6);
      ctx.fillText(label, drawX, top + 14);
    });
    ctx.restore();
  }
};

Chart.register(verticalBreakPlugin);

function baseChartOptions({ unit, yMax = null, breaks = [] }) {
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
          font: { size: 12 }
        }
      },
      tooltip: {
        backgroundColor: '#FFFDF9',
        titleColor: INK_DARK,
        bodyColor: INK_DARK,
        borderColor: RULE_LINE,
        borderWidth: 1,
        callbacks: {
          label(ctx) {
            if (ctx.parsed.y === null || ctx.parsed.y === undefined) return null;
            return `${ctx.dataset.label}: ${fmtNum(ctx.parsed.y)} ${unit}`;
          }
        }
      },
      verticalBreakLines: { breaks }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: INK_MUTED, maxRotation: 0, autoSkip: true, maxTicksLimit: 10 }
      },
      y: {
        beginAtZero: true,
        suggestedMax: yMax || undefined,
        max: yMax || undefined,
        grid: { color: RULE_LINE },
        ticks: {
          color: INK_MUTED,
          callback: v => fmtNum(v)
        }
      }
    }
  };
}
