/* ==========================================================================
   SupportPro – Ticket Management Module
   Complete CRUD, Assignment, Filtering, Search, Sorting, SLA & Escalation
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  const PRIORITY_RANK = { Critical: 5, High: 4, Medium: 3, Low: 2, Informational: 1 };
  const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

  let sortState = { col: null, dir: 'ascending' };
  let currentPage = 1;
  const PAGE_SIZE = 6;
  let pendingAttachments = [];
  let activeDetailTicketId = null;

  function nextTicketId(tickets) {
    const nums = tickets
      .map((t) => parseInt(String(t.id).replace(/\D/g, ''), 10))
      .filter((n) => !Number.isNaN(n));
    const max = nums.length ? Math.max(...nums) : 1000;
    return `TKT-${max + 1}`;
  }

  function createTicket(payload) {
    const data = SP.getData();
    const priority = payload.priority || 'Medium';
    const slaHrs = SP.SLA_HOURS[priority] || 24;
    const dueIso = payload.slaDueAt
      ? new Date(payload.slaDueAt).toISOString()
      : new Date(Date.now() + slaHrs * 3600 * 1000).toISOString();

    const isCritical = priority === 'Critical';
    const ticket = {
      id: nextTicketId(data.tickets),
      title: String(payload.title || '').trim(),
      category: payload.category || 'Software Issue',
      priority,
      status: payload.status || 'New',
      customerId: payload.customerId || data.customers[0]?.id || '',
      agentId: payload.agentId || '',
      description: String(payload.description || '').trim(),
      createdAt: new Date().toISOString(),
      slaDueAt: dueIso,
      resolvedAt: ['Resolved', 'Closed'].includes(payload.status) ? new Date().toISOString() : null,
      escalated: isCritical,
      attachments: Array.isArray(payload.attachments) ? payload.attachments : [],
      history: [
        { at: new Date().toISOString(), action: `Ticket created (${priority} priority)` }
      ]
    };

    if (ticket.agentId) {
      const ag = data.agents.find((a) => a.id === ticket.agentId);
      if (ag) ticket.history.push({ at: new Date().toISOString(), action: `Assigned to ${ag.name}` });
    }

    data.tickets.unshift(ticket);
    SP.saveData();
    SP.addActivity(`Created ${ticket.id}: ${ticket.title}`);

    const customer = data.customers.find((c) => c.id === ticket.customerId);
    if (isCritical) {
      SP.addNotification(
        'Critical Ticket Created',
        `${ticket.id} (${ticket.title}) flagged for immediate SLA (${slaHrs}h).`,
        { emailTo: 'admin@supportpro.io', browser: true }
      );
    } else if (customer) {
      SP.addNotification(
        `Ticket ${ticket.id} Logged`,
        `Confirmation sent for "${ticket.title}".`,
        { emailTo: customer.email }
      );
    }

    SP.refreshAllViews();
    return ticket;
  }

  function updateTicket(ticketId, updates) {
    const data = SP.getData();
    const ticket = data.tickets.find((t) => t.id === ticketId);
    if (!ticket) return null;

    const changes = [];
    if (updates.title !== undefined && updates.title !== ticket.title) {
      ticket.title = String(updates.title).trim();
      changes.push('Updated subject');
    }
    if (updates.category && updates.category !== ticket.category) {
      ticket.category = updates.category;
      changes.push(`Category changed to ${updates.category}`);
    }
    if (updates.priority && updates.priority !== ticket.priority) {
      ticket.priority = updates.priority;
      if (updates.priority === 'Critical') ticket.escalated = true;
      changes.push(`Priority changed to ${updates.priority}`);
    }
    if (updates.status && updates.status !== ticket.status) {
      ticket.status = updates.status;
      if (updates.status === 'Resolved' || updates.status === 'Closed') {
        ticket.resolvedAt = ticket.resolvedAt || new Date().toISOString();
      } else {
        ticket.resolvedAt = null;
      }
      changes.push(`Status changed to ${updates.status}`);
    }
    if (updates.customerId !== undefined) ticket.customerId = updates.customerId;
    if (updates.agentId !== undefined && updates.agentId !== ticket.agentId) {
      ticket.agentId = updates.agentId;
      const ag = data.agents.find((a) => a.id === updates.agentId);
      changes.push(ag ? `Assigned to ${ag.name}` : 'Unassigned agent');
    }
    if (updates.slaDueAt) {
      ticket.slaDueAt = new Date(updates.slaDueAt).toISOString();
    }
    if (updates.description !== undefined) {
      ticket.description = String(updates.description).trim();
    }
    if (Array.isArray(updates.attachments)) {
      ticket.attachments = updates.attachments;
    }
    if (updates.escalated !== undefined) {
      ticket.escalated = Boolean(updates.escalated);
      if (updates.escalated) changes.push('Manually escalated to Tier-2');
    }

    if (changes.length) {
      ticket.history = ticket.history || [];
      ticket.history.push({ at: new Date().toISOString(), action: changes.join(' • ') });
      SP.addActivity(`Updated ${ticket.id}: ${changes.join(', ')}`);
    }

    SP.saveData();
    SP.refreshAllViews();
    return ticket;
  }

  function deleteTicket(ticketId) {
    const data = SP.getData();
    const idx = data.tickets.findIndex((t) => t.id === ticketId);
    if (idx === -1) return false;
    const removed = data.tickets.splice(idx, 1)[0];
    SP.saveData();
    SP.addActivity(`Deleted ticket ${removed.id}`);
    SP.refreshAllViews();
    return true;
  }

  function assignTicket(ticketId, agentId) {
    return updateTicket(ticketId, { agentId });
  }

  function searchTickets(tickets, query) {
    const q = String(query || '').trim().toLowerCase();
    if (!q) return tickets;
    const data = SP.getData();
    return tickets.filter((t) => {
      const cust = data.customers.find((c) => c.id === t.customerId);
      const agent = data.agents.find((a) => a.id === t.agentId);
      return (
        t.id.toLowerCase().includes(q) ||
        t.title.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (cust && cust.name.toLowerCase().includes(q)) ||
        (agent && agent.name.toLowerCase().includes(q))
      );
    });
  }

  function filterTickets(criteria = {}) {
    const data = SP.getData();
    const session = SP.getSession();
    let list = [...data.tickets];

    // Customers see only their tickets
    if (session?.role === 'customer' && session.customerId) {
      list = list.filter((t) => t.customerId === session.customerId);
    }

    if (criteria.category && criteria.category !== 'all') {
      list = list.filter((t) => t.category === criteria.category);
    }
    if (criteria.priority && criteria.priority !== 'all') {
      list = list.filter((t) => t.priority === criteria.priority);
    }
    if (criteria.status && criteria.status !== 'all') {
      list = list.filter((t) => t.status === criteria.status);
    }
    if (criteria.query) {
      list = searchTickets(list, criteria.query);
    }

    const sortBy = criteria.sortBy || 'newest';
    list.sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'sla') return new Date(a.slaDueAt || 0) - new Date(b.slaDueAt || 0);
      if (sortBy === 'priority') return (PRIORITY_RANK[b.priority] || 0) - (PRIORITY_RANK[a.priority] || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    if (sortState.col) {
      const factor = sortState.dir === 'ascending' ? 1 : -1;
      list.sort((a, b) => {
        if (sortState.col === 'createdAt') {
          return factor * (new Date(a.createdAt) - new Date(b.createdAt));
        }
        return factor * collator.compare(String(a[sortState.col] || ''), String(b[sortState.col] || ''));
      });
    }

    return list;
  }

  function populateTicketFormDropdowns() {
    const data = SP.getData();
    const session = SP.getSession();
    const custSelect = document.getElementById('t-customer');
    const agentSelect = document.getElementById('t-agent');

    if (custSelect) {
      custSelect.replaceChildren();
      const custList = session?.role === 'customer' && session.customerId
        ? data.customers.filter((c) => c.id === session.customerId)
        : data.customers;
      custList.forEach((c) => {
        custSelect.appendChild(SP.el('option', { value: c.id, text: `${c.name} (${c.company})` }));
      });
    }

    if (agentSelect) {
      agentSelect.replaceChildren();
      agentSelect.appendChild(SP.el('option', { value: '', text: '— Unassigned —' }));
      data.agents.forEach((a) => {
        agentSelect.appendChild(SP.el('option', { value: a.id, text: `${a.name} (${a.specialization})` }));
      });
    }
  }

  function openTicketModal(ticketId = null) {
    const modal = document.getElementById('ticket-modal');
    const form = document.getElementById('ticket-form');
    if (!modal || !form) return;

    populateTicketFormDropdowns();
    form.reset();
    pendingAttachments = [];
    const attList = document.getElementById('t-attachment-list');
    if (attList) attList.replaceChildren();
    const aiBox = document.getElementById('t-ai-suggestion');
    if (aiBox) { aiBox.hidden = true; aiBox.replaceChildren(); }

    const titleEl = document.getElementById('ticket-modal-title');
    const idField = document.getElementById('t-id');

    if (ticketId) {
      const ticket = SP.getData().tickets.find((t) => t.id === ticketId);
      if (!ticket) return;
      titleEl.textContent = `Edit Ticket ${ticket.id}`;
      idField.value = ticket.id;
      document.getElementById('t-title').value = ticket.title;
      document.getElementById('t-category').value = ticket.category;
      document.getElementById('t-priority').value = ticket.priority;
      document.getElementById('t-status').value = ticket.status;
      document.getElementById('t-customer').value = ticket.customerId;
      document.getElementById('t-agent').value = ticket.agentId || '';
      document.getElementById('t-description').value = ticket.description;
      pendingAttachments = Array.isArray(ticket.attachments) ? [...ticket.attachments] : [];
      if (attList) {
        pendingAttachments.forEach((f) => {
          attList.appendChild(SP.el('span', { className: 'attachment-chip', text: `📎 ${f.name} (${f.size})` }));
        });
      }
      if (ticket.slaDueAt) {
        const dt = new Date(ticket.slaDueAt);
        const localIso = new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
        document.getElementById('t-due').value = localIso;
      }
    } else {
      titleEl.textContent = 'Create Support Ticket';
      idField.value = '';
      const defaultDue = new Date(Date.now() + 24 * 3600 * 1000);
      document.getElementById('t-due').value = new Date(defaultDue.getTime() - defaultDue.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
    }

    modal.showModal();
  }

  function openDetailModal(ticketId) {
    activeDetailTicketId = ticketId;
    const data = SP.getData();
    const ticket = data.tickets.find((t) => t.id === ticketId);
    const modal = document.getElementById('ticket-detail-modal');
    const body = document.getElementById('ticket-detail-body');
    if (!ticket || !modal || !body) return;

    const cust = data.customers.find((c) => c.id === ticket.customerId);
    const agent = data.agents.find((a) => a.id === ticket.agentId);
    const sla = SP.computeSLAStatus(ticket);

    document.getElementById('td-title').textContent = `${ticket.id} — ${ticket.title}`;
    body.replaceChildren();

    body.appendChild(SP.el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.5rem;margin-bottom:1rem;' }, [
      SP.el('span', { className: `badge badge-${ticket.priority.toLowerCase()}`, text: ticket.priority }),
      SP.el('span', { className: `badge status-${ticket.status.toLowerCase().replace(/\s+/g, '-')}`, text: ticket.status }),
      SP.el('span', { className: `sla-badge ${sla.className}`, text: `SLA: ${sla.label}` }),
      ticket.escalated ? SP.el('span', { className: 'escalated-flag', text: '▲ ESCALATED' }) : null
    ]));

    body.appendChild(SP.el('p', { style: 'margin:0 0 1rem;', text: ticket.description }));

    if (Array.isArray(ticket.attachments) && ticket.attachments.length) {
      const attWrap = SP.el('div', { style: 'display:flex;flex-wrap:wrap;gap:0.4rem;margin-bottom:1rem;' });
      ticket.attachments.forEach((f) => {
        attWrap.appendChild(SP.el('span', { className: 'attachment-chip', text: `📎 ${f.name} (${f.size})` }));
      });
      body.appendChild(attWrap);
    }

    const metaGrid = SP.el('div', { className: 'form-grid', style: 'background:var(--bg-subtle);padding:0.9rem;border-radius:10px;margin-bottom:1rem;' }, [
      SP.el('div', {}, [SP.el('strong', { text: 'Category: ' }), SP.el('span', { text: ticket.category })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Customer: ' }), SP.el('span', { text: cust ? `${cust.name} (${cust.company})` : 'N/A' })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Assigned Agent: ' }), SP.el('span', { text: agent ? agent.name : 'Unassigned' })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Created: ' }), SP.el('span', { text: SP.formatDate(ticket.createdAt) })])
    ]);
    body.appendChild(metaGrid);

    const session = SP.getSession();
    if (session?.role !== 'customer') {
      const quickBar = SP.el('div', { className: 'section-actions', style: 'margin-bottom:1rem;' }, [
        SP.el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: 'Mark Resolved',
          onClick: () => {
            updateTicket(ticket.id, { status: 'Resolved' });
            modal.close();
            SP.showToast(`${ticket.id} marked Resolved.`, 'success');
          }
        }),
        !ticket.escalated ? SP.el('button', {
          type: 'button',
          className: 'btn btn-soft-danger btn-sm',
          text: 'Escalate Critical',
          onClick: () => {
            updateTicket(ticket.id, { priority: 'Critical', escalated: true });
            SP.addNotification('Ticket Escalated', `${ticket.id} escalated to Critical priority.`, { emailTo: 'admin@supportpro.io', browser: true });
            modal.close();
            SP.showToast(`${ticket.id} escalated!`, 'warning');
          }
        }) : null
      ]);
      body.appendChild(quickBar);
    }

    body.appendChild(SP.el('h3', { className: 'card-title', style: 'margin-bottom:0.5rem;', text: 'Ticket History' }));
    const timeline = SP.el('div', { className: 'timeline' });
    (ticket.history || []).forEach((h) => {
      timeline.appendChild(SP.el('div', { className: 'timeline-entry' }, [
        SP.el('div', { text: h.action }),
        SP.el('div', { className: 'form-hint', text: SP.formatDate(h.at) })
      ]));
    });
    body.appendChild(timeline);

    modal.showModal();
  }

  function renderTicketsTable() {
    const tbody = document.getElementById('tickets-tbody');
    if (!tbody) return;

    const data = SP.getData();
    const session = SP.getSession();
    const canManage = session?.role !== 'customer';

    const criteria = {
      query: document.getElementById('ticket-search')?.value || '',
      category: document.getElementById('ticket-filter-category')?.value || 'all',
      priority: document.getElementById('ticket-filter-priority')?.value || 'all',
      status: document.getElementById('ticket-filter-status')?.value || 'all',
      sortBy: document.getElementById('ticket-sort-by')?.value || 'newest'
    };

    const allTickets = filterTickets(criteria);
    const totalPages = Math.max(1, Math.ceil(allTickets.length / PAGE_SIZE));
    if (currentPage > totalPages) currentPage = totalPages;
    const startIdx = (currentPage - 1) * PAGE_SIZE;
    const tickets = allTickets.slice(startIdx, startIdx + PAGE_SIZE);

    const pageInfo = document.getElementById('tickets-page-info');
    const prevBtn = document.getElementById('tickets-prev-page');
    const nextBtn = document.getElementById('tickets-next-page');
    if (pageInfo) {
      pageInfo.textContent = allTickets.length
        ? `Showing ${startIdx + 1}–${Math.min(startIdx + tickets.length, allTickets.length)} of ${allTickets.length} tickets (Page ${currentPage}/${totalPages})`
        : 'Showing 0 tickets';
    }
    if (prevBtn) prevBtn.disabled = currentPage <= 1;
    if (nextBtn) nextBtn.disabled = currentPage >= totalPages;

    tbody.replaceChildren();

    if (!tickets.length) {
      tbody.appendChild(SP.el('tr', {}, [
        SP.el('td', { colspan: '9' }, [
          SP.el('div', { className: 'empty-state' }, [
            SP.el('i', { className: 'fa-solid fa-ticket', 'aria-hidden': 'true' }),
            SP.el('p', { text: 'No tickets match your current filters.' })
          ])
        ])
      ]));
      return;
    }

    tickets.forEach((t) => {
      const cust = data.customers.find((c) => c.id === t.customerId);
      const agent = data.agents.find((a) => a.id === t.agentId);
      const sla = SP.computeSLAStatus(t);

      // Quick status dropdown for Admin/Agent
      const statusCellContent = canManage
        ? SP.el('select', {
            className: 'form-control',
            style: 'min-height:32px;padding:0.2rem 0.4rem;font-size:0.78rem;width:auto;',
            'aria-label': `Status for ${t.id}`,
            onChange: (e) => {
              updateTicket(t.id, { status: e.target.value });
              SP.showToast(`${t.id} status updated to ${e.target.value}`, 'success');
            }
          }, ['New', 'In Progress', 'Waiting', 'Resolved', 'Closed'].map((st) =>
            SP.el('option', { value: st, selected: t.status === st, text: st })
          ))
        : SP.el('span', { className: `badge status-${t.status.toLowerCase().replace(/\s+/g, '-')}`, text: t.status });

      // Quick agent assign dropdown for Admin/Agent
      const agentCellContent = canManage
        ? SP.el('select', {
            className: 'form-control',
            style: 'min-height:32px;padding:0.2rem 0.4rem;font-size:0.78rem;width:auto;max-width:155px;',
            'aria-label': `Assign agent for ${t.id}`,
            onChange: (e) => {
              assignTicket(t.id, e.target.value);
              SP.showToast(`Updated assignment for ${t.id}`, 'success');
            }
          }, [
            SP.el('option', { value: '', selected: !t.agentId, text: 'Unassigned' }),
            ...data.agents.map((a) => SP.el('option', { value: a.id, selected: t.agentId === a.id, text: a.name }))
          ])
        : SP.el('span', { text: agent ? agent.name : 'Unassigned' });

      const actionButtons = [
        SP.el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-icon',
          title: 'View details & history',
          'aria-label': `View details for ${t.id}`,
          onClick: () => openDetailModal(t.id)
        }, [SP.el('i', { className: 'fa-regular fa-eye', 'aria-hidden': 'true' })])
      ];

      if (canManage || t.customerId === session?.customerId) {
        actionButtons.push(SP.el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-icon',
          title: 'Edit ticket',
          'aria-label': `Edit ${t.id}`,
          onClick: () => openTicketModal(t.id)
        }, [SP.el('i', { className: 'fa-regular fa-pen-to-square', 'aria-hidden': 'true' })]));
      }

      if (canManage) {
        actionButtons.push(SP.el('button', {
          type: 'button',
          className: 'btn btn-soft-danger btn-icon',
          title: 'Delete ticket',
          'aria-label': `Delete ${t.id}`,
          onClick: async () => {
            const ok = await SP.confirmDialog('Delete Ticket', `Permanently delete ticket ${t.id}?`);
            if (ok) {
              deleteTicket(t.id);
              SP.showToast(`Deleted ${t.id}.`, 'info');
            }
          }
        }, [SP.el('i', { className: 'fa-regular fa-trash-can', 'aria-hidden': 'true' })]));
      }

      const row = SP.el('tr', {}, [
        SP.el('td', { dataset: { label: 'Ticket ID' } }, [
          SP.el('strong', { text: t.id }),
          t.escalated ? SP.el('div', { className: 'escalated-flag', text: '▲ Escalated' }) : null
        ]),
        SP.el('td', { dataset: { label: 'Subject' }, text: t.title }),
        SP.el('td', { dataset: { label: 'Category' }, text: t.category }),
        SP.el('td', { dataset: { label: 'Priority' } }, [
          SP.el('span', { className: `badge badge-${t.priority.toLowerCase()}`, text: t.priority })
        ]),
        SP.el('td', { dataset: { label: 'Status' } }, [statusCellContent]),
        SP.el('td', { dataset: { label: 'Customer' }, text: cust ? cust.name : 'N/A' }),
        SP.el('td', { dataset: { label: 'Assigned Agent' } }, [agentCellContent]),
        SP.el('td', { dataset: { label: 'Created / SLA' } }, [
          SP.el('div', { style: 'font-size:0.78rem;', text: SP.formatDate(t.createdAt) }),
          SP.el('span', { className: `sla-badge ${sla.className}`, text: sla.label })
        ]),
        SP.el('td', { dataset: { label: 'Actions' } }, [
          SP.el('div', { className: 'table-actions' }, actionButtons)
        ])
      ]);

      tbody.appendChild(row);
    });
  }

  function initTicketsModule() {
    // Open modal triggers
    document.querySelectorAll('[data-open-ticket-modal="true"], #quick-new-ticket-btn').forEach((btn) => {
      btn.addEventListener('click', () => openTicketModal(null));
    });

    // Attachments preview inside ticket modal
    document.getElementById('t-attachments')?.addEventListener('change', (e) => {
      const attList = document.getElementById('t-attachment-list');
      const files = [...(e.target.files || [])];
      pendingAttachments = files.map((f) => ({
        name: f.name,
        size: `${Math.max(1, Math.round(f.size / 1024))} KB`
      }));
      if (attList) {
        attList.replaceChildren();
        pendingAttachments.forEach((f) => {
          attList.appendChild(SP.el('span', { className: 'attachment-chip', text: `📎 ${f.name} (${f.size})` }));
        });
      }
    });

    // Ticket form submit
    document.getElementById('ticket-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const titleInput = document.getElementById('t-title');
      const descInput = document.getElementById('t-description');
      if (!titleInput.value.trim()) {
        SP.showToast('Ticket subject is required.', 'warning');
        titleInput.focus();
        return;
      }
      if (!descInput.value.trim()) {
        SP.showToast('Issue description is required.', 'warning');
        descInput.focus();
        return;
      }

      const id = document.getElementById('t-id').value;
      const payload = {
        title: titleInput.value,
        category: document.getElementById('t-category').value,
        priority: document.getElementById('t-priority').value,
        status: document.getElementById('t-status').value,
        customerId: document.getElementById('t-customer').value,
        agentId: document.getElementById('t-agent').value,
        slaDueAt: document.getElementById('t-due').value,
        description: descInput.value,
        attachments: pendingAttachments
      };

      if (id) {
        updateTicket(id, payload);
        SP.showToast(`Ticket ${id} updated.`, 'success');
      } else {
        const created = createTicket(payload);
        SP.showToast(`Ticket ${created.id} created.`, 'success');
      }
      document.getElementById('ticket-modal')?.close();
    });

    // Filters
    ['ticket-search', 'ticket-filter-category', 'ticket-filter-priority', 'ticket-filter-status', 'ticket-sort-by'].forEach((id) => {
      const node = document.getElementById(id);
      const resetAndRender = () => { currentPage = 1; renderTicketsTable(); };
      node?.addEventListener('input', resetAndRender);
      node?.addEventListener('change', resetAndRender);
    });

    document.getElementById('tickets-prev-page')?.addEventListener('click', () => {
      if (currentPage > 1) {
        currentPage--;
        renderTicketsTable();
      }
    });
    document.getElementById('tickets-next-page')?.addEventListener('click', () => {
      currentPage++;
      renderTicketsTable();
    });

    document.getElementById('ticket-reset-filters-btn')?.addEventListener('click', () => {
      document.getElementById('ticket-filter-form')?.reset();
      sortState = { col: null, dir: 'ascending' };
      document.querySelectorAll('#tickets-table th[aria-sort]').forEach((th) => th.removeAttribute('aria-sort'));
      renderTicketsTable();
    });

    // Sortable table column headers
    document.querySelectorAll('#tickets-table .sort-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const th = btn.closest('th');
        const col = btn.dataset.sortCol;
        const nextDir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        document.querySelectorAll('#tickets-table th[aria-sort]').forEach((h) => h.removeAttribute('aria-sort'));
        th.setAttribute('aria-sort', nextDir);
        sortState = { col, dir: nextDir };
        renderTicketsTable();
        const statusEl = document.getElementById('tickets-status-live');
        if (statusEl) statusEl.textContent = `Sorted by ${btn.textContent.trim()}, ${nextDir}`;
      });
    });

    document.getElementById('tickets-export-csv-btn')?.addEventListener('click', () => {
      if (typeof global.exportCSV === 'function') {
        global.exportCSV('tickets');
      }
    });
  }

  document.addEventListener('DOMContentLoaded', initTicketsModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'tickets') renderTicketsTable();
  });
  document.addEventListener('supportpro:datachanged', () => {
    if (document.getElementById('view-tickets')?.classList.contains('active')) renderTicketsTable();
  });

  // Expose required reusable functions
  global.createTicket = createTicket;
  global.updateTicket = updateTicket;
  global.deleteTicket = deleteTicket;
  global.assignTicket = assignTicket;
  global.filterTickets = filterTickets;
  global.searchTickets = searchTickets;
  global.SupportProTickets = {
    openTicketModal,
    openDetailModal,
    renderTicketsTable,
    getActiveDetailTicketId: () => activeDetailTicketId
  };
})(window);
