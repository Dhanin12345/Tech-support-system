/* ==========================================================================
   SupportPro – Knowledge Base & FAQs Module
   Articles CRUD, Search, Category Filter, Views, Likes, Troubleshooting Steps
   ========================================================================== */

(function (global) {
  'use strict';

  const SP = global.SupportPro;

  function renderKnowledgeBase() {
    const data = SP.getData();
    const session = SP.getSession();
    const canEdit = session?.role !== 'customer';

    const query = (document.getElementById('kb-search-input')?.value || '').trim().toLowerCase();
    const category = document.getElementById('kb-filter-category')?.value || 'all';

    const articles = data.knowledgeArticles.filter((art) => {
      const catMatch = category === 'all' || art.category === category;
      const queryMatch = !query ||
        art.title.toLowerCase().includes(query) ||
        art.summary.toLowerCase().includes(query) ||
        art.steps.some((s) => s.toLowerCase().includes(query));
      return catMatch && queryMatch;
    });

    const grid = document.getElementById('kb-articles-grid');
    if (grid) {
      grid.replaceChildren();
      if (!articles.length) {
        grid.appendChild(SP.el('div', { className: 'card empty-state' }, [
          SP.el('i', { className: 'fa-solid fa-book-open', 'aria-hidden': 'true' }),
          SP.el('p', { text: 'No knowledge articles match your search.' })
        ]));
      } else {
        articles.forEach((art) => {
          const cardActions = [
            SP.el('button', {
              type: 'button',
              className: 'btn btn-primary btn-sm',
              text: 'Read Guide',
              onClick: () => openArticleReader(art.id)
            }),
            SP.el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              title: 'Helpful',
              onClick: () => {
                art.likes = (art.likes || 0) + 1;
                SP.saveData();
                renderKnowledgeBase();
                SP.showToast('Marked article helpful!', 'success');
              }
            }, [
              SP.el('i', { className: 'fa-regular fa-thumbs-up', 'aria-hidden': 'true' }),
              SP.el('span', { text: ` ${art.likes || 0}` })
            ]),
            SP.el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-sm',
              title: 'Not helpful',
              onClick: () => {
                art.dislikes = (art.dislikes || 0) + 1;
                SP.saveData();
                renderKnowledgeBase();
                SP.showToast('Feedback noted for article.', 'info');
              }
            }, [
              SP.el('i', { className: 'fa-regular fa-thumbs-down', 'aria-hidden': 'true' }),
              SP.el('span', { text: ` ${art.dislikes || 0}` })
            ])
          ];

          if (canEdit) {
            cardActions.push(SP.el('button', {
              type: 'button',
              className: 'btn btn-secondary btn-icon',
              title: 'Edit article',
              'aria-label': `Edit ${art.title}`,
              onClick: () => openArticleModal(art.id)
            }, [SP.el('i', { className: 'fa-regular fa-pen-to-square', 'aria-hidden': 'true' })]));

            cardActions.push(SP.el('button', {
              type: 'button',
              className: 'btn btn-soft-danger btn-icon',
              title: 'Delete article',
              'aria-label': `Delete ${art.title}`,
              onClick: async () => {
                const ok = await SP.confirmDialog('Delete Article', `Delete article "${art.title}"?`);
                if (!ok) return;
                data.knowledgeArticles = data.knowledgeArticles.filter((k) => k.id !== art.id);
                SP.saveData();
                SP.addActivity(`Deleted KB article: ${art.title}`);
                renderKnowledgeBase();
              }
            }, [SP.el('i', { className: 'fa-regular fa-trash-can', 'aria-hidden': 'true' })]));
          }

          grid.appendChild(SP.el('article', { className: 'card kb-card' }, [
            SP.el('div', {}, [
              SP.el('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:0.5rem;' }, [
                SP.el('span', { className: 'badge status-new', text: art.category }),
                art.views >= 200 ? SP.el('span', { className: 'badge badge-critical', text: '★ Popular' }) : null
              ]),
              SP.el('h3', { className: 'kb-card-title', text: art.title }),
              SP.el('p', { className: 'section-desc', text: art.summary })
            ]),
            SP.el('div', {}, [
              SP.el('div', { className: 'kb-meta', style: 'margin-bottom:0.75rem;' }, [
                SP.el('span', { text: `${art.views} views` }),
                SP.el('span', { text: `${art.steps.length} steps • ${SP.formatDate(art.updatedAt, false)}` })
              ]),
              SP.el('div', { className: 'table-actions' }, cardActions)
            ])
          ]));
        });
      }
    }

    // FAQs Accordion
    const faqList = document.getElementById('kb-faq-list');
    if (faqList) {
      faqList.replaceChildren();
      data.faqs.forEach((f, idx) => {
        const det = SP.el('details', { className: 'faq-item', open: idx === 0 }, [
          SP.el('summary', { text: f.q }),
          SP.el('p', { text: f.a })
        ]);
        faqList.appendChild(det);
      });
    }
  }

  function openArticleReader(articleId) {
    const data = SP.getData();
    const art = data.knowledgeArticles.find((a) => a.id === articleId);
    const modal = document.getElementById('kb-read-modal');
    const body = document.getElementById('kb-read-body');
    if (!art || !modal || !body) return;

    art.views = (art.views || 0) + 1;
    SP.saveData();
    renderKnowledgeBase();

    document.getElementById('kb-read-title').textContent = art.title;
    body.replaceChildren();
    body.appendChild(SP.el('div', { className: 'kb-meta', style: 'margin-bottom:1rem;' }, [
      SP.el('span', { className: 'badge status-new', text: art.category }),
      SP.el('span', { text: `${art.views} views • ${art.likes} likes` })
    ]));
    body.appendChild(SP.el('p', { text: art.summary }));
    body.appendChild(SP.el('h3', { className: 'card-title', style: 'margin:1rem 0 0.5rem;', text: 'Troubleshooting Instructions' }));

    const ol = SP.el('ol', { style: 'padding-inline-start:1.25rem;display:flex;flex-direction:column;gap:0.5rem;' });
    art.steps.forEach((step) => ol.appendChild(SP.el('li', { text: step })));
    body.appendChild(ol);

    modal.showModal();
  }

  function openArticleModal(articleId = null) {
    const modal = document.getElementById('kb-modal');
    const form = document.getElementById('kb-form');
    if (!modal || !form) return;

    form.reset();
    const idInput = document.getElementById('kb-id');
    const titleEl = document.getElementById('kb-modal-title');

    if (articleId) {
      const art = SP.getData().knowledgeArticles.find((a) => a.id === articleId);
      if (!art) return;
      titleEl.textContent = 'Edit Knowledge Article';
      idInput.value = art.id;
      document.getElementById('kb-title-input').value = art.title;
      document.getElementById('kb-category-input').value = art.category;
      document.getElementById('kb-summary-input').value = art.summary;
      document.getElementById('kb-steps-input').value = art.steps.join('\n');
    } else {
      titleEl.textContent = 'Add Knowledge Article';
      idInput.value = '';
    }
    modal.showModal();
  }

  function initKnowledgeModule() {
    document.getElementById('kb-add-btn')?.addEventListener('click', () => openArticleModal(null));
    document.getElementById('kb-search-input')?.addEventListener('input', renderKnowledgeBase);
    document.getElementById('kb-filter-category')?.addEventListener('change', renderKnowledgeBase);

    document.getElementById('kb-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const title = document.getElementById('kb-title-input').value.trim();
      const category = document.getElementById('kb-category-input').value;
      const summary = document.getElementById('kb-summary-input').value.trim();
      const stepsRaw = document.getElementById('kb-steps-input').value.trim();

      if (!title || !summary || !stepsRaw) {
        SP.showToast('Please fill in title, summary, and troubleshooting steps.', 'warning');
        return;
      }

      const steps = stepsRaw.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
      const data = SP.getData();
      const id = document.getElementById('kb-id').value;

      if (id) {
        const art = data.knowledgeArticles.find((a) => a.id === id);
        if (art) {
          art.title = title;
          art.category = category;
          art.summary = summary;
          art.steps = steps;
          art.updatedAt = new Date().toISOString();
          SP.addActivity(`Updated KB article: ${title}`);
        }
        SP.showToast('Article updated.', 'success');
      } else {
        data.knowledgeArticles.unshift({
          id: `KB-${Date.now()}`,
          title,
          category,
          summary,
          steps,
          views: 1,
          likes: 0,
          updatedAt: new Date().toISOString()
        });
        SP.addActivity(`Published KB article: ${title}`);
        SP.showToast('Article published!', 'success');
      }

      SP.saveData();
      document.getElementById('kb-modal')?.close();
      renderKnowledgeBase();
    });
  }

  document.addEventListener('DOMContentLoaded', initKnowledgeModule);
  document.addEventListener('supportpro:viewchange', (e) => {
    if (e.detail.view === 'knowledge') renderKnowledgeBase();
  });

  global.SupportProKB = { renderKnowledgeBase };
})(window);
