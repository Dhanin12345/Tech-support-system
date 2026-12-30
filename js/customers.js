/* ==========================================================================
   SupportPro – Customer Management Module
   CRUD, Search, Company Info, Profile & Support Ticket History
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;

  function addCustomer(payload) {
    const data = SP.getData();
    const customer = {
      id: `CUS-${Date.now()}`,
      name: String(payload.name || '').trim(),
      email: String(payload.email || '').trim(),
      phone: String(payload.phone || '').trim(),
      company: String(payload.company || '').trim(),
      plan: String(payload.plan || 'Standard').trim()
    };
    data.customers.unshift(customer);
    SP.saveData();
    SP.addActivity(`Added customer: ${customer.name} (${customer.company})`);
    SP.refreshAllViews();
    return customer;
  }

  function updateCustomer(customerId, updates) {
    const data = SP.getData();
    const customer = data.customers.find((c) => c.id === customerId);
    if (!customer) return null;
    if (updates.name !== undefined) customer.name = String(updates.name).trim();
    if (updates.email !== undefined) customer.email = String(updates.email).trim();
    if (updates.phone !== undefined) customer.phone = String(updates.phone).trim();
    if (updates.company !== undefined) customer.company = String(updates.company).trim();
    if (updates.plan !== undefined) customer.plan = String(updates.plan).trim();
    SP.saveData();
    SP.addActivity(`Updated customer profile: ${customer.name}`);
    SP.refreshAllViews();
    return customer;
  }

  function deleteCustomer(customerId) {
    const data = SP.getData();
    const idx = data.customers.findIndex((c) => c.id === customerId);
    if (idx === -1) return false;
    const removed = data.customers.splice(idx, 1)[0];
    SP.saveData();
    SP.addActivity(`Removed customer: ${removed.name}`);
    SP.refreshAllViews();
    return true;
  }

  function openCustomerModal(customerId = null) {
    const modal = document.getElementById('customer-modal');
    const form = document.getElementById('customer-form');
    if (!modal || !form) return;

    form.reset();
    const idEl = document.getElementById('c-id');
    const titleEl = document.getElementById('customer-modal-title');

    if (customerId) {
      const cust = SP.getData().customers.find((c) => c.id === customerId);
      if (!cust) return;
      titleEl.textContent = `Edit Customer — ${cust.name}`;
      idEl.value = cust.id;
      document.getElementById('c-name').value = cust.name;
      document.getElementById('c-email').value = cust.email;
      document.getElementById('c-phone').value = cust.phone;
      document.getElementById('c-company').value = cust.company;
      document.getElementById('c-plan').value = cust.plan || '';
    } else {
      titleEl.textContent = 'Add Customer';
      idEl.value = '';
    }
    modal.showModal();
  }

  function openCustomerProfile(customerId) {
    const data = SP.getData();
    const cust = data.customers.find((c) => c.id === customerId);
    const modal = document.getElementById('customer-profile-modal');
    const body = document.getElementById('customer-profile-body');
    if (!cust || !modal || !body) return;

    const custTickets = data.tickets.filter((t) => t.customerId === cust.id);
    document.getElementById('cp-title').textContent = `${cust.name} — ${cust.company}`;
    body.replaceChildren();

    body.appendChild(SP.el('div', { className: 'form-grid', style: 'background:var(--bg-subtle);padding:1rem;border-radius:10px;margin-bottom:1rem;' }, [
      SP.el('div', {}, [SP.el('strong', { text: 'Email: ' }), SP.el('span', { text: cust.email })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Phone: ' }), SP.el('span', { text: cust.phone })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Company: ' }), SP.el('span', { text: cust.company })]),
      SP.el('div', {}, [SP.el('strong', { text: 'Support Plan: ' }), SP.el('span', { text: cust.plan || 'Standard' })])
    ]));

    body.appendChild(SP.el('h3', { className: 'card-title', style: 'margin-bottom:0.65rem;', text: `Support Ticket History (${custTickets.length})` }));
    if (!custTickets.length) {
      body.appendChild(SP.el('p', { className: 'form-hint', text: 'No tickets recorded for this customer.' }));
    } else {
      const list = SP.el('ul', { className: 'activity-list' });
      custTickets.forEach((t) => {
        list.appendChild(SP.el('li', { className: 'activity-item' }, [
          SP.el('span', { className: 'activity-dot' }),
          SP.el('div', { style: 'flex:1;' }, [
            SP.el('strong', { text: `${t.id}: ${t.title}` }),
            SP.el('div', { className: 'activity-time', text: `${t.category} • ${t.priority} • ${t.status} • ${SP.formatDate(t.createdAt)}` })
          ])
        ]));
      });
      body.appendChild(list);
    }

    modal.showModal();
  }

  function renderCustomersTable() {
    const tbody = document.getElementById('customers-tbody');
    if (!tbody) return;

    const data = SP.getData();

    const overviewBox = document.getElementById('customer-overview-kpis');
    if (overviewBox) {
      const enterpriseCount = data.customers.filter((c) => /enterprise/i.test(c.plan || '')).length;
      const openCustTickets = data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length;
      overviewBox.replaceChildren();
      [
        { label: 'Total Customers', value: data.customers.length, icon: 'fa-users' },
        { label: 'Enterprise SLA Accounts', value: enterpriseCount, icon: 'fa-building' },
        { label: 'Active Customer Tickets', value: openCustTickets, icon: 'fa-ticket' }
      ].forEach((k) => {
        overviewBox.appendChild(SP.el('div', { className: 'kpi-card' }, [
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

    const query = (document.getElementById('customer-search-input')?.value || '').trim().toLowerCase();

    const list = data.customers.filter((c) => {
      if (!query) return true;
      return (
        c.name.toLowerCase().includes(query) ||
        c.email.toLowerCase().includes(query) ||
        c.phone.toLowerCase().includes(query) ||
        c.company.toLowerCase().includes(query)
      );
    });

    tbody.replaceChildren();
    if (!list.length) {
      tbody.appendChild(SP.el('tr', {}, [
        SP.el('td', { colspan: '6' }, [
          SP.el('div', { className: 'empty-state' }, [
            SP.el('i', { className: 'fa-solid fa-users', 'aria-hidden': 'true' }),
            SP.el('p', { text: 'No customers match your search.' })
          ])
        ])
      ]));
      return;
    }

    list.forEach((c) => {
      const ticketCount = data.tickets.filter((t) => t.customerId === c.id).length;
      tbody.appendChild(SP.el('tr', {}, [
        SP.el('td', { dataset: { label: 'Name' } }, [
          SP.el('strong', { text: c.name }),
          SP.el('div', { className: 'form-hint', text: c.plan || 'Standard' })
        ]),
        SP.el('td', { dataset: { label: 'Email' }, text: c.email }),
        SP.el('td', { dataset: { label: 'Phone' }, text: c.phone }),
        SP.el('td', { dataset: { label: 'Company' }, text: c.company }),
        SP.el('td', { dataset: { label: 'Tickets' } }, [
          SP.el('span', { className: 'badge status-new', text: `${ticketCount} tickets` })
        ]),
        SP.el('td', { dataset: { label: 'Actions' } }, [
          SP.el('div', { className: 'table-actions' }, [
            SP.el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-icon',
              title: 'View profile & history',
              'aria-label': `View profile for ${c.name}`,
              onClick: () => openCustomerProfile(c.id)
            }, [SP.el('i', { className: 'fa-regular fa-id-card', 'aria-hidden': 'true' })]),
            SP.el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-icon',
              title: 'Edit customer',
              'aria-label': `Edit ${c.name}`,
              onClick: () => openCustomerModal(c.id)
            }, [SP.el('i', { className: 'fa-regular fa-pen-to-square', 'aria-hidden': 'true' })]),
            SP.el('button', {
              type: 'button',
              className: 'btn btn-soft-danger btn-icon',
              title: 'Delete customer',
              'aria-label': `Delete ${c.name}`,
              onClick: async () => {
                const ok = await SP.confirmDialog('Delete Customer', `Remove customer ${c.name} from directory?`);
                if (ok) {
                  deleteCustomer(c.id);
                  SP.showToast('Customer deleted.', 'info');
                }
              }
            }, [SP.el('i', { className: 'fa-regular fa-trash-can', 'aria-hidden': 'true' })])
          ])
        ])
      ]));
    });
  }

  function initCustomersModule() {
    document.getElementById('customer-add-btn')?.addEventListener('click', () => openCustomerModal(null));
    document.getElementById('customer-search-input')?.addEventListener('input', renderCustomersTable);

    document.getElementById('customer-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('c-name').value.trim();
      const email = document.getElementById('c-email').value.trim();
      const phone = document.getElementById('c-phone').value.trim();
      const company = document.getElementById('c-company').value.trim();
      const plan = document.getElementById('c-plan').value.trim();

      if (!name || !email || !phone || !company) {
        SP.showToast('Please complete all required customer fields.', 'warning');
        return;
      }

      const id = document.getElementById('c-id').value;
      if (id) {
        updateCustomer(id, { name, email, phone, company, plan });
        SP.showToast('Customer updated.', 'success');
      } else {
        addCustomer({ name, email, phone, company, plan });
        SP.showToast('Customer added.', 'success');
      }
      document.getElementById('customer-modal')?.close();
    });
  }

  document.addEventListener('DOMContentLoaded', initCustomersModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'customers') renderCustomersTable();
  });

  global.addCustomer = addCustomer;
  global.updateCustomer = updateCustomer;
  global.SupportProCustomers = { renderCustomersTable };
})(window);
