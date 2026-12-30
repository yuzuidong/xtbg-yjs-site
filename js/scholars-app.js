/* XTBG 西园学子专有模块（按需动态加载，由 portal.js 壳入口触发） */
(() => {
  const core = window.__XTBG_CORE__;
  if (!core) return;
  const { bindEscapeClear, resolveSitePath } = core;

  (() => {
    function directory(filter, attribute, statusId, toggleId, limit, noun) {
      const buttons = [...document.querySelectorAll(`[${filter}]`)];
      const rows = [...document.querySelectorAll(`[${attribute}]`)];
      if (!buttons.length || !rows.length) return;
      const status = document.getElementById(statusId);
      const toggle = document.getElementById(toggleId);
      const search = attribute === 'data-scholar-cat' && document.getElementById('story-search');
      const international = document.getElementById('story-international');
      const reset = document.getElementById('story-reset');
      const normalize = value => value.normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase();
      let expanded = false;
      let group = 'all';

      function clearFilters() {
        group = 'all';
        expanded = false;
        if (search) {
          search.value = '';
          international.checked = false;
        }
      }

      if (search) {
        rows.forEach(row => { row._searchText = normalize(row.textContent || ''); });
      }

      function render() {
        const query = search && normalize(search.value);
        const tokens = search && search.value.trim()
          ? search.value.trim().split(/\s+/).map(normalize).filter(Boolean)
          : [];
        const pool = search ? rows.filter(row =>
          (!international.checked || row.getAttribute(attribute) === 'international') &&
          (!tokens.length || tokens.every(tok => (row._searchText || '').includes(tok)))
        ) : rows;
        const includes = (row, topic) => topic === 'all' ||
          (row.dataset.scholarTopics || row.getAttribute(attribute)).split(/\s+/).includes(topic);
        const matches = pool.filter(row => includes(row, group));
        const filtered = group !== 'all' || (search && (query || international.checked));
        const canExpand = !filtered && matches.length > limit;
        const visible = new Set(canExpand && !expanded ? matches.slice(0, limit) : matches);
        rows.forEach(row => { row.hidden = !visible.has(row); });
        buttons.forEach(button => {
          const active = button.getAttribute(filter) === group;
          button.classList.toggle('active', active);
          button.setAttribute('aria-pressed', String(active));
          if (search) {
            button.querySelector('.sf-num').textContent = pool.filter(row => includes(row, button.getAttribute(filter))).length;
          }
        });
        status.textContent = visible.size < matches.length
          ? `已显示 ${visible.size} 位，共 ${matches.length} 位${noun}`
          : `共 ${matches.length} 位${noun}`;
        if (search) {
          reset.parentElement.hidden = !filtered;
          const labels = [];
          if (group !== 'all') labels.push(buttons.find(button => button.getAttribute(filter) === group).firstChild.textContent);
          if (international.checked) labels.push('国际学子');
          labels.push(matches.length ? `${matches.length} 位学子` : '未找到匹配的学子');
          status.textContent = labels.join(' · ');
        }
        toggle.hidden = !canExpand;
        toggle.setAttribute('aria-expanded', String(expanded));
        if (canExpand) toggle.textContent = expanded ? `收起，只看前 ${limit} 位 ↑` : `查看其余 ${matches.length - limit} 位${noun} ↓`;
      }

      if (search) {
        const options = document.querySelector('.story-options');
        const menus = [...document.querySelectorAll('.story-nav details')];
        const wide = matchMedia('(min-width: 1051px)');
        function layout() {
          options.open = wide.matches;
          menus.forEach(menu => { menu.open = wide.matches; });
        }
        layout();
        wide.addEventListener('change', layout);
        search.hidden = false;
        options.hidden = false;
        menus.forEach(menu => menu.addEventListener('click', event => {
          if (wide.matches) return;
          if (event.target.closest('a')) menu.open = false;
          menus.forEach(other => { if (other !== menu) other.open = false; });
        }));
        search.addEventListener('input', render);
        bindEscapeClear(search, render);
        international.addEventListener('change', render);
        reset.addEventListener('click', () => {
          clearFilters();
          render();
          search.focus();
        });
      }

      buttons.forEach(button => button.addEventListener('click', () => {
        group = button.getAttribute(filter);
        expanded = false;
        render();
      }));
      toggle.addEventListener('click', () => {
        expanded = !expanded;
        render();
        if (expanded) {
          rows[limit].setAttribute('tabindex', '-1');
          rows[limit].focus({preventScroll: true});
          rows[limit].scrollIntoView({block:'start'});
        } else {
          toggle.scrollIntoView({block:'center'});
        }
      });

      function reveal() {
        const target = document.getElementById(location.hash.slice(1));
        if (!rows.includes(target)) return;
        if (target.hidden) {
          clearFilters();
          expanded = rows.indexOf(target) >= limit;
          render();
        }
        const det = target.querySelector('details.scholar-details');
        if (det) det.open = true;
        target.scrollIntoView({behavior:'instant', block:'start'});
      }
      render();
      reveal();
      window.addEventListener('hashchange', reveal);
    }
    directory('data-lineage-unit', 'data-lineage-row-unit', 'lineage-status', 'lineage-toggle-btn', 10, '导师');

    // TRS 西园学子子栏目（xyxz）增量合并覆盖引擎：零扩展字段支持新增、同名覆盖（留空沿用旧基线）与隐藏撤稿
    (function mergeTrsScholarUpdates() {
      const pool = document.getElementById('trs-scholar-updates');
      const grid = document.querySelector('.scholars-grid');
      if (!pool || !grid) return;
      const entries = [...pool.querySelectorAll('.trs-scholar-entry')];
      if (!entries.length) return;

      const SECTOR_META = {
        academia: { label: '高校与院所', cat: 'academic', eyebrow: '学术研究 · 高校与院所' },
        xtbg: { label: '留园导师', cat: 'academic', eyebrow: '留园传承 · 科研一线' },
        conservation: { label: '保护与科普', cat: 'practice', eyebrow: '保护与科普 · 实践一线' },
        global: { label: '海外与国际', cat: 'academic', eyebrow: '国际学术 · 全球舞台' },
        governance: { label: '治理与智库', cat: 'practice', eyebrow: '生态治理 · 政务与智库' },
        industry: { label: '产业与出版', cat: 'practice', eyebrow: '科技产业 · 跨界实践' },
      };

      const cleanAttr = v => {
        const s = String(v || '').replace(/\s+/g, ' ').trim();
        if (!s || /^<trs_/i.test(s) || s.includes('<trs_')) return '';
        return s;
      };
      const normNameKey = s => String(s || '')
        .replace(/[（(][^）)]*[）)]/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .toLowerCase();
      const shortHash = str => {
        let h = 2166136261;
        for (let i = 0; i < str.length; i++) {
          h ^= str.charCodeAt(i);
          h = Math.imul(h, 16777619);
        }
        return (h >>> 0).toString(16).padStart(8, '0');
      };
      const parseSector = tokens => {
        for (const raw of tokens) {
          const t = raw.toLowerCase();
          if (/留园|博士后|xtbg/.test(t)) return 'xtbg';
          if (/保护|科普|植物园|公益|conservation/.test(t)) return 'conservation';
          if (/海外|国际机构|海外高校|global/.test(t)) return 'global';
          if (/党政|治理|智库|政府|政务|governance/.test(t)) return 'governance';
          if (/产业|科技产业|出版|企业|industry/.test(t)) return 'industry';
          if (/高校|院所|科研院所|academia/.test(t)) return 'academia';
        }
        return '';
      };
      const parseYear = (cohort, fallbackDate) => {
        const m = String(cohort || '').match(/(19[89]\d|20\d{2})/);
        if (m) return m[1];
        const dm = String(fallbackDate || '').match(/(19[89]\d|20\d{2})/);
        return dm ? dm[1] : '9999';
      };

      // 索引已有基线卡片（按标准化核心姓名）
      const existingByKey = new Map();
      [...grid.querySelectorAll('article.scholar-card[data-scholar-sector]')].forEach(card => {
        const h3 = card.querySelector('h3');
        const key = normNameKey(h3 ? h3.textContent : '');
        if (key) existingByKey.set(key, card);
      });

      const featuredGrid = document.querySelector('#scholar-featured-band .scholar-featured-grid');
      const buildFeaturedButton = (id, name, cohort, sector, sectorLabel, lead, blurb, photo) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'scholar-feat-card';
        btn.setAttribute('data-open-scholar', id);
        btn.setAttribute('data-sector', sector);
        if (!photo) btn.classList.add('is-text-only');
        if (photo) {
          const fig = document.createElement('span');
          fig.className = 'feat-portrait';
          const img = document.createElement('img');
          img.src = photo;
          img.alt = `${name}肖像`;
          img.loading = 'lazy';
          img.decoding = 'async';
          fig.appendChild(img);
          btn.appendChild(fig);
        }
        const body = document.createElement('span');
        body.className = 'feat-body';
        const spKicker = document.createElement('span');
        spKicker.className = 'feat-kicker';
        spKicker.textContent = [sectorLabel, cohort].filter(Boolean).join(' · ');
        const stName = document.createElement('strong');
        stName.className = 'feat-name';
        stName.textContent = name;
        const spLead = document.createElement('span');
        spLead.className = 'feat-lead';
        spLead.textContent = lead;
        const spBlurb = document.createElement('span');
        spBlurb.className = 'feat-blurb';
        spBlurb.textContent = blurb;
        body.append(spKicker, stName, spLead, spBlurb);
        btn.appendChild(body);
        return btn;
      };
      const pinnedRecords = new Map();

      // TRS 默认列表新稿与置顶稿在前；先记录原始顺序序号，再倒序合并字段（保证最新同名稿生效）
      const indexedEntries = entries.map((entry, idx) => ({ entry, order: idx }));
      indexedEntries.slice().reverse().forEach(({ entry, order }) => {
        const name = cleanAttr(entry.getAttribute('data-name'));
        if (!name) return;
        const key = normNameKey(name);
        if (!key) return;

        const topRaw = cleanAttr(entry.getAttribute('data-top'));
        const topPri = /^\d+$/.test(topRaw) ? parseInt(topRaw, 10) : 0;
        const cohortRaw = cleanAttr(entry.getAttribute('data-cohort'));
        const kwRaw = cleanAttr(entry.getAttribute('data-keywords'));
        const shortRaw = cleanAttr(entry.getAttribute('data-short'));
        const roleRaw = cleanAttr(entry.getAttribute('data-role'));
        const sourceRaw = cleanAttr(entry.getAttribute('data-source-url'));
        const dateRaw = cleanAttr(entry.getAttribute('data-date'));
        const picRaw = cleanAttr(entry.getAttribute('data-picture')) || cleanAttr(entry.getAttribute('data-cover'));

        const kwTokens = [kwRaw, shortRaw]
          .join('|')
          .split(/[|｜、,，;；]+/)
          .map(s => s.trim())
          .filter(Boolean);

        const existing = existingByKey.get(key) || null;

        // 撤稿/隐藏指令：关键词包含 隐藏 / 下架 / 删除
        if (kwTokens.some(t => /^(隐藏|下架|删除|hide|remove)$/i.test(t))) {
          if (existing) {
            const oldId = existing.id;
            existing.remove();
            existingByKey.delete(key);
            if (featuredGrid && oldId) {
              const oldFeat = featuredGrid.querySelector(`.scholar-feat-card[data-open-scholar="${oldId}"]`);
              if (oldFeat) oldFeat.remove();
            }
          }
          return;
        }

        // 解析正文区块
        const bodyEl = entry.querySelector('.trs-scholar-body');
        let bodyImg = '';
        let lead = '';
        const bioParts = [];
        let quoteText = '';
        let anchorText = '';
        let advisorText = '';
        const pathSteps = [];
        const extLinks = [];

        if (bodyEl) {
          const firstImg = bodyEl.querySelector('img[src]');
          if (firstImg) bodyImg = cleanAttr(firstImg.getAttribute('src'));

          const bq = bodyEl.querySelector('blockquote');
          if (bq && bq.textContent.trim()) quoteText = bq.textContent.trim();

          bodyEl.querySelectorAll('ul li, ol li').forEach(li => {
            const t = li.textContent.replace(/\s+/g, ' ').trim();
            if (t) pathSteps.push(t);
          });

          const blocks = [...bodyEl.querySelectorAll('p, div')].filter(el =>
            !el.closest('blockquote, ul, ol') && !el.querySelector('p, div, ul, ol')
          );
          const candidateBlocks = blocks.length ? blocks : [bodyEl];

          candidateBlocks.forEach(el => {
            const rawText = el.textContent.replace(/\s+/g, ' ').trim();
            if (!rawText) return;
            if (/^(导语|一句话导语)[：:]/.test(rawText)) {
              lead = rawText.replace(/^(导语|一句话导语)[：:]\s*/, '').trim();
              return;
            }
            if (/^(研究与足迹|研究方向|研究领域)[：:]/.test(rawText)) {
              anchorText = rawText.replace(/^(研究与足迹|研究方向|研究领域)[：:]\s*/, '').trim();
              return;
            }
            if (/^(指导教师|导师)[：:]/.test(rawText)) {
              advisorText = rawText.replace(/^(指导教师|导师)[：:]\s*/, '').trim();
              return;
            }
            if (/^(成长路径|经历|履历)[：:]/.test(rawText)) {
              rawText.replace(/^(成长路径|经历|履历)[：:]\s*/, '')
                .split(/[;；\n]+/)
                .map(s => s.trim())
                .filter(Boolean)
                .forEach(s => pathSteps.push(s));
              return;
            }
            if (/^(延伸阅读|参考链接|个人主页|资料来源)[：:]/.test(rawText)) {
              el.querySelectorAll('a[href]').forEach(a => {
                const href = cleanAttr(a.getAttribute('href'));
                const label = a.textContent.trim() || '相关主页';
                if (/^https?:\/\//i.test(href)) extLinks.push({ label, href });
              });
              const plainUrl = rawText.match(/https?:\/\/[^\s]+/i);
              if (!extLinks.length && plainUrl) {
                extLinks.push({ label: '权威主页与报道', href: plainUrl[0] });
              }
              return;
            }
            // 第一段如果是加粗短句则作导语
            const strong = el.querySelector('strong, b');
            if (!lead && strong && strong.textContent.trim() === rawText && rawText.length <= 54) {
              lead = rawText;
              return;
            }
            if (!lead && !bioParts.length && rawText.length <= 44 && /[？?！!]$/.test(rawText)) {
              lead = rawText;
              return;
            }
            bioParts.push(rawText);
          });
        }

        // 从关键词解析导师与特征标记（同时兼容原生 TRS 置顶 docorderpri > 0 与关键词 置顶/精选/本期选读）
        let isPinned = topPri > 0;
        let isIntl = /籍/.test(cohortRaw);
        kwTokens.forEach(tok => {
          if (/^(置顶|精选|本期选读|代表|代表群像|top|pinned|featured)$/i.test(tok)) { isPinned = true; return; }
          if (/^(国际|外籍|国际学子|international)$/i.test(tok)) { isIntl = true; return; }
          if (/^(导师|指导教师)[：:]/.test(tok)) {
            advisorText = advisorText || tok.replace(/^(导师|指导教师)[：:]\s*/, '').trim();
            return;
          }
          if (!parseSector([tok]) && !advisorText && tok.length <= 24) {
            advisorText = tok;
          }
        });

        // 从 docsource 提取外链（支持 "标题|https://..." 或纯 URL）
        if (sourceRaw) {
          const mUrl = sourceRaw.match(/(https?:\/\/[^\s|｜]+)/i);
          if (mUrl) {
            const labelPart = sourceRaw.replace(mUrl[0], '').replace(/[|｜:：\s]+/g, '').trim();
            extLinks.unshift({ label: labelPart || '个人主页与报道', href: mUrl[0] });
          }
        }

        // 计算合并后的完整字段（覆盖旧人时，后台留空字段自动沿用旧基线）
        const oldSector = existing ? (existing.getAttribute('data-scholar-sector') || 'academia') : 'academia';
        const sector = parseSector(kwTokens) || oldSector;
        const meta = SECTOR_META[sector] || SECTOR_META.academia;
        const oldCat = existing ? (existing.getAttribute('data-scholar-cat') || meta.cat) : meta.cat;
        const cat = isIntl ? 'international' : (oldCat === 'international' && existing && !kwTokens.length ? 'international' : meta.cat);

        const oldCohort = existing && existing.querySelector('.scholar-cohort') ? existing.querySelector('.scholar-cohort').textContent.trim() : '';
        const cohort = cohortRaw || oldCohort || '西园学子';

        const oldRole = existing && existing.querySelector('.scholar-ledger-role') ? existing.querySelector('.scholar-ledger-role').textContent.trim() : '';
        const role = roleRaw || oldRole;

        const oldPhoto = existing ? (existing.getAttribute('data-scholar-photo') || '') : '';
        const photo = picRaw || bodyImg || oldPhoto;

        const oldLead = existing && existing.querySelector('.story-lead') ? existing.querySelector('.story-lead').textContent.trim() : '';
        let oldBio = '';
        if (existing) {
          const hl = existing.querySelector('.scholar-highlight');
          if (hl) {
            const clone = hl.cloneNode(true);
            const st = clone.querySelector('.story-lead');
            if (st) st.remove();
            oldBio = clone.textContent.trim();
          }
        }
        const finalLead = lead || oldLead;
        const finalBio = bioParts.join(' ') || oldBio || role;

        const oldQuoteEl = existing ? existing.querySelector('.scholar-quote') : null;
        const oldQuoteHtml = oldQuoteEl ? oldQuoteEl.innerHTML.trim() : '';
        const finalQuote = quoteText;
        const useOldQuoteHtml = !quoteText && Boolean(oldQuoteHtml);

        const oldAnchor = existing && existing.querySelector('.scholar-anchor span:last-child')
          ? existing.querySelector('.scholar-anchor span:last-child').textContent.trim() : '';
        const finalAnchor = anchorText || oldAnchor;

        const oldSteps = existing ? [...existing.querySelectorAll('.scholar-path .scholar-step')].map(s => s.textContent.trim()).filter(Boolean) : [];
        const finalSteps = pathSteps.length ? pathSteps : oldSteps;

        const oldAdvEl = existing ? existing.querySelector('.scholar-advisors') : null;
        const cardId = (existing && existing.id) ? existing.id : ('scholar-trs-' + shortHash(key));

        const card = existing || document.createElement('article');
        card.className = 'scholar-card';
        card.id = cardId;
        card.setAttribute('tabindex', '-1');
        card.setAttribute('data-scholar-sector', sector);
        card.setAttribute('data-scholar-sector-label', meta.label);
        card.setAttribute('data-scholar-cat', cat);
        card.setAttribute('data-scholar-topics', cat === 'international' ? 'academic' : meta.cat);
        if (photo) card.setAttribute('data-scholar-photo', photo);
        else card.removeAttribute('data-scholar-photo');
        card.setAttribute('data-sort-year', parseYear(cohort, dateRaw));
        if (!existing) {
          card.setAttribute('data-trs-dynamic', '1');
        }

        // 重建卡片内部结构（严格匹配原有 DOM 规范，确保抽屉与二维码纪念卡 100% 兼容）
        card.textContent = '';
        const titleDiv = document.createElement('div');
        titleDiv.className = 'scholar-title';
        const h3 = document.createElement('h3');
        h3.textContent = name;
        const spCohort = document.createElement('span');
        spCohort.className = 'scholar-cohort';
        spCohort.textContent = cohort;
        const spPill = document.createElement('span');
        spPill.className = 'scholar-sector-pill';
        spPill.setAttribute('data-sector', sector);
        spPill.textContent = meta.label;
        titleDiv.append(h3, spCohort, spPill);
        card.appendChild(titleDiv);

        if (role) {
          const pRole = document.createElement('p');
          pRole.className = 'scholar-ledger-role';
          pRole.textContent = role;
          card.appendChild(pRole);
        }

        const pHl = document.createElement('p');
        pHl.className = 'scholar-highlight';
        if (finalLead) {
          const st = document.createElement('strong');
          st.className = 'story-lead';
          st.textContent = finalLead;
          pHl.appendChild(st);
        }
        if (finalBio) pHl.appendChild(document.createTextNode(finalBio));
        card.appendChild(pHl);

        if (finalQuote || useOldQuoteHtml) {
          const bq = document.createElement('blockquote');
          bq.className = 'scholar-quote';
          if (finalQuote) {
            bq.textContent = finalQuote;
          } else {
            bq.innerHTML = oldQuoteHtml;
          }
          card.appendChild(bq);
        }

        const det = document.createElement('details');
        det.className = 'scholar-details';
        const sum = document.createElement('summary');
        sum.textContent = '个人经历与相关资料';
        det.appendChild(sum);

        if (role) {
          const pDetRole = document.createElement('p');
          pDetRole.className = 'scholar-role';
          pDetRole.textContent = role;
          det.appendChild(pDetRole);
        }
        if (finalAnchor) {
          const anc = document.createElement('div');
          anc.className = 'scholar-anchor';
          const lbl = document.createElement('span');
          lbl.className = 'scholar-anchor-label';
          lbl.textContent = '研究与足迹';
          const val = document.createElement('span');
          val.textContent = finalAnchor;
          anc.append(lbl, val);
          det.appendChild(anc);
        }
        if (finalSteps.length) {
          const pathDiv = document.createElement('div');
          pathDiv.className = 'scholar-path';
          pathDiv.setAttribute('aria-label', '成长路径');
          finalSteps.forEach(stepText => {
            const st = document.createElement('span');
            st.className = 'scholar-step';
            st.textContent = stepText;
            pathDiv.appendChild(st);
          });
          det.appendChild(pathDiv);
        }

        // 导师与延伸阅读：后台提供了则按新数据构建，留空且覆盖旧人时完整沿用旧节点
        if (advisorText || extLinks.length) {
          const advDiv = document.createElement('div');
          advDiv.className = 'scholar-advisors';
          if (advisorText) {
            const s1 = document.createElement('span');
            s1.textContent = '指导教师：';
            const s2 = document.createElement('span');
            s2.className = 'scholar-adv-text';
            s2.textContent = advisorText;
            advDiv.append(s1, s2);
          } else if (oldAdvEl) {
            for (const n of [...oldAdvEl.childNodes]) {
              if (n.nodeType === 1 && n.classList && n.classList.contains('source-label')) break;
              advDiv.appendChild(n.cloneNode(true));
            }
          }
          if (extLinks.length) {
            const sl = document.createElement('span');
            sl.className = 'source-label';
            sl.textContent = '延伸阅读';
            advDiv.appendChild(sl);
            extLinks.forEach((lk, idx) => {
              if (idx > 0) advDiv.appendChild(document.createTextNode(' · '));
              const a = document.createElement('a');
              a.className = 'scholar-adv-link';
              a.href = lk.href;
              a.target = '_blank';
              a.rel = 'noopener noreferrer';
              a.textContent = lk.label.replace(/↗$/, '') + '\u2060↗';
              advDiv.appendChild(a);
            });
          } else if (oldAdvEl) {
            let copyExt = false;
            for (const n of [...oldAdvEl.childNodes]) {
              if (n.nodeType === 1 && n.classList && n.classList.contains('source-label')) copyExt = true;
              if (copyExt) advDiv.appendChild(n.cloneNode(true));
            }
          }
          det.appendChild(advDiv);
        } else if (oldAdvEl) {
          det.appendChild(oldAdvEl.cloneNode(true));
        }

        card.appendChild(det);
        if (!existing) {
          grid.appendChild(card);
          existingByKey.set(key, card);
        }

        // 更新默认本期选读中已有同名卡片；若该稿件在 TRS 勾选了「置顶」(docorderpri > 0) 或标了置顶/精选，记入置顶队列
        const blurb = (finalBio || role || '').slice(0, 66) + ((finalBio || '').length > 66 ? '…' : '');
        const existingFeat = featuredGrid ? featuredGrid.querySelector(`.scholar-feat-card[data-open-scholar="${cardId}"]`) : null;
        if (existingFeat) {
          existingFeat.replaceWith(buildFeaturedButton(cardId, name, cohort, sector, meta.label, finalLead || role, blurb, photo));
        }
        if (isPinned) {
          pinnedRecords.set(cardId, {
            id: cardId, name, cohort, sector, sectorLabel: meta.label,
            lead: finalLead || role, blurb, photo,
            topPri: topPri || 1, order
          });
        } else {
          pinnedRecords.delete(cardId);
        }
      });

      // 若 TRS 栏目存在置顶稿件，按 docorderpri 降序（同权重按后台列表顺序）排入「本期选读」最前，最多 8 位；不足 8 位时顺延补齐默认选读
      if (featuredGrid && pinnedRecords.size > 0) {
        const pinnedList = [...pinnedRecords.values()]
          .sort((a, b) => (b.topPri - a.topPri) || (a.order - b.order))
          .slice(0, 8);
        const pinnedIds = new Set(pinnedList.map(item => item.id));
        const fallbackBtns = [...featuredGrid.querySelectorAll('.scholar-feat-card')]
          .filter(btn => !pinnedIds.has(btn.getAttribute('data-open-scholar')));
        const frag = document.createDocumentFragment();
        pinnedList.forEach(item => {
          frag.appendChild(buildFeaturedButton(item.id, item.name, item.cohort, item.sector, item.sectorLabel, item.lead, item.blurb, item.photo));
        });
        const needFill = Math.max(0, 8 - pinnedList.length);
        fallbackBtns.slice(0, needFill).forEach(btn => frag.appendChild(btn));
        featuredGrid.textContent = '';
        featuredGrid.appendChild(frag);
      }

      // 自动同步顶部 Tab 总数与国际学子复选框计数
      const allCards = [...grid.querySelectorAll('article.scholar-card[data-scholar-sector]')];
      const tabNum = document.querySelector('#tab-scholars .tab-num');
      if (tabNum) tabNum.textContent = String(allCards.length);
      const intlCount = allCards.filter(c => c.getAttribute('data-scholar-cat') === 'international').length;
      const intlSpan = document.querySelector('.ledger-intl-toggle span');
      if (intlSpan) intlSpan.textContent = `仅看国际学子 (${intlCount})`;
    })();

    // 西园学子新版：四板块粘性 Tab + 代表群像 + 六大赛道百人紧凑账本 + 右侧滑出人物详情抽屉
    const tabsBar = document.getElementById('wmss-section-tabs');
    const scholarCards = [...document.querySelectorAll('article.scholar-card[data-scholar-sector]')];
    if (tabsBar && scholarCards.length) {
      document.body.classList.add('scholar-directory-ready');

      const tabButtons = [...tabsBar.querySelectorAll('[data-wmss-tab]')];
      const tabPanels = [...document.querySelectorAll('[data-wmss-panel]')];
      let activeTab = 'scholars';

      function activateTab(tabId, opts) {
        const options = opts || {};
        if (!tabPanels.some(p => p.getAttribute('data-wmss-panel') === tabId)) return;
        activeTab = tabId;
        tabButtons.forEach(btn => {
          const isCur = btn.getAttribute('data-wmss-tab') === tabId;
          btn.classList.toggle('active', isCur);
          btn.setAttribute('aria-selected', String(isCur));
        });
        tabPanels.forEach(panel => {
          panel.hidden = panel.getAttribute('data-wmss-panel') !== tabId;
        });
        if (options.scroll) {
          const topY = tabsBar.getBoundingClientRect().top + window.scrollY - 8;
          window.scrollTo({ top: Math.max(0, topY), behavior: 'smooth' });
        }
      }

      tabButtons.forEach(btn => btn.addEventListener('click', () => {
        activateTab(btn.getAttribute('data-wmss-tab'), { scroll: true });
      }));

      // 顶部菜单（响应式收起 + 本页目录锚点联动四板块 Tab）
      const menus = [...document.querySelectorAll('.story-nav details')];
      const wide = matchMedia('(min-width: 1051px)');
      function syncMenus() {
        menus.forEach(menu => { menu.open = wide.matches; });
      }
      syncMenus();
      wide.addEventListener('change', syncMenus);
      menus.forEach(menu => menu.addEventListener('click', event => {
        const link = event.target.closest('a[href^="#"]');
        if (link) {
          const h = link.getAttribute('href');
          if (h === '#wmss-scholars') { event.preventDefault(); activateTab('scholars', { scroll: true }); }
          else if (h === '#wmss-lineage') { event.preventDefault(); activateTab('lineage', { scroll: true }); }
          else if (h === '#wmss-honors') { event.preventDefault(); activateTab('honors', { scroll: true }); }
          else if (h === '#wmss-campus') { event.preventDefault(); activateTab('campus', { scroll: true }); }
        }
        if (!wide.matches && event.target.closest('a')) menu.open = false;
        if (!wide.matches) menus.forEach(other => { if (other !== menu) other.open = false; });
      }));

      // 六大赛道过滤 + 实时搜索 + 国际学子复选框 + 姓氏拼音/届别年份排序切换
      const sectorBtns = [...document.querySelectorAll('[data-scholar-filter]')];
      const sortBtns = [...document.querySelectorAll('[data-scholar-sort]')];
      const ledgerHintEl = document.querySelector('#scholar-ledger-tools .ledger-hint');
      const searchInput = document.getElementById('story-search');
      const intlCheckbox = document.getElementById('story-international');
      const statusEl = document.getElementById('scholars-count');
      const resetBtn = document.getElementById('story-reset');
      const legacyToggle = document.getElementById('scholars-toggle-btn');
      const featuredBand = document.getElementById('scholar-featured-band');
      const gridEl = document.querySelector('.scholars-grid');
      if (legacyToggle) legacyToggle.hidden = true;

      // 三层站内实证互联：21 届毕业纪念树映射 + 已核对论文致谢原句 + 导师同门图谱
      const COHORT_TREES = {
        2006: '绒毛番龙眼', 2007: '垂叶榕', 2008: '大果紫檀', 2009: '南酸枣',
        2010: '菩提树', 2011: '望天树', 2012: '勐仑翅子树', 2013: '龙果',
        2014: '云南银钩花', 2015: '河口红豆', 2016: '长柄七叶树', 2017: '福木',
        2018: '云南风吹楠', 2019: '香坡垒', 2020: '紫荆木', 2021: '羯布罗香',
        2022: '东京龙脑香', 2023: '皱皮北油丹', 2024: '林生杧果', 2025: '云南无忧花',
        2026: '景洪哥纳香'
      };
      const SCHOLAR_ACK_MAP = {
        '张馨文': {
          cohort: '2023',
          excerpt: '如果说大学毕业时的我，从空间上认识到世界的广阔，那么现在的我开始从时间尺度上去理解生命的维度。'
        },
        '庞志强': {
          cohort: '2023',
          excerpt: '此处无须远赴长安，西园繁花似锦就在眼前。有人在挑灯火看文章，有人正戴上头灯，夜访不再静谧的雨林。'
        },
        '王文婷': {
          cohort: '2023',
          excerpt: '此间一程，遇西园明志，遇恩师立业，遇良人成家，即将跃入人海，心怀期待且坚定无惧。'
        },
        '杨米连': {
          cohort: '2022',
          excerpt: '除了要求掌握实验研究方法和做报告的本领外，胡老师还重点教做人和做事的道理及方法，让我学着做事认真、多思考和注意细节，做人学着包容别人的不足、懂得欣赏别人的优点和懂得感恩，我想这些都将使我受益终身！'
        }
      };
      const ADV_ALIAS = {
        'rhett daniel harrison': 'rhett harrison',
        'charles h. cannon': 'charles cannon',
        'richard t. corlett': 'richard corlett'
      };
      function normAdvisorKey(raw) {
        const clean = String(raw || '')
          .replace(/[（(][^）)]*[）)]/g, '')
          .replace(/[→↗\u2060]/g, '')
          .replace(/\s+/g, ' ')
          .trim();
        const low = clean.toLowerCase();
        return ADV_ALIAS[low] || low;
      }
      function extractCardAdvisors(card) {
        const box = card.querySelector('.scholar-advisors');
        if (!box) return [];
        const res = [];
        const seen = new Set();
        for (const node of [...box.childNodes]) {
          if (node.nodeType === 1 && node.classList && node.classList.contains('source-label')) break;
          if (node.nodeType === 1 && node.classList && node.classList.contains('scholar-adv-text')) {
            node.textContent.split(/[、,，/]+/).forEach(part => {
              const label = part.replace(/[（(][^）)]*[）)]/g, '').trim();
              const key = normAdvisorKey(label);
              if (key && !seen.has(key)) { seen.add(key); res.push({ key, label }); }
            });
          } else if (node.nodeType === 1 && node.tagName === 'A') {
            const label = node.textContent.replace(/[（(][^）)]*[）)]/g, '').replace(/[→↗\u2060]/g, '').trim();
            if (!label || label.startsWith('查看导师信息')) continue;
            const key = normAdvisorKey(label);
            if (key && !seen.has(key)) { seen.add(key); res.push({ key, label }); }
          }
        }
        return res;
      }

      const advisorPeerMap = new Map();
      const normalize = v => String(v || '').normalize('NFD').replace(/[\u0300-\u036f\s]/g, '').toLowerCase();
      scholarCards.forEach(card => {
        card._searchText = normalize(card.textContent || '');
        const nm = card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : '';
        card._sortName = nm;
        card._sortLatin = /^[A-Za-z]/.test(nm) ? 1 : 0;
        card._sortPinyin = card.getAttribute('data-sort-pinyin') || '';
        card._sortYear = parseInt(card.getAttribute('data-sort-year') || '9999', 10);
        const advs = extractCardAdvisors(card);
        card._advisors = advs;
        card._advisorKeys = new Set(advs.map(a => a.key));
        advs.forEach(a => {
          if (!advisorPeerMap.has(a.key)) {
            advisorPeerMap.set(a.key, { label: a.label, cards: [] });
          }
          advisorPeerMap.get(a.key).cards.push(card);
        });
        card.setAttribute('role', 'button');
        card.setAttribute('tabindex', '0');
        card.setAttribute('aria-label', `查看 ${nm} 完整档案`);
      });

      const emptyEl = document.createElement('div');
      emptyEl.className = 'scholar-ledger-empty';
      emptyEl.hidden = true;
      emptyEl.innerHTML = `<p>没有找到符合条件的西园学子。</p><div class="scholar-empty-actions"><button type="button" class="scholar-empty-reset">查看全部 ${scholarCards.length} 位学子</button><a class="scholar-empty-link" href="${resolveSitePath('yjs_dsdw.html')}">按导师名录检索 →</a><a class="scholar-empty-link" href="${resolveSitePath('yjs_lxwm.html')}">联系研究生处 →</a></div>`;
      if (gridEl && gridEl.parentNode) gridEl.parentNode.insertBefore(emptyEl, gridEl.nextSibling);

      let currentSector = 'all';
      let currentSort = 'pinyin';
      let currentAdvisorFilter = null;
      let currentMatches = scholarCards.slice();

      const hasDynamicScholars = scholarCards.some(c => c.getAttribute('data-trs-dynamic') === '1');
      function applySort(mode) {
        currentSort = mode === 'year' ? 'year' : 'pinyin';
        scholarCards.sort((a, b) => {
          if (currentSort === 'year') {
            if (a._sortYear !== b._sortYear) return a._sortYear - b._sortYear;
          }
          if (!hasDynamicScholars && a._sortPinyin && b._sortPinyin) {
            return a._sortPinyin.localeCompare(b._sortPinyin, 'en');
          }
          if (a._sortLatin !== b._sortLatin) return a._sortLatin - b._sortLatin;
          return a._sortName.localeCompare(b._sortName, 'zh-Hans-CN-u-co-pinyin');
        });
        if (gridEl) {
          const frag = document.createDocumentFragment();
          scholarCards.forEach(card => frag.appendChild(card));
          gridEl.appendChild(frag);
        }
        sortBtns.forEach(btn => {
          const active = btn.getAttribute('data-scholar-sort') === currentSort;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
        });
        if (ledgerHintEl) {
          ledgerHintEl.textContent = currentSort === 'year'
            ? '自 1986 级原昆明生态研究所起计 · 按届别年份（早 → 晚）排序 · 点击右侧展开档案'
            : '自 1986 级原昆明生态研究所起计 · 按姓氏拼音排序 · 点击右侧展开档案';
        }
      }

      function clearFilters() {
        currentSector = 'all';
        currentAdvisorFilter = null;
        if (searchInput) searchInput.value = '';
        if (intlCheckbox) intlCheckbox.checked = false;
      }

      function renderDirectory() {
        const rawQuery = searchInput ? searchInput.value.trim() : '';
        const tokens = rawQuery ? rawQuery.split(/\s+/).map(normalize).filter(Boolean) : [];
        const onlyIntl = !!(intlCheckbox && intlCheckbox.checked);

        const pool = scholarCards.filter(card =>
          (!currentAdvisorFilter || (card._advisorKeys && card._advisorKeys.has(currentAdvisorFilter.key))) &&
          (!onlyIntl || card.getAttribute('data-scholar-cat') === 'international') &&
          (!tokens.length || tokens.every(tok => card._searchText.includes(tok)))
        );
        const matches = currentSector === 'all'
          ? pool
          : pool.filter(card => card.getAttribute('data-scholar-sector') === currentSector);
        currentMatches = matches;

        const matchSet = new Set(matches);
        scholarCards.forEach(card => { card.hidden = !matchSet.has(card); });
        if (gridEl) gridEl.setAttribute('data-filtered-sector', currentSector);

        sectorBtns.forEach(btn => {
          const sec = btn.getAttribute('data-scholar-filter');
          const active = sec === currentSector;
          btn.classList.toggle('active', active);
          btn.setAttribute('aria-pressed', String(active));
          const numEl = btn.querySelector('.sf-num');
          if (numEl) {
            numEl.textContent = sec === 'all'
              ? pool.length
              : pool.filter(c => c.getAttribute('data-scholar-sector') === sec).length;
          }
        });

        const isFiltered = currentSector !== 'all' || !!tokens.length || onlyIntl || !!currentAdvisorFilter;
        if (featuredBand) featuredBand.hidden = isFiltered;
        const editorialNote = document.querySelector('.scholar-editorial-note');
        if (editorialNote) editorialNote.hidden = isFiltered;
        if (resetBtn && resetBtn.parentElement) resetBtn.parentElement.hidden = !isFiltered;
        if (emptyEl) emptyEl.hidden = matches.length > 0;
        if (statusEl) {
          const parts = [];
          if (currentAdvisorFilter) parts.push(`指导教师“${currentAdvisorFilter.label}”的收录学子`);
          if (currentSector !== 'all') {
            const curBtn = sectorBtns.find(b => b.getAttribute('data-scholar-filter') === currentSector);
            if (curBtn) parts.push(curBtn.firstChild.textContent.trim());
          }
          if (onlyIntl) parts.push('国际学子');
          if (rawQuery) parts.push(`关键词“${rawQuery}”`);
          parts.push(matches.length ? `共 ${matches.length} 位学子` : '暂无匹配学子');
          statusEl.textContent = parts.join(' · ');
        }
      }

      sectorBtns.forEach(btn => btn.addEventListener('click', () => {
        currentSector = btn.getAttribute('data-scholar-filter');
        renderDirectory();
      }));
      sortBtns.forEach(btn => btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-scholar-sort');
        if (mode === currentSort) return;
        applySort(mode);
        renderDirectory();
      }));
      if (searchInput) {
        searchInput.addEventListener('input', renderDirectory);
        bindEscapeClear(searchInput, renderDirectory);
      }
      if (intlCheckbox) intlCheckbox.addEventListener('change', renderDirectory);
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          clearFilters();
          renderDirectory();
          if (searchInput) searchInput.focus();
        });
      }
      emptyEl.querySelector('.scholar-empty-reset').addEventListener('click', () => {
        clearFilters();
        renderDirectory();
      });

      // 右侧滑出人物详情抽屉
      const backdrop = document.createElement('div');
      backdrop.className = 'scholar-drawer-backdrop';
      backdrop.hidden = true;

      const drawer = document.createElement('aside');
      drawer.className = 'scholar-drawer';
      drawer.setAttribute('role', 'dialog');
      drawer.setAttribute('aria-modal', 'true');
      drawer.setAttribute('aria-labelledby', 'scholar-drawer-name');
      drawer.hidden = true;
      drawer.innerHTML = [
        '<div class="scholar-drawer-bar">',
        '  <div class="scholar-drawer-meta"><span class="drawer-sector-badge" id="scholar-drawer-sector"></span><span class="drawer-counter" id="scholar-drawer-counter"></span></div>',
        '  <div class="scholar-drawer-share">',
        '    <button type="button" class="drawer-share-btn" id="scholar-drawer-copy" aria-label="复制该学子直达链接" title="复制直达链接与简介"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg><span>复制链接</span></button>',
        '    <button type="button" class="drawer-share-btn" id="scholar-drawer-card" aria-label="生成个人纪念卡片图" title="生成可保存/转发的纪念卡片 PNG"><svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="m21 15-5-5L5 21"/></svg><span>卡片图</span></button>',
        '  </div>',
        '  <div class="scholar-drawer-actions">',
        '    <span class="drawer-bar-sep" aria-hidden="true"></span>',
        '    <button type="button" class="drawer-nav-btn" id="scholar-drawer-prev" aria-label="上一位学子" title="上一位（←）"><span aria-hidden="true">←</span></button>',
        '    <button type="button" class="drawer-nav-btn" id="scholar-drawer-next" aria-label="下一位学子" title="下一位（→）"><span aria-hidden="true">→</span></button>',
        '    <button type="button" class="drawer-close-btn" id="scholar-drawer-close" aria-label="关闭人物档案" title="关闭（Esc）"><span aria-hidden="true">×</span></button>',
        '  </div>',
        '</div>',
        '<div class="scholar-drawer-scroll" id="scholar-drawer-body"></div>'
      ].join('');

      const shareModal = document.createElement('div');
      shareModal.className = 'scholar-share-modal';
      shareModal.setAttribute('role', 'dialog');
      shareModal.setAttribute('aria-modal', 'true');
      shareModal.setAttribute('aria-labelledby', 'scholar-share-title');
      shareModal.hidden = true;
      shareModal.innerHTML = [
        '<div class="scholar-share-dialog">',
        '  <div class="scholar-share-head">',
        '    <h3 class="scholar-share-title" id="scholar-share-title">西园学子纪念卡片</h3>',
        '    <button type="button" class="scholar-share-close" id="scholar-share-close" aria-label="关闭卡片预览">×</button>',
        '  </div>',
        '  <div class="scholar-share-stage">',
        '    <img class="scholar-share-img" id="scholar-share-img" alt="西园学子个人纪念卡片" />',
        '    <p class="scholar-share-tip">微信 / 手机端长按上方图片即可保存或转发给朋友；电脑端可点击下方下载 PNG。</p>',
        '  </div>',
        '  <div class="scholar-share-foot">',
        '    <a class="scholar-share-primary" id="scholar-share-download" href="#">下载卡片 PNG</a>',
        '    <button type="button" class="scholar-share-secondary" id="scholar-share-copy-in">复制直达链接</button>',
        '  </div>',
        '</div>'
      ].join('');

      document.body.appendChild(backdrop);
      document.body.appendChild(drawer);
      document.body.appendChild(shareModal);

      const drawerBody = drawer.querySelector('#scholar-drawer-body');
      const drawerSectorEl = drawer.querySelector('#scholar-drawer-sector');
      const drawerCounterEl = drawer.querySelector('#scholar-drawer-counter');
      const copyLinkBtn = drawer.querySelector('#scholar-drawer-copy');
      const cardImgBtn = drawer.querySelector('#scholar-drawer-card');
      const prevBtn = drawer.querySelector('#scholar-drawer-prev');
      const nextBtn = drawer.querySelector('#scholar-drawer-next');
      const closeBtn = drawer.querySelector('#scholar-drawer-close');
      const shareImgEl = shareModal.querySelector('#scholar-share-img');
      const shareTitleEl = shareModal.querySelector('#scholar-share-title');
      const shareDownloadEl = shareModal.querySelector('#scholar-share-download');
      const shareCopyInBtn = shareModal.querySelector('#scholar-share-copy-in');
      const shareCloseBtn = shareModal.querySelector('#scholar-share-close');
      let shareCloseTimer = null;
      let copyResetTimer = null;

      // 零依赖纯前端 ISO/IEC 18004 QR Code 矩阵生成器（Byte 模式，EC Level M，V1–V10，离线随当前域名实时生成）
      function encodeScholarQR(text) {
        const utf8 = typeof TextEncoder !== 'undefined'
          ? Array.from(new TextEncoder().encode(text))
          : Array.from(unescape(encodeURIComponent(text)), ch => ch.charCodeAt(0));
        const VERSIONS = [
          null,
          [1,  26, 10, 1, 16, 0,  0, []],
          [2,  44, 16, 1, 28, 0,  0, [6, 18]],
          [3,  70, 26, 1, 44, 0,  0, [6, 22]],
          [4, 100, 18, 2, 32, 0,  0, [6, 26]],
          [5, 134, 24, 2, 43, 0,  0, [6, 30]],
          [6, 172, 16, 4, 27, 0,  0, [6, 34]],
          [7, 196, 18, 4, 31, 0,  0, [6, 22, 38]],
          [8, 242, 22, 2, 38, 2, 39, [6, 24, 42]],
          [9, 292, 22, 3, 36, 2, 37, [6, 26, 46]],
          [10,346, 26, 4, 43, 1, 44, [6, 28, 50]],
        ];
        let verInfo = null;
        for (let v = 1; v < VERSIONS.length; v++) {
          const info = VERSIONS[v];
          const cap = info[3] * info[4] + info[5] * info[6];
          const needed = 4 + (v < 10 ? 8 : 16) + utf8.length * 8;
          if (needed <= cap * 8) { verInfo = info; break; }
        }
        if (!verInfo) return null;
        const [ver, , ecPerBlk, g1Blks, g1Data, g2Blks, g2Data, aligns] = verInfo;
        const totalDataCW = g1Blks * g1Data + g2Blks * g2Data;
        const size = ver * 4 + 17;
        const bits = [];
        const pushBits = (val, len) => { for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1); };
        pushBits(4, 4);
        pushBits(utf8.length, ver < 10 ? 8 : 16);
        utf8.forEach(b => pushBits(b, 8));
        pushBits(0, Math.min(4, totalDataCW * 8 - bits.length));
        while (bits.length % 8 !== 0) bits.push(0);
        const dataCW = [];
        for (let i = 0; i < bits.length; i += 8) {
          let byte = 0;
          for (let j = 0; j < 8; j++) byte = (byte << 1) | bits[i + j];
          dataCW.push(byte);
        }
        for (let p = 0; dataCW.length < totalDataCW; p++) dataCW.push(p & 1 ? 0x11 : 0xec);

        const EXP = new Uint8Array(512);
        const LOG = new Uint8Array(256);
        let x = 1;
        for (let i = 0; i < 255; i++) {
          EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 0x100) x ^= 0x11d;
        }
        for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
        const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : EXP[LOG[a] + LOG[b]];
        function rsEncode(block, ecLen) {
          let poly = [1];
          for (let i = 0; i < ecLen; i++) {
            const next = new Array(poly.length + 1).fill(0);
            const f = EXP[i];
            for (let j = 0; j < poly.length; j++) { next[j] ^= poly[j]; next[j + 1] ^= gfMul(poly[j], f); }
            poly = next;
          }
          const rem = new Uint8Array(ecLen);
          for (const b of block) {
            const factor = b ^ rem[0];
            for (let i = 0; i < ecLen - 1; i++) rem[i] = rem[i + 1];
            rem[ecLen - 1] = 0;
            if (factor) for (let i = 0; i < ecLen; i++) rem[i] ^= gfMul(poly[i + 1], factor);
          }
          return Array.from(rem);
        }

        const dataBlocks = [], ecBlocks = [];
        let off = 0;
        for (let i = 0; i < g1Blks; i++) { const blk = dataCW.slice(off, off + g1Data); off += g1Data; dataBlocks.push(blk); ecBlocks.push(rsEncode(blk, ecPerBlk)); }
        for (let i = 0; i < g2Blks; i++) { const blk = dataCW.slice(off, off + g2Data); off += g2Data; dataBlocks.push(blk); ecBlocks.push(rsEncode(blk, ecPerBlk)); }
        const finalCW = [];
        const maxLen = Math.max(g1Data, g2Data);
        for (let i = 0; i < maxLen; i++) dataBlocks.forEach(blk => { if (i < blk.length) finalCW.push(blk[i]); });
        for (let i = 0; i < ecPerBlk; i++) ecBlocks.forEach(blk => finalCW.push(blk[i]));

        const mat = Array.from({ length: size }, () => new Uint8Array(size));
        const isFunc = Array.from({ length: size }, () => new Uint8Array(size));
        const setFunc = (r, c, val) => { if (r >= 0 && r < size && c >= 0 && c < size) { mat[r][c] = val ? 1 : 0; isFunc[r][c] = 1; } };
        const drawFinder = (r0, c0) => {
          for (let dr = -1; dr <= 7; dr++) for (let dc = -1; dc <= 7; dc++) {
            const r = r0 + dr, c = c0 + dc;
            if (r < 0 || r >= size || c < 0 || c >= size) continue;
            const inOut = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
            setFunc(r, c, inOut && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4)));
          }
        };
        drawFinder(0, 0); drawFinder(0, size - 7); drawFinder(size - 7, 0);
        aligns.forEach(r => aligns.forEach(c => {
          if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) return;
          for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) setFunc(r + dr, c + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
        }));
        for (let i = 8; i < size - 8; i++) { if (!isFunc[6][i]) setFunc(6, i, (i & 1) === 0); if (!isFunc[i][6]) setFunc(i, 6, (i & 1) === 0); }
        for (let i = 0; i <= 8; i++) if (i !== 6) { setFunc(8, i, 0); setFunc(i, 8, 0); }
        for (let i = 0; i < 8; i++) { setFunc(8, size - 1 - i, 0); if (i < 7) setFunc(size - 1 - i, 8, 0); }
        setFunc(size - 8, 8, 1);
        if (ver >= 7) {
          let rem = ver;
          for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
          const vb = (ver << 12) | rem;
          for (let i = 0; i < 18; i++) { const b = (vb >>> i) & 1; const a = size - 11 + (i % 3); const d = Math.floor(i / 3); setFunc(a, d, b); setFunc(d, a, b); }
        }
        let bitIdx = 0;
        const totalBits = finalCW.length * 8;
        for (let right = size - 1; right >= 1; right -= 2) {
          if (right === 6) right = 5;
          for (let vert = 0; vert < size; vert++) for (let j = 0; j < 2; j++) {
            const c = right - j;
            const r = ((right + 1) & 2) === 0 ? size - 1 - vert : vert;
            if (!isFunc[r][c]) {
              mat[r][c] = bitIdx < totalBits ? (finalCW[bitIdx >>> 3] >>> (7 - (bitIdx & 7))) & 1 : 0;
              bitIdx++;
            }
          }
        }
        const writeFormat = (grid, mask) => {
          const d = mask;
          let rem = d;
          for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
          const b15 = ((d << 10) | rem) ^ 0x5412;
          for (let i = 0; i <= 5; i++) grid[8][i] = (b15 >>> (14 - i)) & 1;
          grid[8][7] = (b15 >>> 8) & 1; grid[8][8] = (b15 >>> 7) & 1; grid[7][8] = (b15 >>> 6) & 1;
          for (let i = 9; i < 15; i++) grid[14 - i][8] = (b15 >>> (14 - i)) & 1;
          for (let i = 0; i < 8; i++) grid[8][size - 1 - i] = (b15 >>> i) & 1;
          for (let i = 0; i < 7; i++) grid[size - 1 - i][8] = (b15 >>> (14 - i)) & 1;
        };
        const maskFn = [
          (r, c) => (r + c) % 2 === 0, (r, c) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
          (r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => ((r * c) % 2) + ((r * c) % 3) === 0,
          (r, c) => (((r * c) % 2) + ((r * c) % 3)) % 2 === 0, (r, c) => (((r + c) % 2) + ((r * c) % 3)) % 2 === 0,
        ];
        let best = null, bestSc = Infinity;
        for (let m = 0; m < 8; m++) {
          const g = mat.map(row => Uint8Array.from(row));
          for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) if (!isFunc[r][c] && maskFn[m](r, c)) g[r][c] ^= 1;
          writeFormat(g, m);
          let sc = 0, dark = 0;
          for (let r = 0; r < size; r++) {
            let rc = 1, rr = 1;
            for (let c = 0; c < size; c++) {
              if (g[r][c]) dark++;
              if (c > 0) {
                if (g[r][c] === g[r][c - 1]) { rc++; if (rc === 5) sc += 3; else if (rc > 5) sc++; } else rc = 1;
                if (g[c][r] === g[c - 1][r]) { rr++; if (rr === 5) sc += 3; else if (rr > 5) sc++; } else rr = 1;
              }
              if (r < size - 1 && c < size - 1 && g[r][c] === g[r][c + 1] && g[r][c] === g[r + 1][c] && g[r][c] === g[r + 1][c + 1]) sc += 3;
            }
          }
          sc += Math.floor(Math.abs(dark * 20 - size * size * 10) / (size * size)) * 10;
          if (sc < bestSc) { bestSc = sc; best = g; }
        }
        return { size, modules: best };
      }

      function getScholarMeta(card) {
        const name = card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : '';
        const cohort = card.querySelector('.scholar-cohort') ? card.querySelector('.scholar-cohort').textContent.trim() : '';
        const secLabel = card.getAttribute('data-scholar-sector-label') || '';
        const secKey = card.getAttribute('data-scholar-sector') || '';
        const roleEl = card.querySelector('.scholar-role') || card.querySelector('.scholar-ledger-role');
        const role = roleEl ? roleEl.textContent.trim() : '';
        const leadEl = card.querySelector('.story-lead');
        const lead = leadEl ? leadEl.textContent.trim() : '';
        const hlEl = card.querySelector('.scholar-highlight');
        let bio = '';
        if (hlEl) {
          const clone = hlEl.cloneNode(true);
          const l = clone.querySelector('.story-lead');
          if (l) l.remove();
          bio = clone.textContent.replace(/\s+/g, ' ').trim();
        }
        const anchorSpan = card.querySelector('.scholar-anchor span:last-child');
        const anchor = anchorSpan ? anchorSpan.textContent.trim() : '';
        const steps = [...card.querySelectorAll('.scholar-path .scholar-step')]
          .map(el => el.textContent.replace(/\s+/g, ' ').trim())
          .filter(Boolean);
        const advBox = card.querySelector('.scholar-advisors');
        let advisor = '';
        if (advBox) {
          const advNames = [];
          let inAdvisorZone = false;
          for (const node of Array.from(advBox.childNodes)) {
            if (node.nodeType === 1) {
              if (node.classList.contains('source-label')) break;
              const txt = node.textContent.replace(/[\u2060\u200b]/g, '').trim();
              if (txt.startsWith('指导教师')) { inAdvisorZone = true; continue; }
              if (!inAdvisorZone) continue;
              if (/查看导师信息|园主站|个人主页|专访|报道|公告|档案/.test(txt)) continue;
              const cleaned = txt.replace(/[→↗]+$/g, '').trim();
              if (cleaned) advNames.push(cleaned);
            }
          }
          advisor = advNames.join('、');
        }
        const photoRel = card.getAttribute('data-scholar-photo') || '';
        let photoUrl = photoRel ? resolveSitePath(photoRel) : '';
        if (photoUrl) {
          const genMeta = document.querySelector('meta[name="generator"]');
          const verMatch = genMeta && (genMeta.getAttribute('content') || '').match(/(20\d{6}_r[0-9.]+)/);
          if (verMatch && !photoUrl.includes('?')) photoUrl += `?v=${verMatch[1]}`;
        }
        const baseUrl = `${location.origin}${location.pathname}${location.search}`;
        const shareUrl = card.id ? `${baseUrl}#${card.id}` : location.href;
        return { name, cohort, secLabel, secKey, role, lead, bio, anchor, steps, advisor, photoUrl, shareUrl };
      }

      async function copyTextSafe(text) {
        if (navigator.clipboard && window.isSecureContext) {
          try { await navigator.clipboard.writeText(text); return true; } catch (e) {}
        }
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.setAttribute('readonly', '');
          ta.style.cssText = 'position:fixed;top:-9999px;left:-9999px;opacity:0';
          document.body.appendChild(ta);
          ta.select();
          const ok = document.execCommand('copy');
          document.body.removeChild(ta);
          return ok;
        } catch (e) { return false; }
      }

      async function handleCopyShare(btnEl) {
        if (!activeCard) return;
        const m = getScholarMeta(activeCard);
        const text = `西园学子｜${m.name}${m.cohort ? `（${m.cohort}）` : ''}\n${m.role ? `${m.role}\n` : ''}${m.shareUrl}`;
        const ok = await copyTextSafe(text);
        if (!btnEl) return;
        const span = btnEl.querySelector('span') || btnEl;
        const orig = span.dataset.origLabel || span.textContent;
        span.dataset.origLabel = orig;
        span.textContent = ok ? '✓ 已复制' : '复制失败';
        btnEl.classList.toggle('is-done', ok);
        if (copyResetTimer) clearTimeout(copyResetTimer);
        copyResetTimer = setTimeout(() => {
          span.textContent = orig;
          btnEl.classList.remove('is-done');
        }, 2000);
      }

      function wrapCanvasLines(ctx, text, maxW, maxLines) {
        const clean = (text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return [];
        const tokens = clean.match(/[A-Za-z0-9._/'-]+|\s+|./g) || [];
        const lines = [];
        let cur = '';
        const noStart = /^[,.;:!?，。；：！？、）》」】》]$/;
        for (let i = 0; i < tokens.length; i++) {
          const tk = tokens[i];
          if (!cur && /^\s+$/.test(tk)) continue;
          const test = cur + tk;
          if (ctx.measureText(test).width <= maxW || !cur) {
            cur = test;
          } else if (noStart.test(tk) && ctx.measureText(test).width <= maxW + 18) {
            cur = test;
          } else {
            lines.push(cur.trim());
            cur = /^\s+$/.test(tk) ? '' : tk;
            if (maxLines && lines.length >= maxLines) break;
          }
        }
        if (cur.trim() && (!maxLines || lines.length < maxLines)) lines.push(cur.trim());
        if (maxLines && lines.length === maxLines) {
          const joined = lines.join('');
          if (joined.length < clean.replace(/\s+/g, '').length - 2) {
            let last = lines[maxLines - 1].replace(/[，,、；;：:\s]+$/, '');
            while (last.length > 4 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
            lines[maxLines - 1] = `${last}…`;
          }
        }
        return lines;
      }

      function drawRoundRect(ctx, x, y, w, h, r) {
        ctx.beginPath();
        ctx.moveTo(x + r, y);
        ctx.arcTo(x + w, y, x + w, y + h, r);
        ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r);
        ctx.arcTo(x, y, x + w, y, r);
        ctx.closePath();
      }

      function loadSameOriginImage(src) {
        return new Promise(resolve => {
          if (!src) return resolve(null);
          const im = new Image();
          im.decoding = 'async';
          im.onload = () => resolve(im.naturalWidth > 0 ? im : null);
          im.onerror = () => resolve(null);
          im.src = src;
        });
      }

      async function generateScholarCardDataUrl(card) {
        const m = getScholarMeta(card);
        const W = 900;
        const padX = 76;
        const innerW = W - padX * 2;
        const SERIF = '"Songti SC", "STSong", "Noto Serif SC", "Source Han Serif SC", "SimSun", Georgia, serif';
        const SANS = '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", -apple-system, BlinkMacSystemFont, sans-serif';

        const portraitImg = await loadSameOriginImage(m.photoUrl);
        const hasPhoto = !!portraitImg;
        const photoW = 216, photoH = 270;
        const photoX = W - padX - photoW;
        const headTop = 158;
        const textMaxW = hasPhoto ? (innerW - photoW - 36) : innerW;

        // 第一遍：在离屏画布精确测量全部段落、成长路径时间线与导师栏所需的实际高度，绝不截断
        const mCanvas = document.createElement('canvas');
        mCanvas.width = W;
        mCanvas.height = 100;
        const mCtx = mCanvas.getContext('2d');

        let y = headTop;
        if (m.secLabel) y += 58;
        const isLongLatin = /^[A-Za-z0-9\s.\-()]+$/.test(m.name) && m.name.length > 14;
        const nameSize = isLongLatin ? 46 : (m.name.length > 8 ? 50 : 62);
        mCtx.font = `700 ${nameSize}px ${SERIF}`;
        const nameLines = wrapCanvasLines(mCtx, m.name, textMaxW, 2);
        y += nameLines.length * Math.round(nameSize * 1.12);

        let cohortLines = [];
        if (m.cohort) {
          mCtx.font = `500 23px ${SANS}`;
          cohortLines = wrapCanvasLines(mCtx, m.cohort, textMaxW, 2);
          y += 38 + (cohortLines.length - 1) * 30;
        }
        let advTopLines = [];
        if (m.advisor) {
          mCtx.font = `600 21px ${SANS}`;
          advTopLines = wrapCanvasLines(mCtx, `指导教师：${m.advisor}`, textMaxW, 2);
          y += 34 + (advTopLines.length - 1) * 28;
        }
        if (!hasPhoto) y += 32;
        const headerBottom = Math.max(y + 34, hasPhoto ? headTop + photoH + 34 : y + 26);

        let curY = headerBottom;
        let roleLines = [];
        if (m.role) {
          mCtx.font = `600 24px ${SANS}`;
          roleLines = wrapCanvasLines(mCtx, m.role, innerW - 44, 3);
          curY += roleLines.length * 36 + 32 + 34;
        }
        let leadLines = [];
        if (m.lead) {
          mCtx.font = `700 30px ${SERIF}`;
          leadLines = wrapCanvasLines(mCtx, m.lead, innerW, 3);
          curY += leadLines.length * 44 + 20;
        }
        let bioLines = [];
        if (m.bio) {
          mCtx.font = `400 23px ${SANS}`;
          bioLines = wrapCanvasLines(mCtx, m.bio, innerW, 12);
          curY += bioLines.length * 39 + 26;
        }
        let stepBlocks = [];
        if (m.steps && m.steps.length) {
          mCtx.font = `400 21px ${SANS}`;
          stepBlocks = m.steps.slice(0, 6).map(st => wrapCanvasLines(mCtx, st, innerW - 32, 3));
          curY += 22; // 区块分割线及上留白
          curY += 34; // “成长路径”小标题
          stepBlocks.forEach((lines, idx) => {
            curY += lines.length * 32 + (idx < stepBlocks.length - 1 ? 14 : 0);
          });
          curY += 26;
        }
        let anchorLines = [];
        if (m.anchor) {
          curY += 20;
          mCtx.font = `400 20px ${SANS}`;
          anchorLines = wrapCanvasLines(mCtx, m.anchor, innerW, 2);
          curY += 26 + anchorLines.length * 29 + 22;
        }

        const footerTop = Math.max(1118, curY + 12);
        const H = footerTop + 262;

        // 第二遍：正式绘制自适应高清纪念卡片
        const canvas = document.createElement('canvas');
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext('2d');

        // 1. 暖纸底色与装帧双框
        ctx.fillStyle = '#fafaf5';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#0e3b24';
        ctx.fillRect(36, 36, W - 72, 10);
        ctx.strokeStyle = 'rgba(16, 48, 34, 0.18)';
        ctx.lineWidth = 2;
        ctx.strokeRect(36, 36, W - 72, H - 72);

        // 2. 顶部机构抬头
        ctx.fillStyle = '#144930';
        ctx.font = `600 22px ${SERIF}`;
        ctx.fillText('中国科学院西双版纳热带植物园 · 研究生教育', padX, 98);
        ctx.fillStyle = '#6f7c6f';
        ctx.font = `600 20px ${SANS}`;
        const tagRight = '万木森森 · 西园学子';
        ctx.fillText(tagRight, W - padX - ctx.measureText(tagRight).width, 98);
        ctx.strokeStyle = 'rgba(16, 48, 34, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, 122);
        ctx.lineTo(W - padX, 122);
        ctx.stroke();

        // 3. 人物主视觉（有官照左文右图 / 无官照全宽出版排版）
        const badgePalette = {
          conservation: ['#f4ecdc', '#78531b'],
          governance: ['#f4ecdc', '#78531b'],
          industry: ['#e6eff2', '#1f4d5e'],
          global: ['#e6eff2', '#1f4d5e'],
        };
        const [badgeBg, badgeFg] = badgePalette[m.secKey] || ['#e6efe8', '#144930'];

        y = headTop;
        if (m.secLabel) {
          ctx.font = `600 20px ${SANS}`;
          const bw = ctx.measureText(m.secLabel).width + 28;
          drawRoundRect(ctx, padX, y, bw, 36, 6);
          ctx.fillStyle = badgeBg;
          ctx.fill();
          ctx.fillStyle = badgeFg;
          ctx.fillText(m.secLabel, padX + 14, y + 25);
          y += 58;
        }

        ctx.font = `700 ${nameSize}px ${SERIF}`;
        ctx.fillStyle = '#0e2c1d';
        nameLines.forEach(line => {
          y += Math.round(nameSize * 1.12);
          ctx.fillText(line, padX, y);
        });

        if (cohortLines.length) {
          y += 38;
          ctx.font = `500 23px ${SANS}`;
          ctx.fillStyle = '#53685d';
          cohortLines.forEach((line, idx) => {
            if (idx > 0) y += 30;
            ctx.fillText(line, padX, y);
          });
        }

        if (advTopLines.length) {
          y += 34;
          ctx.font = `600 21px ${SANS}`;
          ctx.fillStyle = '#144930';
          advTopLines.forEach((line, idx) => {
            if (idx > 0) y += 28;
            ctx.fillText(line, padX, y);
          });
        }

        if (hasPhoto) {
          ctx.save();
          ctx.shadowColor = 'rgba(14, 44, 29, 0.14)';
          ctx.shadowBlur = 18;
          ctx.shadowOffsetY = 6;
          drawRoundRect(ctx, photoX, headTop, photoW, photoH, 12);
          ctx.fillStyle = '#eef2ec';
          ctx.fill();
          ctx.restore();

          ctx.save();
          drawRoundRect(ctx, photoX, headTop, photoW, photoH, 12);
          ctx.clip();
          const sw = portraitImg.naturalWidth, sh = portraitImg.naturalHeight;
          const scale = Math.max(photoW / sw, photoH / sh);
          const dw = sw * scale, dh = sh * scale;
          const dx = photoX + (photoW - dw) / 2;
          const dy = headTop + (photoH - dh) * 0.2;
          ctx.drawImage(portraitImg, dx, dy, dw, dh);
          ctx.restore();

          drawRoundRect(ctx, photoX, headTop, photoW, photoH, 12);
          ctx.strokeStyle = 'rgba(16, 48, 34, 0.16)';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          y += 24;
          ctx.fillStyle = '#1b5e3f';
          ctx.fillRect(padX, y, 56, 4);
        }

        y = headerBottom;

        // 4. 现任职务暖灰绿条
        if (roleLines.length) {
          const boxH = roleLines.length * 36 + 32;
          drawRoundRect(ctx, padX, y, innerW, boxH, 10);
          ctx.fillStyle = '#eff4ee';
          ctx.fill();
          ctx.strokeStyle = 'rgba(16, 48, 34, 0.1)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.font = `600 24px ${SANS}`;
          ctx.fillStyle = '#153b29';
          roleLines.forEach((line, idx) => {
            ctx.fillText(line, padX + 22, y + 40 + idx * 36);
          });
          y += boxH + 34;
        }

        // 5. 核心导语
        if (leadLines.length) {
          ctx.font = `700 30px ${SERIF}`;
          ctx.fillStyle = '#123726';
          leadLines.forEach(line => {
            y += 44;
            ctx.fillText(line, padX, y);
          });
          y += 20;
        }

        // 6. 个人简介（完整呈现）
        if (bioLines.length) {
          ctx.font = `400 23px ${SANS}`;
          ctx.fillStyle = '#2d3f37';
          bioLines.forEach(line => {
            y += 39;
            ctx.fillText(line, padX, y);
          });
          y += 26;
        }

        // 7. 成长路径时间轴（与右侧抽屉视觉一致）
        if (stepBlocks.length) {
          ctx.strokeStyle = 'rgba(16, 48, 34, 0.11)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(W - padX, y);
          ctx.stroke();
          y += 22;

          ctx.font = `600 18px ${SANS}`;
          ctx.fillStyle = '#62776c';
          ctx.fillText('成长路径', padX, y + 18);
          y += 34;

          const railX = padX + 8;
          const dotYs = [];
          let tmpY = y;
          stepBlocks.forEach((lines, idx) => {
            dotYs.push(tmpY + 19);
            tmpY += lines.length * 32 + (idx < stepBlocks.length - 1 ? 14 : 0);
          });
          if (dotYs.length > 1) {
            ctx.strokeStyle = '#c2d3c9';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(railX, dotYs[0]);
            ctx.lineTo(railX, dotYs[dotYs.length - 1]);
            ctx.stroke();
          }

          ctx.font = `400 21px ${SANS}`;
          stepBlocks.forEach((lines, idx) => {
            const dotY = y + 19;
            ctx.fillStyle = '#1e6243';
            ctx.beginPath();
            ctx.arc(railX, dotY, 4.5, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#2c3f36';
            lines.forEach((line, lIdx) => {
              ctx.fillText(line, padX + 28, y + 26 + lIdx * 32);
            });
            y += lines.length * 32 + (idx < stepBlocks.length - 1 ? 14 : 0);
          });
          y += 26;
        }

        // 8. 研究与足迹收口
        if (anchorLines.length) {
          ctx.strokeStyle = 'rgba(16, 48, 34, 0.11)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.moveTo(padX, y);
          ctx.lineTo(W - padX, y);
          ctx.stroke();
          y += 20;

          ctx.font = `600 18px ${SANS}`;
          ctx.fillStyle = '#62776c';
          ctx.fillText('研究与足迹', padX, y + 18);
          y += 26;
          ctx.font = `400 20px ${SANS}`;
          ctx.fillStyle = '#384c43';
          anchorLines.forEach((line, idx) => {
            ctx.fillText(line, padX, y + 22 + idx * 29);
          });
        }

        // 9. 底部二维码与署名区（固定落底）
        ctx.strokeStyle = 'rgba(16, 48, 34, 0.14)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(padX, footerTop);
        ctx.lineTo(W - padX, footerTop);
        ctx.stroke();

        const qrBox = 168;
        const qrX = W - padX - qrBox;
        const qrY = footerTop + 26;
        const qr = encodeScholarQR(m.shareUrl);
        if (qr) {
          drawRoundRect(ctx, qrX, qrY, qrBox, qrBox, 8);
          ctx.fillStyle = '#ffffff';
          ctx.fill();
          ctx.strokeStyle = 'rgba(16, 48, 34, 0.14)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          const quiet = 12;
          const cell = (qrBox - quiet * 2) / qr.size;
          ctx.fillStyle = '#0e2c1d';
          for (let r = 0; r < qr.size; r++) {
            for (let c = 0; c < qr.size; c++) {
              if (qr.modules[r][c]) {
                const px = qrX + quiet + c * cell;
                const py = qrY + quiet + r * cell;
                ctx.fillRect(px, py, Math.ceil(cell * 10) / 10 + 0.15, Math.ceil(cell * 10) / 10 + 0.15);
              }
            }
          }
        }

        ctx.fillStyle = '#0e3b24';
        ctx.font = `700 25px ${SERIF}`;
        ctx.fillText('西园学子档案', padX, footerTop + 68);
        ctx.fillStyle = '#4c6156';
        ctx.font = `400 20px ${SANS}`;
        ctx.fillText('微信扫一扫或长按识别右侧二维码', padX, footerTop + 108);
        ctx.fillText('阅读完整档案与延伸资料', padX, footerTop + 138);
        ctx.fillStyle = '#7b8c82';
        ctx.font = `500 17px ${SANS}`;
        const hostLabel = location.host ? `${location.host} · 自 1986 级原昆明生态研究所起计` : '中国科学院西双版纳热带植物园 · 自 1986 级起计';
        ctx.fillText(hostLabel, padX, footerTop + 178);

        return { dataUrl: canvas.toDataURL('image/png'), name: m.name };
      }

      function closeShareModal() {
        if (shareModal.hidden) return;
        shareModal.classList.remove('is-open');
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (shareCloseTimer) clearTimeout(shareCloseTimer);
        shareCloseTimer = setTimeout(() => {
          shareModal.hidden = true;
          shareCloseTimer = null;
        }, reduced ? 0 : 160);
        if (cardImgBtn && !drawer.hidden) cardImgBtn.focus({ preventScroll: true });
      }

      async function openShareCardModal() {
        if (!activeCard) return;
        cardImgBtn.disabled = true;
        const btnSpan = cardImgBtn.querySelector('span');
        const origText = btnSpan ? btnSpan.textContent : '卡片图';
        if (btnSpan) btnSpan.textContent = '生成中…';
        try {
          const { dataUrl, name } = await generateScholarCardDataUrl(activeCard);
          shareTitleEl.textContent = `西园学子纪念卡片 · ${name}`;
          shareImgEl.src = dataUrl;
          shareImgEl.alt = `西园学子 ${name} 个人纪念卡片`;
          shareDownloadEl.href = dataUrl;
          shareDownloadEl.setAttribute('download', `西园学子-${name}.p` + 'ng');
          if (shareCloseTimer) { clearTimeout(shareCloseTimer); shareCloseTimer = null; }
          shareModal.hidden = false;
          requestAnimationFrame(() => shareModal.classList.add('is-open'));
          shareCloseBtn.focus({ preventScroll: true });
        } catch (e) {
          console.error('Scholar share card failed', e);
        } finally {
          cardImgBtn.disabled = false;
          if (btnSpan) btnSpan.textContent = origText;
        }
      }

      let activeCard = null;
      let lastTrigger = null;
      let closeTimer = null;

      function getNavList() {
        if (activeCard && currentMatches.includes(activeCard)) return currentMatches;
        return scholarCards;
      }

      function renderDrawerContent(card) {
        const name = card.querySelector('h3') ? card.querySelector('h3').textContent.trim() : '';
        const cohort = card.querySelector('.scholar-cohort') ? card.querySelector('.scholar-cohort').textContent.trim() : '';
        const secLabel = card.getAttribute('data-scholar-sector-label') || '';
        const secKey = card.getAttribute('data-scholar-sector') || '';
        const leadEl = card.querySelector('.story-lead');
        const leadText = leadEl ? leadEl.textContent.trim() : '';
        const hlEl = card.querySelector('.scholar-highlight');
        let storyHtml = '';
        if (hlEl) {
          const clone = hlEl.cloneNode(true);
          const l = clone.querySelector('.story-lead');
          if (l) l.remove();
          storyHtml = clone.innerHTML.trim();
        }
        const quoteEl = card.querySelector('.scholar-quote');
        const roleEl = card.querySelector('.scholar-role');
        const anchorEl = card.querySelector('.scholar-anchor');
        const pathEl = card.querySelector('.scholar-path');
        const advEl = card.querySelector('.scholar-advisors');

        drawerSectorEl.textContent = secLabel;
        drawerSectorEl.setAttribute('data-sector', secKey);

        const navList = getNavList();
        const idx = navList.indexOf(card);
        drawerCounterEl.textContent = idx >= 0 ? `${idx + 1} / ${navList.length}` : '';
        prevBtn.disabled = idx <= 0;
        nextBtn.disabled = idx < 0 || idx >= navList.length - 1;

        const photoRel = card.getAttribute('data-scholar-photo') || '';
        let photoUrl = photoRel ? resolveSitePath(photoRel) : '';
        if (photoUrl) {
          const genMeta = document.querySelector('meta[name="generator"]');
          const verMatch = genMeta && (genMeta.getAttribute('content') || '').match(/(20\d{6}_r[0-9.]+)/);
          if (verMatch && !photoUrl.includes('?')) {
            photoUrl += `?v=${verMatch[1]}`;
          }
        }
        const parts = [];
        if (photoUrl) {
          parts.push(
            `<header class="drawer-header has-photo">` +
              `<div class="drawer-header-text"><h2 id="scholar-drawer-name">${name}</h2><p class="drawer-cohort">${cohort}</p></div>` +
              `<figure class="drawer-portrait"><img src="${photoUrl}" alt="${name}资料照" width="96" height="120" loading="eager" decoding="async"></figure>` +
            `</header>`
          );
        } else {
          parts.push(`<header class="drawer-header"><h2 id="scholar-drawer-name">${name}</h2><p class="drawer-cohort">${cohort}</p></header>`);
        }
        if (roleEl) parts.push(`<p class="drawer-role">${roleEl.innerHTML}</p>`);
        if (leadText) parts.push(`<p class="drawer-lead">${leadText}</p>`);
        if (storyHtml) parts.push(`<p class="drawer-story">${storyHtml}</p>`);
        if (quoteEl) parts.push(`<blockquote class="drawer-quote">${quoteEl.innerHTML}</blockquote>`);
        if (anchorEl) parts.push(`<div class="drawer-block"><h3 class="drawer-block-title">研究与足迹</h3><p class="drawer-anchor-text">${anchorEl.querySelector('span:last-child') ? anchorEl.querySelector('span:last-child').innerHTML : anchorEl.innerHTML}</p></div>`);
        if (pathEl) {
          const steps = [...pathEl.querySelectorAll('.scholar-step')].map(s => `<li>${s.innerHTML}</li>`).join('');
          if (steps) parts.push(`<div class="drawer-block"><h3 class="drawer-block-title">成长路径</h3><ol class="drawer-timeline">${steps}</ol></div>`);
        }

        // 西园印记：毕业论文致谢原话 + 同届毕业纪念树实证关联（有证据才呈现，缺项留白）
        const cleanScholarName = name.replace(/[（(][^）)]*[）)]/g, '').trim();
        const ackInfo = SCHOLAR_ACK_MAP[cleanScholarName] || null;
        const gradYears = [];
        const yrRe = /(20(?:0[6-9]|1\d|2[0-6]))\s*届/g;
        let ym;
        while ((ym = yrRe.exec(cohort)) !== null) {
          const y = parseInt(ym[1], 10);
          if (COHORT_TREES[y] && !gradYears.includes(y)) gradYears.push(y);
        }
        if (ackInfo || gradYears.length) {
          const imprintParts = ['<div class="drawer-block drawer-imprints"><h3 class="drawer-block-title">西园印记</h3>'];
          if (ackInfo) {
            const ackHref = resolveSitePath(`yjs_wmss_xiyouji.html?cohort=${ackInfo.cohort}#wmss-xiyouji`);
            imprintParts.push(
              `<div class="drawer-imprint-ack">` +
                `<p class="drawer-ack-quote">“${ackInfo.excerpt}”</p>` +
                `<a class="drawer-imprint-link" href="${ackHref}">读 ${ackInfo.cohort} 届论文致谢与毕业路旗 <span aria-hidden="true">→</span></a>` +
              `</div>`
            );
          }
          if (gradYears.length) {
            const treeLinks = gradYears.map(y => {
              const treeHref = resolveSitePath(`yjs_wmss_trees.html#tree-${y}`);
              return `<a class="drawer-imprint-link" href="${treeHref}">${y} 届毕业纪念树 · ${COHORT_TREES[y]} <span aria-hidden="true">→</span></a>`;
            }).join('');
            imprintParts.push(`<div class="drawer-imprint-trees">${treeLinks}</div>`);
          }
          imprintParts.push('</div>');
          parts.push(imprintParts.join(''));
        }

        if (advEl) {
          const peerBtns = (card._advisors || [])
            .map(a => {
              const entry = advisorPeerMap.get(a.key);
              if (!entry || entry.cards.length < 2) return '';
              return `<button type="button" class="drawer-peer-btn" data-filter-advisor="${a.key}" data-advisor-label="${entry.label}">看 ${entry.label} 指导的其他收录学子（${entry.cards.length} 位）<span aria-hidden="true">→</span></button>`;
            })
            .filter(Boolean)
            .join('');
          const peerWrap = peerBtns ? `<div class="drawer-peer-row">${peerBtns}</div>` : '';
          parts.push(`<div class="drawer-block drawer-links-block">${advEl.innerHTML}${peerWrap}</div>`);
        }
        drawerBody.innerHTML = parts.join('');
        const portraitImg = drawerBody.querySelector('.drawer-portrait img');
        if (portraitImg) {
          portraitImg.addEventListener('error', () => {
            const fig = portraitImg.closest('.drawer-portrait');
            const hdr = portraitImg.closest('.drawer-header');
            if (fig) fig.remove();
            if (hdr) hdr.classList.remove('has-photo');
          }, { once: true });
        }
        drawerBody.scrollTop = 0;

        scholarCards.forEach(c => c.classList.toggle('is-active-scholar', c === card));
      }

      let savedScrollY = null;
      function openDrawer(card, triggerEl, opts) {
        if (!card) return;
        const options = opts || {};
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
        if (drawer.hidden) savedScrollY = window.scrollY;
        activeCard = card;
        if (triggerEl) lastTrigger = triggerEl;
        renderDrawerContent(card);

        if (drawer.hidden) {
          backdrop.hidden = false;
          drawer.hidden = false;
          document.body.classList.add('scholar-drawer-open');
          requestAnimationFrame(() => {
            backdrop.classList.add('is-open');
            drawer.classList.add('is-open');
          });
        }
        if (!options.keepHash && card.id && location.hash !== `#${card.id}`) {
          try { history.replaceState(null, '', `#${card.id}`); } catch (e) {}
        }
        if (!options.noFocus) {
          closeBtn.focus({ preventScroll: true });
        }
      }

      function closeDrawer() {
        if (drawer.hidden) return;
        const restoreY = savedScrollY;
        savedScrollY = null;
        backdrop.classList.remove('is-open');
        drawer.classList.remove('is-open');
        document.body.classList.remove('scholar-drawer-open');
        scholarCards.forEach(c => c.classList.remove('is-active-scholar'));
        activeCard = null;
        if (location.hash && location.hash.startsWith('#scholar-')) {
          try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
        }
        const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
        closeTimer = setTimeout(() => {
          backdrop.hidden = true;
          drawer.hidden = true;
          closeTimer = null;
        }, reduced ? 0 : 180);
        if (lastTrigger && typeof lastTrigger.focus === 'function') {
          lastTrigger.focus({ preventScroll: true });
        }
        if (typeof restoreY === 'number') {
          window.scrollTo({ top: restoreY, behavior: 'auto' });
        }
        lastTrigger = null;
      }

      function stepDrawer(delta) {
        if (!activeCard) return;
        const navList = getNavList();
        const idx = navList.indexOf(activeCard);
        const nextCard = navList[idx + delta];
        if (nextCard) {
          openDrawer(nextCard, null, { noFocus: true });
          if (!nextCard.hidden) nextCard.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      }

      // Bind ledger card clicks & keyboard activation
      scholarCards.forEach(card => {
        card.addEventListener('click', event => {
          if (event.target.closest('a')) return;
          openDrawer(card, card);
        });
        card.addEventListener('keydown', event => {
          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            openDrawer(card, card);
          }
        });
      });

      // Bind curated 8 featured cards
      document.querySelectorAll('[data-open-scholar]').forEach(btn => {
        btn.addEventListener('click', () => {
          const target = document.getElementById(btn.getAttribute('data-open-scholar'));
          if (target) openDrawer(target, btn);
        });
      });

      // Drawer controls & internal mentor-chain navigation
      closeBtn.addEventListener('click', closeDrawer);
      backdrop.addEventListener('click', closeDrawer);
      prevBtn.addEventListener('click', () => stepDrawer(-1));
      nextBtn.addEventListener('click', () => stepDrawer(1));
      copyLinkBtn.addEventListener('click', () => handleCopyShare(copyLinkBtn));
      cardImgBtn.addEventListener('click', openShareCardModal);
      shareCloseBtn.addEventListener('click', closeShareModal);
      shareCopyInBtn.addEventListener('click', () => handleCopyShare(shareCopyInBtn));
      shareModal.addEventListener('click', event => {
        if (event.target === shareModal) closeShareModal();
      });

      drawerBody.addEventListener('click', event => {
        const peerBtn = event.target.closest('.drawer-peer-btn[data-filter-advisor]');
        if (peerBtn) {
          const advKey = peerBtn.getAttribute('data-filter-advisor');
          const advLabel = peerBtn.getAttribute('data-advisor-label') || advKey;
          closeDrawer();
          activateTab('scholars');
          clearFilters();
          currentAdvisorFilter = { key: advKey, label: advLabel };
          renderDirectory();
          const toolsEl = document.getElementById('scholar-ledger-tools');
          if (toolsEl) toolsEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
          return;
        }
        const link = event.target.closest('a[href^="#scholar-"]');
        if (!link) return;
        const target = document.getElementById(link.getAttribute('href').slice(1));
        if (target) {
          event.preventDefault();
          if (target.hidden) {
            clearFilters();
            renderDirectory();
          }
          openDrawer(target, null, { noFocus: true });
          target.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
        }
      });

      // Global keyboard shortcuts when drawer is open
      document.addEventListener('keydown', event => {
        if (!shareModal.hidden) {
          if (event.key === 'Escape') {
            event.preventDefault();
            closeShareModal();
          }
          return;
        }
        if (drawer.hidden) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          closeDrawer();
        } else if (event.key === 'ArrowLeft' && !event.target.closest('input, textarea')) {
          event.preventDefault();
          stepDrawer(-1);
        } else if (event.key === 'ArrowRight' && !event.target.closest('input, textarea')) {
          event.preventDefault();
          stepDrawer(1);
        }
      });

      // Lineage -> Scholar backlink & URL hash deep linking
      function handleHash() {
        const hash = location.hash.slice(1);
        if (!hash) return;
        if (hash === 'wmss-lineage') { activateTab('lineage'); return; }
        if (hash === 'wmss-honors' || hash === 'wmss-honors-shell') { activateTab('honors'); return; }
        if (hash === 'wmss-campus') { activateTab('campus'); return; }
        if (hash === 'wmss-scholars') { activateTab('scholars'); return; }
        if (hash.startsWith('scholar-')) {
          const target = document.getElementById(hash);
          if (target && scholarCards.includes(target)) {
            activateTab('scholars');
            if (target.hidden) {
              clearFilters();
              renderDirectory();
            }
            target.scrollIntoView({ behavior: 'instant', block: 'center' });
            openDrawer(target, target, { keepHash: true });
          }
        }
      }

      // Click on #wmss-lineage "读学子故事" backlinks
      document.addEventListener('click', event => {
        const link = event.target.closest('a.story-backlink[href^="#scholar-"]');
        if (!link) return;
        const target = document.getElementById(link.getAttribute('href').slice(1));
        if (target && scholarCards.includes(target)) {
          event.preventDefault();
          activateTab('scholars');
          if (target.hidden) {
            clearFilters();
            renderDirectory();
          }
          target.scrollIntoView({ behavior: 'instant', block: 'center' });
          openDrawer(target, link);
        }
      });

      activateTab('scholars');
      if (scholarCards.some(c => c.getAttribute('data-trs-dynamic') === '1')) {
        applySort('pinyin');
      }
      renderDirectory();
      handleHash();
      window.addEventListener('hashchange', handleHash);
    } else {
      directory('data-scholar-filter', 'data-scholar-cat', 'scholars-count', 'scholars-toggle-btn', 12, '学子');
    }
  })();
})();
