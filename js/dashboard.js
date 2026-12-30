/* ==========================================================================
   SupportPro – Admin / Agent / Customer Dashboard Module
   KPIs, Status & Priority Charts, Recent Tickets, Activities, Agent Overview
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  let statusChart = null;
  let priorityChart = null;

  function getChartColors() {
    const style = getComputedStyle(document.documentElement);
    return {
      text: style.getPropertyValue('--text-main').trim() || '#1E293B',
      muted: style.getPropertyValue('--text-muted').trim() || '#64748B',
      grid: style.getPropertyValue('--border-color').trim() || '#E2E8F0'
    };
  }

  /**
   * Lightweight Canvas 2D bar/doughnut fallback when Chart.js CDN is offline.
   */
  function drawFallbackBarChart(canvas, labels, values, colors) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.parentElement.getBoundingClientRect();
    canvas.width = Math.max(280, rect.width || 400);
    canvas.height = 260;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const maxVal = Math.max(1, ...values);
    const padX = 36;
    const padBottom = 38;
    const padTop = 22;
    const chartH = canvas.height - padBottom - padTop;
    const barSlot = (canvas.width - padX * 2) / Math.max(1, labels.length);
    const barW = Math.min(44, barSlot * 0.58);
    const theme = getChartColors();

    ctx.font = '12px Inter, sans-serif';
    ctx.textAlign = 'center';

    labels.forEach((lbl, i) => {
      const val = values[i];
      const h = (val / maxVal) * chartH;
      const x = padX + i * barSlot + (barSlot - barW) / 2;
      const y = padTop + chartH - h;

      ctx.fillStyle = colors[i % colors.length];
      ctx.beginPath();
      ctx.roundRect ? ctx.roundRect(x, y, barW, h, 6) : ctx.fillRect(x, y, barW, h);
      ctx.fill();

      ctx.fillStyle = theme.text;
      ctx.fillText(String(val), x + barW / 2, Math.max(14, y - 6));
      ctx.fillStyle = theme.muted;
      ctx.fillText(lbl.slice(0, 11), x + barW / 2, canvas.height - 14);
    });
  }

  function renderDashboardCharts(tickets) {
    const statusLabels = ['New', 'In Progress', 'Waiting', 'Resolved', 'Closed'];
    const statusCounts = statusLabels.map((s) => tickets.filter((t) => t.status === s).length);
    const statusColors = ['#2563EB', '#7C3AED', '#D97706', '#16A34A', '#64748B'];

    const priorityLabels = ['Critical', 'High', 'Medium', 'Low', 'Informational'];
    const priorityCounts = priorityLabels.map((p) => tickets.filter((t) => t.priority === p).length);
    const priorityColors = ['#DC2626', '#EA580C', '#D97706', '#2563EB', '#64748B'];

    const statusCanvas = document.getElementById('dash-status-chart');
    const priorityCanvas = document.getElementById('dash-priority-chart');
    if (!statusCanvas || !priorityCanvas) return;

    if (typeof global.Chart === 'undefined') {
      drawFallbackBarChart(statusCanvas, statusLabels, statusCounts, statusColors);
      drawFallbackBarChart(priorityCanvas, priorityLabels, priorityCounts, priorityColors);
      return;
    }

    const theme = getChartColors();

    if (statusChart) statusChart.destroy();
    statusChart = new global.Chart(statusCanvas, {
      type: 'doughnut',
      data: {
        labels: statusLabels,
        datasets: [{ data: statusCounts, backgroundColor: statusColors, borderWidth: 0 }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { position: 'bottom', labels: { color: theme.text, boxWidth: 12 } }
        }
      }
    });

    if (priorityChart) priorityChart.destroy();
    priorityChart = new global.Chart(priorityCanvas, {
      type: 'bar',
      data: {
        labels: priorityLabels,
        datasets: [{
          label: 'Tickets',
          data: priorityCounts,
          backgroundColor: priorityColors,
          borderRadius: 8
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { ticks: { color: theme.muted }, grid: { display: false } },
          y: { beginAtZero: true, ticks: { precision: 0, color: theme.muted }, grid: { color: theme.grid } }
        }
      }
    });
  }

  function renderDashboard() {
    const data = SP.getData();
    const session = SP.getSession();
    const welcomeTitle = document.getElementById('dash-welcome-title');
    if (welcomeTitle && session) {
      welcomeTitle.textContent = `Welcome back, ${session.name}!`;
    }
    const isCustomer = session?.role === 'customer';
    const tickets = isCustomer
      ? data.tickets.filter((t) => t.customerId === session.customerId)
      : data.tickets;

    const total = tickets.length;
    const newCount = tickets.filter((t) => t.status === 'New').length;
    const inProgress = tickets.filter((t) => t.status === 'In Progress').length;
    const resolved = tickets.filter((t) => t.status === 'Resolved' || t.status === 'Closed').length;
    const critical = tickets.filter((t) => t.priority === 'Critical' && !['Resolved', 'Closed'].includes(t.status)).length;
    const totalCustomers = data.customers.length;
    const totalAgents = data.agents.length;

    const avgRespMins = data.agents.length
      ? Math.round(data.agents.reduce((s, a) => s + (a.avgResponseMins || 15), 0) / data.agents.length)
      : 15;

    const avgRating = data.feedback.length
      ? (data.feedback.reduce((s, f) => s + Number(f.rating || 0), 0) / data.feedback.length)
      : 4.5;
    const csatPct = Math.round((avgRating / 5) * 100);

    const kpiDefs = [
      { label: 'Total Tickets', value: total, trend: 'All tracked requests', icon: 'fa-ticket', tone: '' },
      { label: 'New Tickets', value: newCount, trend: 'Awaiting triage', icon: 'fa-inbox', tone: 'info' },
      { label: 'In Progress', value: inProgress, trend: 'Active investigation', icon: 'fa-spinner', tone: 'purple' },
      { label: 'Resolved Tickets', value: resolved, trend: 'Resolved & Closed', icon: 'fa-circle-check', tone: 'success' },
      { label: 'Critical Tickets', value: critical, trend: 'Open P1 escalations', icon: 'fa-triangle-exclamation', tone: '' },
      { label: 'Total Customers', value: totalCustomers, trend: 'Active organizations', icon: 'fa-users', tone: 'info' },
      { label: 'Total Agents', value: totalAgents, trend: `${data.agents.filter((a) => a.availability === 'Available').length} available now`, icon: 'fa-headset', tone: 'success' },
      { label: 'Avg Response Time', value: `${avgRespMins}m`, trend: 'First response SLA', icon: 'fa-bolt', tone: 'warning' },
      { label: 'Customer Satisfaction', value: `${csatPct}%`, trend: `${avgRating.toFixed(1)} / 5.0 avg rating`, icon: 'fa-star', tone: 'warning' }
    ];

    const kpiContainer = document.getElementById('dashboard-kpis');
    if (kpiContainer) {
      kpiContainer.replaceChildren();
      kpiDefs.forEach((k) => {
        kpiContainer.appendChild(SP.el('div', { className: 'kpi-card' }, [
          SP.el('div', {}, [
            SP.el('div', { className: 'kpi-label', text: k.label }),
            SP.el('div', { className: 'kpi-value', text: String(k.value) }),
            SP.el('div', { className: 'kpi-trend', text: k.trend })
          ]),
          SP.el('div', { className: `kpi-icon ${k.tone}` }, [
            SP.el('i', { className: `fa-solid ${k.icon}`, 'aria-hidden': 'true' })
          ])
        ]));
      });
    }

    renderDashboardCharts(tickets);

    // Recent Tickets table
    const recentBody = document.querySelector('#dash-recent-tickets tbody');
    if (recentBody) {
      recentBody.replaceChildren();
      const sorted = [...tickets].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 5);
      if (!sorted.length) {
        recentBody.appendChild(SP.el('tr', {}, [
          SP.el('td', { colspan: '5', className: 'form-hint', text: 'No tickets recorded yet.' })
        ]));
      } else {
        sorted.forEach((t) => {
          const sla = SP.computeSLAStatus(t);
          recentBody.appendChild(SP.el('tr', {}, [
            SP.el('td', { dataset: { label: 'ID' } }, [
              SP.el('button', {
                type: 'button',
                className: 'btn btn-secondary btn-sm',
                text: t.id,
                onClick: () => global.SupportProTickets?.openDetailModal(t.id)
              })
            ]),
            SP.el('td', { dataset: { label: 'Subject' }, text: t.title }),
            SP.el('td', { dataset: { label: 'Priority' } }, [
              SP.el('span', { className: `badge badge-${t.priority.toLowerCase()}`, text: t.priority })
            ]),
            SP.el('td', { dataset: { label: 'Status' } }, [
              SP.el('span', { className: `badge status-${t.status.toLowerCase().replace(/\s+/g, '-')}`, text: t.status })
            ]),
            SP.el('td', { dataset: { label: 'SLA' } }, [
              SP.el('span', { className: `sla-badge ${sla.className}`, text: sla.label })
            ])
          ]));
        });
      }
    }

    // Recent Activities
    const actList = document.getElementById('dash-activity-list');
    if (actList) {
      actList.replaceChildren();
      data.activities.slice(0, 6).forEach((act) => {
        actList.appendChild(SP.el('li', { className: 'activity-item' }, [
          SP.el('span', { className: 'activity-dot' }),
          SP.el('div', {}, [
            SP.el('p', { className: 'activity-text', text: act.text }),
            SP.el('span', { className: 'activity-time', text: SP.formatDate(act.time) })
          ])
        ]));
      });
    }

    // Agent Performance Overview
    const agentBody = document.querySelector('#dash-agent-overview tbody');
    if (agentBody) {
      agentBody.replaceChildren();
      data.agents.forEach((a) => {
        const assigned = data.tickets.filter((t) => t.agentId === a.id);
        const resolvedCount = assigned.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length;
        const rate = assigned.length ? Math.round((resolvedCount / assigned.length) * 100) : 100;
        const availClass = a.availability === 'Available' ? 'status-resolved' : a.availability === 'Busy' ? 'status-waiting' : 'status-closed';

        agentBody.appendChild(SP.el('tr', {}, [
          SP.el('td', { dataset: { label: 'Agent' }, text: a.name }),
          SP.el('td', { dataset: { label: 'Specialization' }, text: a.specialization }),
          SP.el('td', { dataset: { label: 'Status' } }, [
            SP.el('span', { className: `badge ${availClass}`, text: a.availability })
          ]),
          SP.el('td', { dataset: { label: 'Assigned' }, text: String(assigned.length) }),
          SP.el('td', { dataset: { label: 'Resolved' }, text: String(resolvedCount) }),
          SP.el('td', { dataset: { label: 'Resolution Rate' }, text: `${rate}%` })
        ]));
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.getElementById('dash-refresh-btn')?.addEventListener('click', () => {
      renderDashboard();
      SP.showToast('Dashboard refreshed.', 'info');
    });
  });

  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'dashboard') renderDashboard();
  });
  document.addEventListener('supportpro:themechange', () => {
    if (document.getElementById('view-dashboard')?.classList.contains('active')) {
      renderDashboard();
    }
  });
  document.addEventListener('supportpro:datachanged', () => {
    if (document.getElementById('view-dashboard')?.classList.contains('active')) {
      renderDashboard();
    }
  });

  global.SupportProDashboard = { renderDashboard };
})(window);
