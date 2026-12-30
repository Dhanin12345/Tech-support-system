/* ==========================================================================
   SupportPro – Simulated Real-Time Live Chat Module
   Threads, Search, Unread Counters, Presence, Auto-Replies, LocalStorage
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;
  let activeThreadId = null;

  const AUTO_REPLIES = [
    'Thank you for sharing those details. I am running diagnostics on your account now.',
    'Got it! We have attached this update to your active support ticket and escalated internally.',
    'Could you confirm if restarting the client resolves the session timeout?',
    'Good news — our network telemetry shows packet loss has stabilized. Please test once more.'
  ];

  function sendMessage(threadId, text, senderOverride = null) {
    const clean = String(text || '').trim();
    if (!clean) return null;

    const data = SP.getData();
    const session = SP.getSession();
    const thread = data.chatMessages.find((t) => t.threadId === threadId);
    if (!thread) return null;

    const senderType = senderOverride || (session?.role === 'customer' ? 'customer' : 'agent');
    const msg = {
      id: `MSG-${Date.now()}`,
      sender: senderType,
      author: session?.name || (senderType === 'agent' ? 'Support Agent' : thread.customerName),
      text: clean,
      timestamp: new Date().toISOString()
    };

    thread.messages.push(msg);
    SP.saveData();
    SP.refreshAllViews();
    renderChatView();

    // Simulate automatic reply when online
    setTimeout(() => {
      const latestData = SP.getData();
      const targetThread = latestData.chatMessages.find((t) => t.threadId === threadId);
      if (!targetThread) return;

      const replySender = senderType === 'customer' ? 'agent' : 'customer';
      const replyAuthor = replySender === 'agent' ? 'Elena Vance (Auto-Agent)' : targetThread.customerName;
      const replyText = replySender === 'agent'
        ? AUTO_REPLIES[Math.floor(Math.random() * AUTO_REPLIES.length)]
        : 'Thanks for the quick update! I will test this on my workstation right away.';

      targetThread.messages.push({
        id: `MSG-${Date.now() + 1}`,
        sender: replySender,
        author: replyAuthor,
        text: replyText,
        timestamp: new Date().toISOString()
      });
      if (activeThreadId !== threadId) {
        targetThread.unread = (targetThread.unread || 0) + 1;
      }
      SP.saveData();
      SP.refreshAllViews();
      if (document.getElementById('view-chat')?.classList.contains('active')) {
        renderChatView();
      }
    }, 950);

    return msg;
  }

  function renderThreadsList() {
    const container = document.getElementById('chat-threads-list');
    if (!container) return;
    const data = SP.getData();
    const query = (document.getElementById('chat-search-input')?.value || '').trim().toLowerCase();

    const threads = data.chatMessages.filter((th) => {
      if (!query) return true;
      return (
        th.customerName.toLowerCase().includes(query) ||
        th.ticketRef.toLowerCase().includes(query) ||
        th.messages.some((m) => m.text.toLowerCase().includes(query))
      );
    });

    if (!activeThreadId && threads.length) {
      activeThreadId = threads[0].threadId;
    }

    container.replaceChildren();
    if (!threads.length) {
      container.appendChild(SP.el('p', { className: 'form-hint', style: 'padding:1rem;', text: 'No matching chats found.' }));
      return;
    }

    threads.forEach((th) => {
      const lastMsg = th.messages[th.messages.length - 1];
      const initials = th.customerName.split(/\s+/).map((s) => s[0]).join('').slice(0, 2).toUpperCase();
      const btn = SP.el('button', {
        type: 'button',
        className: `chat-thread-btn ${th.threadId === activeThreadId ? 'active' : ''}`,
        onClick: () => {
          activeThreadId = th.threadId;
          th.unread = 0;
          SP.saveData();
          SP.refreshAllViews();
          renderChatView();
        }
      }, [
        SP.el('div', { className: 'status-dot-wrap' }, [
          SP.el('div', { className: 'avatar-circle', text: initials }),
          SP.el('span', { className: `presence-dot ${th.online ? 'online' : ''}`, title: th.online ? 'Online' : 'Offline' })
        ]),
        SP.el('div', { className: 'chat-thread-info' }, [
          SP.el('div', { className: 'chat-thread-top' }, [
            SP.el('span', { className: 'chat-thread-name', text: th.customerName }),
            th.unread > 0 ? SP.el('span', { className: 'chat-unread', text: String(th.unread) }) : null
          ]),
          SP.el('div', { className: 'chat-thread-preview', text: lastMsg ? lastMsg.text : 'No messages yet' })
        ])
      ]);
      container.appendChild(btn);
    });
  }

  function renderActiveMessages() {
    const data = SP.getData();
    const session = SP.getSession();
    const thread = data.chatMessages.find((t) => t.threadId === activeThreadId) || data.chatMessages[0];
    if (!thread) return;

    activeThreadId = thread.threadId;
    if (thread.unread > 0) {
      thread.unread = 0;
      SP.saveData();
    }

    const box = document.getElementById('chat-messages-box');
    if (!box) return;

    const nameEl = document.getElementById('chat-active-name');
    const statusEl = document.getElementById('chat-active-status');
    const companyEl = document.getElementById('chat-active-company');
    const ticketEl = document.getElementById('chat-active-ticket');
    const cust = data.customers.find((c) => c.id === thread.customerId);
    if (nameEl) nameEl.textContent = thread.customerName;
    if (statusEl) statusEl.textContent = thread.online ? '● Online now' : '○ Offline (Last seen recently)';
    if (companyEl) companyEl.textContent = cust ? cust.company : '';
    if (ticketEl) ticketEl.textContent = thread.ticketRef || 'General';
    box.replaceChildren();

    const mySide = session?.role === 'customer' ? 'customer' : 'agent';
    thread.messages.forEach((m) => {
      const isOutgoing = m.sender === mySide;
      box.appendChild(SP.el('div', { className: `chat-bubble ${isOutgoing ? 'outgoing' : 'incoming'}` }, [
        SP.el('div', { text: m.text }),
        SP.el('div', { className: 'chat-bubble-meta' }, [
          SP.el('span', { text: m.author }),
          SP.el('span', { text: SP.formatDate(m.timestamp) })
        ])
      ]));
    });

    box.scrollTop = box.scrollHeight;
  }

  function renderChatView() {
    renderThreadsList();
    renderActiveMessages();
  }

  function initChatModule() {
    document.getElementById('chat-search-input')?.addEventListener('input', renderThreadsList);

    const chatForm = document.getElementById('chat-form');
    const chatInput = document.getElementById('chat-input');
    const emojiBtn = document.getElementById('chat-emoji-btn');
    const emojiTray = document.getElementById('chat-emoji-tray');

    emojiBtn?.addEventListener('click', () => {
      if (emojiTray) emojiTray.hidden = !emojiTray.hidden;
    });

    document.querySelectorAll('.emoji-pick-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!chatInput) return;
        chatInput.value += btn.dataset.emoji || '';
        if (emojiTray) emojiTray.hidden = true;
        chatInput.focus();
      });
    });

    document.getElementById('chat-attach-input')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file || !activeThreadId) return;
      const sizeKb = Math.max(1, Math.round(file.size / 1024));
      sendMessage(activeThreadId, `📎 Attached file: ${file.name} (${sizeKb} KB)`);
      e.target.value = '';
    });

    // Guard IME composition when pressing Enter
    chatInput?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.isComposing) {
        e.preventDefault();
      }
    });

    chatForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!activeThreadId) return;
      const text = chatInput.value.trim();
      if (!text) return;
      sendMessage(activeThreadId, text);
      chatInput.value = '';
      chatInput.focus();
    });

    document.getElementById('chat-toggle-presence-btn')?.addEventListener('click', () => {
      const data = SP.getData();
      const thread = data.chatMessages.find((t) => t.threadId === activeThreadId);
      if (!thread) return;
      thread.online = !thread.online;
      SP.saveData();
      renderChatView();
      SP.showToast(`${thread.customerName} status set to ${thread.online ? 'Online' : 'Offline'}.`, 'info');
    });
  }

  document.addEventListener('DOMContentLoaded', initChatModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'chat') renderChatView();
  });

  global.sendMessage = sendMessage;
  global.SupportProChat = {
    renderChatView,
    sendMessage,
    getActiveThreadId: () => activeThreadId
  };
})(window);
