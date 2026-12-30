/* ==========================================================================
   SupportPro – Reports & Exports Module
   Ticket, Agent, Customer, Resolution Reports + Date Filter + CSV & PDF Print
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  let lastGenerated = { title: 'Ticket Summary Report', headers: [], rows: [] };

  function inDateRange(isoDate, fromStr, toStr) {
    if (!isoDate) return true;
    const d = String(isoDate).slice(0, 10);
    if (fromStr && d < fromStr) return false;
    if (toStr && d > toStr) return false;
    return true;
  }

  function generateReport(type = 'tickets', fromDate = '', toDate = '') {
    const data = SP.getData();
    let title = 'Ticket Summary Report';
    let headers = [];
    let rows = [];

    if (type === 'tickets') {
      title = 'Ticket Summary Report';
      headers = ['Ticket ID', 'Subject', 'Category', 'Priority', 'Status', 'Customer', 'Agent', 'Created Date'];
      rows = data.tickets
        .filter((t) => inDateRange(t.createdAt, fromDate, toDate))
        .map((t) => {
          const cust = data.customers.find((c) => c.id === t.customerId);
          const ag = data.agents.find((a) => a.id === t.agentId);
          return [t.id, t.title, t.category, t.priority, t.status, cust ? cust.name : 'N/A', ag ? ag.name : 'Unassigned', SP.formatDate(t.createdAt, false)];
        });
    } else if (type === 'agents') {
      title = 'Agent Performance Report';
      headers = ['Agent ID', 'Name', 'Specialization', 'Availability', 'Assigned Tickets', 'Resolved Tickets', 'Resolution Rate'];
      rows = data.agents.map((a) => {
        const assigned = data.tickets.filter((t) => t.agentId === a.id && inDateRange(t.createdAt, fromDate, toDate));
        const resolved = assigned.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length;
        const rate = assigned.length ? `${Math.round((resolved / assigned.length) * 100)}%` : '100%';
        return [a.id, a.name, a.specialization, a.availability, assigned.length, resolved, rate];
      });
    } else if (type === 'customers') {
      title = 'Customer Support Report';
      headers = ['Customer ID', 'Name', 'Company', 'Email', 'Phone', 'Plan', 'Total Tickets'];
      rows = data.customers.map((c) => {
        const count = data.tickets.filter((t) => t.customerId === c.id && inDateRange(t.createdAt, fromDate, toDate)).length;
        return [c.id, c.name, c.company, c.email, c.phone, c.plan || 'Standard', count];
      });
    } else if (type === 'resolution') {
      title = 'SLA & Resolution Report';
      headers = ['Ticket ID', 'Subject', 'Priority', 'Status', 'SLA Status', 'Escalated', 'Resolution Hours'];
      rows = data.tickets
        .filter((t) => inDateRange(t.createdAt, fromDate, toDate))
        .map((t) => {
          const sla = SP.computeSLAStatus(t);
          const hrs = t.resolvedAt
            ? ((new Date(t.resolvedAt) - new Date(t.createdAt)) / 3600000).toFixed(1)
            : 'Open';
          return [t.id, t.title, t.priority, t.status, sla.label, t.escalated ? 'Yes' : 'No', hrs];
        });
    }

    lastGenerated = { title, headers, rows };
    renderReportPreview(fromDate, toDate);
    return lastGenerated;
  }

  function renderReportPreview(fromDate = '', toDate = '') {
    const titleEl = document.getElementById('report-preview-title');
    const metaEl = document.getElementById('report-preview-meta');
    const thead = document.getElementById('report-thead');
    const tbody = document.getElementById('report-tbody');
    if (!thead || !tbody) return;

    if (titleEl) titleEl.textContent = lastGenerated.title;
    if (metaEl) {
      const rangeText = (fromDate || toDate) ? `Filter: ${fromDate || 'Start'} to ${toDate || 'Present'}` : 'All dates';
      metaEl.textContent = `${rangeText} • ${lastGenerated.rows.length} rows • Generated ${new Date().toLocaleString()}`;
    }

    thead.replaceChildren(
      SP.el('tr', {}, lastGenerated.headers.map((h) => SP.el('th', { text: h })))
    );

    tbody.replaceChildren();
    if (!lastGenerated.rows.length) {
      tbody.appendChild(SP.el('tr', {}, [
        SP.el('td', { colspan: String(Math.max(1, lastGenerated.headers.length)), className: 'form-hint', text: 'No records found for selected date range.' })
      ]));
      return;
    }

    lastGenerated.rows.forEach((row) => {
      tbody.appendChild(SP.el('tr', {}, row.map((cell, idx) =>
        SP.el('td', { dataset: { label: lastGenerated.headers[idx] || '' }, text: String(cell) })
      )));
    });
  }

  function exportCSV(forceType = null) {
    if (forceType) {
      const from = document.getElementById('report-date-from')?.value || '';
      const to = document.getElementById('report-date-to')?.value || '';
      generateReport(forceType, from, to);
    } else if (!lastGenerated.headers.length) {
      generateReport('tickets');
    }

    const csvEscape = (val) => {
      const str = String(val ?? '');
      return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;
    };

    const lines = [
      lastGenerated.headers.map(csvEscape).join(','),
      ...lastGenerated.rows.map((r) => r.map(csvEscape).join(','))
    ];

    const blob = new Blob([lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `supportpro-${lastGenerated.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    SP.showToast('CSV report exported!', 'success');
  }

  function initReportsModule() {
    const runGen = () => {
      const type = document.getElementById('report-type')?.value || 'tickets';
      const from = document.getElementById('report-date-from')?.value || '';
      const to = document.getElementById('report-date-to')?.value || '';
      generateReport(type, from, to);
    };

    document.getElementById('report-generate-btn')?.addEventListener('click', () => {
      runGen();
      SP.showToast('Report generated.', 'info');
    });
    document.getElementById('report-type')?.addEventListener('change', runGen);
    document.getElementById('report-csv-btn')?.addEventListener('click', () => exportCSV());
    document.getElementById('report-print-btn')?.addEventListener('click', () => {
      if (!lastGenerated.headers.length) runGen();
      global.print();
    });
  }

  document.addEventListener('DOMContentLoaded', initReportsModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'reports') {
      const type = document.getElementById('report-type')?.value || 'tickets';
      const from = document.getElementById('report-date-from')?.value || '';
      const to = document.getElementById('report-date-to')?.value || '';
      generateReport(type, from, to);
    }
  });

  global.generateReport = generateReport;
  global.exportCSV = exportCSV;
  global.SupportProReports = { generateReport, exportCSV };
})(window);
