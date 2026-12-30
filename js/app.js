/* ==========================================================================
   SupportPro – Core Application Store, Helpers, Theme & Navigation
   Data Alcott Systems | Task ID: WD-SW-004
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEY = 'supportpro_data_v1';
  const SESSION_KEY = 'supportpro_session_v1';
  const REMEMBER_KEY = 'supportpro_remember_email';

  const SLA_HOURS = {
    Critical: 4,
    High: 12,
    Medium: 24,
    Low: 48,
    Informational: 72
  };

  /**
   * Escape HTML special characters for safe string representation.
   * All DOM rendering also uses textContent / createElement to prevent XSS.
   */
  function escapeHTML(value) {
    return String(value ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  /**
   * Safe DOM element builder. Never interprets strings as HTML.
   */
  function el(tag, attrs = {}, children = []) {
    const node = document.createElement(tag);
    for (const [key, val] of Object.entries(attrs || {})) {
      if (val === undefined || val === null || val === false) continue;
      if (key === 'className') {
        node.className = val;
      } else if (key === 'text') {
        node.textContent = String(val);
      } else if (key === 'dataset' && typeof val === 'object') {
        for (const [dKey, dVal] of Object.entries(val)) {
          node.dataset[dKey] = String(dVal);
        }
      } else if (key.startsWith('on') && typeof val === 'function') {
        node.addEventListener(key.slice(2).toLowerCase(), val);
      } else {
        node.setAttribute(key, val === true ? '' : String(val));
      }
    }
    const list = Array.isArray(children) ? children : [children];
    for (const child of list) {
      if (child === undefined || child === null || child === false) continue;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(document.createTextNode(String(child)));
      } else if (child instanceof Node) {
        node.appendChild(child);
      }
    }
    return node;
  }

  function hoursFromNow(hours) {
    return new Date(Date.now() + hours * 3600 * 1000).toISOString();
  }

  function daysAgo(days, extraHours = 0) {
    return new Date(Date.now() - days * 86400 * 1000 + extraHours * 3600 * 1000).toISOString();
  }

  /**
   * Build initial sample dataset for SupportPro demonstration.
   */
  function createSeedData() {
    const users = [
      { id: 'USR-1', name: 'Aarav Mehta', email: 'admin@supportpro.io', password: 'Admin@123', role: 'admin', company: 'Data Alcott Systems' },
      { id: 'USR-2', name: 'Elena Vance', email: 'agent@supportpro.io', password: 'Agent@123', role: 'agent', company: 'Data Alcott Systems', agentId: 'AGT-1' },
      { id: 'USR-3', name: 'Nikhil Rao', email: 'customer@supportpro.io', password: 'Customer@123', role: 'customer', company: 'Apex Cloud Corp', customerId: 'CUS-1' }
    ];

    const customers = [
      { id: 'CUS-1', name: 'Nikhil Rao', email: 'customer@supportpro.io', phone: '+1 (415) 555-0142', company: 'Apex Cloud Corp', plan: 'Enterprise SLA' },
      { id: 'CUS-2', name: 'Sophia Chen', email: 'sophia.chen@finverse.io', phone: '+1 (212) 555-0189', company: 'FinVerse Global', plan: 'Enterprise SLA' },
      { id: 'CUS-3', name: 'Marcus Johnson', email: 'm.johnson@medisync.org', phone: '+1 (312) 555-0194', company: 'MediSync Health', plan: 'Business Pro' },
      { id: 'CUS-4', name: 'Priya Nair', email: 'priya@retailpulse.com', phone: '+91 98201 44210', company: 'RetailPulse India', plan: 'Business Pro' },
      { id: 'CUS-5', name: 'David Kim', email: 'dkim@orbitlogistics.net', phone: '+1 (650) 555-0177', company: 'Orbit Logistics', plan: 'Standard' }
    ];

    const agents = [
      { id: 'AGT-1', name: 'Elena Vance', email: 'agent@supportpro.io', specialization: 'Network Problem', availability: 'Available', avgResponseMins: 14 },
      { id: 'AGT-2', name: 'Rohan Kulkarni', email: 'rohan.k@supportpro.io', specialization: 'Security Issue', availability: 'Available', avgResponseMins: 11 },
      { id: 'AGT-3', name: 'Maya Lin', email: 'maya.lin@supportpro.io', specialization: 'Software Issue', availability: 'Busy', avgResponseMins: 19 },
      { id: 'AGT-4', name: 'Liam OConnor', email: 'liam.o@supportpro.io', specialization: 'Hardware Issue', availability: 'Available', avgResponseMins: 22 },
      { id: 'AGT-5', name: 'Zara Ali', email: 'zara.ali@supportpro.io', specialization: 'Email Support', availability: 'Offline', avgResponseMins: 16 }
    ];

    const tickets = [
      {
        id: 'TKT-1001',
        title: 'Production VPN Gateway TLS Handshake Timeout',
        category: 'Network Problem',
        priority: 'Critical',
        status: 'In Progress',
        customerId: 'CUS-1',
        agentId: 'AGT-1',
        description: 'Remote engineering teams across US-West are unable to establish OpenVPN tunnels since 08:30 UTC. Error code TLS-ERR-408.',
        createdAt: daysAgo(0, -3),
        slaDueAt: hoursFromNow(1.5),
        resolvedAt: null,
        escalated: true,
        history: [
          { at: daysAgo(0, -3), action: 'Ticket created by Nikhil Rao (Priority: Critical)' },
          { at: daysAgo(0, -2.5), action: 'Assigned to Elena Vance & auto-escalated for SLA monitoring' }
        ]
      },
      {
        id: 'TKT-1002',
        title: 'Suspicious OAuth Token Refresh Spike on Billing Portal',
        category: 'Security Issue',
        priority: 'Critical',
        status: 'New',
        customerId: 'CUS-2',
        agentId: 'AGT-2',
        description: 'SIEM flagged 140+ failed OAuth token exchanges from unfamiliar ASN ranges within 10 minutes.',
        createdAt: daysAgo(0, -5),
        slaDueAt: hoursFromNow(-1),
        resolvedAt: null,
        escalated: true,
        history: [
          { at: daysAgo(0, -5), action: 'Ticket created by Sophia Chen' },
          { at: daysAgo(0, -4.5), action: 'Assigned to Rohan Kulkarni (Security Lead)' }
        ]
      },
      {
        id: 'TKT-1003',
        title: 'ERP Desktop Client Crashing After v4.8 Update',
        category: 'Software Issue',
        priority: 'High',
        status: 'In Progress',
        customerId: 'CUS-3',
        agentId: 'AGT-3',
        description: 'Windows 11 workstations crash on launch with VC++ runtime exception 0xc0000409 after auto-updating.',
        createdAt: daysAgo(1),
        slaDueAt: hoursFromNow(6),
        resolvedAt: null,
        escalated: false,
        history: [
          { at: daysAgo(1), action: 'Ticket created by Marcus Johnson' },
          { at: daysAgo(1, 2), action: 'Assigned to Maya Lin; collecting crash dumps' }
        ]
      },
      {
        id: 'TKT-1004',
        title: 'Exchange Hybrid IMAP Sync Delay for Sales Team',
        category: 'Email Support',
        priority: 'Medium',
        status: 'Waiting',
        customerId: 'CUS-4',
        agentId: 'AGT-5',
        description: 'Outbound emails queue for 15–20 minutes before delivery confirmation.',
        createdAt: daysAgo(2),
        slaDueAt: hoursFromNow(14),
        resolvedAt: null,
        escalated: false,
        history: [
          { at: daysAgo(2), action: 'Ticket created by Priya Nair' },
          { at: daysAgo(1, 4), action: 'Requested MX trace headers from customer' }
        ]
      },
      {
        id: 'TKT-1005',
        title: 'Warehouse Thermal Label Printer Firmware Failure',
        category: 'Hardware Issue',
        priority: 'High',
        status: 'Resolved',
        customerId: 'CUS-5',
        agentId: 'AGT-4',
        description: 'Zebra ZT410 drops USB serial connection mid-batch during shift handoff.',
        createdAt: daysAgo(3),
        slaDueAt: daysAgo(2),
        resolvedAt: daysAgo(2, -4),
        escalated: false,
        history: [
          { at: daysAgo(3), action: 'Ticket created by David Kim' },
          { at: daysAgo(2, -4), action: 'Resolved by Liam OConnor: Updated USB controller power profile and firmware v16.2' }
        ]
      },
      {
        id: 'TKT-1006',
        title: 'iOS MDM Profile Failing Certificate Enrollment',
        category: 'Mobile Support',
        priority: 'Medium',
        status: 'Resolved',
        customerId: 'CUS-1',
        agentId: 'AGT-1',
        description: 'New iPhone 16 devices return SCEP server error 502 during corporate Wi-Fi onboarding.',
        createdAt: daysAgo(4),
        slaDueAt: daysAgo(3),
        resolvedAt: daysAgo(3, -5),
        escalated: false,
        history: [
          { at: daysAgo(4), action: 'Ticket created by Nikhil Rao' },
          { at: daysAgo(3, -5), action: 'Resolved by Elena Vance: Renewed intermediate SCEP CA certificate' }
        ]
      },
      {
        id: 'TKT-1007',
        title: 'Request Quarterly Patch Compliance Summary',
        category: 'Informational' === 'Security Issue' ? 'Security Issue' : 'Security Issue',
        priority: 'Informational',
        status: 'Closed',
        customerId: 'CUS-2',
        agentId: 'AGT-2',
        description: 'Need signed attestation PDF for Q4 SOC 2 audit evidence.',
        createdAt: daysAgo(5),
        slaDueAt: daysAgo(2),
        resolvedAt: daysAgo(4, -2),
        escalated: false,
        history: [
          { at: daysAgo(5), action: 'Ticket created by Sophia Chen' },
          { at: daysAgo(4, -2), action: 'Closed with audit report attachment' }
        ]
      },
      {
        id: 'TKT-1008',
        title: 'Docking Station Dual-4K Display Flicker on Linux',
        category: 'Hardware Issue',
        priority: 'Low',
        status: 'Resolved',
        customerId: 'CUS-3',
        agentId: 'AGT-4',
        description: 'Thunderbolt 4 dock experiences intermittent DisplayPort link drop when waking from suspend.',
        createdAt: daysAgo(6),
        slaDueAt: daysAgo(4),
        resolvedAt: daysAgo(5, -6),
        escalated: false,
        history: [
          { at: daysAgo(6), action: 'Ticket created by Marcus Johnson' },
          { at: daysAgo(5, -6), action: 'Resolved by Liam OConnor: Applied Thunderbolt NVM36 firmware update' }
        ]
      }
    ];

    const chatMessages = [
      {
        threadId: 'THR-1',
        customerId: 'CUS-1',
        customerName: 'Nikhil Rao',
        ticketRef: 'TKT-1001',
        online: true,
        unread: 1,
        messages: [
          { id: 'MSG-1', sender: 'customer', author: 'Nikhil Rao', text: 'Hi Elena, our West Coast team is still seeing TLS-ERR-408 on the primary VPN concentrator.', timestamp: daysAgo(0, -1) },
          { id: 'MSG-2', sender: 'agent', author: 'Elena Vance', text: 'Thanks Nikhil — I am inspecting the gateway CRL responder right now and failing over secondary peers.', timestamp: daysAgo(0, -0.8) },
          { id: 'MSG-3', sender: 'customer', author: 'Nikhil Rao', text: 'Understood, please let us know as soon as the secondary tunnel stabilizes.', timestamp: daysAgo(0, -0.3) }
        ]
      },
      {
        threadId: 'THR-2',
        customerId: 'CUS-2',
        customerName: 'Sophia Chen',
        ticketRef: 'TKT-1002',
        online: true,
        unread: 2,
        messages: [
          { id: 'MSG-4', sender: 'customer', author: 'Sophia Chen', text: 'We noticed repeated OAuth refresh failures from an unknown IP block. Can Security lock those tokens?', timestamp: daysAgo(0, -2) },
          { id: 'MSG-5', sender: 'customer', author: 'Sophia Chen', text: 'Also attaching the WAF correlation IDs in ticket TKT-1002.', timestamp: daysAgo(0, -1.5) }
        ]
      },
      {
        threadId: 'THR-3',
        customerId: 'CUS-4',
        customerName: 'Priya Nair',
        ticketRef: 'TKT-1004',
        online: false,
        unread: 0,
        messages: [
          { id: 'MSG-6', sender: 'customer', author: 'Priya Nair', text: 'Uploaded the SMTP message headers for our delayed outbound queue.', timestamp: daysAgo(1, -3) },
          { id: 'MSG-7', sender: 'agent', author: 'Zara Ali', text: 'Received! Reviewing the SPF/DKIM relay hops and will update TKT-1004 shortly.', timestamp: daysAgo(1, -2.5) }
        ]
      }
    ];

    const knowledgeArticles = [
      {
        id: 'KB-1',
        title: 'Resolving VPN TLS Handshake Timeouts (TLS-ERR-408)',
        category: 'Network Problem',
        summary: 'Diagnose certificate revocation checks, UDP MTU fragmentation, and backup gateway failover.',
        steps: [
          'Verify local system clock synchronization via NTP within +/- 30 seconds.',
          'Run `tracert` or `mtr` to the primary VPN endpoint on UDP port 1194 / 443.',
          'Lower tunnel MTU to 1360 bytes if packet fragmentation occurs on cellular/ISP links.',
          'Switch profile to the Secondary Regional Gateway and re-authenticate with SSO.'
        ],
        views: 342,
        likes: 48,
        updatedAt: daysAgo(3)
      },
      {
        id: 'KB-2',
        title: 'Hardening OAuth 2.0 & Revoking Compromised Refresh Tokens',
        category: 'Security Issue',
        summary: 'Immediate containment runbook for suspicious token refresh bursts and session anomalies.',
        steps: [
          'Identify offending client_id and source IP ASN in SIEM Auth Logs.',
          'Enable temporary rate limiting (20 req/min) on `/oauth/token`.',
          'Rotate affected signing keys and revoke active refresh token families.',
          'Notify account owners to re-verify MFA enrollment.'
        ],
        views: 219,
        likes: 37,
        updatedAt: daysAgo(2)
      },
      {
        id: 'KB-3',
        title: 'Fixing Windows ERP Client Crash (0xc0000409) After Update',
        category: 'Software Issue',
        summary: 'Repair corrupted Visual C++ redistributables and clear local Electron/CEF shader cache.',
        steps: [
          'Close all background ERP worker processes from Task Manager.',
          'Delete `%LOCALAPPDATA%\\EnterpriseERP\\GPUCache` folder.',
          'Install the latest Microsoft Visual C++ 2015–2022 x64 Redistributable.',
          'Relaunch the application as standard user and verify version v4.8.2.'
        ],
        views: 184,
        likes: 29,
        updatedAt: daysAgo(1)
      },
      {
        id: 'KB-4',
        title: 'Preventing USB Sleep Disconnects on Thermal Label Printers',
        category: 'Hardware Issue',
        summary: 'Disable Windows USB selective suspend and update Zebra/Brother print spooler firmware.',
        steps: [
          'Open Device Manager > Universal Serial Bus controllers > USB Root Hub.',
          'Uncheck "Allow the computer to turn off this device to save power".',
          'Set Windows Power Plan to High Performance on warehouse packing terminals.',
          'Flash printer firmware to v16.2 or higher and run a 20-label test batch.'
        ],
        views: 156,
        likes: 24,
        updatedAt: daysAgo(4)
      },
      {
        id: 'KB-5',
        title: 'iOS & Android MDM SCEP Certificate Enrollment Troubleshooting',
        category: 'Mobile Support',
        summary: 'Resolve 502/403 SCEP gateway errors during corporate Wi-Fi & device enrollment.',
        steps: [
          'Confirm device time and timezone are set to Automatic.',
          'Ensure onboarding SSID allows outbound HTTPS to the MDM SCEP responder.',
          'Verify intermediate CA certificate validity in the MDM Admin Console.',
          'Remove partial profile under Settings > General > VPN & Device Management and retry.'
        ],
        views: 128,
        likes: 19,
        updatedAt: daysAgo(5)
      },
      {
        id: 'KB-6',
        title: 'Diagnosing Exchange / SMTP Outbound Delivery Queues',
        category: 'Email Support',
        summary: 'Inspect MX headers, SPF/DKIM alignment, and connector throttling.',
        steps: [
          'Copy full MIME headers from a delayed message into the Header Analyzer.',
          'Check `Received:` timestamps to isolate which relay hop introduced latency.',
          'Confirm DNS TXT records for SPF and DKIM pass without lookup limit errors.',
          'Review outbound smart-host connector queue depth for throttling.'
        ],
        views: 205,
        likes: 31,
        updatedAt: daysAgo(6)
      }
    ];

    const faqs = [
      { q: 'How are SLA due dates calculated for support tickets?', a: 'SLA targets are assigned automatically by priority: Critical (4 hours), High (12 hours), Medium (24 hours), Low (48 hours), and Informational (72 hours).' },
      { q: 'What happens when a Critical ticket approaches or breaches SLA?', a: 'SupportPro flags the ticket with an Escalated indicator, records an audit event, and sends simulated email and browser notifications to administrators.' },
      { q: 'Can I back up and restore all SupportPro records?', a: 'Yes. Open Settings & Backup to export a full JSON snapshot of tickets, customers, agents, chat threads, KB articles, and feedback, or import a saved backup.' },
      { q: 'How does demo authentication work?', a: 'Login and registration validate credentials against browser LocalStorage for internship demonstration. Do not store real production passwords.' }
    ];

    const feedback = [
      { id: 'FB-1', customerName: 'David Kim', ticketId: 'TKT-1005', rating: 5, comment: 'Liam resolved our warehouse printer outage in under 2 hours. Clear instructions!', createdAt: daysAgo(2) },
      { id: 'FB-2', customerName: 'Nikhil Rao', ticketId: 'TKT-1006', rating: 5, comment: 'MDM enrollment is working smoothly across all new iPhones now.', createdAt: daysAgo(3) },
      { id: 'FB-3', customerName: 'Sophia Chen', ticketId: 'TKT-1007', rating: 4, comment: 'Fast SOC 2 attestation turnaround, helpful security team.', createdAt: daysAgo(4) },
      { id: 'FB-4', customerName: 'Marcus Johnson', ticketId: 'TKT-1008', rating: 4, comment: 'Firmware fix eliminated the monitor flicker.', createdAt: daysAgo(5) }
    ];

    const notifications = [
      { id: 'NTF-1', title: 'SLA Breach Alert', message: 'Ticket TKT-1002 (OAuth Token Spike) has exceeded its 4h Critical SLA.', createdAt: daysAgo(0, -1), read: false },
      { id: 'NTF-2', title: 'Critical Escalation', message: 'TKT-1001 escalated to Tier-2 Network Engineering.', createdAt: daysAgo(0, -2), read: false },
      { id: 'NTF-3', title: 'New Live Chat', message: 'Sophia Chen sent 2 new messages regarding TKT-1002.', createdAt: daysAgo(0, -1.5), read: false }
    ];

    const emailLog = [
      { id: 'EML-1', to: 'admin@supportpro.io', subject: '[SLA ALERT] TKT-1002 Breached Critical SLA', sentAt: daysAgo(0, -1) },
      { id: 'EML-2', to: 'customer@supportpro.io', subject: '[TKT-1001] Agent Elena Vance assigned to your ticket', sentAt: daysAgo(0, -2.5) }
    ];

    const activities = [
      { id: 'ACT-1', text: 'Critical ticket TKT-1001 escalated to Network Engineering', time: daysAgo(0, -1) },
      { id: 'ACT-2', text: 'TKT-1005 marked Resolved by Liam OConnor', time: daysAgo(2, -4) },
      { id: 'ACT-3', text: 'New KB article published: OAuth 2.0 Containment Runbook', time: daysAgo(2) },
      { id: 'ACT-4', text: 'Customer survey (5/5 stars) submitted by David Kim', time: daysAgo(2) }
    ];

    return {
      users,
      customers,
      agents,
      tickets,
      chatMessages,
      knowledgeArticles,
      faqs,
      feedback,
      notifications,
      emailLog,
      activities,
      aiHistory: []
    };
  }

  let appState = null;

  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const seed = createSeedData();
        appState = {
          users: Array.isArray(parsed.users) ? parsed.users : seed.users,
          customers: Array.isArray(parsed.customers) ? parsed.customers : seed.customers,
          agents: Array.isArray(parsed.agents) ? parsed.agents : seed.agents,
          tickets: Array.isArray(parsed.tickets) ? parsed.tickets : seed.tickets,
          chatMessages: Array.isArray(parsed.chatMessages) ? parsed.chatMessages : seed.chatMessages,
          knowledgeArticles: Array.isArray(parsed.knowledgeArticles) ? parsed.knowledgeArticles : seed.knowledgeArticles,
          faqs: Array.isArray(parsed.faqs) ? parsed.faqs : seed.faqs,
          feedback: Array.isArray(parsed.feedback) ? parsed.feedback : seed.feedback,
          notifications: Array.isArray(parsed.notifications) ? parsed.notifications : seed.notifications,
          emailLog: Array.isArray(parsed.emailLog) ? parsed.emailLog : seed.emailLog,
          activities: Array.isArray(parsed.activities) ? parsed.activities : seed.activities,
          aiHistory: Array.isArray(parsed.aiHistory) ? parsed.aiHistory : []
        };
        return appState;
      }
    } catch (err) {
      console.warn('Could not parse LocalStorage data, resetting to seed:', err);
    }
    appState = createSeedData();
    saveData();
    return appState;
  }

  function saveData() {
    if (!appState) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
    } catch (err) {
      console.error('Failed to save to LocalStorage:', err);
    }
  }

  function getData() {
    return appState || loadData();
  }

  function getSession() {
    try {
      const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(user, remember) {
    const payload = JSON.stringify({
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      phone: user.phone || '',
      company: user.company || '',
      customerId: user.customerId || null,
      agentId: user.agentId || null,
      loggedInAt: new Date().toISOString()
    });
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (remember) {
      localStorage.setItem(SESSION_KEY, payload);
      localStorage.setItem(REMEMBER_KEY, user.email);
    } else {
      sessionStorage.setItem(SESSION_KEY, payload);
      localStorage.removeItem(REMEMBER_KEY);
    }
  }

  function clearSession() {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
  }

  function formatDate(iso, includeTime = true) {
    if (!iso) return '—';
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, includeTime
      ? { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }
      : { year: 'numeric', month: 'short', day: 'numeric' }
    );
  }

  function computeSLAStatus(ticket) {
    if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
      return { label: 'SLA Met', className: 'sla-ok', isOverdue: false };
    }
    if (!ticket.slaDueAt) {
      return { label: 'No SLA', className: 'sla-ok', isOverdue: false };
    }
    const diffMs = new Date(ticket.slaDueAt).getTime() - Date.now();
    const diffHours = diffMs / 3600000;
    if (diffMs < 0) {
      return { label: `Overdue ${Math.abs(Math.round(diffHours))}h`, className: 'sla-overdue', isOverdue: true };
    }
    if (diffHours <= 4) {
      return { label: `Due in ${Math.max(1, Math.round(diffHours))}h`, className: 'sla-soon', isOverdue: false };
    }
    return { label: `${Math.round(diffHours)}h left`, className: 'sla-ok', isOverdue: false };
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const toast = el('div', { className: `toast ${type}` }, [
      el('span', { text: message }),
      el('button', {
        type: 'button',
        className: 'btn btn-sm',
        style: 'min-height:24px;padding:0 6px;background:transparent;color:#fff;',
        'aria-label': 'Dismiss notification',
        text: '×',
        onClick: () => toast.remove()
      })
    ]);
    container.appendChild(toast);
    setTimeout(() => toast.remove(), 4200);
  }

  function addActivity(text) {
    const data = getData();
    data.activities.unshift({
      id: `ACT-${Date.now()}`,
      text: String(text),
      time: new Date().toISOString()
    });
    if (data.activities.length > 30) data.activities.length = 30;
    saveData();
  }

  function addNotification(title, message, options = {}) {
    const data = getData();
    const now = new Date().toISOString();
    data.notifications.unshift({
      id: `NTF-${Date.now()}`,
      title: String(title),
      message: String(message),
      createdAt: now,
      read: false
    });
    if (data.notifications.length > 30) data.notifications.length = 30;

    if (options.emailTo) {
      data.emailLog.unshift({
        id: `EML-${Date.now()}`,
        to: options.emailTo,
        subject: `[SupportPro] ${title}: ${message}`,
        sentAt: now
      });
      if (data.emailLog.length > 30) data.emailLog.length = 30;
    }

    saveData();
    renderNotifications();

    if (options.browser && 'Notification' in global && global.Notification.permission === 'granted') {
      try {
        new global.Notification(title, { body: message, icon: 'assets/icons/logo.svg' });
      } catch {
        // Ignore if browser blocks local file notifications
      }
    }
  }

  /* ========================================================================
     Theme Management (Following Modern Web Guidance)
     ======================================================================== */
  function getSystemDark() {
    return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function applyThemeMeta(value) {
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.content = value || 'light dark';
  }

  function setThemeOverride(mode) {
    try {
      if (!mode || mode === 'light dark') {
        localStorage.removeItem('color-scheme');
        applyThemeMeta('light dark');
      } else {
        localStorage.setItem('color-scheme', mode);
        applyThemeMeta(mode);
      }
    } catch {
      applyThemeMeta(mode || 'light dark');
    }
    document.dispatchEvent(new CustomEvent('supportpro:themechange'));
  }

  function toggleTheme() {
    let stored = null;
    try { stored = localStorage.getItem('color-scheme'); } catch {}
    const sysDark = getSystemDark();
    const currentlyDark = stored ? stored === 'dark' : sysDark;
    const target = currentlyDark ? 'light' : 'dark';
    const matchesSystem = (target === 'dark') === sysDark;
    setThemeOverride(matchesSystem ? 'light dark' : target);
  }

  global.addEventListener('storage', (e) => {
    if (e.key === 'color-scheme') {
      applyThemeMeta(e.newValue || 'light dark');
      document.dispatchEvent(new CustomEvent('supportpro:themechange'));
    }
  });

  /* ========================================================================
     Dialog Helpers & Light-Dismiss Fallback
     ======================================================================== */
  function setupDialogFallbacks() {
    document.querySelectorAll('[data-close-dialog]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const dlg = document.getElementById(btn.dataset.closeDialog);
        if (dlg && dlg.open) dlg.close();
      });
    });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      document.querySelectorAll('dialog[closedby="any"]').forEach((dialog) => {
        let pressedOutside = false;
        const isOutside = (e) => {
          const r = dialog.getBoundingClientRect();
          return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        };
        dialog.addEventListener('pointerdown', (e) => { pressedOutside = isOutside(e); });
        dialog.addEventListener('pointerup', (e) => {
          if (pressedOutside && isOutside(e) && dialog.open) dialog.close();
        });
      });
    }
  }

  /* ========================================================================
     Navigation, Role Adaptation, Notifications & Settings
     ======================================================================== */
  const VIEW_META = {
    dashboard: { title: 'Dashboard', subtitle: 'Real-time overview of helpdesk operations' },
    tickets: { title: 'Ticket Management', subtitle: 'Create, assign, filter, and track SLA deadlines' },
    chat: { title: 'Live Support Chat', subtitle: 'Simulated real-time customer & agent messaging' },
    knowledge: { title: 'Knowledge Base', subtitle: 'Troubleshooting SOPs, guides, and FAQs' },
    ai: { title: 'AI Copilot', subtitle: 'Intelligent ticket triage, diagnostics, and support Q&A' },
    customers: { title: 'Customer Management', subtitle: 'Accounts, contact details, and ticket history' },
    agents: { title: 'Agent Management', subtitle: 'Specializations, availability, and resolution stats' },
    analytics: { title: 'Ticket Analytics', subtitle: 'Interactive charts and performance trends' },
    feedback: { title: 'Feedback & Surveys', subtitle: 'Customer 1–5 star ratings and CSAT metrics' },
    reports: { title: 'Reports & Exports', subtitle: 'Date-filtered CSV exports and print-ready PDFs' },
    settings: { title: 'Settings & Backup', subtitle: 'Notifications, theme preferences, and JSON backup' }
  };

  let currentView = 'dashboard';

  function navigateTo(viewName) {
    const targetView = VIEW_META[viewName] ? viewName : 'dashboard';
    const session = getSession();
    const role = session?.role || 'admin';

    // Check role restriction on nav button
    const navBtn = document.querySelector(`#desktop-nav .nav-item[data-view="${targetView}"]`);
    if (navBtn && navBtn.dataset.roles && !navBtn.dataset.roles.split(',').includes(role)) {
      showToast('This module is restricted for your current role.', 'warning');
      return;
    }

    currentView = targetView;
    document.querySelectorAll('.module-view').forEach((sec) => {
      sec.classList.toggle('active', sec.id === `view-${targetView}`);
    });
    document.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.view === targetView);
    });

    const titleEl = document.getElementById('topbar-title');
    const crumbEl = document.getElementById('breadcrumb-current');
    if (titleEl) {
      titleEl.textContent = targetView === 'dashboard'
        ? `${role.charAt(0).toUpperCase() + role.slice(1)} Dashboard`
        : VIEW_META[targetView].title;
    }
    if (crumbEl) {
      crumbEl.textContent = VIEW_META[targetView].title;
    }

    // Close mobile drawer if open
    const drawer = document.getElementById('mobile-drawer');
    if (drawer && drawer.open) drawer.close();

    // Notify module renderers
    document.dispatchEvent(new CustomEvent('supportpro:viewchange', { detail: { view: targetView } }));
  }

  function updateNavBadges() {
    const data = getData();
    const openTickets = data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length;
    const unreadChats = data.chatMessages.reduce((sum, th) => sum + (th.unread || 0), 0);

    document.querySelectorAll('#nav-ticket-badge, .mobile-ticket-badge').forEach((b) => {
      b.textContent = String(openTickets);
    });
    document.querySelectorAll('#nav-chat-badge, .mobile-chat-badge').forEach((b) => {
      b.textContent = String(unreadChats);
    });
  }

  function renderNotifications() {
    const data = getData();
    const unread = data.notifications.filter((n) => !n.read).length;
    const badge = document.getElementById('notif-badge');
    if (badge) {
      badge.textContent = String(unread);
      badge.style.display = unread > 0 ? 'inline-flex' : 'none';
    }

    const body = document.getElementById('notif-list-body');
    if (body) {
      body.replaceChildren();
      if (!data.notifications.length) {
        body.appendChild(el('p', { className: 'form-hint', text: 'No notifications yet.' }));
      } else {
        const list = el('ul', { className: 'activity-list' });
        data.notifications.slice(0, 12).forEach((n) => {
          list.appendChild(el('li', { className: 'activity-item' }, [
            el('span', { className: 'activity-dot', style: n.read ? 'opacity:0.3' : '' }),
            el('div', {}, [
              el('strong', { style: 'font-size:0.86rem;display:block;', text: n.title }),
              el('p', { className: 'activity-text', text: n.message }),
              el('span', { className: 'activity-time', text: formatDate(n.createdAt) })
            ])
          ]));
        });
        body.appendChild(list);
      }
    }

    const emailLogEl = document.getElementById('simulated-email-log');
    if (emailLogEl) {
      emailLogEl.replaceChildren();
      data.emailLog.slice(0, 10).forEach((em) => {
        emailLogEl.appendChild(el('li', { className: 'activity-item' }, [
          el('span', { className: 'activity-dot' }),
          el('div', {}, [
            el('p', { className: 'activity-text', text: `${em.subject}` }),
            el('span', { className: 'activity-time', text: `To: ${em.to} • ${formatDate(em.sentAt)}` })
          ])
        ]));
      });
    }
  }

  function applyRolePermissions(session) {
    const role = session.role;
    document.querySelectorAll('[data-roles]').forEach((node) => {
      const allowed = node.dataset.roles.split(',');
      node.style.display = allowed.includes(role) ? '' : 'none';
    });

    const initials = session.name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0].toUpperCase())
      .join('') || 'SP';

    const av = document.getElementById('sidebar-avatar');
    const nm = document.getElementById('sidebar-user-name');
    const rl = document.getElementById('sidebar-user-role');
    const pill = document.getElementById('topbar-role-pill');
    const topAv = document.getElementById('topbar-avatar');
    const topNm = document.getElementById('topbar-user-name');
    const popNm = document.getElementById('pop-user-name');
    const popEm = document.getElementById('pop-user-email');

    if (av) av.textContent = initials;
    if (nm) nm.textContent = session.name;
    if (rl) rl.textContent = role;
    if (pill) pill.textContent = role;
    if (topAv) topAv.textContent = initials;
    if (topNm) topNm.textContent = session.name;
    if (popNm) popNm.textContent = session.name;
    if (popEm) popEm.textContent = session.email;
  }

  /**
   * Reusable styled confirmation dialog (returns Promise<boolean>).
   */
  function confirmDialog(title, message) {
    const dlg = document.getElementById('confirm-modal');
    const titleEl = document.getElementById('confirm-modal-title');
    const msgEl = document.getElementById('confirm-modal-message');
    const acceptBtn = document.getElementById('confirm-accept-btn');
    const cancelBtn = document.getElementById('confirm-cancel-btn');

    if (!dlg || !acceptBtn || !cancelBtn) {
      return Promise.resolve(global.confirm(message));
    }

    if (titleEl) titleEl.textContent = title || 'Confirm Action';
    if (msgEl) msgEl.textContent = message || 'Are you sure you want to proceed?';

    return new Promise((resolve) => {
      let resolved = false;
      const cleanup = (val) => {
        if (resolved) return;
        resolved = true;
        acceptBtn.removeEventListener('click', onAccept);
        cancelBtn.removeEventListener('click', onCancel);
        dlg.removeEventListener('close', onClose);
        if (dlg.open) dlg.close();
        resolve(val);
      };
      const onAccept = () => cleanup(true);
      const onCancel = () => cleanup(false);
      const onClose = () => cleanup(false);

      acceptBtn.addEventListener('click', onAccept);
      cancelBtn.addEventListener('click', onCancel);
      dlg.addEventListener('close', onClose);
      dlg.showModal();
    });
  }

  function initSettingsModule() {
    const session = getSession();
    const profName = document.getElementById('prof-name');
    const profEmail = document.getElementById('prof-email');
    const profPhone = document.getElementById('prof-phone');
    const profCompany = document.getElementById('prof-company');

    if (session && profName && profEmail) {
      profName.value = session.name || '';
      profEmail.value = session.email || '';
      if (profPhone) profPhone.value = session.phone || '';
      if (profCompany) profCompany.value = session.company || '';
    }

    document.getElementById('profile-settings-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const s = getSession();
      if (!s) return;
      const newName = profName.value.trim();
      if (newName.length < 2) {
        showToast('Display name must be at least 2 characters.', 'warning');
        return;
      }
      const data = getData();
      const user = data.users.find((u) => u.id === s.id);
      if (user) {
        user.name = newName;
        user.phone = profPhone ? profPhone.value.trim() : '';
        user.company = profCompany ? profCompany.value.trim() : '';
      }
      if (s.customerId) {
        const cust = data.customers.find((c) => c.id === s.customerId);
        if (cust) {
          cust.name = newName;
          if (profPhone) cust.phone = profPhone.value.trim();
          if (profCompany) cust.company = profCompany.value.trim();
        }
      }
      if (s.agentId) {
        const ag = data.agents.find((a) => a.id === s.agentId);
        if (ag) ag.name = newName;
      }
      saveData();
      const remembered = Boolean(localStorage.getItem(SESSION_KEY));
      setSession({ ...s, name: newName, phone: profPhone?.value.trim(), company: profCompany?.value.trim() }, remembered);
      applyRolePermissions(getSession());
      addActivity(`Profile updated by ${newName}`);
      refreshAllViews();
      showToast('Profile settings saved!', 'success');
    });

    const statusEl = document.getElementById('browser-notif-status');
    const reqBtn = document.getElementById('request-browser-notif-btn');

    function updateNotifText() {
      if (!statusEl) return;
      if (!('Notification' in global)) {
        statusEl.textContent = 'Browser notifications are not supported in this browser.';
        return;
      }
      statusEl.textContent = `Current browser permission: ${global.Notification.permission}`;
    }
    updateNotifText();

    reqBtn?.addEventListener('click', async () => {
      if (!('Notification' in global)) {
        showToast('Browser Notification API is unavailable.', 'warning');
        return;
      }
      const res = await global.Notification.requestPermission();
      updateNotifText();
      if (res === 'granted') {
        showToast('Browser notifications enabled!', 'success');
        addNotification('Desktop Alerts Active', 'SupportPro will notify you on critical escalations.', { browser: true });
      } else {
        showToast(`Notification permission: ${res}`, 'warning');
      }
    });

    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setThemeOverride(btn.dataset.setTheme);
        showToast(`Theme set to ${btn.textContent.trim()}`, 'success');
      });
    });

    document.getElementById('export-json-btn')?.addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(getData(), null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `supportpro-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('JSON backup downloaded.', 'success');
    });

    document.getElementById('import-json-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(String(reader.result));
          if (!Array.isArray(imported.tickets) || !Array.isArray(imported.customers)) {
            throw new Error('Invalid SupportPro backup schema.');
          }
          localStorage.setItem(STORAGE_KEY, JSON.stringify(imported));
          loadData();
          refreshAllViews();
          showToast('Backup restored successfully!', 'success');
        } catch (err) {
          showToast(`Import failed: ${err.message}`, 'warning');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    document.getElementById('reset-demo-data-btn')?.addEventListener('click', async () => {
      const confirmed = await confirmDialog('Reset Demo Data', 'Reset all SupportPro data back to initial demo records?');
      if (!confirmed) return;
      appState = createSeedData();
      saveData();
      refreshAllViews();
      showToast('Demo data restored.', 'success');
    });
  }

  function refreshAllViews() {
    updateNavBadges();
    renderNotifications();
    document.dispatchEvent(new CustomEvent('supportpro:datachanged'));
    document.dispatchEvent(new CustomEvent('supportpro:viewchange', { detail: { view: currentView } }));
  }

  function initAppShell() {
    loadData();
    setupDialogFallbacks();

    // Theme toggles on both app shell and auth pages
    document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);
    document.getElementById('auth-theme-toggle')?.addEventListener('click', toggleTheme);

    const appShell = document.getElementById('app-shell');
    if (!appShell) return; // Auth pages stop here; auth.js handles login/register

    const session = getSession();
    if (!session) {
      global.location.href = 'login.html';
      return;
    }

    applyRolePermissions(session);

    // Clone desktop nav into mobile drawer cleanly
    const desktopNav = document.getElementById('desktop-nav');
    const mobileClone = document.getElementById('mobile-nav-clone');
    if (desktopNav && mobileClone) {
      desktopNav.querySelectorAll('.nav-item').forEach((btn) => {
        if (btn.style.display === 'none') return;
        const clone = btn.cloneNode(true);
        clone.querySelector('.nav-badge')?.classList.add('mobile-cloned-badge');
        clone.addEventListener('click', () => navigateTo(clone.dataset.view));
        mobileClone.appendChild(clone);
      });
    }

    // Desktop sidebar nav clicks
    desktopNav?.querySelectorAll('.nav-item[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.view));
    });

    // Sidebar collapse
    const collapseBtn = document.getElementById('sidebar-collapse-btn');
    collapseBtn?.addEventListener('click', () => {
      const collapsed = appShell.classList.toggle('sidebar-collapsed');
      collapseBtn.setAttribute('aria-expanded', String(!collapsed));
      const icon = collapseBtn.querySelector('i');
      if (icon) icon.className = collapsed ? 'fa-solid fa-angles-right' : 'fa-solid fa-angles-left';
    });

    // Mobile drawer
    const mobileDrawer = document.getElementById('mobile-drawer');
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    mobileMenuBtn?.addEventListener('click', () => {
      mobileDrawer?.showModal();
      mobileMenuBtn.setAttribute('aria-expanded', 'true');
    });
    document.getElementById('mobile-drawer-close')?.addEventListener('click', () => mobileDrawer?.close());
    mobileDrawer?.addEventListener('click', (e) => {
      if (e.target === mobileDrawer) mobileDrawer.close();
    });
    mobileDrawer?.addEventListener('close', () => mobileMenuBtn?.setAttribute('aria-expanded', 'false'));

    // Notification popover
    const notifDialog = document.getElementById('notif-popover');
    document.getElementById('notif-toggle-btn')?.addEventListener('click', () => {
      if (notifDialog?.open) notifDialog.close();
      else notifDialog?.showModal();
    });

    // Profile menu popover
    const profileDialog = document.getElementById('profile-popover');
    document.getElementById('profile-menu-btn')?.addEventListener('click', () => {
      if (profileDialog?.open) profileDialog.close();
      else profileDialog?.showModal();
    });
    document.querySelectorAll('[data-profile-nav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        profileDialog?.close();
        navigateTo(btn.dataset.profileNav);
      });
    });

    // Help modal
    const helpDialog = document.getElementById('help-modal');
    document.getElementById('help-btn')?.addEventListener('click', () => helpDialog?.showModal());
    document.getElementById('help-open-kb-btn')?.addEventListener('click', () => {
      helpDialog?.close();
      navigateTo('knowledge');
    });
    document.getElementById('mark-all-notifs-btn')?.addEventListener('click', () => {
      const data = getData();
      data.notifications.forEach((n) => { n.read = true; });
      saveData();
      renderNotifications();
    });

    // Global search jumps to tickets view and filters
    document.getElementById('global-search-input')?.addEventListener('input', (e) => {
      const ticketSearch = document.getElementById('ticket-search');
      if (ticketSearch) {
        ticketSearch.value = e.target.value;
        ticketSearch.dispatchEvent(new Event('input'));
      }
      if (currentView !== 'tickets' && e.target.value.trim().length >= 2) {
        navigateTo('tickets');
      }
    });

    // Quick jump buttons
    document.querySelectorAll('[data-jump-view]').forEach((btn) => {
      btn.addEventListener('click', () => navigateTo(btn.dataset.jumpView));
    });

    initSettingsModule();
    updateNavBadges();
    renderNotifications();
    navigateTo('dashboard');
  }

  document.addEventListener('DOMContentLoaded', initAppShell);

  // Public namespace & required global functions
  global.SupportPro = {
    SLA_HOURS,
    escapeHTML,
    el,
    loadData,
    saveData,
    getData,
    getSession,
    setSession,
    clearSession,
    formatDate,
    computeSLAStatus,
    showToast,
    confirmDialog,
    addActivity,
    addNotification,
    navigateTo,
    refreshAllViews,
    toggleTheme,
    setThemeOverride,
    REMEMBER_KEY
  };

  global.loadData = loadData;
  global.saveData = saveData;
})(window);
