/* Shared interactions: identity & stage sync, reversible controls, non-interruptive UI, unified filters & utilities. */
(() => {
  const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = () => (prefersReducedMotion() ? 'auto' : 'smooth');

  function getShanghaiDateParts() {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date()).map(p => [p.type, p.value])
    );
    return `${parts.year}-${parts.month}-${parts.day}`;
  }

  function safeStorageGet(key) {
    try { return localStorage.getItem(key); } catch (_) { return null; }
  }
  function safeStorageSet(key, val) {
    try { localStorage.setItem(key, val); } catch (_) { /* Storage may be disabled. */ }
  }

  function safeReplaceUrl(urlOrHash) {
    if (!history.replaceState) return;
    try { history.replaceState(null, '', urlOrHash); } catch (_) { /* file:// or restricted origin */ }
  }

  // 中文语义断行引擎：专名原子保护 + Intl.Segmenter 通用分词 + 中文韵律黏着，杜绝劈词与孤字换行
  const SEMANTIC_ATOMS = [
    '长非编码 RNA', '非编码 RNA', 'DNA 条形码库', 'DNA 条形码', 'CRISPR 基因编辑', '1550 种', '2023 年',
    '大叶千斤拔', '蔓性野牡丹', '附生维管植物', '多倍体蔊菜', '丛枝菌根真菌', '多花黄精', '裸叶石韦', '鼓槌石斛',
    '喜马拉雅', '西双版纳', '高黎贡山', '冈底斯山脉', '安第斯山脉', '撒哈拉沙漠', '青藏高原',
    '干热河谷', '稀树灌草丛', '常绿阔叶林', '亚热带树木', '热带雨林', '热带森林', '热带胶林', '高山植物',
    '有花植物', '草本植物', '木本油料植物', '木本植物', '苔藓植物', '豆科植物', '豆科牧草', '药用植物', '食果动物', '食草动物',
    '兰花螳螂', '独角犀牛', '东方蜜蜂', '西方蜜蜂', '本土胡蜂', '无刺蜂', '榕小蜂', '传粉小蜂', '大蚁蛛', '啄花鸟', '绣眼鸟', '野生象群', '野生亚洲象', '亚洲象',
    '北美红杉', '苍山冷杉', '百年冷杉', '南亚松', '云南松', '思茅松', '望天树', '绞杀榕', '桑寄生', '土沉香', '马先蒿', '附生兰', '附生苔藓', '附生植物',
    '大果土楠', '再富藤属', '锦鸡儿属', '夹竹桃科', '马鞭草科', '唇形科', '香薷族', '黄杞属', '血桐属', '兰属植物', '硬叶栎树', '三棱栎', '耳蕨',
    '海南山姜', '星油藤', '油莎豆', '香附子', '小桐子', '麻风树', '蒜头果', '清香木', '米仔兰', '续随子', '籽粒苋', '姜三七',
    '牛油果', '元江野生稻', '野生稻', '橡胶树', '橡胶林', '轻木', '雪松', '苏铁', '云杉', '楠木', '青冈', '枇杷', '紫苏', '香薷',
    '菟丝子', '无根藤', '蔊菜', '蔓菁', '豌豆', '大豆', '番茄', '水稻', '稻米', '春茶', '茶树', '茶蚜', '茶园', '李树', '竹子', '可可',
    '依兰花', '依兰精油', '蜣螂', '猎蝽', '白蚁', '胡蜂', '兰花', '榕树', '松树', '冷杉', '红树植物', '红树',
    '第四纪冰期', '古地中海', '欧亚大陆', '地中海', '哀牢山', '横断山系', '横断山', '滇西南', '滇西北', '苍山', '元江', '红河', '建水',
    '东南亚', '北半球', '日本列岛', '西海岸', '尼泊尔', '老挝南部', '泰国北部', '维多利亚山', '欧洲黑山', '喀斯特山地', '喀斯特',
    '生物多样性保护区', '生物多样性', '自然保护规划', '自然保护区', '自然保护', '生态补偿机制', '生态系统', '生态功能', '生态恢复', '微纳塑料',
    '叶绿体基因', '叶绿体', '光合效率', '光合作用', '光保护蛋白', '磷酸酶基因', '茉莉酸信号', '生长素信号', '基因组', '基因网络', '基因开关', '基因变异', '基因调控', '基因技术', '表观调控',
    '泡状细胞', '细胞壁', '细胞实验', '导管气栓堵塞', '导管结构', '气栓堵塞', '气生根', '根茎腐病', '根腐病', '链霉菌', '菌根真菌', '球囊霉素', '土壤真菌群落', '土壤微生物', '功能微生物', '微生物',
    '褪黑素', '赤霉素', '神经酸', '纳米颗粒', '铁锌氧化物', '重金属镉', '杀菌剂', '生石灰', '含铁量', '铁平衡', '铁元素', '铁中毒', '吸铁速度', '多组蛋白', '蛋白搭档',
    '碳水平衡', '陆地碳库', '土壤碳', '有机碳', '碳氮比', '碳循环', '净吸收', '植物化石', '叶片化石', '古代花粉', '植物标本', '馆藏植物标本', '植物群落', '植物生理', '食品安全', '天然橡胶', '天然化合物', '抗炎活性', '化学物质', '矿质养分',
    '红外无人机', '红外相机', '机器学习', '数据平台', '大数据', '分类学家', '分子设计育种', '分子开关', '分子刹车', '种间杂交', '近缘属', '近缘', '亲缘关系', '关系网',
    '摇摆舞', '蜜源方位', '蜜源位置', '气候变暖', '气候干暖化', '极端干旱', '极端热浪', '微气候', '昼夜节律', '生物钟', '开花时钟', '睡眠节律', '衰老期', '安全余量', '安全输水', '水分利用效率',
    '分布区', '栖息地', '保护区', '核心区', '优先区', '边缘地带', '人工经济林', '人工造林', '原始林', '次生林', '围栏封育', '林下植被', '近自然', '小树林', '常绿林', '高山林', '木质部', '森林样带', '样带',
    '树冠顶层', '树冠', '树干基部', '树叶', '叶片', '老叶', '复叶', '小叶', '菜叶', '叶面', '叶枕', '卷叶', '卷须', '落叶', '茎节', '种仁', '种质', '株型', '株系', '幼苗', '新苗', '残体', '年轮', '树荫', '浓雾', '雨水', '有效水', '失水', '吸水', '增产', '减产', '抗病力', '减排行为', '气候课', '山水草木', '青少年', '油料作物', '药食两用', '传统傣药', '间作园', '果树', '药材', '胶园', '胶农', '木料', '贸易木材', '非法采伐', '树种', '物种', '种群', '演化树', '对称方式', '精确度', '耐高温', '高寒环境', '高盐海水', '强酸性', '碱性环境', '盐碱胁迫', '干暖化', '升温', '旱涝', '干季', '雨季', '旱季', '清晨', '冬天', '未来', '当年', '如今', '曾经', '原本', '传统', '现代', '野生', '本土', '外来', '全球', '东亚', '云南', '美国', '缅甸',
    '三千多万年前', '五千六百万年前', '三千万年前', '一百多年', '二十年后', '三万多种', '三分之二', '一公顷', '一朵花', '一片落叶', '一粒种子', '一座花园', '两片', '两种', '两株', '两件', '两张', '三枚', '三成', '三种', '三片', '五片', '八个', '五个', '几片', '几种', '几度', '几天', '几十米高', '每棵树', '每个国家', '同一种', '同一片', '同一时期', '同一规律', '同种', '同属',
    '为什么', '怎么样', '怎样', '怎么', '哪些', '哪里', '多少', '多大', '多久', '多高', '多深', '多密', '何时', '是不是', '有没有', '能不能', '会不会', '越来越', '一步步', '一次次', '忽明忽暗', '忽多忽少', '各不相同', '昼开夜合', '自述', '还剩', '还能', '还会', '还是', '才能', '更能', '最能', '也能', '就能', '更易', '容易',
    '传粉', '光合', '调控', '分化', '演化', '退缩', '恢复', '重塑', '还原', '留住', '守住', '扛住', '稳住', '锁住', '藏着', '帮它', '帮植物', '帮森林', '帮土壤', '帮作物', '帮土地', '帮分类学家', '告诉我们', '决定', '影响', '防止', '抵御', '减轻', '提高', '降低', '增加', '减少', '促进', '抑制', '主导', '塑造', '招募', '筛选', '识别', '判断', '推断', '测算出', '厘清', '划清', '划出', '选出', '长出', '算出', '读出', '看出', '认出', '找回', '收回', '送回', '钻进', '引来', '引开', '留存', '保留', '维持', '遵循', '兼顾', '利用', '结合', '适应', '感知', '理解', '参与', '依靠', '寄生', '共生', '套种', '间种', '播撒', '传播', '迁移', '活动', '飞行', '觅食', '捕食', '啃食', '虫食', '惊扰', '攻击', '滑翔', '攀爬', '分解', '固定', '吸收', '合成', '积累', '活化', '分泌', '萌发', '凋落', '开花', '杂交', '丢失', '失去', '翻倍', '崛起', '兴起', '抬升', '退出', '突破', '孕育出', '确立为', '划归到', '重新', '逐渐', '逐步', '迅速', '快速', '精准', '科学', '共同', '同时', '反而', '其实', '究竟', '主要', '通常', '格外', '远远', '频繁', '剧烈', '严重', '罕见', '棘手', '充沛', '丰富', '巨大', '微小', '小小', '高大', '健康', '有益', '有利', '可用', '天然', '人工', '地下', '地上', '空中', '体内', '体外', '林下', '林子', '城里', '海边', '海岸边', '山上', '山脉', '山地', '草甸', '草地', '陆地', '土壤', '空气', '大气', '水里', '雨中', '密林', '森林', '雨林', '植物', '动物', '昆虫', '鸟类', '真菌', '细菌', '作物', '蔬菜', '果实', '种子', '花粉', '花朵', '根系', '根茎', '块茎', '汁液', '黏液', '气味', '香气', '树脂', '油脂', '淀粉', '脂肪', '养分', '水分', '成分', '物质', '线索', '证据', '密码', '印记', '规律', '边界', '界限', '差异', '变化', '动荡', '限制', '前提', '特征', '结构', '机制', '策略', '网络', '格局', '历史', '阶段', '功能', '能力', '品质', '产量', '效率', '速度', '位置', '方位', '比例', '含量', '大小', '早晚', '矛盾', '同伴', '观众', '近亲', '寄主', '孩子', '学生', '人们', '人类', '国家', '地方', '世界', '自然', '环境', '压力', '威胁', '毒害', '风险', '问题', '行为', '兴趣', '动作', '声音', '工具', '镜子', '时钟', '剪刀', '刹车', '开关', '通道', '走廊', '盲区', '肥力', '木材', '土穴'
  ];
  const semanticAtomRe = new RegExp(
    '([“「《][^”」》]{1,8}[”」》]|' +
    Array.from(new Set(SEMANTIC_ATOMS))
      .sort((a, b) => b.length - a.length)
      .map(s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
      .join('|') + ')',
    'g'
  );
  const zhWordSeg = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh-CN', { granularity: 'word' })
    : null;
  const attachPrevRe = /^[，、。？！：；”’」》）的得地了着过吗呢吧呀里中上下内外间后前时等]$/;
  const attachNextRe = /^[“‘「《（从在把被让向对为给靠用比与和或及将最更越不能会都也就却再又还离近每各哪这那一两三几多]$/;

  function splitSemanticChunks(clause) {
    const raw = [];
    let last = 0;
    for (const m of String(clause || '').matchAll(semanticAtomRe)) {
      if (m.index > last) {
        const gap = clause.slice(last, m.index);
        if (zhWordSeg) {
          for (const s of zhWordSeg.segment(gap)) raw.push(s.segment);
        } else {
          raw.push(gap);
        }
      }
      raw.push(m[0]);
      last = m.index + m[0].length;
    }
    if (last < clause.length) {
      const gap = clause.slice(last);
      if (zhWordSeg) {
        for (const s of zhWordSeg.segment(gap)) raw.push(s.segment);
      } else {
        raw.push(gap);
      }
    }
    const tokens = [];
    for (let i = 0; i < raw.length; i++) {
      const cur = raw[i];
      if (!cur) continue;
      if (cur === ' ' && tokens.length) { tokens[tokens.length - 1] += ' '; continue; }
      tokens.push(cur);
    }
    const pass1 = [];
    let carry = '';
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      if (!carry && attachNextRe.test(tok) && i + 1 < tokens.length && !/^[，、。？！：；]/.test(tokens[i + 1])) {
        carry = tok;
      } else if (carry) {
        if ((carry + tok).length <= 7) pass1.push(carry + tok);
        else { pass1.push(carry); pass1.push(tok); }
        carry = '';
      } else {
        pass1.push(tok);
      }
    }
    if (carry) pass1.push(carry);
    const pass2 = [];
    for (let i = 0; i < pass1.length; i++) {
      const tok = pass1[i];
      if (pass2.length && (attachPrevRe.test(tok) || /^[，、。？！：；”’」》）↗\s]+$/.test(tok))) {
        pass2[pass2.length - 1] += tok;
      } else {
        pass2.push(tok);
      }
    }
    if (pass2.length >= 2) {
      const tail = pass2[pass2.length - 1];
      const tailChars = tail.replace(/[，、。？！：；”’」》）↗\s]/g, '').length;
      if (tailChars <= 2 && (pass2[pass2.length - 2].length + tail.length) <= 9) {
        pass2[pass2.length - 2] += pass2.pop();
      }
    }
    return pass2;
  }

  function appendSemanticText(container, text) {
    const chunks = splitSemanticChunks(text);
    chunks.forEach((chunk, idx) => {
      if (idx > 0) container.append(document.createElement('wbr'));
      if (chunk.length <= 10) {
        const seg = document.createElement('span');
        seg.className = 'rq-seg';
        seg.textContent = chunk;
        container.append(seg);
      } else {
        container.append(document.createTextNode(chunk));
      }
    });
  }
  window.XTBGAppendSemanticText = appendSemanticText;

  // 全站唯一共享双域路由解析器（静态站保留相对文件名；TRS 网站群自动将 9 个栏目文件映射至真实频道目录，保留 query/hash/外链/独立单页）
  const TRS_CHANNEL_MAP = {
    'yjs_dsdw.html': 'dsdw/',
    'yjs_fuwu.html': 'fwzn80128/',
    'yjs_zsxx.html': 'yjszsxx/',
    'yjs_lxwm.html': 'contact/',
    'yjs_xsgz.html': 'xsgz/',
    'yjs_tzgg.html': 'notice/',
    'yjs_xwdt.html': 'xwdt/',
    'yjs_pygl.html': 'pygl/',
    'yjs_xwdb.html': 'xwxk/',
    'yjs_wmss_scholars.html': 'xyxz/',
  };
  let sharedDynamicHtmlPromise = null;
  let sharedDynamicItemsPromise = null;
  function getSiteRootPrefix() {
    const rawRoot = (document.body && document.body.dataset && document.body.dataset.siteRoot) || '';
    if (rawRoot) return rawRoot.replace(/\/+$/, '') + '/';
    const ps = Array.from(document.scripts).find(s => (s.getAttribute('src') || '').includes('js/portal.js'));
    const sSrc = ps ? (ps.getAttribute('src') || '') : '';
    return sSrc.includes('/2022/yjsjy/') ? '/2022/yjsjy/' : '';
  }
  function resolveSitePath(relPath) {
    const raw = String(relPath || '').trim();
    if (!raw || /^(?:https?:|mailto:|tel:|#)/i.test(raw)) return raw;
    const prefix = getSiteRootPrefix();
    let cleaned = raw.replace(/^\.\//, '');
    // 若已带 /2022/yjsjy/ 前缀且指向 9 个静态栏目文件名，同样统一转为真实 TRS 频道路径
    let explicitRoot = '';
    if (prefix && cleaned.startsWith(prefix)) {
      explicitRoot = prefix;
      cleaned = cleaned.slice(prefix.length);
    } else if (cleaned.startsWith('/')) {
      return cleaned;
    }
    const m = /^([^?#]+)([?#][\s\S]*)?$/.exec(cleaned);
    if (!m) return (explicitRoot || prefix) + cleaned;
    const filePart = m[1];
    const suffix = m[2] || '';
    if (prefix && Object.prototype.hasOwnProperty.call(TRS_CHANNEL_MAP, filePart)) {
      return prefix + TRS_CHANNEL_MAP[filePart] + suffix;
    }
    return (explicitRoot || prefix) + filePart + suffix;
  }
  window.XTBGResolveSitePath = resolveSitePath;
  function rafThrottle(fn) {
    let rafId = 0;
    return function throttled(...args) {
      if (rafId) return;
      rafId = requestAnimationFrame(() => {
        rafId = 0;
        fn.apply(this, args);
      });
    };
  }
  const loadedModules = new Set();
  function loadPageModule(relPath) {
    if (loadedModules.has(relPath)) return;
    loadedModules.add(relPath);
    const portalScript = Array.from(document.scripts).find(s => (s.getAttribute('src') || '').includes('js/portal.js'));
    const rawSrc = portalScript ? (portalScript.getAttribute('src') || '') : '';
    const ver = rawSrc.includes('?') ? rawSrc.slice(rawSrc.indexOf('?')) : '';
    const s = document.createElement('script');
    s.defer = true;
    s.src = resolveSitePath(relPath + ver);
    s.onerror = () => loadedModules.delete(relPath);
    document.head.appendChild(s);
  }
  function fetchDynamicIndexHtml() {
    if (sharedDynamicHtmlPromise) return sharedDynamicHtmlPromise;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      return Promise.resolve(null);
    }
    const url = resolveSitePath('dynamic_index.html') + '?t=' + Math.floor(Date.now() / 60000);
    const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 8000) : 0;
    sharedDynamicHtmlPromise = fetch(url, { credentials: 'same-origin', signal: ctrl ? ctrl.signal : undefined })
      .then(res => {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.text();
      })
      .catch(() => {
        sharedDynamicHtmlPromise = null;
        sharedDynamicItemsPromise = null;
        return null;
      })
      .finally(() => {
        if (timer) clearTimeout(timer);
      });
    return sharedDynamicHtmlPromise;
  }
  function fetchDynamicFeedItems() {
    if (sharedDynamicItemsPromise) return sharedDynamicItemsPromise;
    sharedDynamicItemsPromise = fetchDynamicIndexHtml().then(htmlText => {
      if (!htmlText) return null;
      const doc = new DOMParser().parseFromString(htmlText, 'text/html');
      const seen = new Set();
      const list = [];
      doc.querySelectorAll('.dyn-item').forEach(node => {
        const link = node.querySelector('a.dyn-link') || node.querySelector('a[href]');
        if (!link) return;
        const title = (link.textContent || '').replace(/\s+/g, ' ').trim();
        const rawHref = (link.getAttribute('href') || '').trim();
        if (!title || !rawHref || /^(?!https?:)[a-z][a-z0-9+.-]*:/i.test(rawHref)) return;
        const cat = (node.getAttribute('data-cat') || (node.closest('[data-cat]') && node.closest('[data-cat]').getAttribute('data-cat')) || '通知公告').trim();
        const date = (node.getAttribute('data-date') || '').trim();
        const absEl = node.querySelector('.dyn-abs');
        const abs = absEl ? (absEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        let normKey = rawHref;
        try {
          const u = new URL(resolveSitePath(rawHref), location.href);
          normKey = u.pathname + u.search;
        } catch (_) {}
        if (seen.has(normKey)) return;
        seen.add(normKey);
        list.push({ cat, date, title, abs, href: rawHref, hay: `${title} ${abs}` });
      });
      list.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return list;
    });
    return sharedDynamicItemsPromise;
  }

  function connectTabs(selector, panelId, onSelect) {
    const buttons = Array.from(document.querySelectorAll(selector));
    if (!buttons.length) return null;
    function select(button, focus = false, notify = true) {
      buttons.forEach(item => {
        const selected = item === button;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        item.classList.toggle('active', selected);
        const panel = document.getElementById(panelId(item));
        if (panel) {
          panel.hidden = !selected;
          panel.classList.toggle('active', selected);
        }
      });
      if (focus) button.focus();
      if (notify && onSelect) onSelect(button);
    }
    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(button, false, true));
      button.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
        if (event.key === 'ArrowLeft') next = (index + buttons.length - 1) % buttons.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = buttons.length - 1;
        if (next !== undefined) {
          event.preventDefault();
          select(buttons[next], true, true);
        }
      });
    });
    select(buttons.find(b => b.getAttribute('aria-selected') === 'true') || buttons[0], false, false);
    return { buttons, select };
  }

  // 1. 首页身份与跨页记忆（不追踪、不上传，仅在当前浏览器承接用户已选身份）
  const ROLE_KEY = 'xtbg.education.role';
  const STAGE_KEY = 'xtbg.education.stage';
  const LOGIN_TAB_KEY = 'xtbg.education.loginTab';
  const ROLE_TO_STAGE = { apply: 'candidate', student: 'enrolled', supervisor: 'enrolled', alumni: 'graduation' };

  const rememberedRole = safeStorageGet(ROLE_KEY);
  const roleGuide = document.querySelector('[data-role-guide]');
  function updateGuide(role) {
    if (!roleGuide) return;
    const target = role === 'supervisor' ? 'supervisor-quick' : 'stage-panel-' + ROLE_TO_STAGE[role];
    roleGuide.href = roleGuide.getAttribute('href').split('#')[0] + '#' + target;
  }

  // 1A. 老用户（在读生 / 导师）回访首页：零 CLS 封面顶缘极简快捷条，零滚屏直达高频入口，随时可关闭或切换身份
  let returningBar = null;
  const RETBAR_CLOSE_KEY = 'xtbg.education.retbar.closed';
  let returningBarDismissed = false;
  try { returningBarDismissed = sessionStorage.getItem(RETBAR_CLOSE_KEY) === '1'; } catch (_) {}
  const RETURNING_SHORTCUTS = {
    student: {
      label: '在读生常用',
      links: [
        { text: '常用表格', href: 'yjs_fuwu.html#forms' },
        { text: '培养流程', href: 'yjs_pygl_banli.html' },
        { text: '学位申请', href: 'yjs_xwdb_banli.html' },
        { text: '奖助医保', href: 'yjs_xjzj.html' },
        { text: '在园服务', href: 'yjs_ryly_banli.html' },
      ],
    },
    supervisor: {
      label: '导师常用',
      links: [
        { text: '学业审核 (SEP) ↗', href: 'https://sep.ucas.ac.cn/sepCard/teacherCard', ext: true },
        { text: '导师培训 ↗', href: 'http://ucastutor.ucas.ac.cn/front/index', ext: true },
        { text: '培养流程', href: 'yjs_pygl_banli.html' },
        { text: '学位申请', href: 'yjs_xwdb_banli.html' },
        { text: '常用表格', href: 'yjs_fuwu.html#forms' },
        { text: '通知公告', href: 'yjs_tzgg.html' },
      ],
    },
  };
  function syncReturningBar(role) {
    const hero = document.body.classList.contains('edu-home') && document.querySelector('.forest-hero');
    if (!hero) return;
    const cfg = !returningBarDismissed && RETURNING_SHORTCUTS[role];
    if (!cfg) {
      if (returningBar) returningBar.hidden = true;
      hero.classList.remove('has-returning-bar');
      return;
    }
    if (!returningBar) {
      returningBar = document.createElement('nav');
      returningBar.className = 'edu-returning-bar';
      returningBar.setAttribute('aria-label', '常用办事直达');
      hero.insertBefore(returningBar, hero.firstChild);
      returningBar.addEventListener('click', event => {
        if (event.target.closest('[data-returning-close]')) {
          returningBarDismissed = true;
          try { sessionStorage.setItem(RETBAR_CLOSE_KEY, '1'); } catch (_) {}
          returningBar.hidden = true;
          hero.classList.remove('has-returning-bar');
        }
      });
    }
    const itemsHtml = cfg.links.map(item => {
      const ext = item.ext ? ' target="_blank" rel="noopener noreferrer"' : '';
      const resolvedHref = item.ext ? item.href : resolveSitePath(item.href);
      return `<a href="${resolvedHref}"${ext}>${item.text}</a>`;
    }).join('');
    returningBar.innerHTML =
      '<div class="edu-returning-inner edu-width">' +
        `<span class="edu-returning-tag">${cfg.label}</span>` +
        `<div class="edu-returning-links">${itemsHtml}</div>` +
        '<div class="edu-returning-ops">' +
          '<a class="edu-returning-switch" href="#identity">切换身份 ↓</a>' +
          '<button type="button" class="edu-returning-close" data-returning-close aria-label="收起快捷条">×</button>' +
        '</div>' +
      '</div>';
    returningBar.hidden = false;
    hero.classList.add('has-returning-bar');
  }

  const roles = connectTabs('[data-role]', btn => 'panel-' + btn.dataset.role, btn => {
    const r = btn.dataset.role;
    if (r) {
      safeStorageSet(ROLE_KEY, r);
      if (ROLE_TO_STAGE[r]) safeStorageSet(STAGE_KEY, ROLE_TO_STAGE[r]);
      updateGuide(r);
      returningBarDismissed = false;
      syncReturningBar(r);
      const url = new URL(location.href);
      url.searchParams.set('role', r);
      safeReplaceUrl(url.href);
    }
  });
  connectTabs('[data-enrollment]', btn => 'route-' + btn.dataset.enrollment);
  connectTabs('[data-news]', btn => 'news-panel-' + btn.dataset.news);

  // 报考指南：学位申请要求 3 页签（学硕 / 专硕 / 博士）
  connectTabs('[data-degree-tab]', btn => 'deg-panel-' + btn.dataset.degreeTab);

  // 招生信息：多维分类 + 年份 + 关键词实时筛选与历史记录展开
  const zsList = document.querySelector('[data-zs-list]');
  if (zsList) {
    const zsRows = Array.from(zsList.querySelectorAll('.zs-row'));
    const zsTabs = Array.from(document.querySelectorAll('[data-zs-cat]'));
    const zsYear = document.querySelector('[data-zs-year]');
    const zsKw = document.querySelector('[data-zs-kw]');
    const zsCount = document.querySelector('[data-zs-count]');
    const zsEmpty = document.querySelector('[data-zs-empty]');
    const zsMoreWrap = document.querySelector('[data-zs-more-wrap]');
    const zsMoreBtn = document.querySelector('[data-zs-more]');
    const zsReset = document.querySelector('[data-zs-reset]');
    const preset = new URLSearchParams(location.search);
    const cat = preset.get('cat');
    let curCat = zsTabs.some(btn => btn.dataset.zsCat === cat) ? cat : 'all';
    let expanded = preset.get('more') === '1';
    if (zsYear && [...zsYear.options].some(option => option.value === preset.get('year'))) zsYear.value = preset.get('year');
    if (zsKw) zsKw.value = preset.get('q') || '';

    const applyZsFilter = (sync = true) => {
      const yr = zsYear ? zsYear.value : 'all';
      const kw = zsKw ? zsKw.value.trim().toLowerCase() : '';
      const filtering = curCat !== 'all' || yr !== 'all' || kw.length > 0;
      if (zsReset) zsReset.hidden = !filtering;
      zsTabs.forEach(btn => {
        const active = btn.dataset.zsCat === curCat;
        btn.classList.toggle('active', active);
        btn.setAttribute('aria-selected', String(active));
        btn.tabIndex = active ? 0 : -1;
      });
      if (sync) {
        const url = new URL(location.href);
        for (const [key,value] of Object.entries({cat:curCat === 'all' ? '' : curCat,year:yr === 'all' ? '' : yr,q:zsKw.value.trim(),more:expanded ? '1' : ''})) {
          if (value) url.searchParams.set(key, value);
          else url.searchParams.delete(key);
        }
        url.hash = 'zs-archive';
        safeReplaceUrl(url.href);
      }
      let matched = 0;
      zsRows.forEach(row => {
        const cats = (row.dataset.cats || '').split(/\s+/);
        const okCat = curCat === 'all' || cats.includes(curCat);
        const okYear = yr === 'all' || row.dataset.year === yr;
        const okKw = kw.split(/\s+/).every(word => row.textContent.toLowerCase().includes(word));
        const ok = okCat && okYear && okKw;
        if (ok) matched++;
        const show = ok && (filtering || expanded || matched <= 15);
        row.hidden = !show;
        row.classList.remove('is-folded');
      });
      if (zsCount) {
        zsCount.textContent = filtering ? `找到 ${matched} 条，共 ${zsRows.length} 条` : `显示 ${expanded ? matched : Math.min(matched,15)} 条，共 ${matched} 条`;
      }
      if (zsEmpty) zsEmpty.hidden = matched > 0;
      if (zsMoreWrap) {
        zsMoreWrap.hidden = filtering || expanded || matched <= 15;
      }
    };

    zsTabs.forEach((btn, idx) => {
      btn.addEventListener('click', () => {
        curCat = btn.dataset.zsCat || 'all';
        applyZsFilter();
      });
      btn.addEventListener('keydown', ev => {
        let next;
        if (ev.key === 'ArrowRight') next = (idx + 1) % zsTabs.length;
        if (ev.key === 'ArrowLeft') next = (idx + zsTabs.length - 1) % zsTabs.length;
        if (ev.key === 'Home') next = 0;
        if (ev.key === 'End') next = zsTabs.length - 1;
        if (next !== undefined) {
          ev.preventDefault();
          zsTabs[next].focus();
          zsTabs[next].click();
        }
      });
    });
    if (zsYear) zsYear.addEventListener('change', applyZsFilter);
    if (zsKw) zsKw.addEventListener('input', applyZsFilter);
    if (zsMoreBtn) {
      zsMoreBtn.addEventListener('click', () => {
        expanded = true;
        applyZsFilter();
      });
    }
    bindEscapeClear(zsKw, applyZsFilter);
    zsReset?.addEventListener('click', () => {
      curCat = 'all';
      zsYear.value = 'all';
      zsKw.value = '';
      expanded = false;
      applyZsFilter();
      zsKw.focus({preventScroll:true});
    });
    applyZsFilter(false);
  }

  // 科研环境：科研支撑工作台 3 页签（支持 URL #tab-stations / #tab-labs / #tab-instruments 直达）
  const envTabs = connectTabs('[data-env-tab]', btn => 'tab-' + btn.dataset.envTab, btn => {
    const t = btn.dataset.envTab;
    if (t) safeReplaceUrl('#tab-' + t);
  });
  if (envTabs) {
    const syncEnvHash = () => {
      const h = (location.hash || '').replace(/^#/, '');
      if (!h.startsWith('tab-')) return;
      const key = h.slice(4);
      const btn = envTabs.buttons.find(b => b.dataset.envTab === key);
      if (btn) {
        envTabs.select(btn, false, false);
        const wb = document.getElementById('env-platforms');
        if (wb) wb.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    };
    syncEnvHash();
    window.addEventListener('hashchange', syncEnvHash);
  }

  // 办事大厅系统 Tabs（支持 URL ?tab= / #tab_xxx 与本机记忆，自动避开默认停留在管理员页）
  const loginTabs = connectTabs('[data-tab]', btn => btn.dataset.tab, btn => {
    const tabId = btn.dataset.tab;
    if (tabId && tabId !== 'tab_admin') safeStorageSet(LOGIN_TAB_KEY, tabId);
  });
  if (loginTabs) {
    const params = new URLSearchParams(location.search);
    const tabParam = params.get('tab');
    const hashId = (location.hash || '').replace(/^#/, '');
    const mapShort = { sep: 'tab_sep', intranet: 'tab_intranet', cloud: 'tab_cloud', admin: 'tab_admin' };
    const desired = mapShort[tabParam] || tabParam || (hashId.startsWith('tab_') ? hashId : null) || safeStorageGet(LOGIN_TAB_KEY);
    if (desired) {
      const btn = loginTabs.buttons.find(b => b.dataset.tab === desired);
      if (btn) loginTabs.select(btn, false, false);
    }
  }

  const pageParams = new URLSearchParams(location.search);
  const initialRole = pageParams.get('role') || rememberedRole;
  if (roles && initialRole) {
    const btn = roles.buttons.find(item => item.dataset.role === initialRole);
    if (btn) roles.select(btn, false, false);
  }
  if (roles) {
    const activeRole = roles.buttons.find(item => item.getAttribute('aria-selected') === 'true').dataset.role;
    updateGuide(activeRole);
    syncReturningBar(activeRole);
  }
  const enrollment = pageParams.get('enrollment');
  if (enrollment) {
    const tab = Array.from(document.querySelectorAll('[data-enrollment]')).find(
      el => el.dataset.enrollment === enrollment
    );
    if (tab) tab.click();
  }

  // 2. 主导航下拉菜单：互斥单开、桌面顺滑悬停、再按立即收回、Esc 收起并归还焦点
  const navGroups = Array.from(document.querySelectorAll('.edu-nav-group'));
  if (navGroups.length) {
    let leaveTimer = null;

    function closeAllNavs(except = null, returnFocus = false) {
      navGroups.forEach(g => {
        if (g !== except && g.open) {
          const hadFocus = returnFocus && g.contains(document.activeElement);
          g.open = false;
          if (hadFocus) {
            const sum = g.querySelector('summary');
            if (sum) sum.focus();
          }
        }
      });
    }

    const hoverNav = window.matchMedia('(hover: hover) and (pointer: fine) and (min-width: 701px)');
    navGroups.forEach(group => {
      let byHover = false;

      group.addEventListener('mouseenter', () => {
        if (hoverNav.matches) {
          clearTimeout(leaveTimer);
          closeAllNavs(group);
          if (!group.open) {
            group.open = true;
            byHover = true;
          }
        }
      });

      group.addEventListener('mouseleave', () => {
        if (hoverNav.matches) {
          clearTimeout(leaveTimer);
          leaveTimer = setTimeout(() => {
            if (!group.matches(':focus-within')) group.open = false;
          }, 160);
        }
      });

      const summary = group.querySelector('summary');
      if (summary) {
        summary.addEventListener('click', e => {
          closeAllNavs(group);
          if (byHover && group.open && e.detail > 0) e.preventDefault();
          byHover = false;
        });
      }
    });

    document.addEventListener('click', e => {
      if (!e.target.closest('.edu-nav-group')) closeAllNavs();
    });
    document.addEventListener('focusin', event => closeAllNavs(event.target.closest('.edu-nav-group')));

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') closeAllNavs(null, true);
    });
  }

  // 通用 details（更多菜单、首页数据平台/快速链接）：Esc 收起并归还焦点
  document.querySelectorAll('.edu-more').forEach(menu => {
    document.addEventListener('click', event => { if (!menu.contains(event.target)) menu.open = false; });
    menu.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        menu.open = false;
        const sum = menu.querySelector('summary');
        if (sum) sum.focus();
      }
    });
  });

  document.querySelectorAll('.edu-platforms details').forEach(det => {
    det.addEventListener('keydown', event => {
      if (event.key === 'Escape' && det.open) {
        det.open = false;
        const sum = det.querySelector('summary');
        if (sum) sum.focus();
      }
    });
  });

  // 3. 首页焦点新闻切换器：按设计规范取消自动轮播，绝不打断阅读；支持按钮/圆点/左右键/滑动
  (() => {
    const dataScript = document.getElementById('featuredStoryData');
    if (!dataScript) return;
    try {
      const rawData = JSON.parse(String(dataScript.textContent).replace(/,\s*([\]\}])/g, '$1'));
      const slides = Array.isArray(rawData) ? rawData : (rawData.slides || []);
      if (!slides || !slides.length) return;

      let currentIdx = 0;
      const tagEl = document.getElementById('storyTag');
      const titleLink = document.getElementById('storyTitleLink');
      const dateEl = document.getElementById('storyDate');
      const sumEl = document.getElementById('storySummary');
      const mediaImg = document.getElementById('storyMediaImg');
      const mediaLink = document.getElementById('storyMediaLink');
      const captionEl = document.getElementById('storyCaption');
      const counterEl = document.getElementById('storyCounter');
      const dots = Array.from(document.querySelectorAll('#storyDots .story-dot'));
      const card = document.getElementById('featuredStoryCard');
      const prevBtn = document.getElementById('storyPrev');
      const nextBtn = document.getElementById('storyNext');

      function showSlide(index, animate = true) {
        currentIdx = (index + slides.length) % slides.length;
        const item = slides[currentIdx];

        if (tagEl) tagEl.textContent = item.tag;
        if (titleLink) {
          titleLink.textContent = item.title;
          titleLink.href = item.url;
          if (/^https?:\/\//.test(item.url || '')) {
            titleLink.target = '_blank';
            titleLink.rel = 'noopener noreferrer';
          } else {
            titleLink.removeAttribute('target');
            titleLink.removeAttribute('rel');
          }
        }
        if (dateEl) dateEl.textContent = item.date;
        if (sumEl) sumEl.textContent = item.summary;
        if (mediaImg) {
          mediaImg.src = item.image || 'image/news_real_ryjy.jpg';
          mediaImg.alt = item.caption || item.title || '';
        }
        if (mediaLink) {
          mediaLink.href = item.url || 'yjs_xwdt.html';
          mediaLink.setAttribute('aria-label', '查看焦点新闻：' + (item.title || ''));
          if (/^https?:\/\//.test(item.url || '')) {
            mediaLink.target = '_blank';
            mediaLink.rel = 'noopener noreferrer';
          } else {
            mediaLink.removeAttribute('target');
            mediaLink.removeAttribute('rel');
          }
        }
        if (captionEl) captionEl.textContent = item.caption;
        if (counterEl) counterEl.textContent = `${currentIdx + 1} / ${slides.length}`;

        dots.forEach((dot, i) => {
          const active = i === currentIdx;
          dot.classList.toggle('active', active);
          dot.setAttribute('aria-current', active ? 'true' : 'false');
          dot.setAttribute('aria-pressed', String(active));
        });

        if (animate && card && !prefersReducedMotion()) {
          card.style.opacity = '0.78';
          requestAnimationFrame(() => {
            card.style.transition = 'opacity 0.2s ease-out';
            card.style.opacity = '1';
          });
        }
      }

      if (prevBtn) prevBtn.addEventListener('click', e => { e.preventDefault(); showSlide(currentIdx - 1); });
      if (nextBtn) nextBtn.addEventListener('click', e => { e.preventDefault(); showSlide(currentIdx + 1); });

      dots.forEach((dot, idx) => {
        dot.addEventListener('click', e => {
          e.preventDefault();
          showSlide(idx);
        });
      });

      if (card) {
        card.addEventListener('keydown', e => {
          if (e.target.closest('input, textarea, select')) return;
          if (e.key === 'ArrowLeft') { e.preventDefault(); showSlide(currentIdx - 1); }
          if (e.key === 'ArrowRight') { e.preventDefault(); showSlide(currentIdx + 1); }
        });

        let touchStartX = 0;
        let touchStartY = 0;
        card.addEventListener('touchstart', e => {
          if (!e.touches || !e.touches[0]) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        card.addEventListener('touchend', e => {
          if (!e.changedTouches || !e.changedTouches[0]) return;
          const dx = e.changedTouches[0].clientX - touchStartX;
          const dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 40) {
            showSlide(dx < 0 ? currentIdx + 1 : currentIdx - 1);
          }
        }, { passive: true });
      }

      showSlide(0, false);
    } catch (e) {
      console.error('Slider error', e);
    }
  })();

  // 4. 首屏生境画卷控制器：首图零闪动直出；load 后 7 秒极克制双图交叉淡溶，5 条护栏守住克制感
  (() => {
    const vDataEl = document.getElementById('heroVignetteData');
    if (!vDataEl) return;
    try {
      const vList = JSON.parse(vDataEl.textContent);
      if (!vList || !vList.length) return;

      const AUTO_INTERVAL_MS = 7000;
      const PREFETCH_LEAD_MS = 2000;
      const CROSSFADE_MS = 800;

      let vIdx = 0;
      let vSwapSeq = 0;
      let fadeDoneTimer = null;
      let autoTimer = null;
      let prefetchTimer = null;
      let userControlled = false;
      let hoverPaused = false;
      let inViewport = true;
      let pageLoaded = document.readyState === 'complete';

      const heroSec = document.querySelector('.forest-hero');
      const vCache = new Map();
      const capEl = document.getElementById('heroMainCaption');
      const dots = Array.from(document.querySelectorAll('#heroVignetteDots .vignette-dot'));
      const dotsWrap = document.getElementById('heroVignetteDots');
      const initImg = document.getElementById('heroMainImg');
      if (initImg && vList[0] && vList[0].image) vCache.set(vList[0].image, initImg);

      const isSaveData = () => Boolean(navigator.connection && navigator.connection.saveData);

      function clearFadeLayers() {
        if (fadeDoneTimer) {
          clearTimeout(fadeDoneTimer);
          fadeDoneTimer = null;
        }
        if (heroSec) {
          heroSec.querySelectorAll('.hero-bg-next').forEach(el => el.remove());
        }
      }

      function clearAutoTimers() {
        if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
        if (prefetchTimer) { clearTimeout(prefetchTimer); prefetchTimer = null; }
      }

      function setHeroAutoState(state) {
        if (heroSec) heroSec.dataset.heroAuto = state;
      }

      function isUiOverlayOpen() {
        if (document.documentElement.classList.contains('edu-search-open')) return true;
        if (document.querySelector('.edu-nav details[open]')) return true;
        return false;
      }

      function canAutoPlay() {
        return vList.length > 1
          && pageLoaded
          && !userControlled
          && !prefersReducedMotion()
          && !isSaveData()
          && inViewport
          && !document.hidden
          && !hoverPaused
          && !isUiOverlayOpen();
      }

      function prefetchSingle(idx) {
        if (isSaveData()) return;
        const target = vList[(idx + vList.length) % vList.length];
        if (!target || !target.image || vCache.has(target.image)) return;
        const pre = new Image();
        pre.decoding = 'async';
        pre.onload = () => { vCache.set(target.image, pre); };
        pre.src = target.image;
      }

      function syncAutoPlay() {
        clearAutoTimers();
        if (userControlled || prefersReducedMotion() || isSaveData() || vList.length <= 1) {
          setHeroAutoState('stopped');
          return;
        }
        if (!canAutoPlay()) {
          setHeroAutoState('paused');
          return;
        }
        setHeroAutoState('playing');
        const nextIdx = (vIdx + 1) % vList.length;
        const leadDelay = Math.max(0, AUTO_INTERVAL_MS - PREFETCH_LEAD_MS);
        prefetchTimer = setTimeout(() => {
          if (canAutoPlay()) prefetchSingle(nextIdx);
        }, leadDelay);
        autoTimer = setTimeout(() => {
          if (!canAutoPlay()) { syncAutoPlay(); return; }
          setVignette(nextIdx, true, false);
        }, AUTO_INTERVAL_MS);
      }

      function commitHeroImg(readyImg, v, animate, token) {
        const cur = document.getElementById('heroMainImg');
        clearFadeLayers();
        if (cur && readyImg && readyImg !== cur) {
          readyImg.alt = v.alt;
          readyImg.decoding = 'async';
          if (cur.width) readyImg.width = cur.width;
          if (cur.height) readyImg.height = cur.height;
          if (animate && !prefersReducedMotion()) {
            readyImg.removeAttribute('id');
            readyImg.style.opacity = '';
            readyImg.className = 'hero-bg-next';
            cur.style.opacity = '1';
            cur.insertAdjacentElement('afterend', readyImg);
            void readyImg.offsetWidth;
            readyImg.classList.add('is-visible');
            fadeDoneTimer = setTimeout(() => {
              fadeDoneTimer = null;
              if (vSwapSeq !== token) return;
              if (cur.isConnected) cur.remove();
              readyImg.classList.remove('hero-bg-next', 'is-visible');
              readyImg.id = 'heroMainImg';
              readyImg.style.opacity = '1';
            }, CROSSFADE_MS + 40);
          } else {
            readyImg.classList.remove('hero-bg-next', 'is-visible');
            readyImg.id = 'heroMainImg';
            readyImg.style.opacity = '1';
            cur.replaceWith(readyImg);
          }
        } else if (cur) {
          cur.alt = v.alt;
          cur.style.opacity = '1';
        }
        if (heroSec) heroSec.classList.remove('is-vignette-loading');
        if (capEl) capEl.textContent = v.caption;
        syncAutoPlay();
      }

      function setVignette(idx, animate, isUserAction = false) {
        if (isUserAction) {
          userControlled = true;
          clearAutoTimers();
          setHeroAutoState('stopped');
        }
        vIdx = (idx + vList.length) % vList.length;
        const v = vList[vIdx];
        dots.forEach((d, i) => {
          const active = i === vIdx;
          d.classList.toggle('active', active);
          d.setAttribute('aria-current', active ? 'true' : 'false');
          d.setAttribute('aria-pressed', String(active));
        });
        const cur = document.getElementById('heroMainImg');
        if (!cur) return;
        if (cur.getAttribute('src') === v.image) {
          commitHeroImg(cur, v, false, ++vSwapSeq);
          return;
        }
        const token = ++vSwapSeq;
        const cached = vCache.get(v.image);
        if (cached && cached.complete && cached.naturalWidth > 0) {
          commitHeroImg(cached, v, animate, token);
          return;
        }
        if (animate && !prefersReducedMotion() && isUserAction) {
          if (heroSec) heroSec.classList.add('is-vignette-loading');
        }
        const nextImg = new Image();
        nextImg.decoding = 'async';
        nextImg.onload = () => {
          vCache.set(v.image, nextImg);
          if (vSwapSeq !== token) return;
          if (typeof nextImg.decode === 'function') {
            nextImg.decode().catch(() => {}).finally(() => {
              if (vSwapSeq === token) commitHeroImg(nextImg, v, animate, token);
            });
          } else {
            commitHeroImg(nextImg, v, animate, token);
          }
        };
        nextImg.onerror = () => {
          if (vSwapSeq !== token) return;
          if (heroSec) heroSec.classList.remove('is-vignette-loading');
          syncAutoPlay();
        };
        nextImg.src = v.image;
      }

      // 悬停或聚焦底部实景切换区时按需预热并暂停自动轮播，离开后恢复
      let warmed = false;
      const warmHeroVignettes = () => {
        if (warmed || isSaveData()) return;
        warmed = true;
        vList.slice(1).forEach((_, i) => prefetchSingle(i + 1));
      };
      if (dotsWrap) {
        dotsWrap.addEventListener('pointerenter', () => {
          warmHeroVignettes();
          hoverPaused = true;
          syncAutoPlay();
        });
        dotsWrap.addEventListener('pointerleave', () => {
          hoverPaused = false;
          syncAutoPlay();
        });
        dotsWrap.addEventListener('focusin', () => {
          warmHeroVignettes();
          hoverPaused = true;
          syncAutoPlay();
        });
        dotsWrap.addEventListener('focusout', e => {
          if (!dotsWrap.contains(e.relatedTarget)) {
            hoverPaused = false;
            syncAutoPlay();
          }
        });
      }

      // 护栏：离开首屏视口或切换后台标签页时自动暂停
      if (heroSec && 'IntersectionObserver' in window) {
        const heroIo = new IntersectionObserver(entries => {
          const entry = entries[0];
          if (!entry) return;
          inViewport = entry.isIntersecting && entry.intersectionRatio >= 0.25;
          syncAutoPlay();
        }, { threshold: [0, 0.25] });
        heroIo.observe(heroSec);
      }
      document.addEventListener('visibilitychange', syncAutoPlay);
      document.querySelectorAll('.edu-nav details').forEach(det => {
        det.addEventListener('toggle', syncAutoPlay);
      });
      if ('MutationObserver' in window) {
        const searchMo = new MutationObserver(syncAutoPlay);
        searchMo.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
      }

      setVignette(0, false, false);
      if (!pageLoaded) {
        window.addEventListener('load', () => {
          pageLoaded = true;
          syncAutoPlay();
        }, { once: true });
      }

      dots.forEach((d, idx) => {
        d.addEventListener('click', e => {
          e.preventDefault();
          setVignette(idx, true, true);
        });
        d.addEventListener('keydown', e => {
          if (e.key === 'ArrowRight') {
            e.preventDefault();
            const next = (idx + 1) % dots.length;
            setVignette(next, true, true);
            dots[next].focus();
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            const prev = (idx - 1 + dots.length) % dots.length;
            setVignette(prev, true, true);
            dots[prev].focus();
          }
        });
      });
    } catch (err) {
      console.error('Vignette error', err);
    }
  })();

  // 5. 输入框 Escape 快速清空（避开中文输入法组字期）
  function bindEscapeClear(inputEl, onCleared) {
    if (!inputEl) return;
    let composing = false;
    inputEl.addEventListener('compositionstart', () => { composing = true; });
    inputEl.addEventListener('compositionend', () => { composing = false; });
    inputEl.addEventListener('keydown', e => {
      if (e.key === 'Escape' && !composing && !e.isComposing && e.keyCode !== 229 && inputEl.value) {
        e.preventDefault();
        inputEl.value = '';
        onCleared();
      }
    });
  }
  window.__XTBG_CORE__ = Object.freeze({
    scrollBehavior,
    appendSemanticText,
    safeReplaceUrl,
    bindEscapeClear,
    resolveSitePath,
    rafThrottle,
  });

  // 6. 通知公告检索：URL 同步、清空按需出现、零结果一键恢复
  (() => {
    const params = new URLSearchParams(location.search);
    const identity = document.getElementById('identity-options');
    if (identity && (params.has('role') || params.has('enrollment'))) identity.open = true;

    const query = document.getElementById('notice-query');
    if (!query) return;
    const year = document.getElementById('notice-year');
    const resetBtn = document.getElementById('notice-reset');
    const countEl = document.getElementById('notice-count');
    const emptyEl = document.getElementById('notice-empty');
    const emptyResetBtn = document.getElementById('notice-empty-reset');
    const rows = [...document.querySelectorAll('.edu-listitem')];

    if (params.get('q')) query.value = params.get('q');
    if (params.get('year') && year && [...year.options].some(o => o.value === params.get('year'))) {
      year.value = params.get('year');
    }

    function syncUrl() {
      const url = new URL(location.href);
      const qVal = query.value.trim();
      const yVal = year ? year.value : '';
      if (qVal) url.searchParams.set('q', qVal); else url.searchParams.delete('q');
      if (yVal) url.searchParams.set('year', yVal); else url.searchParams.delete('year');
      safeReplaceUrl(url.toString());
    }

    function filter(shouldSync = false) {
      const rawTerm = query.value.trim();
      const term = rawTerm.toLocaleLowerCase();
      const yr = year ? year.value : '';
      const active = Boolean(term || yr);
      let count = 0;

      for (const row of rows) {
        const date = row.querySelector('.list-date')?.textContent || '';
        const match = (!term || row.textContent.toLocaleLowerCase().includes(term)) && (!yr || date.startsWith(yr));
        row.hidden = !match;
        if (match) count++;
      }

      if (resetBtn) resetBtn.hidden = !active;
      if (emptyEl) emptyEl.hidden = count !== 0;

      if (countEl) {
        if (!active) {
          countEl.textContent = `共 ${rows.length} 条`;
        } else {
          const parts = [];
          if (yr) parts.push(`${yr} 年`);
          if (rawTerm) parts.push(`“${rawTerm}”`);
          countEl.textContent = count
            ? `当前筛选：${parts.join(' · ')} — 符合条件 ${count} 条 / 共 ${rows.length} 条`
            : `没有匹配“${parts.join(' · ')}”的通知`;
        }
      }

      if (shouldSync) syncUrl();
      document.dispatchEvent(new CustomEvent('edu:list-updated'));
    }

    function doReset() {
      query.value = '';
      if (year) year.value = '';
      filter(true);
      query.focus();
    }

    query.addEventListener('input', () => filter(true));
    if (year) year.addEventListener('change', () => filter(true));
    bindEscapeClear(query, () => filter(true));
    if (resetBtn) resetBtn.addEventListener('click', doReset);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', doReset);

    filter(false);
  })();

  // 7. 近期办理自动有效期控制（严格按北京时间，到期自动隐藏）
  (() => {
    const sections = [...document.querySelectorAll('[data-current-actions]')];
    if (!sections.length) return;
    function refreshArrangements() {
      const today = getShanghaiDateParts();
      sections.forEach(section => {
        let shown = 0;
        const limit = Number(section.dataset.limit);
        section.querySelectorAll('[data-show-until]').forEach(item => {
          const active = item.dataset.showFrom <= today && today < item.dataset.showUntil && shown < limit;
          item.hidden = !active;
          if (active) shown++;
        });
        section.hidden = shown === 0;
      });
    }
    refreshArrangements();
    setInterval(refreshArrangements, 60000);
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) refreshArrangements();
    });
  })();

  // 8. 服务指南阶段切换：自动承接首页身份 / 本机阶段记忆 + 联培直达高亮定位
  (() => {
    const buttons = Array.from(document.querySelectorAll('[data-stage]'));
    if (!buttons.length) return;

    function select(button, focus = false, triggerOnSelect = true) {
      buttons.forEach(item => {
        const selected = item === button;
        item.setAttribute('aria-selected', String(selected));
        item.tabIndex = selected ? 0 : -1;
        item.classList.toggle('active', selected);
        const panel = document.getElementById('stage-panel-' + item.dataset.stage);
        if (panel) {
          panel.hidden = !selected;
          panel.classList.toggle('active', selected);
        }
      });
      if (focus) button.focus();
      if (triggerOnSelect) {
        safeStorageSet(STAGE_KEY, button.dataset.stage);
        const nextUrl = new URL(location.href);
        nextUrl.searchParams.delete('stage');
        nextUrl.searchParams.delete('role');
        nextUrl.searchParams.delete('enrollment');
        nextUrl.hash = '#stage-' + button.dataset.stage;
        safeReplaceUrl(nextUrl.toString());
      }
    }

    buttons.forEach((button, index) => {
      button.addEventListener('click', () => select(button, false, true));
      button.addEventListener('keydown', event => {
        let next;
        if (event.key === 'ArrowRight') next = (index + 1) % buttons.length;
        if (event.key === 'ArrowLeft') next = (index + buttons.length - 1) % buttons.length;
        if (event.key === 'Home') next = 0;
        if (event.key === 'End') next = buttons.length - 1;
        if (next !== undefined) { event.preventDefault(); select(buttons[next], true, true); }
      });
    });

    const params = new URLSearchParams(location.search);
    const rawHash = (location.hash || '').replace(/^#stage-panel-/, '').replace(/^#stage-/, '').replace(/^#/, '');
    let targetStage = null;

    const anchorStage = () => document.getElementById(location.hash.slice(1))?.closest('.stage-panel');
    if (anchorStage()) {
      targetStage = anchorStage().id.replace('stage-panel-', '');
    } else if (params.has('stage')) {
      targetStage = params.get('stage');
    } else if (params.has('role')) {
      targetStage = ROLE_TO_STAGE[params.get('role')] || 'enrolled';
    } else if (params.has('enrollment') || rawHash === 'identity-options' || rawHash === 'joint-study' || rawHash === 'academic-systems') {
      targetStage = 'enrolled';
    } else if (rawHash && buttons.some(b => b.dataset.stage === rawHash)) {
      targetStage = rawHash;
    } else {
      const savedStage = safeStorageGet(STAGE_KEY);
      const savedRole = safeStorageGet(ROLE_KEY);
      targetStage = savedStage || (savedRole ? ROLE_TO_STAGE[savedRole] : null);
    }

    const initial = buttons.find(b => b.dataset.stage === targetStage)
      || buttons.find(b => b.getAttribute('aria-selected') === 'true')
      || buttons[0];
    if (initial) select(initial, false, false);
    function revealStage() {
      const panel = anchorStage();
      if (!panel) return;
      const tab = buttons.find(item => item.getAttribute('aria-controls') === panel.id);
      if (!tab) return;
      select(tab, false, false);
      const target = location.hash === '#joint-study' ? 'joint-study-card' : location.hash.slice(1);
      const dest = panel.id === target ? tab.closest('[role=tablist]') : document.getElementById(target);
      requestAnimationFrame(() => dest.scrollIntoView({block:'start'}));
    }
    window.addEventListener('hashchange', revealStage);
    if (anchorStage()) window.addEventListener('load', revealStage, {once:true});

    // 联培直达高亮引导
    if (params.get('enrollment') === 'joint' && !anchorStage()) {
      const jointCard = document.getElementById('joint-study-card') || document.getElementById('joint-study');
      if (jointCard) {
        setTimeout(() => {
          jointCard.scrollIntoView({ behavior: scrollBehavior(), block: 'center' });
          jointCard.classList.add('is-spotlight');
          setTimeout(() => jointCard.classList.remove('is-spotlight'), 2600);
        }, 120);
      }
    }

    // 导师角色直达“导师常用”专区高亮引导
    const isSupervisorVisit = params.get('role') === 'supervisor'
      || location.hash === '#supervisor-quick'
      || (!params.has('stage') && !params.has('role') && !rawHash && safeStorageGet(ROLE_KEY) === 'supervisor');
    if (isSupervisorVisit) {
      const supBlock = document.getElementById('supervisor-quick');
      if (supBlock) {
        supBlock.classList.add('is-spotlight');
        if (params.get('role') === 'supervisor' && !anchorStage()) {
          setTimeout(() => {
            supBlock.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
          }, 120);
        }
        setTimeout(() => supBlock.classList.remove('is-spotlight'), 2600);
      }
    }
  })();

  // 9. 导师名册专有模块：按需懒加载 js/dsdw-app.js（零首屏拖累，兼容 TRS 模板）
  if (document.getElementById('advisor-tools')) {
    loadPageModule('js/dsdw-app.js');
  }

  // 10. 新闻动态筛选：URL 同步、默认头条去重、分类再点收回、清空按需出现、零结果恢复
  (() => {
    const query = document.getElementById('news-query');
    if (!query) return;
    const yearSelect = document.getElementById('news-year');
    const catBtns = Array.from(document.querySelectorAll('.news-cat-btn'));
    const cards = Array.from(document.querySelectorAll('[data-news-item]'));
    const featured = document.querySelector('.news-featured-hero');
    const showcase = document.querySelector('[data-mag-showcase]');
    const countEl = document.getElementById('news-count');
    const emptyEl = document.getElementById('news-empty');
    const resetBtn = document.getElementById('news-reset-btn');
    const emptyResetBtn = document.getElementById('news-empty-reset');
    let currentCat = '';

    const normalize = val => (val || '').replace(/\s+/g, '').toLocaleLowerCase();

    function syncCatButtons() {
      catBtns.forEach(b => {
        const active = (b.dataset.newsCat || '') === currentCat;
        b.classList.toggle('active', active);
        b.setAttribute('aria-pressed', String(active));
      });
    }

    function syncUrl() {
      const url = new URL(location.href);
      const qVal = query.value.trim();
      const yVal = yearSelect ? yearSelect.value : '';
      if (qVal) url.searchParams.set('q', qVal); else url.searchParams.delete('q');
      if (currentCat) url.searchParams.set('cat', currentCat); else url.searchParams.delete('cat');
      if (yVal) url.searchParams.set('year', yVal); else url.searchParams.delete('year');
      safeReplaceUrl(url.toString());
    }

    const params = new URLSearchParams(location.search);
    if (params.get('q')) query.value = params.get('q');
    if (params.get('year') && yearSelect && [...yearSelect.options].some(o => o.value === params.get('year'))) {
      yearSelect.value = params.get('year');
    }
    if (params.get('cat') && catBtns.some(b => b.dataset.newsCat === params.get('cat'))) {
      currentCat = params.get('cat');
    }
    syncCatButtons();

    function filter(shouldSync = false) {
      const rawTerm = query.value.trim();
      const term = normalize(rawTerm);
      const yr = yearSelect ? yearSelect.value : '';
      const isFiltering = Boolean(term || yr || currentCat);
      let count = 0;

      const hasShowcase = Boolean(featured || showcase);
      let earlierCount = 0;

      cards.forEach(card => {
        const title = normalize(card.dataset.newsTitle);
        const cat = card.dataset.newsCat || '';
        const year = card.dataset.newsYear || '';
        const match = (!term || title.includes(term)) && (!currentCat || cat === currentCat) && (!yr || year === yr);
        const dedupeHide = !isFiltering && hasShowcase && card.dataset.dupOfFeatured === '1';

        card.hidden = !match || dedupeHide;
        if (match) count++;
        if (match && !dedupeHide) earlierCount++;
      });

      if (resetBtn) resetBtn.hidden = !isFiltering;
      if (emptyEl) emptyEl.hidden = count !== 0;

      if (showcase) {
        showcase.hidden = isFiltering;
      }

      const archiveHeading = document.getElementById('mag-archive-heading');
      if (archiveHeading) {
        archiveHeading.textContent = isFiltering ? '筛选结果' : '更早报道';
      }

      if (featured) {
        const featureMatch = (!term || normalize(featured.dataset.featureTitle).includes(term))
          && (!currentCat || featured.dataset.featureCat === currentCat)
          && (!yr || featured.dataset.featureYear === yr);
        featured.hidden = isFiltering && !featureMatch;
      }

      if (countEl) {
        if (!isFiltering) {
          countEl.textContent = showcase ? `接续第 6 篇起 · 更早共 ${earlierCount} 篇` : `共 ${cards.length} 篇报道`;
        } else {
          const parts = [currentCat, yr ? `${yr} 年` : '', rawTerm ? `“${rawTerm}”` : ''].filter(Boolean);
          countEl.textContent = `当前筛选：${parts.join(' · ')} ｜ 符合条件 ${count} 篇 / 共 ${cards.length} 篇`;
        }
      }

      if (shouldSync) syncUrl();
      document.dispatchEvent(new CustomEvent('edu:list-updated'));
    }

    function doReset() {
      query.value = '';
      if (yearSelect) yearSelect.value = '';
      currentCat = '';
      syncCatButtons();
      filter(true);
      query.focus();
    }

    query.addEventListener('input', () => filter(true));
    bindEscapeClear(query, () => filter(true));
    if (yearSelect) yearSelect.addEventListener('change', () => filter(true));

    catBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const clicked = btn.dataset.newsCat || '';
        // 再次点击已选中的子分类即收回恢复“全部”
        currentCat = (clicked && currentCat === clicked) ? '' : clicked;
        syncCatButtons();
        filter(true);
      });
    });

    if (resetBtn) resetBtn.addEventListener('click', doReset);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', doReset);

    document.querySelectorAll('[data-jump-news-cat]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cat = btn.dataset.jumpNewsCat || '';
        currentCat = cat;
        syncCatButtons();
        filter(true);
        const anchor = document.getElementById('mag-archive-heading');
        if (anchor) anchor.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });

    filter(false);
  })();

  // 12. 致谢集：Swiper 3D 翻页/翻牌画册系统
  (() => {
    const cohortBtns = document.querySelectorAll('.xiyouji-cohort-btn');
    const panels = document.querySelectorAll('[data-cohort-panel]');
    if (!panels.length) return;

    const swipers = {};

    function initSwiper(year) {
      if (swipers[year]) return;
      const container = document.getElementById('zxSwiper-' + year);
      if (!container || typeof Swiper === 'undefined') return;

      swipers[year] = new Swiper(container, {
        effect: 'flip',
        grabCursor: true,
        speed: prefersReducedMotion() ? 0 : 550,
        flipEffect: { slideShadows: true, limitRotation: true },
        navigation: { nextEl: '#zxNext-' + year, prevEl: '#zxPrev-' + year },
        pagination: {
          el: '#zxPagination-' + year,
          clickable: true,
          bulletClass: 'zx-dot',
          bulletActiveClass: 'active',
        },
        on: {
          slideChange: function () {
            const counter = document.getElementById('zxCounter-' + year);
            if (counter) {
              const cur = String(this.activeIndex + 1).padStart(2, '0');
              const tot = String(this.slides.length).padStart(2, '0');
              counter.textContent = '第 ' + cur + ' / ' + tot + ' 篇';
            }
          }
        }
      });
    }

    function switchCohort(targetYear) {
      const btn = Array.from(cohortBtns).find(b => b.dataset.cohort === targetYear);
      if (!btn) return false;
      cohortBtns.forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      panels.forEach(p => { p.hidden = p.dataset.cohortPanel !== targetYear; });
      initSwiper(targetYear);
      if (swipers[targetYear]) swipers[targetYear].update();

      const toggleBtn = document.getElementById('xiyoujiToggleBtn');
      const toggleText = document.getElementById('xiyoujiToggleText');
      if (toggleBtn && toggleText) {
        toggleBtn.setAttribute('aria-expanded', 'false');
        toggleText.textContent = '展开本届全部致谢 ↓';
        panels.forEach(p => {
          const bookWrapper = p.querySelector('.zx-flip-book-wrapper');
          const grid = p.querySelector('.zx-full-grid');
          if (bookWrapper) bookWrapper.hidden = false;
          if (grid) grid.hidden = true;
        });
      }
      return true;
    }

    const activePanel = document.querySelector('[data-cohort-panel]:not([hidden])');
    if (activePanel) initSwiper(activePanel.dataset.cohortPanel);

    const urlCohort = new URLSearchParams(location.search).get('cohort');
    if (urlCohort && switchCohort(urlCohort)) {
      const page = Number(pageParams.get('entry'));
      const book = swipers[urlCohort];
      if (book && Number.isInteger(page) && page >= 0 && page < book.slides.length) book.slideTo(page, 0);
    }

    cohortBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        switchCohort(btn.dataset.cohort);
        const url = new URL(location.href);
        url.searchParams.set('cohort',btn.dataset.cohort);
        url.searchParams.delete('entry');
        url.hash = 'wmss-xiyouji';
        safeReplaceUrl(url.href);
      });
    });

    // 树 ↔ 致谢双向互链：点击毕业树上的“读同届致谢”自动切届并滚达
    document.querySelectorAll('[data-jump-cohort]').forEach(jumpBtn => {
      jumpBtn.addEventListener('click', () => {
        const yr = jumpBtn.dataset.jumpCohort;
        if (!yr) return;
        switchCohort(yr);
        const anchor = document.getElementById('wmss-xiyouji');
        if (anchor) anchor.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      });
    });

    const toggleBtn = document.getElementById('xiyoujiToggleBtn');
    const toggleText = document.getElementById('xiyoujiToggleText');
    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        const currentPanel = Array.from(panels).find(p => !p.hidden);
        if (!currentPanel) return;
        const bookWrapper = currentPanel.querySelector('.zx-flip-book-wrapper');
        const grid = currentPanel.querySelector('.zx-full-grid');
        if (!bookWrapper || !grid) return;
        const isExpanded = grid.hidden;
        grid.hidden = !isExpanded;
        bookWrapper.hidden = isExpanded;
        toggleBtn.setAttribute('aria-expanded', String(isExpanded));
        if (toggleText) toggleText.textContent = isExpanded ? '逐篇阅读 ↑' : '展开本届全部致谢 ↓';
      });
    }
  })();

  function showTree() {
    const row = document.getElementById(location.hash.slice(1));
    if (!row?.matches('tr[id^="tree-"]')) return;
    row.closest('details').open = true;
    row.focus({preventScroll:true});
    requestAnimationFrame(() => row.scrollIntoView({block:'center'}));
  }
  if (document.querySelector('tr[id^="tree-"]')) {
    window.addEventListener('hashchange', showTree);
    window.addEventListener('load', showTree);
  }
  (() => {
    const article = document.querySelector('main [data-editor-body]');
    if (article && !document.querySelector('.page-toc')) {
      const headings = [...article.querySelectorAll('h2')].filter(heading => heading.textContent.trim() && !heading.closest('table'));
      if (headings.length >= 3) {
        const menu = document.createElement('nav');
        menu.className = 'page-toc';
        menu.setAttribute('aria-label','本页目录');
        for (const [index, heading] of headings.entries()) {
          let candidate = `chapter-${index + 1}`;
          while (document.getElementById(candidate)) candidate += '-section';
          if (!heading.id) heading.id = candidate;
          const link = document.createElement('a');
          link.href = '#' + heading.id;
          link.textContent = heading.textContent.trim();
          menu.append(link);
        }
        article.before(menu);
        const target = headings.find(heading => '#' + heading.id === location.hash);
        if (target) requestAnimationFrame(() => target.scrollIntoView());
      }
    }
    const navs = Array.from(document.querySelectorAll('.page-toc, .wmss-chapters'));
    if (!navs.length) return;

    navs.forEach(nav => {
      const links = Array.from(nav.querySelectorAll('a[href^="#"]'));
      const pairs = links
        .map(a => ({ link: a, target: document.getElementById((a.getAttribute('href') || '').slice(1)) }))
        .filter(item => item.target);
      if (!pairs.length) return;

      function update() {
        let current = pairs[0];
        for (const item of pairs) {
          if (item.target.getBoundingClientRect().top <= 160) current = item;
        }
        pairs.forEach(({ link }) => {
          const active = link === current.link;
          link.setAttribute('aria-current', active ? 'true' : 'false');
        });
      }

      const throttledUpdate = rafThrottle(update);
      document.addEventListener('scroll', throttledUpdate, { passive: true });
      window.addEventListener('resize', throttledUpdate, { passive: true });
      update();
    });
  })();

  // 14. 长列表分页
  (() => {
    const hosts = [...document.querySelectorAll('.edu-pager-host')];
    if (!hosts.length) return;

    const pagers = [];

    function pageSequence(current, total, compact) {
      const seq = [];
      const push = value => { if (seq[seq.length - 1] !== value) seq.push(value); };
      if (compact) {
        push(1);
        if (current > 3) seq.push('gap');
        push(current);
        if (current < total - 2) seq.push('gap');
        push(total);
        return seq;
      }
      if (total <= 7) {
        for (let i = 1; i <= total; i += 1) push(i);
        return seq;
      }
      push(1);
      if (current > 4) seq.push('gap');
      for (let i = Math.max(2, current - 1); i <= Math.min(total - 1, current + 1); i += 1) push(i);
      if (current < total - 3) seq.push('gap');
      push(total);
      return seq;
    }

    function makePager(host) {
      const selector = host.dataset.pagerItems;
      const size = Math.max(1, parseInt(host.dataset.pageSize, 10) || 10);
      const items = selector ? [...document.querySelectorAll(selector)] : [];
      if (items.length <= size) return null;

      const nav = document.createElement('nav');
      nav.className = 'edu-pager';
      nav.setAttribute('aria-label', host.dataset.pagerLabel || '结果分页');
      host.appendChild(nav);

      const syncPageUrl = hosts.length === 1;
      const initPage = syncPageUrl ? parseInt(new URLSearchParams(location.search).get('page'), 10) : 1;
      let current = Number.isInteger(initPage) && initPage > 1 ? initPage : 1;

      function writePageUrl() {
        if (!syncPageUrl) return;
        const url = new URL(location.href);
        if (current > 1) url.searchParams.set('page', String(current));
        else url.searchParams.delete('page');
        safeReplaceUrl(url.pathname + url.search + url.hash);
      }

      function scrollToStart() {
        const first = items.find(el => !el.hidden);
        if (!first) return;
        const top = first.getBoundingClientRect().top + window.scrollY - 96;
        if (top >= window.scrollY) return;
        window.scrollTo({ top: Math.max(0, top), behavior: scrollBehavior() });
      }

      function render(shouldSyncUrl = false) {
        const matched = items.filter(el => !el.hidden);
        const total = Math.max(1, Math.ceil(matched.length / size));
        current = Math.min(Math.max(current, 1), total);
        if (shouldSyncUrl) writePageUrl();

        matched.forEach((el, index) => {
          el.dataset.pagerHidden = Math.floor(index / size) === current - 1 ? '0' : '1';
        });

        nav.textContent = '';
        if (total <= 1) {
          nav.hidden = true;
          return;
        }
        nav.hidden = false;

        const step = (label, target, disabled) => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pager-btn pager-step';
          btn.textContent = label;
          btn.setAttribute('aria-label', label);
          btn.disabled = disabled;
          if (!disabled) {
            btn.addEventListener('click', () => {
              current = target;
              render(true);
              scrollToStart();
              const focusTarget = nav.querySelector('.is-current');
              if (focusTarget) focusTarget.focus({ preventScroll: true });
            });
          }
          nav.appendChild(btn);
        };

        step('上一页', current - 1, current === 1);

        pageSequence(current, total, window.innerWidth < 700).forEach(value => {
          if (value === 'gap') {
            const gap = document.createElement('span');
            gap.className = 'pager-gap';
            gap.textContent = '…';
            gap.setAttribute('aria-hidden', 'true');
            nav.appendChild(gap);
            return;
          }
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'pager-btn' + (value === current ? ' is-current' : '');
          btn.textContent = String(value);
          btn.setAttribute('aria-label', '第 ' + value + ' 页，共 ' + total + ' 页');
          if (value === current) btn.setAttribute('aria-current', 'page');
          btn.addEventListener('click', () => {
            current = value;
            render(true);
            scrollToStart();
            const focusTarget = nav.querySelector('.is-current');
            if (focusTarget) focusTarget.focus({ preventScroll: true });
          });
          nav.appendChild(btn);
        });

        step('下一页', current + 1, current === total);
      }

      render(false);
      return {
        refresh: reset => {
          if (reset) current = 1;
          render(reset);
        }
      };
    }

    hosts.forEach(host => {
      const pager = makePager(host);
      if (pager) pagers.push(pager);
    });
    if (!pagers.length) return;

    document.addEventListener('edu:list-updated', () => {
      pagers.forEach(pager => pager.refresh(true));
    });

    let compactLayout = window.innerWidth < 700;
    window.addEventListener('resize', () => {
      const next = window.innerWidth < 700;
      if (next === compactLayout) return;
      compactLayout = next;
      pagers.forEach(pager => pager.refresh(false));
    });
  })();

  // 15. TRS 细览表格自动防撑破包裹 + 全站宽表动态边缘阴影与键盘聚焦检测
  (() => {
    document.querySelectorAll('.trs_editor_view table, [data-editor-body] table').forEach(table => {
      if (table.parentElement.closest('table')) return;
      const [head, ...rows] = [...table.rows];
      if (head && rows.length && !table.querySelector('[colspan],[rowspan],table') &&
          [...head.cells].every(cell => cell.tagName === 'TH' && cell.textContent.trim()) &&
          rows.every(row => row.cells.length === head.cells.length && !row.querySelector('th'))) {
        if (!table.tHead) table.createTHead().append(head);
        table.classList.add('reading-table','yjs_table');
        for (const row of rows) {
          [...row.cells].forEach((cell, index) => { cell.dataset.label = head.cells[index].textContent.trim(); });
        }
      }
      if (table.closest('.table-scroll')) return;
      const wrap = document.createElement('div');
      wrap.className = 'table-scroll';
      wrap.setAttribute('role', 'region');
      wrap.setAttribute('aria-label', '正文表格');
      wrap.tabIndex = 0;
      table.parentNode.insertBefore(wrap, table);
      wrap.appendChild(table);
    });

    document.querySelectorAll('.table-scroll').forEach(box => {
      const refresh = () => {
        const overflow = box.scrollWidth - box.clientWidth;
        const scrollable = overflow > 2;
        box.dataset.scrollable = String(scrollable);
        if (box.closest('[data-editor-body]')) box.setAttribute('aria-label',scrollable ? '正文表格，可左右滑动' : '正文表格');
        box.tabIndex = scrollable ? 0 : -1;
        if (!scrollable) {
          box.dataset.shadowLeft = 'false';
          box.dataset.shadowRight = 'false';
          return;
        }
        box.dataset.shadowLeft = String(box.scrollLeft > 4);
        box.dataset.shadowRight = String(box.scrollLeft + box.clientWidth < box.scrollWidth - 4);
      };
      refresh();
      const throttledRefresh = rafThrottle(refresh);
      box.addEventListener('scroll', throttledRefresh, { passive: true });
      window.addEventListener('resize', throttledRefresh, { passive: true });
    });
  })();

  // 16. 毕业纪念树现场实景与典礼影像切换 + 近三届展卷画廊
  (() => {
    document.addEventListener('click', e => {
      const slit = e.target.closest('.tree-slit-trigger');
      if (slit) {
        const wrap = slit.closest('[data-tree-accordion]');
        const card = slit.closest('.recent-tree-card');
        if (wrap && card) {
          wrap.querySelectorAll('.recent-tree-card').forEach(c => {
            const active = c === card;
            c.classList.toggle('is-open', active);
            const btn = c.querySelector('.tree-slit-trigger');
            if (btn) btn.setAttribute('aria-expanded', String(active));
          });
        }
        return;
      }

      const tab = e.target.closest('.tree-gallery-tab');
      if (!tab) return;
      const box = tab.closest('.tree-gallery-box');
      if (!box) return;
      const tabs = box.querySelectorAll('.tree-gallery-tab');
      tabs.forEach(t => { t.classList.remove('active'); t.setAttribute('aria-pressed', String(t === tab)); });
      tab.classList.add('active');

      const img = box.querySelector('.tree-gallery-main img');
      const link = box.querySelector('.tree-photo-link');
      const cap = box.querySelector('.tree-photo-caption');
      const newSrc = tab.getAttribute('data-img');
      const newCap = tab.getAttribute('data-caption');
      if (img && newSrc) { img.src = newSrc; img.alt = newCap; }
      if (link && newSrc) link.href = newSrc;
      if (cap && newCap) cap.textContent = newCap;
    });
  })();

  // 17. 学位批次实时节点判定（支持批次详情页 data-batch-stage 与总指南摘要 data-batch-summary）
  (() => {
    const today = getShanghaiDateParts();

    const boxes = [...document.querySelectorAll('[data-batch-status]')];
    const items = [...document.querySelectorAll('[data-batch-stage]')];
    if (boxes.length && items.length) {
      const current = items.find(item => today >= item.dataset.start && today <= item.dataset.end);
      items.forEach(item => {
        const isCurrent = item === current;
        item.classList.toggle('is-current', isCurrent);
        item.classList.toggle('is-past', today > item.dataset.end);
        if (isCurrent) item.setAttribute('aria-current', 'step');
      });

      let text;
      if (current) {
        text = `${current.dataset.label}（${current.dataset.start} 至 ${current.dataset.end}）`;
      } else if (today < items[0].dataset.start) {
        text = `尚未开始，首项节点为 ${items[0].dataset.start}`;
      } else {
        const next = items.find(item => today < item.dataset.start);
        text = next ? `上一节点已结束，下一节点于 ${next.dataset.start} 开始` : '本批次主要节点已结束';
      }
      boxes.forEach(box => {
        const output = box.querySelector('span');
        if (output) output.textContent = text;
      });
    }

    document.querySelectorAll('[data-batch-summary]').forEach(el => {
      try {
        const stages = JSON.parse(el.dataset.batchSummary || '[]');
        if (!stages.length) return;
        const output = el.querySelector('span');
        if (!output) return;
        const current = stages.find(s => today >= s.start && today <= s.end);
        const lastEnd = stages[stages.length - 1].end;
        const firstStart = stages[0].start;
        if (current) {
          output.textContent = `当前进行中：${current.label}（${current.start} 至 ${current.end}）`;
        } else if (today < firstStart) {
          output.textContent = `尚未开始，首项节点为 ${firstStart}`;
        } else {
          const next = stages.find(s => today < s.start);
          if (next) {
            output.textContent = `下一节点：${next.label}（${next.start} 开始）`;
          } else {
            // 时间窗口自衰减：超过末节点后退居历史参考，自动从 T6 活索引拉取最新学位批次通知
            el.classList.add('is-expired');
            const labelEl = el.querySelector('b');
            if (labelEl && !labelEl.textContent.includes('已结束')) {
              labelEl.textContent = `${labelEl.textContent.trim()}（已结束 · 历史参考）`;
            }
            output.textContent = `本批次已于 ${lastEnd} 结束，请以学位答辩栏目最新批次通知为准`;
            if (!el.previousElementSibling || !el.previousElementSibling.classList.contains('batch-live-banner')) {
              const banner = document.createElement('div');
              banner.className = 'batch-live-banner';
              banner.setAttribute('role', 'status');
              const msg = document.createElement('span');
              msg.textContent = '当季学位申请时间与材料要求请以最新通知为准';
              const link = document.createElement('a');
              link.href = resolveSitePath(document.body.dataset.siteRoot ? 'xwxk/' : 'yjs_xwdb.html#degree-notices');
              link.textContent = '查看学位答辩最新通知 →';
              banner.append(msg, link);
              el.parentNode.insertBefore(banner, el);
              fetchDynamicFeedItems().then(items => {
                if (!items || !items.length) return;
                const match = items.find(it =>
                  (it.cat === '学位答辩' || it.cat === '通知公告')
                  && /学位论文答辩|学位申请/.test(it.title)
                  && (!it.date || it.date > firstStart)
                ) || items.find(it => it.cat === '学位答辩' && /学位论文答辩|学位申请/.test(it.title));
                if (!match) return;
                msg.textContent = match.date ? `最新学位通知（${match.date}）：` : '最新学位通知：';
                const href = resolveSitePath(match.href);
                link.href = href;
                const isExt = /^https?:\/\//i.test(href) && !href.startsWith(location.origin + '/');
                if (isExt) {
                  link.target = '_blank';
                  link.rel = 'noopener noreferrer';
                  link.textContent = match.title + ' ↗';
                } else {
                  link.removeAttribute('target');
                  link.removeAttribute('rel');
                  link.textContent = match.title + ' →';
                }
              });
            }
          }
        }
      } catch (_) { /* keep fallback text */ }
    });
  })();

  // 17b. 声明式活通知订阅原语（[data-live-feed]）：复用唯一 T6 活真源自动保鲜静态指南页通知区块，失败静默保留兜底
  (() => {
    const hosts = [...document.querySelectorAll('[data-live-feed]')];
    if (!hosts.length) return;
    fetchDynamicFeedItems().then(items => {
      if (!items || !items.length) return;
      hosts.forEach(host => {
        const cats = (host.dataset.liveFeed || '').split(/[,，]+/).map(s => s.trim()).filter(Boolean);
        const kws = (host.dataset.liveKeywords || '').split(/[,，]+/).map(s => s.trim()).filter(Boolean);
        const limit = Math.max(1, Number(host.dataset.liveLimit) || 3);
        const matched = items.filter(it => {
          if (cats.length && !cats.includes(it.cat)) return false;
          if (kws.length && !kws.some(kw => it.hay.includes(kw))) return false;
          return true;
        }).slice(0, limit);
        if (!matched.length) return;
        const frag = document.createDocumentFragment();
        matched.forEach(it => {
          const a = document.createElement('a');
          a.className = 'nei_quanwen_li edu-listitem';
          const href = resolveSitePath(it.href);
          a.href = href;
          const isExt = /^https?:\/\//i.test(href) && !href.startsWith(location.origin + '/');
          if (isExt) {
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
          }
          const dateSpan = document.createElement('span');
          dateSpan.className = 'list-date';
          dateSpan.textContent = it.date || '';
          const body = document.createElement('span');
          body.className = 'list-body';
          const titleEl = document.createElement('span');
          titleEl.className = 'list-title';
          titleEl.textContent = it.title;
          body.appendChild(titleEl);
          if (it.abs) {
            const noteEl = document.createElement('em');
            noteEl.className = 'list-note';
            noteEl.textContent = it.abs.length > 96 ? it.abs.slice(0, 95) + '…' : it.abs;
            body.appendChild(noteEl);
          }
          const arrow = document.createElement('i');
          arrow.setAttribute('aria-hidden', 'true');
          arrow.className = 'list-arrow';
          arrow.textContent = isExt ? '↗' : '→';
          a.append(dateSpan, body, arrow);
          frag.appendChild(a);
        });
        host.replaceChildren(frag);
        host.dataset.liveHydrated = 'true';
      });
    });
  })();

  // 17c. T2a 招生精选深绿卡：按博士/硕士/推免真实类别填入对应稳定锚点（#prospectus-phd / #prospectus-master / #prospectus-recommendation），无当季文件时绝不冒充
  (() => {
    const slotWrap = document.querySelector('[data-zs-channel-slots]');
    const tpl = document.getElementById('zs-trs-recent-docs');
    if (slotWrap && tpl) {
      const docs = Array.from((tpl.content || tpl).querySelectorAll('a[href]')).map(a => ({
        title: (a.textContent || '').replace(/\s+/g, ' ').trim(),
        href: a.getAttribute('href') || '',
        date: (a.dataset.date || '').trim(),
        desc: (a.dataset.desc || '').replace(/\s+/g, ' ').trim(),
      })).filter(d => d.title && d.href);
      const matchers = {
        phd: d => /博士/.test(d.title) && !/推免|推荐免试|直博/.test(d.title) && /简章|章程|目录|招生/.test(d.title),
        master: d => /硕士/.test(d.title) && !/推免|推荐免试/.test(d.title) && /简章|章程|目录|招生/.test(d.title),
        recommendation: d => /推免|推荐免试|直博/.test(d.title),
      };
      Object.entries(matchers).forEach(([slot, fn]) => {
        const card = slotWrap.querySelector(`[data-zs-slot="${slot}"]`);
        const hit = docs.find(fn);
        if (!card || !hit) return;
        card.href = hit.href;
        card.classList.remove('is-slot-pending');
        const dateEl = card.querySelector('[data-zs-slot-date]');
        const titleEl = card.querySelector('[data-zs-slot-title]');
        const descEl = card.querySelector('[data-zs-slot-desc]');
        const goEl = card.querySelector('.zs-feat-go');
        if (dateEl && hit.date) dateEl.textContent = hit.date;
        if (titleEl) titleEl.textContent = hit.title;
        if (descEl && hit.desc) descEl.textContent = hit.desc;
        if (goEl) goEl.textContent = '阅读正文 →';
      });
    }
    document.querySelectorAll('[data-zs-auto-badge]').forEach(el => {
      const card = el.closest('.zs-feat-card');
      const title = (card && card.querySelector('h3')?.textContent || '').trim();
      if (!title) return;
      if (/推免|推荐免试|直博/.test(title)) el.textContent = '推免与直博';
      else if (/博士/.test(title)) el.textContent = '博士招生简章';
      else if (/硕士/.test(title)) el.textContent = '硕士招生章程';
      else if (/夏令营|新芽/.test(title)) el.textContent = '夏令营与实践';
      else if (/国际|International/i.test(title)) el.textContent = '国际招生';
    });
  })();

  // 18. 全站一键复制：高频地址、院系代码、中英文规范署名与邮箱（含剪贴板降级与即时就地反馈）
  (() => {
    const copyBtns = [...document.querySelectorAll('[data-copy]')];
    if (!copyBtns.length) return;

    let liveRegion = document.getElementById('edu-copy-live');
    if (!liveRegion) {
      liveRegion = document.createElement('span');
      liveRegion.id = 'edu-copy-live';
      liveRegion.className = 'sr-only';
      liveRegion.setAttribute('role', 'status');
      liveRegion.setAttribute('aria-live', 'polite');
      document.body.appendChild(liveRegion);
    }

    function copyText(text) {
      if (navigator.clipboard && window.isSecureContext) {
        return navigator.clipboard.writeText(text).then(() => true, () => fallbackCopy(text));
      }
      return Promise.resolve(fallbackCopy(text));
    }

    function fallbackCopy(text) {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.top = '-9999px';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      let ok = false;
      try { ok = document.execCommand('copy'); } catch (_) { ok = false; }
      document.body.removeChild(area);
      return ok;
    }

    copyBtns.forEach(btn => {
      const origText = btn.textContent;
      let timer = null;
      btn.addEventListener('click', () => {
        const value = btn.dataset.copy || '';
        const label = btn.dataset.copyLabel || '内容';
        copyText(value).then(ok => {
          if (timer) clearTimeout(timer);
          btn.classList.toggle('is-copied', ok);
          if (!ok) {
            const sib = btn.closest('.copy-chip-row, .zs-code-row, .bk-code-box')?.querySelector('code, strong');
            if (sib && window.getSelection) {
              try {
                const rng = document.createRange();
                rng.selectNodeContents(sib);
                const sel = window.getSelection();
                sel.removeAllRanges();
                sel.addRange(rng);
              } catch (_) {}
            }
          }
          btn.textContent = ok ? '已复制 ✓' : '已选中，请复制';
          liveRegion.textContent = ok ? `已复制${label}` : `无法自动复制${label}，已为您选中文本，请手动复制`;
          timer = setTimeout(() => {
            btn.classList.remove('is-copied');
            btn.textContent = origText;
          }, 2000);
        });
      });
    });
  })();

  // 19. TRS 网站群侧栏频道同步与当前分组自动展开（兼容静态页与 T2/T3/T4/T5 动态频道）
  (() => {
    const sidebar = document.querySelector('.edu-inner .nei_cen_left');
    if (!sidebar) return;

    const norm = p => (p || '').replace(/index\.html$/, '').replace(/\/+$/, '') || '/';
    let currentLink = sidebar.querySelector('.nei_cen_li.on');
    if (!currentLink) {
      const here = norm(location.pathname);
      let bestLen = -1;
      sidebar.querySelectorAll('.nei_cen_li[href]').forEach(link => {
        try {
          const lp = norm(new URL(link.getAttribute('href'), location.href).pathname);
          if (lp !== '/' && (here === lp || here.startsWith(lp + '/')) && lp.length > bestLen) {
            bestLen = lp.length;
            currentLink = link;
          }
        } catch (_) { /* ignore malformed href */ }
      });
      if (currentLink) {
        currentLink.classList.add('on');
        currentLink.setAttribute('aria-current', 'page');
      }
    }

    const groups = Array.from(sidebar.querySelectorAll('.sidebar-group'));
    let activeGroup = (currentLink && currentLink.closest('.sidebar-group'))
      || groups.find(g => g.open)
      || groups[0];

    if (activeGroup) {
      groups.forEach(g => {
        const isCurrent = g === activeGroup;
        if (isCurrent) {
          g.open = true;
          g.dataset.currentGroup = 'true';
        } else {
          delete g.dataset.currentGroup;
        }
      });

      if (window.innerWidth <= 700 && currentLink) {
        requestAnimationFrame(() => {
          const offset = currentLink.offsetLeft - (activeGroup.clientWidth - currentLink.clientWidth) / 2;
          activeGroup.scrollLeft = Math.max(0, offset);
        });
      }
    }
  })();

  // 20. 长页面按需浮动「目录 / 回顶」微钮（滚过 680px 且页面超过 2.2 屏时安静浮现）
  (() => {
    const body = document.body;
    if (!body || !body.classList.contains('edu-page') || body.classList.contains('edu-login')) return;
    if (document.querySelector('.edu-float-nav')) return;

    const toc = document.querySelector('.page-toc');
    const wrap = document.createElement('div');
    wrap.className = 'edu-float-nav';
    wrap.setAttribute('aria-label', '页面快捷定位');
    wrap.hidden = true;

    if (toc) {
      const tocBtn = document.createElement('button');
      tocBtn.type = 'button';
      tocBtn.className = 'edu-float-btn';
      tocBtn.textContent = '目录';
      tocBtn.setAttribute('aria-label', '回到本页目录');
      tocBtn.addEventListener('click', () => {
        toc.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        const firstLink = toc.querySelector('a');
        if (firstLink) firstLink.focus({ preventScroll: true });
      });
      wrap.appendChild(tocBtn);
    }

    const topBtn = document.createElement('button');
    topBtn.type = 'button';
    topBtn.className = 'edu-float-btn';
    topBtn.textContent = '↑ 顶部';
    topBtn.setAttribute('aria-label', '返回页面顶部');
    topBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: scrollBehavior() });
      const skip = document.querySelector('.skip-content') || document.querySelector('h1');
      if (skip && skip.focus) skip.focus({ preventScroll: true });
    });
    wrap.appendChild(topBtn);

    body.appendChild(wrap);

    const compact = window.matchMedia('(max-width: 1120px), (pointer: coarse), (max-height: 540px)');
    let previousTop = window.scrollY;
    let hideTimer;
    const syncFloatNav = () => {
      const currentTop = Math.max(0, window.scrollY);
      const isLongPage = document.documentElement.scrollHeight > window.innerHeight * 2.2;
      const nearStart = !isLongPage || currentTop < 540;
      const retreat = previousTop - currentTop;
      if (compact.matches && !nearStart && Math.abs(retreat) < 6) return;
      previousTop = currentTop;
      clearTimeout(hideTimer);
      wrap.hidden = nearStart || (compact.matches && retreat <= 0);
      if (compact.matches && !wrap.hidden) {
        hideTimer = setTimeout(() => {
          if (!wrap.matches(':focus-within')) wrap.hidden = true;
        }, 2400);
      }
    };

    const throttledFloatNav = rafThrottle(syncFloatNav);
    window.addEventListener('scroll', throttledFloatNav, { passive: true });
    window.addEventListener('resize', throttledFloatNav, { passive: true });
    syncFloatNav();
  })();

  // 21. 西园学子专有模块：按需懒加载 js/scholars-app.js（零首屏拖累，兼容 TRS 模板）
  if (document.querySelector('[data-scholar-filter],[data-lineage-unit],[data-wmss-tab],.scholars-grid')) {
    loadPageModule('js/scholars-app.js');
  }

  // 22. 全站五维知识目录与即时检索台（静态底库 + TRS T6 动态通知页按需合并，零后端兼容 file:// 与 TRS）
  (() => {
    const triggers = Array.from(document.querySelectorAll('[data-open-search]'));
    if (!triggers.length) return;

    const DIMS = [
      { id: 'all', label: '全部' },
      { id: 'guide', label: '办事服务' },
      { id: 'notice', label: '通知新闻' },
      { id: 'people', label: '导师与学人' },
      { id: 'policy', label: '制度文件' },
      { id: 'culture', label: '校园文化' },
    ];
    const QUICK_TERMS = ['博士招生', '硕士招生', '开题报告', '助研津贴', '医保', '毕业树'];

    // 全站统一路由解析：静态站保持文件名，TRS 网站群自动把 9 个栏目文件映射至真实频道目录
    const portalScript = Array.from(document.scripts).find(s => (s.getAttribute('src') || '').includes('js/portal.js'));
    const scriptSrc = portalScript ? (portalScript.getAttribute('src') || '') : '';
    const resolveHref = u => {
      const clean = String(u || '').trim().replace(/^\.\//, '');
      if (!clean) return '#';
      return resolveSitePath(clean);
    };

    const esc = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    let overlay = null;
    let inputEl = null;
    let resultsEl = null;
    let tabBtns = [];
    let activeDim = 'all';
    let lastFocus = null;
    let selectedIdx = -1;
    let resultLimit = 24;
    let mergedIndex = null;
    let baseIndexState = window.__XTBG_SEARCH_INDEX__ ? 'loaded' : 'idle'; // idle | loading | loaded | failed
    let dynamicCache = null;
    let dynamicState = 'idle'; // idle | loading | loaded | failed
    const searchIndexUrl = (() => {
      const fromBody = document.body && document.body.dataset ? document.body.dataset.searchIndex : '';
      if (fromBody) return resolveHref(fromBody);
      const q = scriptSrc.includes('?') ? scriptSrc.slice(scriptSrc.indexOf('?')) : '';
      return resolveHref('js/search_index.js' + q);
    })();

    function buildBaseIndex() {
      const raw = window.__XTBG_SEARCH_INDEX__;
      const items = (raw && Array.isArray(raw.items)) ? raw.items.slice() : [];
      return recomputeCounts(items);
    }

    function mergeDynamicIntoIndex(baseIdx, dyn) {
      if (!dyn || (!dyn.notices.length && !dyn.forms.length)) return baseIdx;
      const updates = dyn.notices.concat(dyn.forms);
      const replaced = new Set(updates.map(indexKey));
      const rest = baseIdx.items.filter(item => !replaced.has(indexKey(item)));
      return recomputeCounts(updates.concat(rest));
    }

    function ensureBaseIndex() {
      if (window.__XTBG_SEARCH_INDEX__) {
        baseIndexState = 'loaded';
        return;
      }
      if (baseIndexState === 'loading' || baseIndexState === 'loaded') return;
      baseIndexState = 'loading';
      const script = document.createElement('script');
      script.src = searchIndexUrl;
      script.async = true;
      script.onload = () => {
        baseIndexState = 'loaded';
        mergedIndex = mergeDynamicIntoIndex(buildBaseIndex(), dynamicCache);
        refreshTabCounts();
        if (overlay && !overlay.hidden) renderResults();
      };
      script.onerror = () => {
        baseIndexState = 'failed';
        if (overlay && !overlay.hidden) renderResults();
      };
      document.head.appendChild(script);
    }

    // C3 按意图延迟拉取检索索引：悬停/聚焦搜索入口或打开搜索时立刻取用，彻底避免首屏弱网争抢带宽
    triggers.forEach(btn => {
      btn.addEventListener('pointerenter', () => ensureBaseIndex(), { once: true, passive: true });
      btn.addEventListener('focus', () => ensureBaseIndex(), { once: true, passive: true });
    });

    function recomputeCounts(items) {
      const counts = { notice: 0, policy: 0, guide: 0, people: 0, culture: 0 };
      items.forEach(it => {
        if (it && Object.prototype.hasOwnProperty.call(counts, it.d)) {
          counts[it.d] += 1;
        }
      });
      return { counts, items };
    }

    function getIndex() {
      if (!mergedIndex) mergedIndex = buildBaseIndex();
      return mergedIndex;
    }

    function refreshTabCounts() {
      if (!tabBtns.length) return;
      const idx = getIndex();
      tabBtns.forEach(btn => {
        const dim = btn.dataset.dim;
        const small = btn.querySelector('small');
        if (!small) return;
        small.textContent = String(dim === 'all' ? idx.items.length : (idx.counts[dim] || 0));
      });
    }

    function indexKey(item) {
      const address = new URL(resolveHref(item.u), location.href);
      const origin = /^(www\.)?xtbg\.cas\.cn$/.test(address.hostname) || address.origin === location.origin ? '' : address.origin;
      return item.d + '|' + origin + address.pathname + address.search + address.hash;
    }

    function parseDynamicHtml(htmlText) {
      const doc = new DOMParser().parseFromString(htmlText, 'text/html');
      const nodes = Array.from(doc.querySelectorAll('.dyn-item'));
      const seen = new Set();
      const notices = [];
      const forms = [];
      nodes.forEach(node => {
        const link = node.querySelector('a.dyn-link') || node.querySelector('a[href]');
        if (!link) return;
        const title = (link.textContent || '').replace(/\s+/g, ' ').trim();
        const rawHref = (link.getAttribute('href') || '').trim();
        if (!title || !rawHref || /^(?!https?:)[a-z][a-z0-9+.-]*:/i.test(rawHref)) return;
        const cat = (node.getAttribute('data-cat') || (node.closest('[data-cat]') && node.closest('[data-cat]').getAttribute('data-cat')) || '通知公告').trim();
        const dim = (node.getAttribute('data-dim') || (cat === '表格下载' ? 'guide' : 'notice')).trim();
        const date = (node.getAttribute('data-date') || '').trim();
        const absEl = node.querySelector('.dyn-abs');
        const abs = absEl ? (absEl.textContent || '').replace(/\s+/g, ' ').trim() : '';
        const dedupKey = indexKey({d:dim, u:rawHref}) + '|' + title;
        if (seen.has(dedupKey)) return;
        seen.add(dedupKey);
        const meta = date ? `${cat} · ${date}` : cat;
        const snippet = abs || (date ? `${cat}（发布日期：${date}）` : cat);
        const rec = {
          d: dim,
          t: title,
          s: snippet.length > 120 ? snippet.slice(0, 119) + '…' : snippet,
          u: rawHref,
          m: meta,
          date,
          src: 'dynamic',
          k: `${title} ${cat} ${date} ${abs}`,
        };
        if (dim === 'guide') forms.push(rec);
        else notices.push(rec);
      });
      notices.sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      return { notices, forms };
    }

    function loadDynamicIndex() {
      if (dynamicState !== 'idle') return;
      if (location.protocol !== 'http:' && location.protocol !== 'https:') {
        dynamicState = 'loaded';
        return;
      }
      dynamicState = 'loading';
      fetchDynamicIndexHtml()
        .then(htmlText => {
          if (!htmlText) {
            dynamicState = 'failed';
            return;
          }
          const parsed = parseDynamicHtml(htmlText);
          dynamicCache = parsed;
          if (parsed.notices.length || parsed.forms.length) {
            mergedIndex = mergeDynamicIntoIndex(getIndex(), parsed);
            refreshTabCounts();
            if (overlay && !overlay.hidden) renderResults();
          }
          dynamicState = 'loaded';
        })
        .catch(() => {
          dynamicState = 'failed';
        });
    }

    function ensureDialog() {
      if (overlay) return overlay;
      const idx = getIndex();
      overlay = document.createElement('div');
      overlay.className = 'edu-search-backdrop';
      overlay.hidden = true;
      const fallbackSearchSvg = '<svg aria-hidden="true" fill="none" height="18" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" width="18"><circle cx="10.5" cy="10.5" r="7.4"></circle><path d="m16 16 5 5"></path></svg>';
      overlay.innerHTML =
        '<div class="edu-search-dialog" role="dialog" aria-modal="true" aria-labelledby="eduSearchTitle">' +
          '<div class="edu-search-top">' +
            '<div class="edu-search-head">' +
              '<h2 id="eduSearchTitle">全站搜索</h2>' +
            '</div>' +
            '<button type="button" class="edu-search-close" aria-label="关闭搜索">关闭 ×</button>' +
          '</div>' +
          '<div class="edu-search-bar">' +
            '<span class="edu-search-icon" aria-hidden="true">' + (triggers[0].querySelector('svg')?.outerHTML || fallbackSearchSvg) + '</span>' +
            '<input type="search" id="eduSearchInput" aria-label="搜索关键词" placeholder="搜导师姓名、简章、表格或办理事项" autocomplete="off" spellcheck="false">' +
            '<button type="button" class="edu-search-clear" id="eduSearchClear" hidden>清空</button>' +
          '</div>' +
          '<div class="edu-search-dims" role="group" aria-label="按内容类型筛选">' +
            DIMS.map((d, i) => {
              const cnt = d.id === 'all' ? idx.items.length : (idx.counts[d.id] || 0);
              return `<button type="button" class="edu-dim-btn${i === 0 ? ' active' : ''}" data-dim="${d.id}" aria-pressed="${i === 0}">${d.label}<small>${cnt}</small></button>`;
            }).join('') +
          '</div>' +
          '<div class="edu-search-body" id="eduSearchResults"></div>' +
          '<div class="edu-search-foot">' +
            '<span id="searchStatus" role="status"></span>' +
            '<span class="edu-search-keys" aria-hidden="true">↑↓ 选择 · Enter 直达 · Esc 关闭</span>' +
          '</div>' +
        '</div>';

      document.body.appendChild(overlay);
      inputEl = overlay.querySelector('#eduSearchInput');
      resultsEl = overlay.querySelector('#eduSearchResults');
      const clearBtn = overlay.querySelector('#eduSearchClear');
      tabBtns = Array.from(overlay.querySelectorAll('.edu-dim-btn'));

      overlay.querySelector('.edu-search-close').addEventListener('click', closeDialog);
      overlay.addEventListener('click', e => { if (e.target === overlay) closeDialog(); });
      clearBtn.addEventListener('click', () => {
        inputEl.value = '';
        clearBtn.hidden = true;
        tabBtns[0].click();
        inputEl.focus();
      });
      inputEl.addEventListener('input', () => {
        clearBtn.hidden = !inputEl.value.trim();
        selectedIdx = -1;
        renderResults();
      });
      tabBtns.forEach(b => {
        b.addEventListener('click', () => {
          activeDim = b.dataset.dim || 'all';
          tabBtns.forEach(t => {
            const on = t === b;
            t.classList.toggle('active', on);
            t.setAttribute('aria-pressed', String(on));
          });
          selectedIdx = -1;
          renderResults();
        });
      });

      overlay.addEventListener('keydown', e => {
        if (e.isComposing || e.keyCode === 229 || e.target !== inputEl) return;
        if (e.key === 'Escape') {
          e.preventDefault();
          closeDialog();
          return;
        }
        const links = Array.from(resultsEl.querySelectorAll('a.edu-search-item'));
        if (!links.length) return;
        if (e.key === 'ArrowDown') {
          e.preventDefault();
          selectedIdx = (selectedIdx + 1) % links.length;
          syncSelection(links);
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          selectedIdx = selectedIdx <= 0 ? links.length - 1 : selectedIdx - 1;
          syncSelection(links);
        } else if (e.key === 'Enter') {
          e.preventDefault();
          links[Math.max(0, selectedIdx)]?.click();
        }
      });

      resultsEl.addEventListener('click', e => {
        const quickBtn = e.target.closest('[data-quick-term]');
        if (quickBtn) {
          inputEl.value = quickBtn.dataset.quickTerm || '';
          overlay.querySelector('#eduSearchClear').hidden = false;
          renderResults();
          inputEl.focus();
          return;
        }
        if (e.target.closest('[data-retry-index]')) {
          baseIndexState = 'idle';
          ensureBaseIndex();
          renderResults();
          return;
        }
        if (e.target.closest('[data-show-all]')) {
          tabBtns[0].click();
          inputEl.focus();
          return;
        }
        if (e.target.closest('[data-more-results]')) {
          const previous = resultLimit;
          resultLimit += 24;
          renderResults(true);
          resultsEl.querySelectorAll('a.edu-search-item')[previous]?.focus({preventScroll:true});
          return;
        }
        const link = e.target.closest('a');
        if (link) closeDialog(false);
      });

      return overlay;
    }

    function syncSelection(links) {
      links.forEach((a, i) => a.classList.toggle('is-selected', i === selectedIdx));
      if (selectedIdx >= 0 && links[selectedIdx]) {
        links[selectedIdx].scrollIntoView({ block: 'nearest' });
      }
    }

    // B4 查询归一化（全角转半角、去除年份与“级”之间空白、去除多余标点）与受控任务别名扩展
    const normalizeQueryText = s => String(s || '')
      .replace(/[\uFF01-\uFF5E]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
      .replace(/\u3000/g, ' ')
      .replace(/(20\d{2})\s+级/g, '$1级')
      .replace(/[·、，,；;。！？?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();

    function tokenizeQuery(rawStr) {
      const norm = normalizeQueryText(rawStr);
      if (!norm) return [];
      // 把粘连的 “2025级中期考核” 拆成 ["2025级", "中期考核"]，保留年级边界不串级
      const spaced = norm.replace(/(20\d{2}级)(?=[\u4e00-\u9fff])/g, '$1 ');
      return spaced.split(/\s+/).filter(Boolean);
    }

    function renderResults(append = false) {
      const idx = getIndex();
      const raw = (inputEl ? inputEl.value : '').trim();
      const normRaw = normalizeQueryText(raw);
      const tokens = tokenizeQuery(raw);
      const status = overlay.querySelector('#searchStatus');
      selectedIdx = -1;
      if (!append) {
        resultLimit = 24;
        resultsEl.scrollTop = 0;
      }
      const matches = idx.items.filter(item => {
        if (!item._normHay) {
          item._normHay = normalizeQueryText(`${item.t} ${item.k || ''} ${item.s || ''} ${item.m || ''}`);
        }
        return tokens.every(word => item._normHay.includes(word));
      });
      const tally = recomputeCounts(matches).counts;
      tabBtns.forEach(btn => {
        const key = btn.dataset.dim;
        btn.querySelector('small').textContent = key === 'all' ? matches.length : tally[key];
      });
      if (baseIndexState === 'loading' && !idx.items.length) {
        status.textContent = '正在加载全站检索索引…';
        resultsEl.innerHTML =
          '<div class="edu-search-empty edu-search-state-box">' +
            '<canvas class="edu-search-rose" width="56" height="56" aria-hidden="true"></canvas>' +
            '<p>正在加载全站检索索引，请稍候…</p>' +
          '</div>';
        const c = resultsEl.querySelector('.edu-search-rose');
        if (c && window.XTBGRoseMark) {
          window.XTBGRoseMark.create(c, { size: 28, bg: '#ffffff', ink: '#006633', mode: 'loading', petals: 5 });
        }
        return;
      }
      if (baseIndexState === 'failed' && !idx.items.length) {
        status.textContent = '索引加载失败';
        resultsEl.innerHTML =
          '<div class="edu-search-empty edu-search-state-box">' +
            '<canvas class="edu-search-rose" width="56" height="56" aria-hidden="true"></canvas>' +
            '<p>全站索引暂时未能加载，请检查网络连接。</p>' +
            '<button type="button" class="filter-clear" data-retry-index>重试加载</button>' +
            `<p class="empty-sub">您也可直接访问 <a href="${esc(resolveHref('yjs_fuwu.html'))}">办事大厅</a>、<a href="${esc(resolveHref('yjs_lxwm.html'))}">联系我们</a>。</p>` +
          '</div>';
        const errCanvas = resultsEl.querySelector('.edu-search-rose');
        if (errCanvas && window.XTBGRoseMark) {
          window.XTBGRoseMark.create(errCanvas, { size: 28, bg: '#ffffff', ink: '#006633', errorInk: '#c0392b', mode: 'error', petals: 5 });
        }
        return;
      }
      const warnBanner = baseIndexState === 'failed'
        ? '<div class="edu-search-warn" role="alert"><span>静态目录索引加载失败，当前仅显示近期动态通知。</span><button type="button" class="filter-clear" data-retry-index>重试加载</button></div>'
        : '';
      if (!tokens.length && activeDim === 'all') {
        const shortcuts = ['招生信息','导师名录','常用表格','学位申请','通知公告','联系我们']
          .map(title => idx.items.find(item => item.t === title && item.direct))
          .filter(Boolean).map(item => `<a href="${esc(resolveHref(item.u))}">${esc(item.t)} <span aria-hidden="true">→</span></a>`).join('');
        const chipsHtml = QUICK_TERMS.map(t => `<button type="button" class="discover-chip" data-quick-term="${esc(t)}">${esc(t)}</button>`).join('');
        status.textContent = baseIndexState === 'failed' ? '静态目录未加载，仅可搜近期动态' : '可用空格组合多个关键词';
        resultsEl.innerHTML =
          warnBanner +
          '<div class="discover-home">' +
            (shortcuts ? '<div class="discover-section-label">常用入口</div><div class="search-shortcuts">' + shortcuts + '</div>' : '') +
            '<div class="discover-section-label">试试这些关键词</div>' +
            '<div class="discover-chips">' + chipsHtml + '</div>' +
          '</div>';
        const errCanvas = resultsEl.querySelector('.edu-search-rose');
        if (errCanvas && window.XTBGRoseMark) {
          window.XTBGRoseMark.create(errCanvas, { size: 28, bg: '#ffffff', ink: '#006633', errorInk: '#c0392b', mode: 'error', petals: 5 });
        }
        return;
      }

      const matched = matches.filter(item => activeDim === 'all' || item.d === activeDim);
      const score = item => {
        const title = item.t.toLowerCase();
        const rawLow = raw.toLowerCase();
        const isBiz = item.direct || item.d === 'guide' || item.d === 'policy';
        if (title === rawLow || title.split('（')[0] === rawLow || title.split(' · ')[0] === rawLow) {
          return isBiz ? 140 : 120;
        }
        const allInTitle = tokens.every(word => title.includes(word));
        const anyInTitle = tokens.some(word => title.includes(word));
        const kwWords = String(item.k || '').toLowerCase().split(/\s+/).filter(Boolean);
        const exactKw = kwWords.includes(rawLow) || tokens.some(w => kwWords.includes(w));
        const isForm = item.src === 'forms' || (item.m && item.m.includes('表格下载'));
        let base = 0;
        if (item.direct) base = (item.d === 'guide' || item.d === 'policy') ? 58 : 50;
        else if (isForm) base = 42;
        else if (item.d === 'guide') base = 38;
        else if (item.d === 'policy') base = 30;
        else if (item.d === 'people') base = 22;
        else if (item.d === 'culture') base = anyInTitle ? 14 : 6;
        else if (item.d === 'notice') {
          const ym = (item.m || item.date || '').match(/(20\d{2})/);
          const yr = ym ? Number(ym[1]) : 0;
          base = yr >= 2026 ? 18 : (yr === 2025 ? 10 : 4);
        }
        const titleBonus = allInTitle ? 18 : (anyInTitle ? 9 : 0);
        const kwBonus = (isBiz && exactKw) ? 28 : 0;
        // If query explicitly asks for a specific year (e.g. "2024 奖学金"), reward matching year
        const yearQuery = tokens.find(w => /^20\d{2}$/.test(w));
        const yearBonus = yearQuery && (item.m || '').includes(yearQuery) ? 20 : 0;
        return base + titleBonus + kwBonus + yearBonus;
      };
      if (tokens.length) matched.sort((left,right) => score(right) - score(left));
      // 同一目标链接去重（保留得分最高的 1 条），避免前排出现重复页面占地
      const seenHref = new Set();
      const deduped = [];
      for (const item of matched) {
        const keyHref = resolveHref(item.u);
        if (seenHref.has(keyHref)) continue;
        seenHref.add(keyHref);
        deduped.push(item);
      }
      status.textContent = `显示 ${Math.min(deduped.length,resultLimit)} 条，共 ${deduped.length} 条`;
      if (!deduped.length) {
        const other = matches.length ? `<button type="button" class="filter-clear" data-show-all>查看其他分类的 ${matches.length} 条结果</button>` : '';
        const emptyChips = ['学分', '开题', '盲审', '答辩', '报销', '请假', '常用表格']
          .map(t => `<button type="button" class="discover-chip" data-quick-term="${esc(t)}">${esc(t)}</button>`).join('');
        resultsEl.innerHTML =
          `<div class="edu-search-empty">` +
            `<p>没有找到与“<strong>${esc(raw)}</strong>”匹配的内容。</p>${other}` +
            `<div class="discover-chips" style="justify-content:center;margin:14px 0 10px">${emptyChips}</div>` +
            `<p class="empty-sub">试试上方常用词，或直达 <a href="${esc(resolveHref('yjs_qa.html'))}">培养与学位问答</a>、<a href="${esc(resolveHref('yjs_fuwu.html'))}">办事大厅</a>、<a href="${esc(resolveHref('yjs_lxwm.html'))}">联系我们</a>。</p>` +
          `</div>`;
        return;
      }

      let html = deduped.slice(0,resultLimit).map(item => {
          const href = resolveHref(item.u);
          const ext = /^https?:\/\//i.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '';
          if (item.ru) {
            const readLabel = item.sk === 'en' ? '英文原文 ↗' : (item.sk === 'pdf' ? '论文 PDF ↗' : '读研究 ↗');
            return (
              `<div class="edu-search-card is-dual-item">` +
                `<a class="edu-search-item edu-search-item-main" href="${esc(href)}"${ext}>` +
                  `<div class="item-top"><strong class="item-title">${esc(item.t)}</strong><span class="item-meta">${esc(item.m)}</span></div>` +
                  `<p class="item-snippet">${esc(item.s)}</p>` +
                `</a>` +
                `<div class="item-dual-actions">` +
                  `<a class="item-dual-link" href="${esc(item.ru)}" target="_blank" rel="noopener noreferrer">${readLabel}</a>` +
                  `<a class="item-dual-link is-primary" href="${esc(href)}">看相关导师 →</a>` +
                `</div>` +
              `</div>`
            );
          }
          return (
            `<a class="edu-search-item" href="${esc(href)}"${ext}>` +
              `<div class="item-top"><strong class="item-title">${esc(item.t)}</strong><span class="item-meta">${esc(item.m)}</span></div>` +
              `<p class="item-snippet">${esc(item.s)}</p>` +
            `</a>`
          );
      }).join('');
      if (deduped.length > resultLimit) html += `<button class="filter-clear" type="button" data-more-results>继续显示 ${Math.min(24,deduped.length-resultLimit)} 条 ↓</button>`;
      resultsEl.innerHTML = warnBanner + html;
    }

    function fitSearch() {
      const viewport = window.visualViewport;
      if (!viewport || overlay.hidden) return;
      overlay.style.setProperty('--search-height', `${viewport.height}px`);
      overlay.style.setProperty('--search-top', `${viewport.offsetTop}px`);
      overlay.classList.toggle('compact-search', viewport.height < 500);
    }

    function openDialog() {
      lastFocus = document.activeElement;
      ensureBaseIndex();
      ensureDialog();
      overlay.hidden = false;
      document.documentElement.classList.add('edu-search-open');
      renderResults();
      loadDynamicIndex();
      fitSearch();
      const throttledFitSearch = rafThrottle(fitSearch);
      window.visualViewport?.addEventListener('resize', throttledFitSearch, { passive: true });
      window.visualViewport?.addEventListener('scroll', throttledFitSearch, { passive: true });
      inputEl.focus({preventScroll:true});
    }

    function closeDialog(restoreFocus = true) {
      if (!overlay || overlay.hidden) return;
      overlay.hidden = true;
      window.visualViewport?.removeEventListener('resize', fitSearch);
      window.visualViewport?.removeEventListener('scroll', fitSearch);
      document.documentElement.classList.remove('edu-search-open');
      if (restoreFocus && lastFocus && lastFocus.focus) lastFocus.focus();
    }

    triggers.forEach(btn => {
      btn.addEventListener('click', openDialog);
      btn.addEventListener('pointerenter', ensureBaseIndex, { once: true });
      btn.addEventListener('focus', ensureBaseIndex, { once: true });
    });
    document.addEventListener('keydown', e => {
      if (e.isComposing || e.keyCode === 229) return;
      if (overlay && !overlay.hidden) {
        if (e.key === 'Escape') {
          e.preventDefault();
          closeDialog();
          return;
        }
        if (e.key === 'Tab') {
          const focusables = Array.from(
            overlay.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])')
          ).filter(el => el.offsetParent !== null);
          if (focusables.length) {
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && (document.activeElement === first || !overlay.contains(document.activeElement))) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || !overlay.contains(document.activeElement))) {
              e.preventDefault();
              first.focus();
            }
          }
          return;
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (overlay && !overlay.hidden) closeDialog();
        else openDialog();
      } else if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
        if (tag === 'input' || tag === 'textarea' || tag === 'select' || document.activeElement?.isContentEditable) return;
        e.preventDefault();
        openDialog();
      }
    });
  })();

  // 23. 细览页附件与相关表格下载清单自动增强（兼容 TRS 原生 .wrap-appendix，零人工维护提取格式与真实上传日期）
  (() => {
    const related = document.querySelector('[data-channel-links]');
    if (related) {
      const entries = Array.from(related.querySelectorAll('a[href]'));
      const position = entries.findIndex(link => link.origin === location.origin && link.pathname === location.pathname);
      const navigation = document.querySelector('.info_page');
      if (position >= 0 && navigation) {
        for (const [offset, label] of [[-1,'上一篇'],[1,'下一篇']]) {
          const link = entries[position + offset];
          if (!link) continue;
          link.textContent = label + '　' + link.textContent.trim();
          navigation.append(link);
        }
      }
      related.remove();
    }
    const boxes = Array.from(document.querySelectorAll('.wrap-appendix'));
    if (!boxes.length) return;

    const FORM_SWITCHERS = [
      { id: '6531388', label: '学籍管理', url: 'https://xtbg.cas.cn/2022/yjsjy/fwzn80128/202210/t20221014_6531388.html' },
      { id: '6531387', label: '培养环节', url: 'https://xtbg.cas.cn/2022/yjsjy/fwzn80128/202210/t20221014_6531387.html' },
      { id: '6531386', label: '答辩与学位', url: 'https://xtbg.cas.cn/2022/yjsjy/fwzn80128/202210/t20221014_6531386.html' },
      { id: '6531385', label: '毕业就业', url: 'https://xtbg.cas.cn/2022/yjsjy/fwzn80128/202210/t20221014_6531385.html' },
    ];
    const esc = s => String(s || '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));

    function parseExt(href, text) {
      const m = (href || '').match(/\.([a-z0-9]{2,5})(?:[?#]|$)/i) || (text || '').match(/\.([a-z0-9]{2,5})$/i);
      return m ? m[1].toUpperCase() : 'FILE';
    }

    function parseTrsDate(href) {
      const m = (href || '').match(/P0(20\d{2})(\d{2})(\d{2})\d+/);
      if (!m) return '';
      const mo = Number(m[2]), da = Number(m[3]);
      if (mo < 1 || mo > 12 || da < 1 || da > 31) return '';
      return `${m[1]}-${m[2]}-${m[3]}`;
    }

    function cleanLabel(text) {
      return String(text || '').replace(/\.(docx?|xlsx?|pptx?|pdf|zip|rar)$/i, '').replace(/\s+/g, ' ').trim();
    }

    function detectLang(text) {
      const body = String(text || '').replace(/^(?:附件\s*\d+|\d+[.、\s])\s*/, '');
      const zhLen = (body.match(/[\u4e00-\u9fff]/g) || []).length;
      const latinLen = (body.match(/[A-Za-z]/g) || []).length;
      return (latinLen >= 10 && zhLen <= 2) ? 'en' : 'zh';
    }

    boxes.forEach(box => {
      if (box.dataset.appendixEnhanced === '1') return;
      const raw = box.querySelector('[data-file-urls]');
      if (raw) {
        const names = box.querySelector('[data-file-labels]').textContent.split('|');
        const urls = raw.textContent.split('|');
        const list = box.querySelector('ul');
        urls.forEach((value, position) => {
          const path = value.trim();
          if (!path || /^(?!https?:)[a-z][a-z0-9+.-]*:/i.test(path)) return;
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = path;
          link.textContent = (names.length === urls.length && names[position].trim()) || path.split('/').pop();
          item.append(link);
          list.append(item);
        });
        box.hidden = !list.children.length;
      }
      const links = Array.from(box.querySelectorAll('ul > li > a[href]'));
      if (!links.length) return;
      box.dataset.appendixEnhanced = '1';

      const items = links.map(a => {
        const href = a.getAttribute('href') || '';
        const rawText = (a.textContent || '').trim();
        const name = cleanLabel(rawText) || rawText;
        const ext = parseExt(href, rawText);
        const date = parseTrsDate(href);
        const lang = detectLang(name);
        return { href, name, rawText, ext, date, lang };
      });

      const dates = items.map(x => x.date).filter(Boolean).sort();
      const latestDate = dates.length ? dates[dates.length - 1] : '';
      const pageTitleText = (document.querySelector('.info_div_title p, .info_div_title h1, h1')?.textContent || document.title || '').trim();
      const isFormPage = /表格|表单/.test(pageTitleText) || /fwzn80128|653138[5678]/.test(location.href);

      // 若页头原始发布时间早于附件最新上传时间，在页头自动补注「附件更新」真实日期
      const metaBar = document.querySelector('.info_div_cen');
      if (metaBar && latestDate && !metaBar.querySelector('.appendix-fresh-meta')) {
        const pubMatch = (metaBar.textContent || '').match(/(20\d{2}-\d{2}-\d{2})/);
        if (!pubMatch || latestDate > pubMatch[1]) {
          const freshDiv = document.createElement('div');
          freshDiv.className = 'appendix-fresh-meta';
          freshDiv.textContent = `附件更新：${latestDate}`;
          metaBar.appendChild(freshDiv);
        }
      }

      // 若正文仅写“表格详见附件”或空白，收紧正文空隙
      const contentEl = box.closest('.info_div_content');
      if (contentEl && isFormPage) {
        const plainBody = Array.from(contentEl.childNodes)
          .filter(n => n !== box && n.nodeType !== 8 && n.tagName !== 'SCRIPT')
          .map(n => (n.textContent || '').trim())
          .join('');
        if (!plainBody || /^(表格)?详见附件[。.]?$/.test(plainBody)) {
          contentEl.classList.add('is-form-only-content');
        }
      }

      // 若属于 4 大类表格下载页，注入轻量同级切换条
      if (isFormPage && !box.previousElementSibling?.classList.contains('form-category-switcher')) {
        const currentMatch = FORM_SWITCHERS.find(s => location.href.includes(s.id) || pageTitleText.includes(s.label.slice(0, 2)));
        const nav = document.createElement('nav');
        nav.className = 'form-category-switcher';
        nav.setAttribute('aria-label', '相关表格分类切换');
        const guideUrl = document.body.dataset.siteRoot ? document.body.dataset.siteRoot + 'fwzn80128/#forms' : 'yjs_fuwu.html#forms';
        nav.innerHTML =
          '<div class="form-switcher-links">' +
            FORM_SWITCHERS.map(s => {
              const on = currentMatch && currentMatch.id === s.id;
              return `<a href="${s.url}" class="form-switch-item${on ? ' active' : ''}"${on ? ' aria-current="page"' : ''}>${s.label}</a>`;
            }).join('') +
          '</div>' +
          `<a class="form-switcher-back" href="${guideUrl}">常用表格 →</a>`;
        box.parentNode.insertBefore(nav, box);
      }

      const hasZh = items.some(x => x.lang === 'zh');
      const hasEn = items.some(x => x.lang === 'en');
      const enableFilter = items.length >= 8;
      const heading = isFormPage ? '相关表格下载' : '相关附件';
      const metaText = latestDate ? `共 ${items.length} 份 · 最近更新 ${latestDate}` : `共 ${items.length} 份`;

      box.classList.add('appendix-enhanced');
      if (isFormPage) box.classList.add('is-form-directory');
      box.innerHTML =
        '<div class="appendix-head">' +
          `<div class="appendix-head-title">${heading}</div>` +
          `<div class="appendix-head-meta" data-appendix-count>${metaText}</div>` +
        '</div>' +
        (enableFilter
          ? '<div class="appendix-toolbar">' +
              '<div class="appendix-search-wrap">' +
                '<input type="search" class="appendix-search-input" placeholder="搜表名，如 开题 / 中期 / 延期 / 转博 / 模板…" aria-label="筛选当前页面表格">' +
                '<button type="button" class="appendix-search-clear" hidden>清空</button>' +
              '</div>' +
              (hasZh && hasEn
                ? '<div class="appendix-lang-tabs" role="group" aria-label="按语言筛选表格">' +
                    `<button type="button" class="appendix-lang-btn active" data-lang="all" aria-pressed="true">全部 (${items.length})</button>` +
                    `<button type="button" class="appendix-lang-btn" data-lang="zh" aria-pressed="false">中文表格 (${items.filter(x => x.lang === 'zh').length})</button>` +
                    `<button type="button" class="appendix-lang-btn" data-lang="en" aria-pressed="false">English (${items.filter(x => x.lang === 'en').length})</button>` +
                  '</div>'
                : '') +
            '</div>'
          : '') +
        '<ul class="appendix-list"></ul>' +
        '<div class="appendix-empty" hidden>未找到匹配该关键词的表格，请更换简称重试，或切换上方其他表格分类。</div>';

      const listEl = box.querySelector('.appendix-list');
      const countEl = box.querySelector('[data-appendix-count]');
      const emptyEl = box.querySelector('.appendix-empty');
      let curLang = 'all';
      let curQuery = '';

      function render() {
        const tokens = curQuery.trim().toLowerCase().split(/\s+/).filter(Boolean);
        const visible = items.filter(it => {
          if (curLang !== 'all' && it.lang !== curLang) return false;
          if (!tokens.length) return true;
          const hay = (it.name + ' ' + it.ext + ' ' + it.date).toLowerCase();
          return tokens.every(t => hay.includes(t));
        });
        listEl.innerHTML = visible.map(it =>
          '<li class="appendix-item">' +
            `<a class="appendix-row" href="${esc(it.href)}" download>` +
              `<span class="appendix-name">${esc(it.name)}</span>` +
              '<span class="appendix-meta">' +
                `<span class="appendix-ext ext-${it.ext.toLowerCase()}">${esc(it.ext)}</span>` +
                (it.date ? `<time class="appendix-date">${esc(it.date)}</time>` : '') +
                '<span class="appendix-dl" aria-hidden="true">下载 ↓</span>' +
              '</span>' +
            '</a>' +
          '</li>'
        ).join('');
        emptyEl.hidden = visible.length > 0;
        if (tokens.length || curLang !== 'all') {
          countEl.textContent = `显示 ${visible.length} / ${items.length} 份` + (latestDate ? ` · 最近更新 ${latestDate}` : '');
        } else {
          countEl.textContent = metaText;
        }
      }

      render();

      if (enableFilter) {
        const input = box.querySelector('.appendix-search-input');
        const clearBtn = box.querySelector('.appendix-search-clear');
        const langBtns = Array.from(box.querySelectorAll('.appendix-lang-btn'));
        input.addEventListener('input', () => {
          curQuery = input.value;
          clearBtn.hidden = !curQuery.trim();
          render();
        });
        clearBtn.addEventListener('click', () => {
          input.value = '';
          curQuery = '';
          clearBtn.hidden = true;
          render();
          input.focus();
        });
        langBtns.forEach(btn => {
          btn.addEventListener('click', () => {
            curLang = btn.dataset.lang || 'all';
            langBtns.forEach(b => {
              const on = b === btn;
              b.classList.toggle('active', on);
              b.setAttribute('aria-pressed', String(on));
            });
            render();
          });
        });
      }
    });
  })();

  // 24. Quanta 式单行一体顶栏吸顶微影（兼容旧双行模板自动并入单行）
  (() => {
    const header = document.querySelector('.edu-header');
    const masthead = header && header.querySelector('.edu-masthead');
    const nav = header && header.querySelector('.edu-nav');
    if (!header || !masthead || !nav) return;

    if (nav.parentElement !== masthead) {
      const utility = masthead.querySelector('.edu-utility');
      nav.classList.remove('edu-width');
      masthead.insertBefore(nav, utility || null);
    }

    let scrolled = false;
    function syncScroll() {
      const next = window.scrollY > 12;
      if (next === scrolled) return;
      scrolled = next;
      header.classList.toggle('is-scrolled', scrolled);
    }
    window.addEventListener('scroll', rafThrottle(syncScroll), { passive: true });
    syncScroll();
  })();

  // 25. TRS 通用模板动态导航高亮：T2/T3/T5 不再写死高亮“通知公告”，由当前 URL 路径精准点亮对应栏目
  (() => {
    const nav = document.querySelector('.edu-nav');
    if (!nav) return;
    if (nav.querySelector('[aria-current="page"]') || nav.querySelector('.edu-nav-group.is-active')) return;
    const idxRe = new RegExp('/index\\.htm' + 'l?$', 'i');
    const path = (location.pathname || '').replace(idxRe, '/');
    const links = Array.from(nav.querySelectorAll('.edu-nav-group a[href]'));
    let best = null;
    let bestScore = 0;
    links.forEach(a => {
      try {
        const u = new URL(a.getAttribute('href'), location.href);
        const p = (u.pathname || '').replace(idxRe, '/');
        if (!p || p === '/' || p === '/2022/yjsjy/') return;
        if (path === p || (p.endsWith('/') && path.startsWith(p))) {
          if (p.length > bestScore) {
            bestScore = p.length;
            best = a;
          }
        }
      } catch (_) {}
    });
    if (best) {
      best.setAttribute('aria-current', 'page');
      const grp = best.closest('.edu-nav-group');
      if (grp) grp.classList.add('is-active');
    }
  })();

  // 26. TRS 后台编辑器正文增强：自动将裸电话与电子邮箱转为可点击 tel:/mailto: 链接
  (() => {
    const roots = document.querySelectorAll('.trs_editor_view, .info_div_content, .single-article-content');
    if (!roots.length) return;
    const SKIP_TAGS = new Set(['A', 'SCRIPT', 'STYLE', 'CODE', 'PRE', 'TEXTAREA', 'INPUT', 'BUTTON', 'SELECT']);
    const TOKEN_RE = /(\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b|\b0\d{2,3}-\d{7,8}\b)/g;

    roots.forEach(root => {
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      const nodes = [];
      let cur;
      while ((cur = walker.nextNode())) {
        if (!cur.nodeValue || !TOKEN_RE.test(cur.nodeValue)) {
          TOKEN_RE.lastIndex = 0;
          continue;
        }
        TOKEN_RE.lastIndex = 0;
        let p = cur.parentElement;
        let skip = false;
        while (p && p !== root) {
          if (SKIP_TAGS.has(p.tagName)) { skip = true; break; }
          p = p.parentElement;
        }
        if (!skip) nodes.push(cur);
      }
      nodes.forEach(node => {
        const text = node.nodeValue;
        const frag = document.createDocumentFragment();
        let last = 0;
        TOKEN_RE.lastIndex = 0;
        let m;
        while ((m = TOKEN_RE.exec(text)) !== null) {
          if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
          const raw = m[0];
          const a = document.createElement('a');
          if (raw.includes('@')) {
            a.href = 'mailto:' + raw;
            a.textContent = raw;
          } else {
            a.className = 'tel';
            a.href = 'tel:+86' + raw.replace(/^0/, '').replace(/-/g, '');
            a.textContent = raw;
          }
          frag.appendChild(a);
          last = m.index + raw.length;
        }
        if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
        node.parentNode.replaceChild(frag, node);
      });
    });
  })();

  // 万木森森 · 历届师生荣誉名录（按奖项切换 + 跨奖项实时姓名检索）
  (function initHonorsWall() {
    const shell = document.getElementById('wmss-honors-shell');
    if (!shell) return;
    const tabs = [...shell.querySelectorAll('.honors-tab')];
    const panels = [...shell.querySelectorAll('.honors-panel')];
    const searchInput = document.getElementById('honors-search');
    const searchResults = document.getElementById('honors-search-results');
    const searchStatus = document.getElementById('honors-search-status');
    const hitList = document.getElementById('honors-hit-list');

    function activateTab(id) {
      tabs.forEach(t => {
        const active = t.dataset.honorTab === id;
        t.classList.toggle('active', active);
        t.setAttribute('aria-selected', String(active));
      });
      panels.forEach(p => {
        p.hidden = p.id !== 'honor-panel-' + id;
      });
    }

    tabs.forEach(tab => {
      tab.addEventListener('click', () => {
        if (searchInput && searchInput.value.trim()) {
          searchInput.value = '';
          if (searchResults) searchResults.hidden = true;
        }
        activateTab(tab.dataset.honorTab);
      });
    });

    if (searchInput && searchResults && hitList) {
      const allRows = [...shell.querySelectorAll('[data-honor-award]')].map(row => ({
        award: row.dataset.honorAward || '',
        year: row.dataset.honorYear || '',
        names: row.dataset.honorNames || ''
      }));

      function runSearch() {
        const q = searchInput.value.trim().toLowerCase();
        if (!q) {
          searchResults.hidden = true;
          const activeTab = tabs.find(t => t.classList.contains('active')) || tabs[0];
          if (activeTab) activateTab(activeTab.dataset.honorTab);
          return;
        }
        panels.forEach(p => { p.hidden = true; });
        const hits = allRows.filter(r =>
          r.names.toLowerCase().includes(q) ||
          r.year.includes(q) ||
          r.award.toLowerCase().includes(q)
        );
        hitList.innerHTML = '';
        if (searchStatus) {
          searchStatus.textContent = hits.length
            ? `找到 ${hits.length} 条获奖记录`
            : `没有找到相关记录。换个关键词，或清空搜索框按奖项浏览。`;
        }
        hits.forEach(h => {
          const div = document.createElement('div');
          div.className = 'honors-hit-item';
          const y = document.createElement('span');
          y.className = 'honors-yr';
          y.textContent = h.year;
          const a = document.createElement('span');
          a.className = 'honors-hit-award';
          a.textContent = h.award;
          const n = document.createElement('span');
          n.className = 'honors-names';
          n.textContent = h.names;
          div.appendChild(y);
          div.appendChild(a);
          div.appendChild(n);
          hitList.appendChild(div);
        });
        searchResults.hidden = false;
      }

      searchInput.addEventListener('input', runSearch);
      searchInput.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
          searchInput.value = '';
          runSearch();
        }
      });
    }
  })();

  /* ===== 万木森森 · 展厅 01（园史与书信）四卷策展交互 ===== */
  (function initHistoryGallery() {
    const shell = document.querySelector('[data-his-shell]');
    if (!shell) return;

    const tabs = [...shell.querySelectorAll('[data-his-tab]')];
    const panels = [...shell.querySelectorAll('[data-his-panel]')];
    const modeBtn = shell.querySelector('#his-mode-toggle');
    const gotoBtns = [...shell.querySelectorAll('[data-his-goto]')];
    const hashMap = {
      '#wmss-origin': 'origin',
      '#wmss-letters': 'letters',
      '#wmss-essay': 'essay',
      '#wmss-chronicle': 'chronicle'
    };

    shell.classList.add('is-tabbed');

    function setFolio(key, scrollTop) {
      if (!panels.some(p => p.dataset.hisPanel === key)) key = 'origin';
      shell.classList.remove('is-all');
      if (modeBtn) {
        modeBtn.setAttribute('aria-pressed', 'false');
        modeBtn.textContent = '连续阅读';
      }
      tabs.forEach(t => {
        const on = t.dataset.hisTab === key;
        t.classList.toggle('active', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(p => {
        p.classList.toggle('active', p.dataset.hisPanel === key);
      });
      if (scrollTop) {
        const bar = shell.querySelector('.his-folio-strip');
        if (bar) bar.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }

    tabs.forEach(t => {
      t.addEventListener('click', () => {
        const key = t.dataset.hisTab;
        setFolio(key, false);
        const targetPanel = panels.find(p => p.dataset.hisPanel === key);
        if (targetPanel && targetPanel.id && history.replaceState) {
          history.replaceState(null, '', '#' + targetPanel.id);
        }
      });
    });

    gotoBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const key = btn.dataset.hisGoto;
        setFolio(key, true);
        const targetPanel = panels.find(p => p.dataset.hisPanel === key);
        if (targetPanel && targetPanel.id && history.replaceState) {
          history.replaceState(null, '', '#' + targetPanel.id);
        }
      });
    });

    if (modeBtn) {
      modeBtn.addEventListener('click', () => {
        const willBeAll = !shell.classList.contains('is-all');
        shell.classList.toggle('is-all', willBeAll);
        modeBtn.setAttribute('aria-pressed', willBeAll ? 'true' : 'false');
        modeBtn.textContent = willBeAll ? '分主题阅读' : '连续阅读';
        if (willBeAll) {
          tabs.forEach(t => {
            t.classList.remove('active');
            t.setAttribute('aria-selected', 'false');
          });
        } else {
          const cur = panels.find(p => p.classList.contains('active'));
          setFolio(cur ? cur.dataset.hisPanel : 'origin', false);
        }
      });
    }

    // 卷二：馆藏书信阅览台
    const desk = shell.querySelector('[data-letter-desk]');
    if (desk) {
      const navs = [...desk.querySelectorAll('[data-letter-idx]')];
      const sheets = [...desk.querySelectorAll('[data-letter-sheet]')];
      const stepBtns = [...desk.querySelectorAll('[data-letter-step]')];
      const statusEl = desk.querySelector('#his-letter-status');
      let curIdx = 0;

      function setLetter(idx) {
        if (idx < 0 || idx >= sheets.length) return;
        curIdx = idx;
        navs.forEach(n => {
          const on = Number(n.dataset.letterIdx) === curIdx;
          n.classList.toggle('active', on);
          n.setAttribute('aria-selected', on ? 'true' : 'false');
        });
        sheets.forEach(s => {
          s.classList.toggle('active', Number(s.dataset.letterSheet) === curIdx);
        });
        if (statusEl) statusEl.textContent = `第 ${curIdx + 1} / ${sheets.length} 件`;
        stepBtns.forEach(b => {
          const delta = Number(b.dataset.letterStep);
          b.disabled = (delta < 0 && curIdx === 0) || (delta > 0 && curIdx === sheets.length - 1);
        });
      }

      navs.forEach(n => n.addEventListener('click', () => setLetter(Number(n.dataset.letterIdx))));
      stepBtns.forEach(b => b.addEventListener('click', () => setLetter(curIdx + Number(b.dataset.letterStep))));
      const requestedLetter = Number(pageParams.get('letter'));
      setLetter(Number.isInteger(requestedLetter) && requestedLetter >= 0 && requestedLetter < sheets.length ? requestedLetter : 0);
    }

    // 卷四：大事记精要 / 完整编年切换与年代筛选
    const viewBtns = [...shell.querySelectorAll('[data-chron-view]')];
    const msPanel = shell.querySelector('#his-view-milestones');
    const fullPanel = shell.querySelector('#his-view-full');
    const filtersBox = shell.querySelector('#his-chron-filters');
    const eraBtns = [...shell.querySelectorAll('[data-era-filter]')];
    const ctxCheck = shell.querySelector('#his-ctx-check');
    let curEra = 'all';

    function setChronView(view) {
      viewBtns.forEach(b => {
        const on = b.dataset.chronView === view;
        b.classList.toggle('active', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      if (msPanel) msPanel.hidden = (view !== 'milestones');
      if (fullPanel) fullPanel.hidden = (view !== 'full');
      if (filtersBox) filtersBox.hidden = (view !== 'full');
    }

    function applyChronFilter() {
      if (!fullPanel) return;
      const showCtx = !ctxCheck || ctxCheck.checked;
      fullPanel.querySelectorAll('.chronicle-item').forEach(item => {
        const eraOk = (curEra === 'all') || (item.dataset.era === curEra);
        const ctxOk = showCtx || !item.classList.contains('is-context');
        item.hidden = !(eraOk && ctxOk);
      });
    }

    viewBtns.forEach(b => b.addEventListener('click', () => setChronView(b.dataset.chronView)));
    eraBtns.forEach(b => {
      b.addEventListener('click', () => {
        curEra = b.dataset.eraFilter || 'all';
        eraBtns.forEach(x => x.classList.toggle('active', x === b));
        applyChronFilter();
      });
    });
    if (ctxCheck) ctxCheck.addEventListener('change', applyChronFilter);
    setChronView('milestones');

    // 根据 URL Hash 自动落卷
    function syncFromHash() {
      const key = hashMap[window.location.hash];
      if (key) setFolio(key, false);
      else setFolio('origin', false);
    }
    syncFromHash();
    window.addEventListener('hashchange', syncFromHash);
  })();
})();

/* ==========================================================================
   XTBGRoseMark：全站共享玫瑰线数学微件（零依赖、240点等弧长重采样、520ms连续形变、不透明混色）
   - 花冠对称映射：3瓣（生态学 k=3）/ 5瓣（植物学 k=5）/ 4瓣（生物与医药 k=2）
   - 平时静止 0 rAF / 0 CPU；点击换一组触发单次 520ms 弧长形变+光尾脉冲；搜索弱网态匀速游走；错误态逐笔红叉+阻尼微抖
   - 自动遵循 prefers-reduced-motion 与 DOM 断连自动停机
   ========================================================================== */
(function () {
  'use strict';

  const SAMPLES = 240;
  const CX = 32;
  const CY = 32;
  const RADIUS = 25.5;
  const curveCache = new Map();

  function parseHex(hex) {
    const h = String(hex || '#000000').replace('#', '').trim();
    const full = h.length === 3 ? h.split('').map(c => c + c).join('') : h.padEnd(6, '0');
    return [
      parseInt(full.slice(0, 2), 16) || 0,
      parseInt(full.slice(2, 4), 16) || 0,
      parseInt(full.slice(4, 6), 16) || 0,
    ];
  }

  function mixRgb(bg, ink, t) {
    const k = Math.max(0, Math.min(1, t));
    const r = Math.round(bg[0] + (ink[0] - bg[0]) * k);
    const g = Math.round(bg[1] + (ink[1] - bg[1]) * k);
    const b = Math.round(bg[2] + (ink[2] - bg[2]) * k);
    return `rgb(${r},${g},${b})`;
  }

  function buildRoseCurve(petals) {
    const key = petals === 5 ? 5 : (petals === 4 ? 4 : 3);
    if (curveCache.has(key)) return curveCache.get(key);
    const k = key === 4 ? 2 : key;
    const maxTheta = key === 4 ? Math.PI * 2 : Math.PI;
    const rot = key === 4 ? (Math.PI / 4) : (-Math.PI / 2);
    const rawN = 1200;
    const raw = new Array(rawN + 1);
    const cum = new Float64Array(rawN + 1);

    for (let i = 0; i <= rawN; i++) {
      const th = (i / rawN) * maxTheta;
      const r = RADIUS * Math.cos(k * th);
      const ang = th + rot;
      const x = CX + r * Math.cos(ang);
      const y = CY + r * Math.sin(ang);
      raw[i] = [x, y];
      if (i > 0) {
        const dx = x - raw[i - 1][0];
        const dy = y - raw[i - 1][1];
        cum[i] = cum[i - 1] + Math.hypot(dx, dy);
      }
    }

    const totalLen = cum[rawN] || 1;
    const pts = new Array(SAMPLES);
    let j = 0;
    for (let i = 0; i < SAMPLES; i++) {
      const target = (i / SAMPLES) * totalLen;
      while (j < rawN - 1 && cum[j + 1] < target) j++;
      const seg = (cum[j + 1] - cum[j]) || 1;
      const f = (target - cum[j]) / seg;
      pts[i] = [
        raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f,
        raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f,
      ];
    }

    const entry = { pts, totalLen };
    curveCache.set(key, entry);
    return entry;
  }

  function easeOutCubic(t) {
    const u = 1 - Math.max(0, Math.min(1, t));
    return 1 - u * u * u;
  }

  function prefersReducedMotion() {
    return Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function create(canvas, opts) {
    if (!canvas || !canvas.getContext) return null;
    const cfg = Object.assign({
      size: 36,
      bg: '#00783c',
      ink: '#e2c675',
      errorInk: '#c0392b',
      petals: 3,
      mode: 'idle', // 'idle' | 'loading' | 'error'
      idleTone: 0.42,
      guideTone: 0.18,
      guideWidth: 2.6,
      headWidth: 5.0,
      trailShare: 0.28,
      speedUnits: 60,
      morphMs: 520,
      pulseMs: 780,
    }, opts || {});

    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const dpr = Math.max(2, Math.min(3, window.devicePixelRatio || 2));
    const px = Math.round(cfg.size * dpr);
    canvas.width = px;
    canvas.height = px;
    canvas.style.width = cfg.size + 'px';
    canvas.style.height = cfg.size + 'px';

    const bgRgb = parseHex(cfg.bg);
    const inkRgb = parseHex(cfg.ink);
    const errRgb = parseHex(cfg.errorInk);

    let mode = cfg.mode;
    let currentCurve = buildRoseCurve(cfg.petals);
    let currentPts = currentCurve.pts.map(p => [p[0], p[1]]);
    let fromPts = null;
    let toCurve = currentCurve;
    let morphStart = 0;
    let morphActive = false;
    let pulseStart = 0;
    let pulseActive = false;
    let headPos = 0; // [0, 1) along curve
    let errorStart = 0;
    let rafId = 0;
    let lastTs = 0;
    let destroyed = false;

    function strokeWhole(pts, width, color) {
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < SAMPLES; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.closePath();
      ctx.lineWidth = width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = color;
      ctx.stroke();
    }

    function strokeTrail(pts, headFrac, share, baseTone, peakGain) {
      const steps = Math.max(12, Math.round(SAMPLES * share));
      const headIdx = ((headFrac % 1) + 1) % 1 * SAMPLES;
      ctx.lineCap = 'round';
      for (let i = 0; i < steps; i++) {
        const s0 = i / steps;
        const s1 = (i + 1) / steps;
        const sm = (s0 + s1) * 0.5;
        const idxA = Math.floor(headIdx - (steps - i) + SAMPLES * 2) % SAMPLES;
        const idxB = (idxA + 1) % SAMPLES;
        const tone = baseTone + (1 - baseTone) * Math.pow(sm, 1.6) * peakGain;
        const w = cfg.guideWidth + (cfg.headWidth - cfg.guideWidth) * Math.pow(sm, 1.1) * peakGain;
        ctx.beginPath();
        ctx.moveTo(pts[idxA][0], pts[idxA][1]);
        ctx.lineTo(pts[idxB][0], pts[idxB][1]);
        ctx.lineWidth = w;
        ctx.strokeStyle = mixRgb(bgRgb, inkRgb, tone);
        ctx.stroke();
      }
    }

    function drawCross(progress, shakeX) {
      const p = Math.max(0, Math.min(1, progress));
      ctx.save();
      ctx.translate(shakeX, 0);
      ctx.lineCap = 'round';
      ctx.lineWidth = 4.8;
      ctx.strokeStyle = mixRgb(bgRgb, errRgb, 1);
      // Stroke 1: (21, 21) -> (43, 43) in first half
      const p1 = Math.min(1, p / 0.5);
      if (p1 > 0) {
        ctx.beginPath();
        ctx.moveTo(21, 21);
        ctx.lineTo(21 + 22 * p1, 21 + 22 * p1);
        ctx.stroke();
      }
      // Stroke 2: (43, 21) -> (21, 43) in second half
      const p2 = Math.max(0, Math.min(1, (p - 0.5) / 0.5));
      if (p2 > 0) {
        ctx.beginPath();
        ctx.moveTo(43, 21);
        ctx.lineTo(43 - 22 * p2, 21 + 22 * p2);
        ctx.stroke();
      }
      ctx.restore();
    }

    function renderFrame(ts) {
      if (destroyed || !canvas.isConnected) {
        stop();
        return;
      }
      const dt = lastTs ? Math.min(0.05, (ts - lastTs) / 1000) : 0.016;
      lastTs = ts;

      // Update morph points
      if (morphActive && fromPts) {
        const elapsed = ts - morphStart;
        const t = easeOutCubic(elapsed / cfg.morphMs);
        for (let i = 0; i < SAMPLES; i++) {
          currentPts[i][0] = fromPts[i][0] + (toCurve.pts[i][0] - fromPts[i][0]) * t;
          currentPts[i][1] = fromPts[i][1] + (toCurve.pts[i][1] - fromPts[i][1]) * t;
        }
        if (elapsed >= cfg.morphMs) {
          morphActive = false;
          currentCurve = toCurve;
          currentPts = toCurve.pts.map(p => [p[0], p[1]]);
        }
      }

      ctx.save();
      ctx.setTransform(px / 64, 0, 0, px / 64, 0, 0);
      ctx.clearRect(0, 0, 64, 64);

      let keepRunning = false;

      if (mode === 'error') {
        const reduced = prefersReducedMotion();
        if (reduced) {
          drawCross(1, 0);
        } else {
          const el = ts - errorStart;
          if (el < 240) {
            const fade = 1 - el / 240;
            strokeWhole(currentPts, cfg.guideWidth, mixRgb(bgRgb, inkRgb, cfg.guideTone * fade));
          }
          if (el >= 140) {
            const writeT = Math.min(1, (el - 140) / 420);
            let shakeX = 0;
            if (el > 560) {
              const st = (el - 560) / 1000;
              shakeX = 1.6 * Math.sin(2 * Math.PI * 7 * st) * Math.exp(-7 * st);
            }
            drawCross(writeT, shakeX);
          }
          keepRunning = el < 1050;
        }
      } else if (mode === 'loading') {
        const reduced = prefersReducedMotion();
        strokeWhole(currentPts, cfg.guideWidth, mixRgb(bgRgb, inkRgb, cfg.guideTone));
        if (!reduced) {
          const len = currentCurve.totalLen || 160;
          headPos = (headPos + (cfg.speedUnits * dt) / len) % 1;
          strokeTrail(currentPts, headPos, cfg.trailShare, cfg.guideTone, 1);
          keepRunning = true;
        } else {
          strokeWhole(currentPts, cfg.guideWidth, mixRgb(bgRgb, inkRgb, cfg.idleTone));
        }
      } else {
        // 'idle' stamp mode (+ optional pulse morph on user click)
        let peakGain = 0;
        if (pulseActive) {
          const pel = ts - pulseStart;
          const pNorm = Math.min(1, pel / cfg.pulseMs);
          headPos = (0.12 + easeOutCubic(pNorm) * 0.92) % 1;
          // Smooth bell-out: bright during morph, settles cleanly into quiet stamp
          peakGain = pNorm < 0.72 ? 1 : Math.max(0, 1 - (pNorm - 0.72) / 0.28);
          if (pel >= cfg.pulseMs) {
            pulseActive = false;
            peakGain = 0;
          } else {
            keepRunning = true;
          }
        }
        strokeWhole(currentPts, cfg.guideWidth, mixRgb(bgRgb, inkRgb, cfg.idleTone));
        if (peakGain > 0.01) {
          strokeTrail(currentPts, headPos, cfg.trailShare, cfg.idleTone, peakGain);
        }
        if (morphActive) keepRunning = true;
      }

      ctx.restore();

      if (keepRunning) {
        rafId = requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
        lastTs = 0;
      }
    }

    function start() {
      if (destroyed) return;
      if (!rafId) {
        lastTs = 0;
        rafId = requestAnimationFrame(renderFrame);
      }
    }

    function stop() {
      if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      lastTs = 0;
    }

    function setPetals(petals, options) {
      const opt = options || {};
      const nextCurve = buildRoseCurve(petals);
      const reduced = prefersReducedMotion();
      toCurve = nextCurve;
      if (reduced || !opt.animate) {
        morphActive = false;
        pulseActive = false;
        currentCurve = nextCurve;
        currentPts = nextCurve.pts.map(p => [p[0], p[1]]);
        renderFrame(performance.now());
        return;
      }
      fromPts = currentPts.map(p => [p[0], p[1]]);
      const now = performance.now();
      morphStart = now;
      morphActive = true;
      if (opt.pulse) {
        pulseStart = now;
        pulseActive = true;
      }
      start();
    }

    function setMode(nextMode) {
      mode = nextMode;
      if (mode === 'error') {
        errorStart = performance.now();
        start();
      } else if (mode === 'loading') {
        start();
      } else {
        pulseActive = false;
        morphActive = false;
        renderFrame(performance.now());
      }
    }

    function destroy() {
      destroyed = true;
      stop();
    }

    // Initial paint
    if (mode === 'error') {
      errorStart = performance.now();
      start();
    } else if (mode === 'loading') {
      start();
    } else {
      renderFrame(performance.now());
    }

    return { setPetals, setMode, destroy, isRunning: () => Boolean(rafId) };
  }

  window.XTBGRoseMark = { create };
})();

/* ==========================================================================
   西双版纳生物多样性平台实时数字渐进增强（仅在存在 [data-bd-live] 容器的科研环境页触发）：
   - 默认展示静态核准基线数字，零阻塞、零白屏；
   - 静默尝试拉取 bd.cubg.cn 只读统计接口，若服务端已开 CORS 白名单则自动刷新为最新实时数，失败静默兜底。
   ========================================================================== */
(function () {
  'use strict';
  const box = document.querySelector('[data-bd-live]');
  if (!box || typeof fetch !== 'function') return;
  const bdid = box.getAttribute('data-bd-live') || 'bd16u38k4161o32';
  const base = 'https://bd.cubg.cn/swdyx-api/stats';
  const q = '?bdid=' + encodeURIComponent(bdid) + '&type=%E5%85%A8%E9%83%A8';
  const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = ctrl ? setTimeout(() => ctrl.abort(), 2400) : null;
  const opts = { mode: 'cors', credentials: 'omit', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined };
  const fmt = n => Number(n).toLocaleString('en-US');

  Promise.allSettled([
    fetch(base + '/biodiversity' + q, opts).then(r => r.ok ? r.json() : null),
    fetch(base + '/totals' + q, opts).then(r => r.ok ? r.json() : null),
    fetch(base + '/protected' + q, opts).then(r => r.ok ? r.json() : null),
  ]).then(results => {
    if (timer) clearTimeout(timer);
    const [bio, tot, prot] = results.map(r => r.status === 'fulfilled' ? r.value : null);
    let updated = false;
    const spEl = box.querySelector('[data-bd-field="species"]');
    if (spEl && bio && bio.code === 0 && bio.data && Number(bio.data.species) > 0) {
      spEl.textContent = fmt(bio.data.species);
      updated = true;
    }
    const recEl = box.querySelector('[data-bd-field="records"]');
    if (recEl && tot && tot.code === 0 && tot.data && Number(tot.data.ob_number) > 0) {
      recEl.textContent = fmt(tot.data.ob_number);
      updated = true;
    }
    const protEl = box.querySelector('[data-bd-field="protected"]');
    if (protEl && prot && prot.code === 0 && Array.isArray(prot.data)) {
      const c1 = prot.data.find(x => Number(x.class2) === 1);
      const c2 = prot.data.find(x => Number(x.class2) === 2);
      if (c1 && c2 && Number(c1.species) > 0 && Number(c2.species) > 0) {
        protEl.textContent = fmt(c1.species) + ' / ' + fmt(c2.species);
        updated = true;
      }
    }
    const note = box.querySelector('[data-bd-sync-note]');
    if (updated && note) {
      note.textContent = '已同步平台实时数据';
      note.classList.add('is-live');
    }
  }).catch(() => {
    if (timer) clearTimeout(timer);
  });
})();

/* 2027 年冬季学位存档材料交互自查与单页 A4 打印（B2/B3：reducer 单一状态机、诚实存储探测、一键撤销、多标签同步与真实分栏打印） */
(function () {
  'use strict';
  const sec = document.querySelector('[data-archive-checklist]');
  if (!sec) return;
  const toolbar = document.getElementById('archive-toolbar');
  const profileSel = document.getElementById('archive-profile');
  const statusEl = document.getElementById('archive-status');
  const barFill = document.getElementById('archive-bar-fill');
  const resetBtn = document.getElementById('archive-reset');
  const printBtn = document.getElementById('archive-print');
  const undoBar = document.getElementById('archive-undo-bar');
  const undoBtn = document.getElementById('archive-undo-btn');
  const storageNoteEl = document.getElementById('archive-storage-note');
  const printProfileEl = document.getElementById('archive-print-profile');
  const printDateEl = document.getElementById('archive-print-date');
  const items = Array.from(sec.querySelectorAll('#archive-list > li'));
  if (!toolbar || !profileSel || !items.length) return;

  const BATCH_ID = sec.dataset.archiveBatch || '2027dj';
  const SCHEMA_VER = 2;
  const STORE_KEY = `xtbg.archive.${BATCH_ID}.v${SCHEMA_VER}`;
  const LEGACY_KEY = `xtbg.archive.${BATCH_ID}.v1`;
  const ALLOWED_PROFILES = new Set(Array.from(profileSel.options).map(o => o.value));
  const PROFILE_LABELS = {
    all: '未选择（请手写）',
    ss: '学术型硕士',
    zy: '生物与医药专硕',
    bs: '博士（普博 / 直博）',
    transfer: '硕博连读（转博生）',
  };

  function probeStorageBackend() {
    const probeKey = '__xtbg_probe__';
    for (const [mode, store] of [['local', 'localStorage'], ['session', 'sessionStorage']]) {
      try {
        const s = window[store];
        if (!s) continue;
        s.setItem(probeKey, '1');
        const ok = s.getItem(probeKey) === '1';
        s.removeItem(probeKey);
        if (ok) return mode;
      } catch (_) {}
    }
    return 'none';
  }

  let storageMode = probeStorageBackend(); // 'local' | 'session' | 'none'

  // 构建受控行模型与合法字段集合
  const validCheckKeys = new Set();
  const rows = items.map((li, idx) => {
    const num = idx + 1;
    const hasCloud = li.dataset.cloud === '1';
    const isElecOnly = li.dataset.electronicOnly === '1';
    const isOpt = li.dataset.optional === '1';
    const onlyZy = li.dataset.only === 'zy';
    const transferNote = li.dataset.transferNote || '';
    const itemLabel = (li.dataset.itemLabel || (li.querySelector('b')?.textContent || `第 ${num} 项`)).trim();

    const boxWrap = document.createElement('div');
    boxWrap.className = 'archive-checks';

    const makeBox = (keySuffix, labelText) => {
      const id = `arch-${num}-${keySuffix}`;
      validCheckKeys.add(id);
      const lbl = document.createElement('label');
      lbl.className = 'archive-chk-label';
      const inp = document.createElement('input');
      inp.type = 'checkbox';
      inp.dataset.checkKey = id;
      inp.setAttribute('aria-label', `${itemLabel}：${labelText}`);
      const sp = document.createElement('span');
      sp.textContent = labelText;
      lbl.append(inp, sp);
      inp.addEventListener('change', () => {
        const nextChecks = Object.assign({}, state.checks);
        if (inp.checked) nextChecks[id] = 1;
        else delete nextChecks[id];
        lastClearedSnapshot = null;
        applyState({ profile: state.profile, checks: nextChecks }, true);
      });
      return { lbl, inp, id, labelText };
    };

    const controls = [];
    if (isOpt) {
      controls.push(makeBox('opt', '选交已备'));
    } else {
      controls.push(makeBox('prep', isElecOnly ? '文件备齐' : '纸质备齐'));
      if (hasCloud) controls.push(makeBox('cloud', '已传云盘'));
    }
    controls.forEach(c => boxWrap.appendChild(c.lbl));

    const printStatus = document.createElement('span');
    printStatus.className = 'archive-print-status';
    printStatus.setAttribute('aria-hidden', 'true');

    let badge = null;
    if (onlyZy || transferNote) {
      badge = document.createElement('span');
      badge.className = 'archive-cond-tag';
      badge.hidden = true;
      li.querySelector('.archive-item-body')?.appendChild(badge);
    }
    li.append(boxWrap, printStatus);
    return { li, isOpt, onlyZy, transferNote, controls, badge, printStatus };
  });

  function sanitizePayload(rawObj) {
    if (!rawObj || typeof rawObj !== 'object') return { profile: 'all', checks: {} };
    // 校验批次防串用（有 batch 字段且不是当前批次则拒绝）
    if (rawObj.batch && rawObj.batch !== BATCH_ID) return { profile: 'all', checks: {} };
    const prof = ALLOWED_PROFILES.has(rawObj.profile) ? rawObj.profile : 'all';
    const checks = {};
    if (rawObj.checks && typeof rawObj.checks === 'object') {
      Object.keys(rawObj.checks).forEach(k => {
        if (validCheckKeys.has(k) && rawObj.checks[k]) checks[k] = 1;
      });
    }
    return { profile: prof, checks };
  }

  function loadInitialState() {
    const readFrom = storeName => {
      try {
        const s = window[storeName];
        if (!s) return null;
        return s.getItem(STORE_KEY) || s.getItem(LEGACY_KEY);
      } catch (_) { return null; }
    };
    const raw = readFrom('localStorage') || readFrom('sessionStorage');
    if (!raw) return { profile: 'all', checks: {} };
    try {
      return sanitizePayload(JSON.parse(raw));
    } catch (_) {
      return { profile: 'all', checks: {} };
    }
  }

  function persistState(nextState) {
    const payload = JSON.stringify({
      batch: BATCH_ID,
      schema: SCHEMA_VER,
      profile: nextState.profile,
      checks: nextState.checks,
    });
    try {
      localStorage.setItem(STORE_KEY, payload);
      if (localStorage.getItem(STORE_KEY) === payload) {
        storageMode = 'local';
        return true;
      }
    } catch (_) {}
    try {
      sessionStorage.setItem(STORE_KEY, payload);
      if (sessionStorage.getItem(STORE_KEY) === payload) {
        storageMode = 'session';
        return true;
      }
    } catch (_) {}
    storageMode = 'none';
    return false;
  }

  let state = loadInitialState();
  let lastClearedSnapshot = null;

  function formatBeijingDate() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
      }).formatToParts(new Date());
      const map = {};
      parts.forEach(p => { map[p.type] = p.value; });
      if (map.year && map.month && map.day) return `${map.year}-${map.month}-${map.day}`;
    } catch (_) {}
    const d = new Date();
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  }

  function storageLabelText() {
    if (storageMode === 'local') return '本机保存（仅存在这台设备）';
    if (storageMode === 'session') return '仅本次会话有效';
    return '未保存，关闭后不会保留';
  }

  function renderState() {
    const prof = ALLOWED_PROFILES.has(state.profile) ? state.profile : 'all';
    profileSel.value = prof;
    let reqTotal = 0;
    let reqDone = 0;
    const anyChecked = Object.keys(state.checks).length > 0;

    rows.forEach(r => {
      const exempt = r.onlyZy && prof !== 'all' && prof !== 'zy';
      r.li.classList.toggle('is-exempt', exempt);
      const highlightTransfer = Boolean(r.transferNote && prof === 'transfer');
      r.li.classList.toggle('is-transfer-focus', highlightTransfer);
      if (r.badge) {
        if (exempt) {
          r.badge.textContent = '本类型免交';
          r.badge.hidden = false;
        } else if (highlightTransfer) {
          r.badge.textContent = r.transferNote;
          r.badge.hidden = false;
        } else {
          r.badge.hidden = true;
        }
      }
      const printParts = [];
      r.controls.forEach(c => {
        const checked = Boolean(state.checks[c.id]);
        c.inp.checked = checked;
        c.inp.disabled = exempt;
        if (!r.isOpt && !exempt) {
          reqTotal++;
          if (checked) reqDone++;
        }
        if (exempt) {
          printParts.push(`${c.labelText.replace(/备齐|已传|已备/, '')}：不适用`);
        } else {
          const shortLbl = c.labelText.includes('云盘') ? '云盘' : (c.labelText.includes('文件') ? '文件' : (c.labelText.includes('选交') ? '选交' : '纸质'));
          printParts.push(`${checked ? '☑' : '☐'} ${shortLbl}${checked ? '已备' : ''}`);
        }
      });
      r.printStatus.textContent = exempt ? '— 本类型免交' : printParts.join('　');
      const rowComplete = !exempt && !r.isOpt && r.controls.every(c => Boolean(state.checks[c.id]));
      r.li.classList.toggle('is-done', rowComplete);
    });

    const saveText = storageLabelText();
    if (statusEl) {
      statusEl.textContent = reqDone === reqTotal && reqTotal > 0
        ? `必核项已全部备齐（${reqDone} / ${reqTotal} · ${saveText}）`
        : `必核进度 ${reqDone} / ${reqTotal} · ${saveText}`;
      statusEl.dataset.storageMode = storageMode;
    }
    if (storageNoteEl) {
      if (storageMode === 'local') {
        storageNoteEl.textContent = '本清单仅供本人核对与打印（非正式缴交凭证）；你的培养类型与勾选进度已保存在这台设备，下次打开会自动恢复。';
      } else if (storageMode === 'session') {
        storageNoteEl.textContent = '本清单仅供本人核对与打印（非正式缴交凭证）；当前浏览器仅允许会话存储，进度仅本次会话有效，建议打印留存。';
      } else {
        storageNoteEl.textContent = '本清单仅供本人核对与打印（非正式缴交凭证）；当前浏览器禁用了存储，勾选进度未保存，关闭页面后不会保留，建议直接打印 A4 自查单留存。';
      }
    }
    if (printProfileEl) printProfileEl.textContent = PROFILE_LABELS[prof] || '未选择（请手写）';
    if (printDateEl) printDateEl.textContent = formatBeijingDate();
    if (barFill) {
      const pct = reqTotal > 0 ? Math.round((reqDone / reqTotal) * 100) : 0;
      barFill.style.width = pct + '%';
    }
    if (resetBtn) resetBtn.hidden = !anyChecked;
    if (undoBar) undoBar.hidden = !lastClearedSnapshot;
  }

  function applyState(nextState, shouldPersist) {
    state = sanitizePayload(nextState);
    if (shouldPersist) persistState(state);
    renderState();
  }

  profileSel.addEventListener('change', () => {
    lastClearedSnapshot = null;
    applyState({ profile: profileSel.value || 'all', checks: state.checks }, true);
  });
  resetBtn?.addEventListener('click', () => {
    lastClearedSnapshot = { profile: state.profile, checks: Object.assign({}, state.checks) };
    applyState({ profile: state.profile, checks: {} }, true);
    undoBtn?.focus({ preventScroll: true });
  });
  undoBtn?.addEventListener('click', () => {
    if (!lastClearedSnapshot) return;
    const snap = lastClearedSnapshot;
    lastClearedSnapshot = null;
    applyState(snap, true);
  });
  printBtn?.addEventListener('click', () => {
    renderState();
    window.print();
  });
  window.addEventListener('storage', e => {
    if (e.key === STORE_KEY && e.newValue) {
      try {
        lastClearedSnapshot = null;
        applyState(JSON.parse(e.newValue), false);
      } catch (_) {}
    }
  });

  sec.classList.add('is-js-enhanced');
  toolbar.hidden = false;
  renderState();
})();
