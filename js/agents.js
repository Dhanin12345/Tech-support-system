/* ==========================================================================
   SupportPro – Agent Management Module
   Add/Edit/Delete Agents, Specializations, Availability & Resolution Rates
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;

  function addAgent(payload) {
    const data = SP.getData();
    const agent = {
      id: `AGT-${Date.now()}`,
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      specialization: payload.specialization || 'Software Issue',
      availability: payload.availability || 'Available',
      avgResponseMins: Number(payload.avgResponseMins) || 15
    };
    data.agents.unshift(agent);
    SP.saveData();
    SP.addActivity(`Added support agent: ${agent.name} (${agent.specialization})`);
    SP.refreshAllViews();
    return agent;
  }

  function openAgentModal(agentId = null) {
    const modal = document.getElementById('agent-modal');
    const form = document.getElementById('agent-form');
    if (!modal || !form) return;

    form.reset();
    const idEl = document.getElementById('a-id');
    const titleEl = document.getElementById('agent-modal-title');

    if (agentId) {
      const ag = SP.getData().agents.find((a) => a.id === agentId);
      if (!ag) return;
      titleEl.textContent = `Edit Agent — ${ag.name}`;
      idEl.value = ag.id;
      document.getElementById('a-name').value = ag.name;
      document.getElementById('a-email').value = ag.email;
      document.getElementById('a-spec').value = ag.specialization;
      document.getElementById('a-availability').value = ag.availability;
    } else {
      titleEl.textContent = 'Add Support Agent';
      idEl.value = '';
    }
    modal.showModal();
  }

  function renderAgentsGrid() {
    const grid = document.getElementById('agents-grid');
    if (!grid) return;

    const data = SP.getData();
    grid.replaceChildren();

    data.agents.forEach((ag) => {
      const assigned = data.tickets.filter((t) => t.agentId === ag.id);
      const resolved = assigned.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length;
      const rate = assigned.length ? Math.round((resolved / assigned.length) * 100) : 100;
      const availBadge = ag.availability === 'Available' ? 'status-resolved' : ag.availability === 'Busy' ? 'status-waiting' : 'status-closed';

      const initials = ag.name.split(/\s+/).map((p) => p[0]).join('').slice(0, 2).toUpperCase();

      grid.appendChild(SP.el('article', { className: 'card' }, [
        SP.el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:0.75rem;margin-bottom:0.85rem;' }, [
          SP.el('div', { style: 'display:flex;align-items:center;gap:0.75rem;' }, [
            SP.el('div', { className: 'avatar-circle', text: initials }),
            SP.el('div', {}, [
              SP.el('strong', { style: 'display:block;', text: ag.name }),
              SP.el('span', { className: 'form-hint', text: ag.email })
            ])
          ]),
          SP.el('span', { className: `badge ${availBadge}`, text: ag.availability })
        ]),
        SP.el('div', { style: 'display:flex;flex-direction:column;gap:0.4rem;font-size:0.86rem;margin-bottom:1rem;' }, [
          SP.el('div', {}, [SP.el('strong', { text: 'Specialization: ' }), SP.el('span', { text: ag.specialization })]),
          SP.el('div', {}, [SP.el('strong', { text: 'Assigned Tickets: ' }), SP.el('span', { text: String(assigned.length) })]),
          SP.el('div', {}, [SP.el('strong', { text: 'Resolved: ' }), SP.el('span', { text: `${resolved} (${rate}% rate)` })]),
          SP.el('div', {}, [SP.el('strong', { text: 'Avg First Response: ' }), SP.el('span', { text: `${ag.avgResponseMins || 15} mins` })]),
          SP.el('div', {}, [SP.el('strong', { text: 'Performance Rating: ' }), SP.el('span', { style: 'color:#F59E0B;font-weight:700;', text: `${(4 + rate / 100).toFixed(1)} ★` })])
        ]),
        SP.el('div', { className: 'table-actions' }, [
          SP.el('select', {
            className: 'form-control',
            style: 'min-height:34px;padding:0.2rem 0.5rem;font-size:0.8rem;',
            'aria-label': `Availability for ${ag.name}`,
            onChange: (e) => {
              ag.availability = e.target.value;
              SP.saveData();
              SP.refreshAllViews();
              renderAgentsGrid();
              SP.showToast(`${ag.name} is now ${ag.availability}`, 'info');
            }
          }, ['Available', 'Busy', 'Offline'].map((st) =>
            SP.el('option', { value: st, selected: ag.availability === st, text: st })
          )),
          SP.el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-icon',
            title: 'Edit agent',
            'aria-label': `Edit ${ag.name}`,
            onClick: () => openAgentModal(ag.id)
          }, [SP.el('i', { className: 'fa-regular fa-pen-to-square', 'aria-hidden': 'true' })]),
          SP.el('button', {
            type: 'button',
            className: 'btn btn-soft-danger btn-icon',
            title: 'Delete agent',
            'aria-label': `Delete ${ag.name}`,
            onClick: async () => {
              const ok = await SP.confirmDialog('Remove Agent', `Remove support agent ${ag.name}?`);
              if (!ok) return;
              data.agents = data.agents.filter((a) => a.id !== ag.id);
              SP.saveData();
              SP.addActivity(`Removed agent: ${ag.name}`);
              SP.refreshAllViews();
              renderAgentsGrid();
            }
          }, [SP.el('i', { className: 'fa-regular fa-trash-can', 'aria-hidden': 'true' })])
        ])
      ]));
    });
  }

  function initAgentsModule() {
    document.getElementById('agent-add-btn')?.addEventListener('click', () => openAgentModal(null));

    document.getElementById('agent-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('a-name').value.trim();
      const email = document.getElementById('a-email').value.trim();
      const specialization = document.getElementById('a-spec').value;
      const availability = document.getElementById('a-availability').value;

      if (!name || !email) {
        SP.showToast('Agent name and email are required.', 'warning');
        return;
      }

      const id = document.getElementById('a-id').value;
      const data = SP.getData();
      if (id) {
        const ag = data.agents.find((a) => a.id === id);
        if (ag) {
          ag.name = name;
          ag.email = email;
          ag.specialization = specialization;
          ag.availability = availability;
          SP.saveData();
          SP.addActivity(`Updated agent profile: ${name}`);
        }
        SP.showToast('Agent updated.', 'success');
      } else {
        addAgent({ name, email, specialization, availability });
        SP.showToast('Agent added!', 'success');
      }

      document.getElementById('agent-modal')?.close();
      SP.refreshAllViews();
      renderAgentsGrid();
    });
  }

  document.addEventListener('DOMContentLoaded', initAgentsModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'agents') renderAgentsGrid();
  });

  global.addAgent = addAgent;
  global.SupportProAgents = { renderAgentsGrid };
})(window);
