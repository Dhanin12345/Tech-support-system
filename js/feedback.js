/* ==========================================================================
   SupportPro – Feedback & CSAT Surveys Module
   1-5 Star Ratings, Comments, Average Calculations, Feedback History
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;

  function renderFeedbackView() {
    const data = SP.getData();
    const session = SP.getSession();

    const nameInput = document.getElementById('fb-customer-name');
    if (nameInput && !nameInput.value && session) {
      nameInput.value = session.name;
    }

    const ticketSelect = document.getElementById('fb-ticket-id');
    if (ticketSelect) {
      ticketSelect.replaceChildren();
      ticketSelect.appendChild(SP.el('option', { value: '', text: 'General Support Experience' }));
      data.tickets.forEach((t) => {
        ticketSelect.appendChild(SP.el('option', { value: t.id, text: `${t.id} — ${t.title}` }));
      });
    }

    const total = data.feedback.length;
    const avg = total ? (data.feedback.reduce((s, f) => s + Number(f.rating), 0) / total) : 0;
    const positivePct = total ? Math.round((data.feedback.filter((f) => Number(f.rating) >= 4).length / total) * 100) : 0;

    const kpiBox = document.getElementById('feedback-kpis');
    if (kpiBox) {
      kpiBox.replaceChildren();
      [
        { label: 'Average Rating', value: `${avg.toFixed(1)} / 5.0` },
        { label: 'CSAT Score (4–5★)', value: `${positivePct}%` },
        { label: 'Total Surveys', value: String(total) }
      ].forEach((k) => {
        kpiBox.appendChild(SP.el('div', { className: 'kpi-card' }, [
          SP.el('div', {}, [
            SP.el('div', { className: 'kpi-label', text: k.label }),
            SP.el('div', { className: 'kpi-value', text: k.value })
          ])
        ]));
      });
    }

    const distBox = document.getElementById('feedback-distribution');
    if (distBox) {
      distBox.replaceChildren();
      [5, 4, 3, 2, 1].forEach((star) => {
        const count = data.feedback.filter((f) => Number(f.rating) === star).length;
        const pct = total ? Math.round((count / total) * 100) : 0;
        distBox.appendChild(SP.el('div', { className: 'rating-dist-row' }, [
          SP.el('span', { text: `${star} ★` }),
          SP.el('div', { className: 'rating-bar-track' }, [
            SP.el('div', { className: 'rating-bar-fill', style: `width:${pct}%` })
          ]),
          SP.el('span', { className: 'form-hint', text: `${count}` })
        ]));
      });
    }

    const filterVal = document.getElementById('fb-filter-rating')?.value || 'all';
    const filteredFeedback = data.feedback.filter((f) => {
      const r = Number(f.rating);
      if (filterVal === '5') return r === 5;
      if (filterVal === '4') return r === 4;
      if (filterVal === '3') return r <= 3;
      return true;
    });

    const list = document.getElementById('feedback-history-list');
    if (list) {
      list.replaceChildren();
      if (!filteredFeedback.length) {
        list.appendChild(SP.el('p', { className: 'form-hint', text: 'No feedback matches this filter.' }));
      } else {
        filteredFeedback.forEach((f) => {
          const stars = '★'.repeat(Number(f.rating)) + '☆'.repeat(5 - Number(f.rating));
          list.appendChild(SP.el('div', { className: 'activity-item' }, [
            SP.el('span', { className: 'activity-dot' }),
            SP.el('div', { style: 'flex:1;' }, [
              SP.el('div', { style: 'display:flex;justify-content:space-between;gap:0.5rem;' }, [
                SP.el('strong', { text: `${f.customerName}${f.ticketId ? ` (${f.ticketId})` : ''}` }),
                SP.el('span', { style: 'color:#F59E0B;font-weight:700;', text: stars })
              ]),
              SP.el('p', { className: 'activity-text', text: f.comment }),
              SP.el('span', { className: 'activity-time', text: SP.formatDate(f.createdAt) })
            ])
          ]));
        });
      }
    }
  }

  function initFeedbackModule() {
    const starBtns = document.querySelectorAll('#fb-star-rating .star-btn');
    const ratingInput = document.getElementById('fb-rating-value');

    function setStars(val) {
      ratingInput.value = String(val);
      starBtns.forEach((btn) => {
        btn.classList.toggle('active', Number(btn.dataset.star) <= val);
      });
    }

    starBtns.forEach((btn) => {
      btn.addEventListener('click', () => setStars(Number(btn.dataset.star)));
    });

    document.getElementById('fb-filter-rating')?.addEventListener('change', renderFeedbackView);

    document.getElementById('feedback-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const customerName = document.getElementById('fb-customer-name').value.trim();
      const ticketId = document.getElementById('fb-ticket-id').value;
      const rating = Number(ratingInput.value) || 5;
      const comment = document.getElementById('fb-comment').value.trim();

      if (!customerName || !comment) {
        SP.showToast('Please enter your name and feedback comment.', 'warning');
        return;
      }

      const data = SP.getData();
      data.feedback.unshift({
        id: `FB-${Date.now()}`,
        customerName,
        ticketId,
        rating,
        comment,
        createdAt: new Date().toISOString()
      });

      SP.saveData();
      SP.addActivity(`Received ${rating}-star feedback from ${customerName}`);
      SP.refreshAllViews();
      document.getElementById('fb-comment').value = '';
      setStars(5);
      renderFeedbackView();
      SP.showToast('Thank you for your feedback!', 'success');
    });
  }

  document.addEventListener('DOMContentLoaded', initFeedbackModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'feedback') renderFeedbackView();
  });

  global.SupportProFeedback = { renderFeedbackView };
})(window);
