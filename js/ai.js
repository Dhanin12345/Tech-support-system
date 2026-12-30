/* ==========================================================================
   SupportPro – AI Copilot Module
   Cross-Browser Local Smart Support AI + Optional BYOK Gemini Cloud Mode
   Provides: Auto-Triage, Ticket Summarization, Chat Drafts & Helpdesk Q&A
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  const AI_KEY_STORAGE = 'supportpro_gemini_key';

  const CATEGORY_RULES = [
    { category: 'Network Problem', words: ['vpn', 'tls', 'dns', 'wifi', 'wi-fi', 'network', 'latency', 'firewall', 'router', 'gateway', 'mtu', 'packet', 'ssl', 'tunnel'] },
    { category: 'Security Issue', words: ['oauth', 'token', 'breach', 'phishing', 'malware', 'security', 'mfa', '2fa', 'unauthorized', 'suspicious', 'soc', 'audit', 'cve', 'vulnerability'] },
    { category: 'Hardware Issue', words: ['printer', 'usb', 'dock', 'display', 'monitor', 'laptop', 'keyboard', 'hardware', 'firmware', 'thermal', 'battery', 'power', 'thunderbolt'] },
    { category: 'Mobile Support', words: ['ios', 'android', 'iphone', 'ipad', 'mdm', 'scep', 'mobile', 'cellular', 'enrollment'] },
    { category: 'Email Support', words: ['email', 'smtp', 'imap', 'exchange', 'outlook', 'mx', 'spf', 'dkim', 'mail', 'delivery', 'bounce'] },
    { category: 'Software Issue', words: ['crash', 'erp', 'update', 'install', 'exception', 'bug', 'client', 'app', 'software', 'browser', 'runtime', 'freeze'] }
  ];

  function getApiKey() {
    try {
      return localStorage.getItem(AI_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  }

  function setApiKey(key) {
    try {
      const clean = String(key || '').trim();
      if (clean) localStorage.setItem(AI_KEY_STORAGE, clean);
      else localStorage.removeItem(AI_KEY_STORAGE);
    } catch {}
    updateEngineBadges();
  }

  function updateEngineBadges() {
    const hasKey = Boolean(getApiKey());
    const label = hasKey ? 'Gemini Cloud AI + Local Fallback' : 'Local Smart AI';
    const b1 = document.getElementById('ai-engine-badge');
    const b2 = document.getElementById('ai-mode-pill');
    if (b1) b1.textContent = label;
    if (b2) b2.textContent = label;
  }

  function tokenize(text) {
    return String(text || '')
      .toLowerCase()
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2);
  }

  function findBestKBMatches(queryText, limit = 2) {
    const data = SP.getData();
    const tokens = new Set(tokenize(queryText));
    if (!tokens.size) return [];

    return data.knowledgeArticles
      .map((art) => {
        const hay = `${art.title} ${art.category} ${art.summary} ${art.steps.join(' ')}`.toLowerCase();
        let score = 0;
        tokens.forEach((tok) => {
          if (hay.includes(tok)) score += 1;
        });
        return { art, score };
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.art);
  }

  /**
   * Predict category, priority, best-fit agent, and matching KB guides from ticket text.
   */
  function analyzeTicketText(title, description) {
    const combined = `${title || ''} ${description || ''}`.toLowerCase();
    const data = SP.getData();

    let bestCategory = 'Software Issue';
    let bestScore = 0;
    CATEGORY_RULES.forEach((rule) => {
      let score = 0;
      rule.words.forEach((w) => {
        if (combined.includes(w)) score += 1;
      });
      if (score > bestScore) {
        bestScore = score;
        bestCategory = rule.category;
      }
    });

    let priority = 'Medium';
    if (/\b(production|outage|down|critical|breach|ransom|compromised|urgent|all users|p1|data loss)\b/.test(combined)) {
      priority = 'Critical';
    } else if (/\b(crash|fail|failing|error|timeout|broken|unable|blocked|exception)\b/.test(combined)) {
      priority = 'High';
    } else if (/\b(question|audit|summary|report|request|info|attestation)\b/.test(combined)) {
      priority = 'Informational';
    } else if (/\b(minor|flicker|cosmetic|slow|intermittent)\b/.test(combined)) {
      priority = 'Low';
    }

    // Pick best available agent matching specialization and lowest open ticket load
    const availRank = { Available: 3, Busy: 2, Offline: 1 };
    const candidates = [...data.agents].sort((a, b) => {
      const specA = a.specialization === bestCategory ? 1 : 0;
      const specB = b.specialization === bestCategory ? 1 : 0;
      if (specB !== specA) return specB - specA;
      const avDiff = (availRank[b.availability] || 0) - (availRank[a.availability] || 0);
      if (avDiff !== 0) return avDiff;
      const loadA = data.tickets.filter((t) => t.agentId === a.id && !['Resolved', 'Closed'].includes(t.status)).length;
      const loadB = data.tickets.filter((t) => t.agentId === b.id && !['Resolved', 'Closed'].includes(t.status)).length;
      return loadA - loadB;
    });

    const recommendedAgent = candidates[0] || null;
    const kbMatches = findBestKBMatches(combined, 2);

    return {
      category: bestCategory,
      priority,
      slaHours: SP.SLA_HOURS[priority] || 24,
      recommendedAgent,
      kbMatches,
      confidence: bestScore > 0 ? Math.min(96, 68 + bestScore * 9) : 62
    };
  }

  /**
   * Optional Gemini API call (only when user supplies their own key in Settings).
   */
  async function callOptionalGemini(systemContext, userPrompt) {
    const key = getApiKey();
    if (!key) return null;

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(key)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemContext}\n\nUser request: ${userPrompt}` }]
        }]
      })
    });
    if (!res.ok) throw new Error(`Gemini API HTTP ${res.status}`);
    const json = await res.json();
    const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
    return text ? String(text).trim() : null;
  }

  async function summarizeTicket(ticketId) {
    const data = SP.getData();
    const ticket = data.tickets.find((t) => t.id === ticketId);
    if (!ticket) return 'Ticket not found.';

    const cust = data.customers.find((c) => c.id === ticket.customerId);
    const ag = data.agents.find((a) => a.id === ticket.agentId);
    const sla = SP.computeSLAStatus(ticket);
    const kb = findBestKBMatches(`${ticket.title} ${ticket.description} ${ticket.category}`, 1)[0];

    const localSummary = [
      `Diagnostic Summary for ${ticket.id}:`,
      `• Issue: ${ticket.title} (${ticket.category}, ${ticket.priority} priority, Status: ${ticket.status})`,
      `• Account & Owner: ${cust ? `${cust.name} (${cust.company})` : 'N/A'} | Assigned to: ${ag ? ag.name : 'Unassigned'}`,
      `• SLA Health: ${sla.label}${ticket.escalated ? ' [ESCALATED]' : ''}`,
      kb ? `• Recommended KB Runbook: "${kb.title}" — Step 1: ${kb.steps[0]}` : '• Recommended Action: Collect logs/screenshots and verify reproduction steps.',
      '',
      'Suggested Customer Reply:',
      `"Hi ${cust ? cust.name.split(' ')[0] : 'there'}, thank you for your patience regarding ${ticket.id} (${ticket.title}). ${kb ? `Our engineering team is applying troubleshooting steps from our ${ticket.category} runbook (starting with: ${kb.steps[0]}).` : 'Our specialist is actively investigating your issue.'} We will send your next update well within our ${sla.label} SLA window."`
    ].join('\n');

    if (getApiKey()) {
      try {
        const cloud = await callOptionalGemini(
          `You are SupportPro AI. Summarize this IT support ticket concisely and write a polite 2-sentence customer reply.\nTicket: ${JSON.stringify({ id: ticket.id, title: ticket.title, category: ticket.category, priority: ticket.priority, status: ticket.status, sla: sla.label, description: ticket.description, kbHint: kb?.title })}`,
          'Provide a diagnostic summary and suggested reply.'
        );
        if (cloud) return cloud;
      } catch (err) {
        SP.showToast(`Cloud AI unavailable (${err.message}); using Local Smart AI.`, 'warning');
      }
    }

    return localSummary;
  }

  async function suggestChatReply(threadId) {
    const data = SP.getData();
    const thread = data.chatMessages.find((t) => t.threadId === threadId);
    if (!thread) return '';

    const lastCustomerMsg = [...thread.messages].reverse().find((m) => m.sender === 'customer') || thread.messages[thread.messages.length - 1];
    const ticket = data.tickets.find((t) => t.id === thread.ticketRef);
    const kb = findBestKBMatches(`${lastCustomerMsg?.text || ''} ${ticket?.title || ''}`, 1)[0];

    const localDraft = kb
      ? `Hi ${thread.customerName.split(' ')[0]}, I checked ${thread.ticketRef || 'your request'}. Please try this step from "${kb.title}": ${kb.steps[0]} Let me know if the issue persists so we can proceed to the next step.`
      : `Hi ${thread.customerName.split(' ')[0]}, thanks for the update on ${thread.ticketRef || 'your ticket'}. I am reviewing the logs right now and will share a verified fix shortly.`;

    if (getApiKey()) {
      try {
        const cloud = await callOptionalGemini(
          `Draft a concise, helpful IT support chat reply for customer ${thread.customerName}. Latest message: "${lastCustomerMsg?.text || ''}". Linked ticket: ${ticket ? ticket.title : 'None'}. KB tip: ${kb ? kb.steps[0] : 'None'}.`,
          'Write only the ready-to-send chat reply.'
        );
        if (cloud) return cloud;
      } catch {
        // Silent fallback to local draft
      }
    }

    return localDraft;
  }

  async function askSupportAI(prompt) {
    const q = String(prompt || '').trim();
    if (!q) return '';

    const data = SP.getData();
    const lower = q.toLowerCase();

    // If user configured optional Gemini key, try cloud model with live workspace context
    if (getApiKey()) {
      try {
        const summaryContext = {
          totalTickets: data.tickets.length,
          openCritical: data.tickets.filter((t) => t.priority === 'Critical' && !['Resolved', 'Closed'].includes(t.status)).map((t) => ({ id: t.id, title: t.title, status: t.status })),
          agents: data.agents.map((a) => ({ name: a.name, spec: a.specialization, avail: a.availability })),
          kbTitles: data.knowledgeArticles.map((k) => k.title)
        };
        const cloudReply = await callOptionalGemini(
          `You are SupportPro AI Copilot for Data Alcott Systems. Answer concisely using this live workspace snapshot:\n${JSON.stringify(summaryContext)}`,
          q
        );
        if (cloudReply) return cloudReply;
      } catch (err) {
        SP.showToast(`Cloud AI fallback to Local AI: ${err.message}`, 'warning');
      }
    }

    // Specific Ticket ID lookup (e.g. TKT-1001)
    const tktMatch = q.match(/TKT-\d+/i);
    if (tktMatch) {
      return await summarizeTicket(tktMatch[0].toUpperCase());
    }

    // Critical / SLA / Overdue query
    if (/\b(critical|sla|overdue|breach|urgent|escalat)\b/.test(lower)) {
      const openTickets = data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status));
      const critical = openTickets.filter((t) => t.priority === 'Critical' || t.escalated);
      const overdue = openTickets.filter((t) => SP.computeSLAStatus(t).isOverdue);

      const lines = [
        `Critical & SLA Alert Summary (${critical.length} critical/escalated, ${overdue.length} overdue):`
      ];
      critical.forEach((t) => {
        const sla = SP.computeSLAStatus(t);
        lines.push(`• ${t.id}: ${t.title} [${t.status}] — SLA: ${sla.label}`);
      });
      if (!critical.length) lines.push('• No open critical tickets right now.');
      lines.push('\nTip: Open Ticket Management or ask me about any specific ticket ID (e.g., "Summarize TKT-1001").');
      return lines.join('\n');
    }

    // Top agent / performance query
    if (/\b(agent|top|perform|team|workload|staff)\b/.test(lower)) {
      const ranked = data.agents.map((a) => {
        const assigned = data.tickets.filter((t) => t.agentId === a.id);
        const resolved = assigned.filter((t) => ['Resolved', 'Closed'].includes(t.status)).length;
        const rate = assigned.length ? Math.round((resolved / assigned.length) * 100) : 100;
        return { name: a.name, spec: a.specialization, avail: a.availability, assigned: assigned.length, resolved, rate, mins: a.avgResponseMins || 15 };
      }).sort((a, b) => b.rate - a.rate || a.mins - b.mins);

      const top = ranked[0];
      const lines = [
        `Agent Performance Ranking (Top Performer: ${top ? top.name : 'N/A'}):`
      ];
      ranked.forEach((r, idx) => {
        lines.push(`${idx + 1}. ${r.name} (${r.spec}) — ${r.resolved}/${r.assigned} resolved (${r.rate}%), ${r.mins}m avg response [${r.avail}]`);
      });
      return lines.join('\n');
    }

    // Executive brief / dashboard summary
    if (/\b(brief|executive|overview|status|summary|report|kpi|csat)\b/.test(lower)) {
      const open = data.tickets.filter((t) => !['Resolved', 'Closed'].includes(t.status)).length;
      const resolved = data.tickets.length - open;
      const avgRating = data.feedback.length
        ? (data.feedback.reduce((s, f) => s + Number(f.rating), 0) / data.feedback.length).toFixed(1)
        : '4.5';
      return [
        'SupportPro Executive Status Brief:',
        `• Total Tickets: ${data.tickets.length} (${open} open, ${resolved} resolved/closed)`,
        `• Customers: ${data.customers.length} | Active Agents: ${data.agents.filter((a) => a.availability === 'Available').length}/${data.agents.length}`,
        `• Customer Satisfaction (CSAT): ${avgRating} / 5.0 across ${data.feedback.length} surveys`,
        `• Knowledge Base Coverage: ${data.knowledgeArticles.length} troubleshooting guides`
      ].join('\n');
    }

    // Draft / template request
    if (/\b(draft|reply|template|message|email|update)\b/.test(lower)) {
      return [
        'Recommended Customer Escalation Update:',
        '"Hello, our senior engineering team has prioritized your ticket and is actively applying remediation steps. We are monitoring SLA progress closely and will provide your next milestone update within 60 minutes. Thank you for your patience."'
      ].join('\n');
    }

    // Knowledge Base & FAQ troubleshooting search
    const kbMatches = findBestKBMatches(q, 2);
    if (kbMatches.length) {
      const top = kbMatches[0];
      return [
        `Found Knowledge Base Guide: "${top.title}" (${top.category})`,
        top.summary,
        '',
        'Recommended Troubleshooting Steps:',
        ...top.steps.map((s, i) => `${i + 1}. ${s}`)
      ].join('\n');
    }

    const faqMatch = data.faqs.find((f) => tokenize(q).some((w) => f.q.toLowerCase().includes(w)));
    if (faqMatch) {
      return `FAQ Answer — ${faqMatch.q}\n${faqMatch.a}`;
    }

    return [
      'I can help you with:',
      '• Summarizing critical & overdue SLA tickets',
      '• Ranking agent performance and workload',
      '• Troubleshooting guides from the Knowledge Base (e.g., VPN TLS, OAuth, ERP crash, printers, MDM, SMTP)',
      '• Looking up any ticket by ID (e.g., "Check TKT-1001")'
    ].join('\n');
  }

  function renderAIView() {
    updateEngineBadges();
    const box = document.getElementById('ai-messages-box');
    if (!box) return;

    const data = SP.getData();
    const history = Array.isArray(data.aiHistory) ? data.aiHistory : [];
    box.replaceChildren();

    if (!history.length) {
      box.appendChild(SP.el('div', { className: 'ai-msg assistant' }, [
        SP.el('strong', { style: 'display:block;margin-bottom:0.25rem;', text: 'SupportPro AI Copilot' }),
        SP.el('span', { text: 'Hello! Ask me to summarize critical SLA tickets, rank agent performance, troubleshoot an IT issue from your Knowledge Base, or inspect any ticket ID (like TKT-1001).' })
      ]));
      return;
    }

    history.forEach((item) => {
      box.appendChild(SP.el('div', { className: `ai-msg ${item.role}` }, [
        SP.el('div', { text: item.text }),
        SP.el('div', { className: 'form-hint', style: item.role === 'user' ? 'color:#FEE2E2;margin-top:0.3rem;' : 'margin-top:0.3rem;', text: SP.formatDate(item.at) })
      ]));
    });
    box.scrollTop = box.scrollHeight;
  }

  async function handleAIPrompt(promptText) {
    const clean = String(promptText || '').trim();
    if (!clean) return;

    const data = SP.getData();
    data.aiHistory = Array.isArray(data.aiHistory) ? data.aiHistory : [];
    data.aiHistory.push({ role: 'user', text: clean, at: new Date().toISOString() });
    SP.saveData();
    renderAIView();

    const reply = await askSupportAI(clean);
    data.aiHistory.push({ role: 'assistant', text: reply, at: new Date().toISOString() });
    if (data.aiHistory.length > 40) data.aiHistory = data.aiHistory.slice(-40);
    SP.saveData();
    renderAIView();
  }

  function initAIModule() {
    updateEngineBadges();

    const keyInput = document.getElementById('ai-gemini-key');
    if (keyInput) keyInput.value = getApiKey();

    document.getElementById('ai-config-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      setApiKey(keyInput?.value || '');
      SP.showToast(getApiKey() ? 'Gemini API key saved for AI Copilot.' : 'Using Local Smart AI mode.', 'success');
    });

    document.getElementById('ai-clear-key-btn')?.addEventListener('click', () => {
      setApiKey('');
      if (keyInput) keyInput.value = '';
      SP.showToast('Switched to Local Smart AI only.', 'info');
    });

    document.getElementById('open-ai-copilot-btn')?.addEventListener('click', () => {
      SP.navigateTo('ai');
    });

    document.getElementById('ai-clear-chat-btn')?.addEventListener('click', () => {
      const data = SP.getData();
      data.aiHistory = [];
      SP.saveData();
      renderAIView();
      SP.showToast('AI Copilot conversation cleared.', 'info');
    });

    document.querySelectorAll('[data-ai-prompt]').forEach((btn) => {
      btn.addEventListener('click', () => handleAIPrompt(btn.dataset.aiPrompt));
    });

    const aiForm = document.getElementById('ai-chat-form');
    const aiInput = document.getElementById('ai-chat-input');
    aiInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.isComposing) e.preventDefault();
    });
    aiForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = aiInput.value.trim();
      if (!val) return;
      aiInput.value = '';
      handleAIPrompt(val);
    });

    // Ticket Modal: AI Auto-Triage button
    document.getElementById('t-ai-triage-btn')?.addEventListener('click', () => {
      const title = document.getElementById('t-title')?.value || '';
      const desc = document.getElementById('t-description')?.value || '';
      if (!title.trim() && !desc.trim()) {
        SP.showToast('Enter a subject or description first so AI can triage it.', 'warning');
        return;
      }

      const result = analyzeTicketText(title, desc);
      document.getElementById('t-category').value = result.category;
      document.getElementById('t-priority').value = result.priority;
      if (result.recommendedAgent) {
        document.getElementById('t-agent').value = result.recommendedAgent.id;
      }
      const due = new Date(Date.now() + result.slaHours * 3600 * 1000);
      document.getElementById('t-due').value = new Date(due.getTime() - due.getTimezoneOffset() * 60000).toISOString().slice(0, 16);

      const box = document.getElementById('t-ai-suggestion');
      if (box) {
        box.hidden = false;
        box.replaceChildren(
          SP.el('strong', { text: `✨ AI Triage (${result.confidence}% confidence): ` }),
          SP.el('span', { text: `Set Category to "${result.category}", Priority to "${result.priority}" (${result.slaHours}h SLA)` }),
          result.recommendedAgent ? SP.el('span', { text: `, and assigned ${result.recommendedAgent.name}.` }) : SP.el('span', { text: '.' }),
          result.kbMatches[0] ? SP.el('div', { className: 'form-hint', style: 'margin-top:0.25rem;', text: `Related KB: ${result.kbMatches[0].title}` }) : null
        );
      }
      SP.showToast('AI Auto-Triage applied!', 'success');
    });

    // Ticket Detail Modal: AI Summarize & Draft Reply button
    document.getElementById('td-ai-summarize-btn')?.addEventListener('click', async () => {
      const detailBody = document.getElementById('ticket-detail-body');
      const ticketId = global.SupportProTickets?.getActiveDetailTicketId?.();
      if (!detailBody || !ticketId) return;

      const summary = await summarizeTicket(ticketId);
      let box = detailBody.querySelector('.td-ai-summary-box');
      if (!box) {
        box = SP.el('div', { className: 'ai-suggestion-box td-ai-summary-box', style: 'white-space:pre-wrap;margin-bottom:1rem;' });
        detailBody.prepend(box);
      }
      box.hidden = false;
      box.textContent = summary;
      SP.showToast('AI diagnostic summary generated.', 'success');
    });

    // Live Chat: AI Draft Reply button
    document.getElementById('chat-ai-suggest-btn')?.addEventListener('click', async () => {
      const threadId = global.SupportProChat?.getActiveThreadId?.();
      const chatInput = document.getElementById('chat-input');
      if (!threadId || !chatInput) return;

      const draft = await suggestChatReply(threadId);
      chatInput.value = draft;
      chatInput.focus();
      SP.showToast('AI draft inserted — review and press Send.', 'success');
    });
  }

  document.addEventListener('DOMContentLoaded', initAIModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'ai') renderAIView();
  });

  global.analyzeTicketText = analyzeTicketText;
  global.askSupportAI = askSupportAI;
  global.summarizeTicket = summarizeTicket;
  global.suggestChatReply = suggestChatReply;
  global.SupportProAI = {
    analyzeTicketText,
    askSupportAI,
    summarizeTicket,
    suggestChatReply,
    renderAIView
  };
})(window);
