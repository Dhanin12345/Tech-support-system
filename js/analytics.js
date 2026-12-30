/* ==========================================================================
   SupportPro – Ticket & Performance Analytics Module
   calculateAnalytics(), Interactive Chart.js Suite + Canvas Fallback
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  const chartInstances = {};

  function calculateAnalytics(fromDate = '', toDate = '') {
    const data = SP.getData();
    const tickets = data.tickets.filter((t) => {
      const d = String(t.createdAt || '').slice(0, 10);
      if (fromDate && d < fromDate) return false;
      if (toDate && d > toDate) return false;
      return true;
    });

    const categories = ['Hardware Issue', 'Software Issue', 'Network Problem', 'Mobile Support', 'Security Issue', 'Email Support'];
    const priorities = ['Critical', 'High', 'Medium', 'Low', 'Informational'];

    // Last 7 days trend
    const dayLabels = [];
    const createdSeries = [];
    const resolvedSeries = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      const dayKey = d.toISOString().slice(0, 10);
      dayLabels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
      createdSeries.push(tickets.filter((t) => String(t.createdAt).slice(0, 10) === dayKey).length);
      resolvedSeries.push(tickets.filter((t) => t.resolvedAt && String(t.resolvedAt).slice(0, 10) === dayKey).length);
    }

    const categoryCounts = categories.map((c) => tickets.filter((t) => t.category === c).length);
    const priorityCounts = priorities.map((p) => tickets.filter((t) => t.priority === p).length);

    // Average resolution time in hours per category
    const avgResolutionByCategory = categories.map((c) => {
      const resolved = tickets.filter((t) => t.category === c && t.resolvedAt);
      if (!resolved.length) return 0;
      const totalHrs = resolved.reduce((sum, t) => {
        const diff = (new Date(t.resolvedAt) - new Date(t.createdAt)) / 3600000;
        return sum + Math.max(0.5, diff);
      }, 0);
      return Number((totalHrs / resolved.length).toFixed(1));
    });

    const resolvedAll = tickets.filter((t) => t.resolvedAt);
    const overallAvgHrs = resolvedAll.length
      ? (resolvedAll.reduce((s, t) => s + Math.max(0.5, (new Date(t.resolvedAt) - new Date(t.createdAt)) / 3600000), 0) / resolvedAll.length).toFixed(1)
      : '0.0';

    const agentNames = data.agents.map((a) => a.name);
    const agentResolved = data.agents.map((a) => tickets.filter((t) => t.agentId === a.id && ['Resolved', 'Closed'].includes(t.status)).length);
    const agentOpen = data.agents.map((a) => tickets.filter((t) => t.agentId === a.id && !['Resolved', 'Closed'].includes(t.status)).length);

    const starBuckets = [1, 2, 3, 4, 5].map((star) => data.feedback.filter((f) => Number(f.rating) === star).length);
    const avgCsat = data.feedback.length
      ? (data.feedback.reduce((s, f) => s + Number(f.rating), 0) / data.feedback.length).toFixed(2)
      : '0.00';

    return {
      totalTickets: tickets.length,
      resolvedCount: tickets.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length,
      overallAvgHrs,
      avgCsat,
      dayLabels,
      createdSeries,
      resolvedSeries,
      categories,
      categoryCounts,
      priorities,
      priorityCounts,
      avgResolutionByCategory,
      agentNames,
      agentResolved,
      agentOpen,
      starBuckets
    };
  }

  function renderChart(canvasId, config, fallbackLabels, fallbackData, fallbackColor = '#DC2626') {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (typeof global.Chart === 'undefined') {
      const ctx = canvas.getContext('2d');
      const rect = canvas.parentElement.getBoundingClientRect();
      canvas.width = Math.max(280, rect.width || 400);
      canvas.height = 250;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const max = Math.max(1, ...fallbackData);
      const step = (canvas.width - 60) / Math.max(1, fallbackLabels.length);
      ctx.font = '11px Inter, sans-serif';
      ctx.textAlign = 'center';
      fallbackLabels.forEach((lbl, i) => {
        const h = (fallbackData[i] / max) * 165;
        const x = 30 + i * step + step * 0.2;
        const w = Math.max(14, step * 0.6);
        const y = 205 - h;
        ctx.fillStyle = Array.isArray(fallbackColor) ? fallbackColor[i % fallbackColor.length] : fallbackColor;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#64748B';
        ctx.fillText(String(fallbackData[i]), x + w / 2, y - 5);
        ctx.fillText(String(lbl).slice(0, 9), x + w / 2, 226);
      });
      return;
    }

    if (chartInstances[canvasId]) {
      chartInstances[canvasId].destroy();
    }
    chartInstances[canvasId] = new global.Chart(canvas, config);
  }

  function renderAnalyticsView() {
    const fromDate = document.getElementById('analytics-date-from')?.value || '';
    const toDate = document.getElementById('analytics-date-to')?.value || '';
    const metrics = calculateAnalytics(fromDate, toDate);
    const style = getComputedStyle(document.documentElement);
    const textColor = style.getPropertyValue('--text-main').trim() || '#1E293B';
    const mutedColor = style.getPropertyValue('--text-muted').trim() || '#64748B';
    const gridColor = style.getPropertyValue('--border-color').trim() || '#E2E8F0';

    const kpiBox = document.getElementById('analytics-summary-kpis');
    if (kpiBox) {
      kpiBox.replaceChildren();
      [
        { label: 'Total Volume', value: metrics.totalTickets, icon: 'fa-layer-group' },
        { label: 'Resolution Rate', value: `${metrics.totalTickets ? Math.round((metrics.resolvedCount / metrics.totalTickets) * 100) : 0}%`, icon: 'fa-check-double' },
        { label: 'Avg Resolution Time', value: `${metrics.overallAvgHrs} hrs`, icon: 'fa-hourglass-half' },
        { label: 'Average CSAT Rating', value: `${metrics.avgCsat} / 5`, icon: 'fa-star' }
      ].forEach((k) => {
        kpiBox.appendChild(SP.el('div', { className: 'kpi-card' }, [
          SP.el('div', {}, [
            SP.el('div', { className: 'kpi-label', text: k.label }),
            SP.el('div', { className: 'kpi-value', text: String(k.value) })
          ]),
          SP.el('div', { className: 'kpi-icon' }, [
            SP.el('i', { className: `fa-solid ${k.icon}`, 'aria-hidden': 'true' })
          ])
        ]));
      });
    }

    const commonScales = {
      x: { ticks: { color: mutedColor }, grid: { display: false } },
      y: { beginAtZero: true, ticks: { precision: 0, color: mutedColor }, grid: { color: gridColor } }
    };

    renderChart('chart-timeline', {
      type: 'line',
      data: {
        labels: metrics.dayLabels,
        datasets: [
          { label: 'Created', data: metrics.createdSeries, borderColor: '#DC2626', backgroundColor: 'rgba(220,38,38,0.14)', fill: true, tension: 0.35 },
          { label: 'Resolved', data: metrics.resolvedSeries, borderColor: '#16A34A', backgroundColor: 'rgba(22,163,74,0.12)', fill: true, tension: 0.35 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: textColor } } }, scales: commonScales }
    }, metrics.dayLabels, metrics.createdSeries, '#DC2626');

    const catColors = ['#DC2626', '#2563EB', '#7C3AED', '#D97706', '#16A34A', '#0891B2'];
    renderChart('chart-categories', {
      type: 'doughnut',
      data: {
        labels: metrics.categories,
        datasets: [{ data: metrics.categoryCounts, backgroundColor: catColors, borderWidth: 0 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: textColor } } } }
    }, metrics.categories, metrics.categoryCounts, catColors);

    const priColors = ['#DC2626', '#EA580C', '#D97706', '#2563EB', '#64748B'];
    renderChart('chart-priorities', {
      type: 'bar',
      data: {
        labels: metrics.priorities,
        datasets: [{ label: 'Tickets', data: metrics.priorityCounts, backgroundColor: priColors, borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: commonScales }
    }, metrics.priorities, metrics.priorityCounts, priColors);

    renderChart('chart-resolution-time', {
      type: 'bar',
      data: {
        labels: metrics.categories,
        datasets: [{ label: 'Avg Hours', data: metrics.avgResolutionByCategory, backgroundColor: '#2563EB', borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: commonScales }
    }, metrics.categories, metrics.avgResolutionByCategory, '#2563EB');

    renderChart('chart-agent-comparison', {
      type: 'bar',
      data: {
        labels: metrics.agentNames,
        datasets: [
          { label: 'Resolved', data: metrics.agentResolved, backgroundColor: '#16A34A', borderRadius: 6 },
          { label: 'Open', data: metrics.agentOpen, backgroundColor: '#D97706', borderRadius: 6 }
        ]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { labels: { color: textColor } } }, scales: commonScales }
    }, metrics.agentNames, metrics.agentResolved, '#16A34A');

    renderChart('chart-csat', {
      type: 'bar',
      data: {
        labels: ['1 ★', '2 ★', '3 ★', '4 ★', '5 ★'],
        datasets: [{ label: 'Responses', data: metrics.starBuckets, backgroundColor: ['#DC2626', '#EA580C', '#D97706', '#2563EB', '#16A34A'], borderRadius: 6 }]
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } }, scales: commonScales }
    }, ['1★', '2★', '3★', '4★', '5★'], metrics.starBuckets, '#F59E0B');
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('analytics-refresh-btn')?.addEventListener('click', () => {
      renderAnalyticsView();
      SP.showToast('Analytics recalculated.', 'info');
    });
    document.getElementById('analytics-apply-range-btn')?.addEventListener('click', () => {
      renderAnalyticsView();
      SP.showToast('Analytics date filter applied.', 'info');
    });
    document.getElementById('analytics-reset-range-btn')?.addEventListener('click', () => {
      const f = document.getElementById('analytics-date-from');
      const t = document.getElementById('analytics-date-to');
      if (f) f.value = '';
      if (t) t.value = '';
      renderAnalyticsView();
    });
  });

  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'analytics') renderAnalyticsView();
  });
  document.addEventListener('supportpro:themechange', () => {
    if (document.getElementById('view-analytics')?.classList.contains('active')) renderAnalyticsView();
  });

  global.calculateAnalytics = calculateAnalytics;
  global.SupportProAnalytics = { renderAnalyticsView, calculateAnalytics };
})(window);
