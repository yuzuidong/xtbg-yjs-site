(() => {
  const root = document.getElementById('qa-app');
  const raw = window.XTBG_FAQ_DATA;
  if (!root || !raw) return;

  // Deep-clone baseline data so TRS incremental overrides can mutate safely
  const data = JSON.parse(JSON.stringify(raw));

  // Merge optional TRS WCM dynamic override items (<div id="trs-faq-feed" hidden>)
  // Convention for editors in TRS channel "培养与学位问答":
  //   Title "[Q1.2] 问题标题"    -> override existing Q1.2
  //   Title "[NEW:S3] 问题标题"  -> append new Q&A to stage S3
  //   Title "[HIDE:Q1.3]"        -> hide Q1.3 from public page
  function applyTrsOverrides() {
    const feed = document.getElementById('trs-faq-feed');
    if (!feed) return;
    const nodes = feed.querySelectorAll('[data-trs-faq-item]');
    if (!nodes.length) return;

    const findItem = (id) => {
      for (const st of data.stages) {
        const idx = st.items.findIndex(x => x.id === id);
        if (idx !== -1) return { st, idx, item: st.items[idx] };
      }
      return null;
    };

    nodes.forEach(node => {
      const rawTitle = (node.getAttribute('data-title') || '').trim();
      if (!rawTitle) return;

      const hideM = rawTitle.match(/^\[HIDE:(Q\d+\.\d+)\]/i);
      if (hideM) {
        const hit = findItem(hideM[1].toUpperCase());
        if (hit) hit.st.items.splice(hit.idx, 1);
        return;
      }

      const answer = (node.querySelector('.trs-faq-answer')?.textContent || '').trim();
      const points = Array.from(node.querySelectorAll('.trs-faq-points li'))
        .map(li => li.textContent.trim()).filter(Boolean);
      const caution = (node.querySelector('.trs-faq-caution')?.textContent || '').trim();
      const policyRef = (node.querySelector('.trs-faq-ref')?.textContent || '').trim();
      const tagsRaw = (node.getAttribute('data-tags') || '').trim();
      const tags = tagsRaw ? tagsRaw.split(/[,，、\s]+/).filter(Boolean) : [];

      const ovM = rawTitle.match(/^\[(Q\d+\.\d+)\]\s*(.+)$/i);
      if (ovM) {
        const id = ovM[1].toUpperCase();
        const hit = findItem(id);
        if (hit) {
          if (ovM[2].trim()) hit.item.question = ovM[2].trim();
          if (answer) hit.item.answer = answer;
          if (points.length) hit.item.points = points;
          if (caution) hit.item.caution = caution;
          if (policyRef) hit.item.policy_ref = policyRef;
          if (tags.length) hit.item.tags = tags;
        }
        return;
      }

      const newM = rawTitle.match(/^\[NEW:(S[1-5])\]\s*(.+)$/i);
      if (newM && answer) {
        const st = data.stages.find(s => s.id === newM[1].toUpperCase());
        if (st) {
          const nextNum = st.items.length + 1;
          st.items.push({
            id: `Q${st.id.slice(1)}.${nextNum}`,
            question: newM[2].trim(),
            answer,
            points,
            caution,
            policy_ref: policyRef || '研究生处最新通知',
            tags: tags.length ? tags : ['学硕', '博士']
          });
        }
      }
    });
  }

  applyTrsOverrides();

  const state = {
    view: 'ALL', // ALL | S1..S5 | POLICIES
    aud: '全部',
    query: '',
    expandAll: false,
    targetId: ''
  };

  const esc = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function fmtRich(text, q) {
    let s = esc(text)
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.+?)\*/g, '<em>$1</em>')
      .replace(/`(.+?)`/g, '<code>$1</code>');
    if (q) {
      const re = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
      s = s.replace(re, '<mark>$1</mark>');
    }
    return s;
  }

  const toastEl = document.getElementById('qa-toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 1800);
  }

  function copyLink(id) {
    const url = `${location.origin}${location.pathname}#${id}`;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(() => showToast(`已复制 ${id} 问答直达链接`)).catch(() => {});
    } else {
      const ta = document.createElement('textarea');
      ta.value = url;
      ta.style.cssText = 'position:fixed;opacity:0';
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand('copy'); showToast(`已复制 ${id} 问答直达链接`); } catch (_) {}
      document.body.removeChild(ta);
    }
  }

  function matchesItem(it) {
    if (state.aud !== '全部' && !(it.tags || []).includes(state.aud)) return false;
    if (state.query) {
      const hay = [
        it.id, it.question, it.answer,
        ...(it.points || []), it.caution || '', it.policy_ref || '', ...(it.tags || [])
      ].join(' ').toLowerCase();
      return hay.includes(state.query.toLowerCase());
    }
    return true;
  }

  function renderMatrix() {
    const tbody = document.getElementById('qa-matrix-body');
    if (!tbody) return;
    tbody.innerHTML = data.quick_matrix.map(r => `
      <tr>
        <td>${esc(r.type)}</td>
        <td>${esc(r.duration)}</td>
        <td>${esc(r.credits)}</td>
        <td>${esc(r.proposal)}</td>
        <td>${esc(r.midterm)}</td>
        <td>${esc(r.review_defense)}</td>
        <td>${esc(r.degree_req)}</td>
        <td>${esc(r.doc_no)}</td>
      </tr>
    `).join('');
  }

  function renderNav() {
    const nav = document.getElementById('qa-stage-nav');
    const total = data.stages.reduce((acc, s) => acc + s.items.length, 0);
    const totalEl = document.getElementById('qa-total-count');
    if (totalEl) totalEl.textContent = String(total);

    const btns = [
      { id: 'ALL', label: '全部环节', cnt: total },
      ...data.stages.map(s => ({ id: s.id, label: `${s.step} ${s.short}`, cnt: s.items.length })),
      { id: 'POLICIES', label: '现行制度依据', cnt: data.policies.length }
    ];
    nav.innerHTML = btns.map(b => `
      <button type="button" class="qa-stage-btn${state.view === b.id ? ' is-active' : ''}" data-view="${b.id}" aria-pressed="${state.view === b.id}">
        ${esc(b.label)}<span class="qa-cnt">${b.cnt}</span>
      </button>
    `).join('');

    document.querySelectorAll('.qa-flow-node').forEach(node => {
      const jump = node.getAttribute('data-jump');
      node.classList.toggle('is-active', state.view === jump);
    });
  }

  function renderAud() {
    const bar = document.getElementById('qa-aud-bar');
    const tags = ['全部', ...(data.meta.audience_tags || [])];
    bar.innerHTML = '<span>适用对象：</span>' + tags.map(a => `
      <button type="button" class="qa-aud-pill${state.aud === a ? ' is-active' : ''}" data-aud="${esc(a)}" aria-pressed="${state.aud === a}">${esc(a)}</button>
    `).join('');
  }

  function renderIndex() {
    const grid = document.getElementById('qa-index-grid');
    if (!grid) return;
    grid.innerHTML = data.stages.map(st => `
      <div class="qa-index-group">
        <h3>${esc(st.step)} ${esc(st.short)}</h3>
        <div class="qa-index-links">
          ${st.items.map(it => `<a class="qa-index-link" href="#${esc(it.id)}"><span class="qa-index-id">${esc(it.id)}</span><span>${esc(it.question)}</span></a>`).join('')}
        </div>
      </div>
    `).join('');
  }

  function syncSearchMode() {
    const isSearching = Boolean(state.query);
    root.classList.toggle('is-searching', isSearching);
    const bar = document.getElementById('qa-search-focus-bar');
    if (bar) bar.hidden = !isSearching;
  }

  function resetAllFilters() {
    state.view = 'ALL';
    state.aud = '全部';
    state.query = '';
    state.targetId = '';
    const input = document.getElementById('qa-search-input');
    const cBtn = document.getElementById('qa-clear-btn');
    if (input) input.value = '';
    if (cBtn) cBtn.style.display = 'none';
    syncSearchMode();
    renderNav();
    renderAud();
    renderMain();
  }

  function renderMain() {
    const container = document.getElementById('qa-content');
    const statusEl = document.getElementById('qa-status-line');

    if (state.view === 'POLICIES') {
      if (statusEl) statusEl.textContent = `当前展示现行制度目录，共 ${data.policies.length} 份文件`;
      container.innerHTML = `
        <div class="qa-policy-panel">
          <h2>依据现行制度文件目录（${data.policies.length} 份）</h2>
          <div class="qa-table-scroll" role="region" aria-label="现行制度文件目录" tabindex="0">
            <table class="qa-matrix" style="min-width:620px;">
              <thead><tr><th>文号</th><th>制度名称</th><th>适用范围与状态</th><th>发布日期</th></tr></thead>
              <tbody>
                ${data.policies.map(p => `<tr><td><code>${esc(p.no)}</code></td><td>《${esc(p.title)}》</td><td>${esc(p.scope)}</td><td>${esc(p.effective)}</td></tr>`).join('')}
              </tbody>
            </table>
          </div>
        </div>`;
      return;
    }

    const stages = state.view === 'ALL' ? data.stages : data.stages.filter(s => s.id === state.view);
    let shown = 0;
    const parts = [];

    for (const st of stages) {
      const items = st.items.filter(matchesItem);
      if (!items.length) continue;
      shown += items.length;
      parts.push(`
        <section class="qa-stage-sec" id="${st.id}" aria-labelledby="title-${st.id}">
          <div class="qa-stage-hdr">
            <span class="qa-stage-step">STAGE ${esc(st.step)}</span>
            <h2 class="qa-stage-title" id="title-${st.id}">${esc(st.name)}</h2>
          </div>
          <p class="qa-stage-desc">${esc(st.summary)}</p>
          <div class="qa-list">
            ${items.map(it => {
              const isOpen = state.expandAll || Boolean(state.query) || state.targetId === it.id;
              const isTarget = state.targetId === it.id;
              return `
                <article class="qa-item${isOpen ? ' is-open' : ''}${isTarget ? ' is-target' : ''}" id="${esc(it.id)}" data-id="${esc(it.id)}">
                  <button type="button" class="qa-head" aria-expanded="${isOpen}">
                    <span class="qa-chevron" aria-hidden="true">▸</span>
                    <span class="qa-id">${esc(it.id)}</span>
                    <span>
                      <span class="qa-q">${fmtRich(it.question, state.query)}</span>
                      <span class="qa-short-a">${fmtRich(it.answer, state.query)}</span>
                      <span class="qa-tags">${(it.tags || []).map(t => `<span class="qa-tag-chip">${esc(t)}</span>`).join('')}</span>
                    </span>
                  </button>
                  <div class="qa-body">
                    ${it.points && it.points.length ? `<ul class="qa-points">${it.points.map(p => `<li>${fmtRich(p, state.query)}</li>`).join('')}</ul>` : ''}
                    ${it.caution ? `<div class="qa-caution"><strong>提醒：</strong>${fmtRich(it.caution, state.query)}</div>` : ''}
                    <div class="qa-foot">
                      <span><strong>制度依据：</strong>${fmtRich(it.policy_ref || '', state.query)}</span>
                      <button type="button" class="qa-link-btn" data-copy-link="${esc(it.id)}">复制直达链接</button>
                    </div>
                  </div>
                </article>`;
            }).join('')}
          </div>
        </section>
      `);
    }

    if (statusEl) {
      const total = data.stages.reduce((acc, s) => acc + s.items.length, 0);
      statusEl.textContent = shown === total
        ? `共 ${total} 条培养与学位高频问答，点击条目展开细则与依据`
        : `已筛选出 ${shown} 条问答（共 ${total} 条）`;
    }

    container.innerHTML = shown
      ? parts.join('')
      : `<div class="qa-empty">
          <p>没有找到匹配的问答${state.query ? `（关键词“<strong>${esc(state.query)}</strong>”）` : ''}。</p>
          <div class="qa-empty-actions">
            <button type="button" class="qa-empty-btn" data-qa-reset="all">清空筛选，查看全部问答</button>
            ${state.query ? '<button type="button" class="qa-empty-btn is-ghost" data-qa-reset="query">仅清空关键词</button>' : ''}
            <a class="qa-empty-link" href="yjs_lxwm.html">联系研究生处 →</a>
          </div>
        </div>`;
  }

  function applyHash(scrollToTarget) {
    const hash = decodeURIComponent((location.hash || '').replace(/^#/, '')).trim();
    if (!hash) return;
    if (/^S[1-5]$/i.test(hash)) {
      state.view = hash.toUpperCase();
      state.targetId = '';
      renderNav();
      renderMain();
      if (scrollToTarget) {
        const el = document.getElementById('qa-stage-nav');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    } else if (/^Q\d+\.\d+$/i.test(hash)) {
      const qid = hash.toUpperCase();
      state.view = 'ALL';
      state.aud = '全部';
      state.query = '';
      state.targetId = qid;
      const input = document.getElementById('qa-search-input');
      const cBtn = document.getElementById('qa-clear-btn');
      if (input) input.value = '';
      if (cBtn) cBtn.style.display = 'none';
      const idxDrawer = document.getElementById('qa-index-drawer');
      if (idxDrawer) idxDrawer.open = false;
      syncSearchMode();
      renderNav();
      renderAud();
      renderMain();
      if (scrollToTarget) {
        const el = document.getElementById(qid);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } else if (hash.toUpperCase() === 'POLICIES') {
      state.view = 'POLICIES';
      renderNav();
      renderMain();
    }
  }

  // Event bindings
  document.getElementById('qa-stage-nav').addEventListener('click', (e) => {
    const btn = e.target.closest('.qa-stage-btn');
    if (!btn) return;
    state.view = btn.dataset.view;
    state.targetId = '';
    renderNav();
    renderMain();
  });

  document.getElementById('qa-aud-bar').addEventListener('click', (e) => {
    const btn = e.target.closest('.qa-aud-pill');
    if (!btn) return;
    state.aud = btn.dataset.aud;
    if (state.view === 'POLICIES') state.view = 'ALL';
    state.targetId = '';
    renderNav();
    renderAud();
    renderMain();
  });

  document.querySelectorAll('.qa-flow-node').forEach(node => {
    node.addEventListener('click', () => {
      state.view = node.getAttribute('data-jump');
      state.targetId = '';
      renderNav();
      renderMain();
      const target = document.getElementById('qa-content');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  });

  const qInput = document.getElementById('qa-search-input');
  const clearBtn = document.getElementById('qa-clear-btn');
  const restoreBtn = document.getElementById('qa-restore-overview');
  function clearQueryOnly() {
    state.query = '';
    if (qInput) qInput.value = '';
    if (clearBtn) clearBtn.style.display = 'none';
    syncSearchMode();
    renderMain();
  }
  if (qInput) {
    qInput.addEventListener('input', (e) => {
      state.query = e.target.value.trim();
      if (clearBtn) clearBtn.style.display = state.query ? 'block' : 'none';
      if (state.view === 'POLICIES') {
        state.view = 'ALL';
        renderNav();
      }
      syncSearchMode();
      renderMain();
    });
    qInput.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && qInput.value) {
        e.preventDefault();
        clearQueryOnly();
      }
    });
  }
  if (clearBtn) {
    clearBtn.addEventListener('click', () => {
      clearQueryOnly();
      if (qInput) qInput.focus();
    });
  }
  if (restoreBtn) {
    restoreBtn.addEventListener('click', () => {
      clearQueryOnly();
      if (qInput) qInput.focus();
    });
  }

  const expandBtn = document.getElementById('qa-expand-btn');
  if (expandBtn) {
    expandBtn.addEventListener('click', () => {
      state.expandAll = !state.expandAll;
      expandBtn.classList.toggle('is-on', state.expandAll);
      expandBtn.textContent = state.expandAll ? '收起全部细则' : '展开全部细则';
      renderMain();
    });
  }

  document.getElementById('qa-content').addEventListener('click', (e) => {
    const resetEl = e.target.closest('[data-qa-reset]');
    if (resetEl) {
      if (resetEl.getAttribute('data-qa-reset') === 'query') clearQueryOnly();
      else resetAllFilters();
      if (qInput) qInput.focus();
      return;
    }
    const copyBtn = e.target.closest('[data-copy-link]');
    if (copyBtn) {
      e.stopPropagation();
      copyLink(copyBtn.getAttribute('data-copy-link'));
      return;
    }
    const head = e.target.closest('.qa-head');
    if (head) {
      const item = head.closest('.qa-item');
      const open = item.classList.toggle('is-open');
      head.setAttribute('aria-expanded', String(open));
    }
  });

  window.addEventListener('hashchange', () => applyHash(true));

  renderMatrix();
  renderIndex();
  renderNav();
  renderAud();
  syncSearchMode();
  renderMain();
  applyHash(true);
})();
