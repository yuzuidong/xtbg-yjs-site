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
  function fetchDynamicIndexHtml() {
    if (sharedDynamicHtmlPromise) return sharedDynamicHtmlPromise;
    if (location.protocol !== 'http:' && location.protocol !== 'https:') {
      sharedDynamicHtmlPromise = Promise.resolve(null);
      return sharedDynamicHtmlPromise;
    }
    const url = resolveSitePath('dynamic_index.html') + '?t=' + Math.floor(Date.now() / 60000);
    sharedDynamicHtmlPromise = fetch(url, { credentials: 'same-origin' })
      .then(res => (res.ok ? res.text() : null))
      .catch(() => null);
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

  // 9. 导师名册筛选：全字段匹配、专业按钮双向切换、URL 同步、清空按需出现、不粗暴滚屏
  (() => {
    const toolbar = document.getElementById('advisor-tools');
    if (!toolbar) return;
    const name = document.getElementById('advisor-name');
    const unit = document.getElementById('advisor-unit');
    const subject = document.getElementById('advisor-subject');
    const category = document.getElementById('advisor-category');
    const resetBtn = document.getElementById('advisor-reset');
    const emptyResetBtn = document.getElementById('advisor-empty-reset');
    const countEl = document.getElementById('advisor-count');
    const viewResults = document.querySelector('a[href="#advisor-results"]');
    const advisorResults = document.getElementById('advisor-results');
    const emptyEl = document.getElementById('advisor-empty');
    let cards = [...document.querySelectorAll('[data-advisor-id]')];

    // TRS T4 多专业子栏目同名导师自动合并去重 + 140 位基线补齐原语（按「姓名 + 归一化主页」区分同名不同人，如两位高洁）
    if (cards.some(c => c.hasAttribute('data-trs-card'))) {
      const ADVISOR_BASE_BY_NAME = {"Akihiro Nakamura":["研究员","热带森林生态学实验室","林冠生态学研究组"],"ARITSARA AMY NY AINA":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"Ashutosh Kumar Singh":["副研究员","热带森林生态学实验室","生态水文团队"],"白琳":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"白杨":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"蔡月荣":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"Charles Cannon":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"陈春峰":["副研究员","热带森林生态学实验室","生态水文团队"],"陈江华":["研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"陈进":["研究员","综合保护中心","自然教育与生态社会韧性团队"],"陈利钢":["研究员","热带植物资源可持续利用实验室","种子生物学研究组"],"陈茂盛":["副研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"陈奇":["研究员","热带植物资源可持续利用实验室","植物激素生理研究组"],"陈亚军":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"陈占起":["研究员","热带森林生态学实验室","节肢动物行为与生态学研究组"],"Christos Mammides":["研究员","综合保护中心","野生动物互作与保护团队"],"董诗浩":["研究员","热带森林生态学实验室","化学生态研究组"],"范泽鑫":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"方舟":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"付培立":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"付乾堂":["副研究员","热带植物资源可持续利用实验室","植物环境适应性团队"],"Gbadamassi Gouvide Olawole DOSSA":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"郭岑":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"韩廷申":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"韩笑":["副研究员","热带植物资源可持续利用实验室","植物环境适应性团队"],"贺亮亮":["研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"何新星":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"和雪莲":["副研究员","综合保护中心","野生动物互作与保护团队"],"胡思帆":["副研究员","综合保护中心","自然教育与生态社会韧性团队"],"胡跃华":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"黄健":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"黄建峰":["副研究员","热带森林生态学实验室","协同进化研究组"],"黄伟":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"纪开龙":["副研究员","热带植物资源可持续利用实验室","创新药物团队"],"蒋小金":["研究员","热带森林生态学实验室","生态水文团队"],"金艳强":["副研究员","热带植物资源可持续利用实验室","油脂合成与代谢研究组"],"Jose Ahimsa Campos Arceiz":["研究员","综合保护中心","野生动物互作与保护团队"],"Kenji IZUMI":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"孔祥翔":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"Kyle Warwick Tomlinson":["研究员","综合保护中心","开阔生态系统团队"],"雷日华":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"李波":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"李捷":["研究员","综合保护中心","植物系统与保护生物学研究组"],"李朗":["副研究员","综合保护中心","植物系统与保护生物学研究组"],"李巧明":["研究员","热带森林生态学实验室","快速进化与保护青年科学家小组"],"李仁":["高级工程师","综合保护中心","东南亚生物多样性研究中心"],"李树峰":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"李苏":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"李委涛":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"李言":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"李扬":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"李扬苹":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"梁岗":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"廖志勇":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"林华":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"林露湘":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"刘长安":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"刘长宁":["研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"刘成刚":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"刘光裕":["高级工程师","综合保护中心","环境教育中心"],"刘贵周":["高级工程师","热带植物资源可持续利用实验室","作物保护与育种基地"],"刘红梅":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"刘文杰":["研究员","热带森林生态学实验室","生态水文团队"],"路承凯":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"卢华正":["副研究员","热带森林生态学实验室","版纳生态站"],"鲁志强":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"罗嘉":["副研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"罗康":["副研究员","综合保护中心","动物行为与环境变化研究组"],"罗艳":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"马志尧":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"Masatoshi KATABUCHI":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"孟宏虎":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"Nadine Brigitte Ruppert":["副研究员","综合保护中心","野生动物互作与保护团队"],"Palingamoorthy Gnanamoorthy":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"潘帮珍":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"潘金晶":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"庞志强":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"彭艳琼":["研究员","热带森林生态学实验室","协同进化研究组"],"权锐昌":["研究员","综合保护中心","动物行为与环境变化研究组"],"Sandhya Mishra":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"邵士成":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"申健勇":["高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"施济普":["正高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"宋亮":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"宋清海":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"宋晓阳":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"孙桂玲":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"孙永帅":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"谭运洪":["正高级工程师","综合保护中心","植物多样性与保护研究组"],"唐明勇":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"田波":["研究员","热带植物资源可持续利用实验室","油脂合成与代谢研究组"],"田耀华":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"万金鹏":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"王波":["副研究员","热带森林生态学实验室","协同进化研究组"],"王刚":["研究员","热带森林生态学实验室","快速进化与保护青年科学家小组"],"王力":["高级工程师","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"王林":["高级工程师","综合保护中心","动物行为与环境变化研究组"],"汪正威":["研究员","综合保护中心","动物行为与环境变化研究组"],"文平":["副研究员","综合保护中心","自然教育与生态社会韧性团队"],"吴福川":["高级实验师","热带植物迁地保护研究中心","园林园艺中心"],"席会鹏":["高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"夏尚文":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"星耀武":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"徐国瑞":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"徐鹏":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"闫大伟":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"严丽君":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"杨斌":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"杨凤仙":["副研究员","热带植物资源可持续利用实验室","创新药物团队"],"杨洁":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"杨丽玲":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"杨永平":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"杨云强":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"杨志灵":["研究员","热带森林生态学实验室","生物互作与演化研究组"],"姚昕":["副研究员","综合保护中心","植物多样性与保护研究组"],"尹相博":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"尹欣":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"郁文彬":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"曾鹏":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"翟德利":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"张锋":["研究员","热带森林生态学实验室","理论生态学研究组"],"张教林":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"张玲":["研究员","综合保护中心","自然教育与生态社会韧性团队"],"张世鑫":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"张树斌":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"章永江":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"张玉梅":["研究员","热带植物资源可持续利用实验室","创新药物团队"],"张云冰":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"赵宝林":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"赵金丽":["高级工程师","综合保护中心","自然教育与生态社会韧性团队"],"赵伟":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"赵维月":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"赵延会":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"郑艳":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"郑玉龙":["研究员","热带森林生态学实验室","入侵生态学及利用技术研究组"],"周文君":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"朱习爱":["副研究员","热带森林生态学实验室","生态水文团队"],"左云娟":["副研究员","综合保护中心","植物多样性与保护研究组"]};
      const ADVISOR_BASE_BY_SLUG = {"~a.nakamura":["研究员","热带森林生态学实验室","林冠生态学研究组"],"t20230904_6870785":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20221018_6533759":["副研究员","热带森林生态学实验室","生态水文团队"],"~linbai":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~baiyang":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"~caiyuerong":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~charlescannon":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~cfchen":["副研究员","热带森林生态学实验室","生态水文团队"],"t20221020_6536131":["研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"~chenjin":["研究员","综合保护中心","自然教育与生态社会韧性团队"],"~chenligang":["研究员","热带植物资源可持续利用实验室","种子生物学研究组"],"t20221019_6535795":["副研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"~chenqi0321":["研究员","热带植物资源可持续利用实验室","植物激素生理研究组"],"~chenyajun":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~chenzhanqi":["研究员","热带森林生态学实验室","节肢动物行为与生态学研究组"],"~christosmammides":["研究员","综合保护中心","野生动物互作与保护团队"],"~dongshihao":["研究员","热带森林生态学实验室","化学生态研究组"],"~fanzexin":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~fangzhou":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"t20221019_6535792":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221019_6535791":["副研究员","热带植物资源可持续利用实验室","植物环境适应性团队"],"~0083118":["副研究员","热带植物资源可持续利用实验室","油脂合成与代谢研究组"],"~gaojie0929":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~dossa":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20231121_7037540":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"t20221019_6535789":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~hanxiao@xtbg.ac.cn":["副研究员","热带植物资源可持续利用实验室","植物环境适应性团队"],"~heliangliang":["研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"~hexinxing":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20240527_7172860":["副研究员","综合保护中心","野生动物互作与保护团队"],"~husifan":["副研究员","综合保护中心","自然教育与生态社会韧性团队"],"t20221019_6535712":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20221019_6535678":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~huangjianfeng":["副研究员","热带森林生态学实验室","协同进化研究组"],"~huangwei3002":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~jikailong":["副研究员","热带植物资源可持续利用实验室","创新药物团队"],"~jiangxiaojin@xtbg":["研究员","热带森林生态学实验室","生态水文团队"],"t20221019_6535670":["副研究员","热带植物资源可持续利用实验室","油脂合成与代谢研究组"],"~ahimsa":["研究员","综合保护中心","野生动物互作与保护团队"],"~0083112":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~kongxiangxiang":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"~kylewarwicktomlinson":["研究员","综合保护中心","开阔生态系统团队"],"t20221019_6535662":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~hanbolijx":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~jieli":["研究员","综合保护中心","植物系统与保护生物学研究组"],"t20221019_6535655":["副研究员","综合保护中心","植物系统与保护生物学研究组"],"t20221020_6536046":["研究员","热带森林生态学实验室","快速进化与保护青年科学家小组"],"~liren":["高级工程师","综合保护中心","东南亚生物多样性研究中心"],"~lisf":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~lisu":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~liweitao":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"~liyan9060":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221019_6535614":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"t20221019_6535606":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~0041189":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~liao.zhiyong":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~xtbglinhua":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~linluxiang":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221019_6535597":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~liuchangning":["研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"~liuchenggang":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221020_6536240":["高级工程师","综合保护中心","环境教育中心"],"t20221020_6536238":["高级工程师","热带植物资源可持续利用实验室","作物保护与育种基地"],"~ifern":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~lllww":["研究员","热带森林生态学实验室","生态水文团队"],"t20240704_7212163":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"t20221019_6535595":["副研究员","热带森林生态学实验室","版纳生态站"],"~luzhiqiang":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221019_6535592":["副研究员","热带植物资源可持续利用实验室","云南特色非模式植物计算功能基因组学团队"],"~luokang":["副研究员","综合保护中心","动物行为与环境变化研究组"],"t20221020_6535979":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~mazhiyao":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~katabuchi":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20221019_6535590":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~nadineruppert":["副研究员","综合保护中心","野生动物互作与保护团队"],"~gnanamoorthy":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~pbz":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~panjinjingxtbg":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"~zhiqiang.pang":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~pengyq":["研究员","热带森林生态学实验室","协同进化研究组"],"~quanruichang":["研究员","综合保护中心","动物行为与环境变化研究组"],"~sandhyamishra":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221019_6535245":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"t20221020_6536235":["高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"t20221020_6536255":["正高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"t20221020_6535946":["研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"t20221020_6535901":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~songxiaoyang":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"~0019695":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221020_6535876":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221020_6536254":["正高级工程师","综合保护中心","植物多样性与保护研究组"],"t20221019_6535240":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"~tianbo":["研究员","热带植物资源可持续利用实验室","油脂合成与代谢研究组"],"t20240419_7123367":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221019_6535223":["副研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"t20221019_6535156":["副研究员","热带森林生态学实验室","协同进化研究组"],"t20221020_6535860":["研究员","热带森林生态学实验室","快速进化与保护青年科学家小组"],"t20221020_6536230":["高级工程师","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221020_6536229":["高级工程师","综合保护中心","动物行为与环境变化研究组"],"t20221019_6535165":["研究员","综合保护中心","动物行为与环境变化研究组"],"t20221019_6535039":["副研究员","综合保护中心","自然教育与生态社会韧性团队"],"t20221020_6536370":["高级实验师","热带植物迁地保护研究中心","园林园艺中心"],"t20221020_6536226":["高级工程师","热带植物迁地保护研究中心","园林园艺中心"],"t20221019_6535038":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221020_6535853":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"t20221019_6535037":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"~urxupeng":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"~yandawei":["研究员","热带植物资源可持续利用实验室","热带稻种资源挖掘与利用团队"],"t20230706_6806504":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"t20221019_6535002":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~fengxianyang":["副研究员","热带植物资源可持续利用实验室","创新药物团队"],"t20221020_6535848":["研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"yangliling.ucas.edu.cn":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"~yangyp":["研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221019_6533919":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221020_6535842":["研究员","热带森林生态学实验室","生物互作与演化研究组"],"t20240711_7217407":["副研究员","综合保护中心","植物多样性与保护研究组"],"~yinxiangbo":["副研究员","热带森林生态学实验室","西南跨境生物多样性与生态安全团队"],"t20240710_7214807":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"~wbyu":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~zengpeng":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~zhaideli":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20240221_7037791":["研究员","热带森林生态学实验室","理论生态学研究组"],"~zjl":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221020_6535834":["研究员","综合保护中心","自然教育与生态社会韧性团队"],"~zhangshixin":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221020_6536216":["副研究员","热带森林生态学实验室","植物适应性与生态恢复团队"],"~zhangyongjiang":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"~idrgzymei":["研究员","热带植物资源可持续利用实验室","创新药物团队"],"t20240528_7174899":["副研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20221019_6533904":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"~zhaojinli":["高级工程师","综合保护中心","自然教育与生态社会韧性团队"],"~jolvii":["研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"zhaoweiyue.ucas.edu.cn":["副研究员","热带植物资源可持续利用实验室","高蛋白植物的功能基因研究与分子育种团队"],"~yhzh":["副研究员","热带植物迁地保护研究中心","植物多样性演化与迁地保护团队"],"~zhengyan":["副研究员","热带植物资源可持续利用实验室","橡胶树分子育种团队"],"t20221019_6535802":["研究员","热带森林生态学实验室","入侵生态学及利用技术研究组"],"~zwj":["研究员","热带森林生态学实验室","气候变化和生态系统稳定性团队"],"t20230823_6865334":["副研究员","热带森林生态学实验室","生态水文团队"],"t20221018_6533769":["副研究员","综合保护中心","植物多样性与保护研究组"]};
      const SUBJ_ORDER = ['植物学', '生态学', '生物与医药'];
      const normHrefKey = raw => (raw || '').trim().replace(/^https?:\/\//i, '').replace(/\/+$/, '').toLowerCase();
      const mergedMap = new Map();
      const grid = document.querySelector('.advisor-card-grid');

      cards.forEach(card => {
        const nm = (card.querySelector('.advisor-card-name')?.textContent || '').replace(/\s+/g, ' ').trim();
        if (!nm) { card.remove(); return; }
        const linkEl = card.querySelector('.advisor-profile-link');
        const href = linkEl ? (linkEl.getAttribute('href') || '').trim() : '';
        const hrefKey = normHrefKey(href);
        const dedupKey = nm.toLowerCase() + '|' + hrefKey;
        const cat = (card.dataset.category || '').trim() === '博导' ? '博导' : '硕导';
        const rawSubj = (card.querySelector('.sub-pills-wrap')?.textContent || '').trim();
        const chSubj = (card.dataset.channelSubject || '').trim();
        const subjs = [...rawSubj.split(/[、,，;\/；]+/), ...chSubj.split(/[、,，;\/；]+/)]
          .map(s => s.trim()).filter(Boolean);
        const rank = (card.querySelector('.ds-card-rank')?.textContent || '').trim();
        const dept = (card.querySelector('.ds-card-dept')?.textContent || '').trim();

        if (!mergedMap.has(dedupKey)) {
          mergedMap.set(dedupKey, { card, nm, href, cat, subjs: new Set(subjs), rank, dept });
        } else {
          const rec = mergedMap.get(dedupKey);
          if (cat === '博导') rec.cat = '博导';
          subjs.forEach(s => rec.subjs.add(s));
          if (!rec.rank && rank) rec.rank = rank;
          if (!rec.dept && dept) rec.dept = dept;
          if (!rec.href && href) rec.href = href;
          card.remove();
        }
      });

      const mergedList = [...mergedMap.values()].sort((a, b) => a.nm.localeCompare(b.nm, 'zh-Hans-CN'));
      mergedList.forEach((rec, idx) => {
        const { card, nm, href, cat, subjs } = rec;
        const slug = href.replace(/\/+$/, '').split('/').pop().replace(/\.html$/i, '').toLowerCase();
        const base = (slug && ADVISOR_BASE_BY_SLUG[slug]) || ADVISOR_BASE_BY_NAME[nm] || null;
        const finalRank = rec.rank || (base && base[0]) || '';
        const finalDept = rec.dept || (base && (base[2] ? `${base[1]} · ${base[2]}` : base[1])) || '';
        const orderedSubjs = [...subjs].sort((a, b) => {
          const ia = SUBJ_ORDER.indexOf(a), ib = SUBJ_ORDER.indexOf(b);
          return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
        });

        card.dataset.advisorId = 'trs-adv-' + (idx + 1);
        card.dataset.category = cat;
        card.classList.toggle('is-doctoral', cat === '博导');
        card.classList.toggle('is-master', cat !== '博导');
        const seal = card.querySelector('.ds-card-seal');
        if (seal) {
          seal.textContent = cat;
          seal.title = cat === '博导' ? '博士生导师' : '硕士生导师';
          seal.classList.toggle('badge-boda', cat === '博导');
          seal.classList.toggle('badge-shuoda', cat !== '博导');
        }
        const rankEl = card.querySelector('.ds-card-rank');
        if (rankEl) rankEl.textContent = finalRank;
        const deptEl = card.querySelector('.ds-card-dept');
        if (deptEl) deptEl.textContent = finalDept;
        const wrap = card.querySelector('.sub-pills-wrap');
        if (wrap) {
          wrap.innerHTML = '';
          orderedSubjs.forEach(s => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'subj-pill';
            btn.setAttribute('aria-pressed', 'false');
            btn.setAttribute('aria-label', `筛选招生专业：${s}`);
            btn.textContent = s;
            wrap.appendChild(btn);
          });
        }
        if (grid) grid.appendChild(card);
      });
      cards = mergedList.map(r => r.card);
    }

    // 兼容 TRS T4 模板：将 shorttitle 多专业值拆分为独立按钮，兼容 docabstract「单元 · 团队」双行拆分，并自动计算扉页/单元/专业统计数字
    cards.forEach(card => {
      if (card.hasAttribute('data-trs-card')) {
        card.dataset.advisorName = card.querySelector('.advisor-card-name').textContent.trim();
        card.dataset.rank = card.querySelector('.ds-card-rank').textContent.trim();
        card.dataset.dept = card.querySelector('.ds-card-dept').textContent.trim();
        card.dataset.unit = card.dataset.dept;
        card.dataset.subjects = [...card.querySelectorAll('.sub-pills-wrap .subj-pill')].map(b => b.textContent.trim()).filter(Boolean).join('、') || card.querySelector('.sub-pills-wrap').textContent.trim();
        card.querySelector('.advisor-profile-link').setAttribute('aria-label',card.dataset.advisorName + '的个人主页');
      }
      card.dataset.subjects = (card.dataset.subjects || '').split(/[、,，;/；]+/).map(value => value.trim()).filter(Boolean).join('、');
      const deptEl = card.querySelector('.ds-card-dept');
      if (deptEl && !deptEl.querySelector('.ds-card-unit')) {
        const rawDept = (deptEl.textContent || '').trim();
        const splitMatch = rawDept.split(/\s*[·・\/｜|]\s*/).filter(Boolean);
        if (splitMatch.length >= 2) {
          const uPart = splitMatch[0];
          const tPart = splitMatch.slice(1).join(' · ');
          card.dataset.unit = uPart;
          card.dataset.team = tPart;
          deptEl.innerHTML = `<span class="ds-card-unit"></span><span class="ds-card-team"></span>`;
          deptEl.querySelector('.ds-card-unit').textContent = uPart;
          deptEl.querySelector('.ds-card-team').textContent = tPart;
        }
      }
      const wrap = card.querySelector('.sub-pills-wrap');
      if (!wrap) return;
      const rawPills = [...wrap.querySelectorAll('.subj-pill')];
      if (rawPills.length === 1 && /[、,，;/；]/.test(rawPills[0].textContent)) {
        const parts = rawPills[0].textContent.split(/[、,，;/；]+/).map(s => s.trim()).filter(Boolean);
        if (parts.length > 1) {
          wrap.innerHTML = '';
          parts.forEach(s => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'subj-pill';
            btn.setAttribute('aria-pressed', 'false');
            btn.setAttribute('aria-label', `筛选招生专业：${s}`);
            btn.textContent = s;
            wrap.appendChild(btn);
          });
        }
      }
    });
    if (cards.length || document.body.dataset.siteRoot) {
      const setCountIfPlaceholder = (el, val) => {
        if (el && (el.textContent.trim() === '—' || el.textContent.trim() === '')) el.textContent = String(val);
      };
      setCountIfPlaceholder(document.querySelector('[data-ds-total]'), cards.length);
      setCountIfPlaceholder(document.querySelector('[data-ds-doctoral]'), cards.filter(c => c.dataset.category === '博导').length);
      setCountIfPlaceholder(document.querySelector('[data-ds-master]'), cards.filter(c => c.dataset.category === '硕导').length);
      document.querySelectorAll('[data-ds-unit-count]').forEach(el => {
        const u = el.getAttribute('data-ds-unit-count');
        setCountIfPlaceholder(el, cards.filter(c => (c.dataset.unit || c.dataset.dept || '').includes(u)).length);
      });
      document.querySelectorAll('[data-ds-subj-count]').forEach(el => {
        const s = el.getAttribute('data-ds-subj-count');
        const cnt = s ? cards.filter(c => (c.dataset.subjects || '').includes(s)).length : cards.length;
        setCountIfPlaceholder(el, cnt);
      });
    }

    const ADVISOR_INQUIRIES = {"name:杨洁西南跨境生物多样性与生态安全团队":[["从雨林的空气里，能找到哪些食果动物的踪迹？","202510/t20251011_7986543"],["干旱时，菌根真菌还能帮助望天树幼苗生长吗？","202607/t20260716_8250663"],["落在菜叶上的微纳塑料会钻进蔬菜体内吗，对植物生理和食品安全有多大影响？","202411/t20241104_7417825"],["同一片热带雨林里的同种树木，为什么每棵树叶片合成的化学物质各不相同？","202504/t20250418_7604394"],["如果用杀菌剂抑制土壤里的真菌，野生植物群落的多样性会发生什么变化？","202509/t20250910_7964845"],["越靠近赤道的热带森林，树叶里的防御化学物质越丰富、虫食也越频繁吗？","202406/t20240627_7197992"]],"name:宋清海气候变化和生态系统稳定性团队":[["西双版纳的雨林，雨季和干季哪个季节净吸收的碳更多？","202512/t20251205_8022704"],["一场大旱过后，西南干热河谷的稀树灌草丛还会维持原有的碳水平衡吗？","202602/t20260204_8123829"],["西双版纳旱季清晨弥漫的浓雾，能帮热带胶林提高水分利用效率吗？","202206/t20220614_6460708"]],"ucas:gnanamoorthy":[["西双版纳的雨林，雨季和干季哪个季节净吸收的碳更多？","202512/t20251205_8022704"],["一场大旱过后，西南干热河谷的稀树灌草丛还会维持原有的碳水平衡吗？","202602/t20260204_8123829"],["西双版纳旱季清晨弥漫的浓雾，能帮热带胶林提高水分利用效率吗？","202206/t20220614_6460708"]],"ucas:xtbglinhua":[["极端热浪袭来时，不同气候带的植物叶片离“中暑极限”还剩几度安全余量？","202112/t20211217_6310369"],["光照越强，树叶就越能耐高温吗？","202506/t20250620_7873050"]],"ucas:chenzhanqi":[["兰花螳螂腿上像花瓣的部分，能帮它在空中滑翔吗？","202311/t20231130_6938845"],["让大蚁蛛照几天镜子，它对同伴的攻击会减少吗？","202204/t20220419_6431617"]],"ucas:a.nakamura":[["不用满山架红外相机，靠分析蜣螂肚子里的残留 DNA 就能查清雨林里的动物和真菌吗？","https://en.xtbg.ac.cn/rh/rp/202503/t20250312_1186485.html"]],"ucas:baiyang":[["气候变暖，亚洲象去哪里寻找合适的栖息地？","202503/t20250320_7561582"],["高黎贡山最需要保护的地方，都在保护区里吗？","202508/t20250826_7915446"],["在西双版纳有限的土地里，怎样科学划出最值得优先守住的生物多样性保护区？","https://en.xtbg.ac.cn/rh/rp/202402/t20240228_1186301.html"],["守护全球受威胁的物种，每个国家都需要按同样比例划出三成陆地吗？","202610/t20261008_8289866"]],"ucas:fanzexin":[["从南亚松的年轮里，能读出老挝南部一百多年的旱涝变化吗？","202411/t20241119_7442386"],["哀牢山一场大雪过后，为什么有的树恢复得更快？","202512/t20251219_8030390"],["到了干季，哀牢山的茶园、草地和常绿林哪里最能留住水？","202512/t20251208_8023721"],["极端干旱过去之后，东南亚哪类松树的年轮生长能更快恢复过来？","202607/t20260708_8244142"],["滇西北苍山的百年冷杉年轮里，藏着气候干暖化让高山林衰退的哪些证据？","202112/t20211216_6309453"]],"ucas:dossa":[["一片落叶，留在原来的林子里就分解得更快吗？","202506/t20250616_7870162"]],"name:夏尚文气候变化和生态系统稳定性团队":[["一片落叶，留在原来的林子里就分解得更快吗？","202506/t20250616_7870162"]],"name:和雪莲野生动物互作与保护团队":[["两片森林听起来不同，发出这些声音的物种也一定不同吗？","202502/t20250226_7535454"],["森林里鸟类帮植物传粉和传播种子这两张关系网，哪一张更受亲缘关系左右？","202510/t20251014_7988210"]],"name:宋亮植物适应性与生态恢复团队":[["绞杀榕在城里更容易安家，为什么却不容易长大？","202606/t20260623_8232111"],["缅甸维多利亚山上，哪段海拔的附生兰种类最多？","202303/t20230314_6697091"],["河岸上种下几片小树林，二十年后能恢复成什么样？","202606/t20260604_8215543"],["茶园上方留多少树荫、茶树种多密，会影响春茶的品质吗？","202507/t20250731_7899794"],["从树干基部到几十米高的树冠顶层，微气候的差异怎样决定附生苔藓的分布？","202210/t20221025_6539093"],["设计怎样的生态补偿机制，才能让胶农愿意把低效橡胶林逐步恢复成热带雨林？","202303/t20230314_6697148"]],"ucas:cfchen":[["热带森林恢复时，微生物的残体怎样帮土壤留住碳？","202608/t20260828_8266423"],["单一橡胶林逐步向近自然生态恢复时，土壤微生物怎样一步步帮土地找回肥力？","202512/t20251231_8094103"]],"ucas:lllww":[["热带森林恢复时，微生物的残体怎样帮土壤留住碳？","202608/t20260828_8266423"],["单一橡胶林逐步向近自然生态恢复时，土壤微生物怎样一步步帮土地找回肥力？","202512/t20251231_8094103"]],"ucas:lisf":[["隔着大洋，哪些因素共同决定一公顷雨林里有多少种树？","202511/t20251103_8005384"],["从第四纪冰期到未来气候变暖，喜马拉雅与地中海的雪松分布区会退缩到哪里？","202207/t20220722_6489730"],["古地中海一步步退出欧亚大陆时，植物化石大数据怎样还原它对周边气候的重塑？","202505/t20250522_7790046"],["五千六百万年前那场剧烈的地球升温，曾让陆地碳库发生过怎样的动荡？","202606/t20260604_8215528"],["地层里微小的古代花粉，能测算出青藏高原冈底斯山脉当年抬升了多高吗？","202608/t20260812_8260169"],["如今只原生于美国西海岸的北美红杉，三千多万年前为什么曾长在云南建水？","202601/t20260104_8094925"]],"ucas:quanruichang":[["让大蚁蛛照几天镜子，它对同伴的攻击会减少吗？","202204/t20220419_6431617"]],"ucas:zjl":[["到了干季，哀牢山的茶园、草地和常绿林哪里最能留住水？","202512/t20251208_8023721"],["桑寄生能熬过多严重的干旱，和它寄生在哪种树上有关吗？","202607/t20260710_8246345"],["遭遇百年罕见极端干旱时，元江干热河谷的植物靠什么挺过来并在雨季快速恢复光合？","202301/t20230130_6602949"],["一朵花能开多久，和它的对称方式有关吗？","202604/t20260416_8186542"],["旱季开花，藤本和树木怎样让花朵不缺水？","202603/t20260318_8161053"],["既要大量蒸腾水分又要防止导管气栓堵塞，桑寄生怎样兼顾这两件矛盾的事？","202411/t20241114_7439828"],["桑寄生叶片里的矿质养分含量，主要取决于它寄生在哪棵树上吗？","202301/t20230128_6602650"]],"name:王刚快速进化与保护青年科学家小组":[["一种植物分化成两个物种，为它传粉的昆虫也会跟着分化吗？","202502/t20250205_7524880"],["土沉香的果实，怎样靠气味引来胡蜂传播种子？","202207/t20220701_6470322"],["为什么有的兰花长在地上，有的却长在树上？","202603/t20260323_8168301"]],"ucas:zhangyongjiang":[["桑寄生能熬过多严重的干旱，和它寄生在哪种树上有关吗？","202607/t20260710_8246345"],["遭遇百年罕见极端干旱时，元江干热河谷的植物靠什么挺过来并在雨季快速恢复光合？","202301/t20230130_6602949"],["历经上亿年演化的“活化石”苏铁，它的叶片也遵循现代植物的叶片经济设计法则吗？","https://xtbg.cas.cn/sourcedb/zw/lw/201502/P020150213536434121567.pdf"],["冬天不急着落叶的亚热带树木，延长叶片衰老期能多攒多少碳、多收回多少养分？","https://xtbg.cas.cn/sourcedb/zw/lw/201305/P020130521347711220900.pdf"],["既要大量蒸腾水分又要防止导管气栓堵塞，桑寄生怎样兼顾这两件矛盾的事？","202411/t20241114_7439828"]],"name:张云冰气候变化和生态系统稳定性团队":[["桑寄生能熬过多严重的干旱，和它寄生在哪种树上有关吗？","202607/t20260710_8246345"],["一朵花能开多久，和它的对称方式有关吗？","202604/t20260416_8186542"],["旱季开花，藤本和树木怎样让花朵不缺水？","202603/t20260318_8161053"],["既要大量蒸腾水分又要防止导管气栓堵塞，桑寄生怎样兼顾这两件矛盾的事？","202411/t20241114_7439828"],["桑寄生叶片里的矿质养分含量，主要取决于它寄生在哪棵树上吗？","202301/t20230128_6602650"]],"ucas:chenjin":[["重引入尼泊尔的独角犀牛留下的“公共粪堆”，怎样帮森林播撒种子并重启生态功能？","https://en.xtbg.ac.cn/rh/rp/202405/t20240516_1186338.html"],["土沉香的果实，怎样靠气味引来胡蜂传播种子？","202207/t20220701_6470322"],["校园里的一座花园，怎样让孩子对自然产生兴趣？","202402/t20240218_6963008"],["从孩子画的画里，能看出他们怎样理解自然吗？","202312/t20231226_6947593"],["从小熟悉并依恋家乡的山水草木，会让青少年在长大后更主动地参与自然保护吗？","202601/t20260120_8111269"]],"name:卢华正版纳生态站":[["长在橡胶树上的裸叶石韦，断开相连的根茎后还能长好吗？","202407/t20240702_7206399"]],"ucas:pengyq":[["给榕树传粉和不传粉的榕小蜂，携带的微生物有什么不同？","202211/t20221121_6551662"],["两种共享传粉小蜂的近缘榕树，为什么在分布区的气候边缘地带更容易发生杂交？","202309/t20230908_6876736"]],"name:文平自然教育与生态社会韧性团队":[["土沉香的果实，怎样靠气味引来胡蜂传播种子？","202207/t20220701_6470322"]],"name:黄健植物多样性演化与迁地保护团队":[["云南三千万年前的叶片化石，能告诉我们枇杷从哪里来吗？","202611/t20261127_8317264"],["在泰国北部发现青冈化石，能推断那里曾长着怎样的森林吗？","202608/t20260831_8274731"],["东亚山地里外形极易混淆的几种硬叶栎树，怎样结合基因组与叶形划清物种边界？","202607/t20260706_8242392"]],"name:邵士成植物多样性演化与迁地保护团队":[["鼓槌石斛小小的种子里，哪部分将来会长成芽？","202304/t20230428_6747562"]],"name:罗艳植物多样性演化与迁地保护团队":[["鼓槌石斛小小的种子里，哪部分将来会长成芽？","202304/t20230428_6747562"]],"ucas:zhiqiang.pang":[["蔓性野牡丹气生根上的黏液里，谁在帮它固定氮？","202304/t20230422_6742994"],["植物根系向土壤分泌的化合物，怎样筛选并留住对自身有益的功能微生物？","202411/t20241105_7422657"]],"ucas:urxupeng":[["蔓性野牡丹气生根上的黏液里，谁在帮它固定氮？","202304/t20230422_6742994"],["借助元江野生稻，能让水稻收获后的茎节再长出新苗吗？","202207/t20220715_6481459"],["土里盐多和碱性强，对籽粒苋幼苗的影响一样吗？","202609/t20260929_8287762"],["植物根系向土壤分泌的化合物，怎样筛选并留住对自身有益的功能微生物？","202411/t20241105_7422657"],["健康的多花黄精根系，能招募哪类有益链霉菌来抵御棘手的根茎腐病？","202203/t20220310_6387555"]],"ucas:huangjianfeng":[["两种近缘的榕树，会共用同一种榕小蜂传粉吗？","202310/t20231020_6904344"],["两种共享传粉小蜂的近缘榕树，为什么在分布区的气候边缘地带更容易发生杂交？","202309/t20230908_6876736"]],"name:王波协同进化研究组":[["两种近缘的榕树，会共用同一种榕小蜂传粉吗？","202310/t20231020_6904344"]],"name:金艳强油脂合成与代谢研究组":[["干热河谷里的清香木，怎样靠叶面的一层蜡减少失水？","202602/t20260228_8146576"],["干热河谷里，围栏封育和人工造林哪种更利于草本植物恢复？","202512/t20251211_8025740"]],"ucas:tianbo":[["干热河谷里的清香木，怎样靠叶面的一层蜡减少失水？","202602/t20260228_8146576"],["野生血桐属植物的种仁里，为什么能大量合成并积累有益大脑的神经酸？","202604/t20260407_8182543"]],"ucas:wbyu":[["两株马先蒿长得几乎一样，怎样判断它们是不是同一种？","202603/t20260312_8158673"],["为什么许多兰属植物的叶绿体里，有些基因逐渐失去了功能？","202601/t20260105_8095758"],["菟丝子靠寄主生活后，哪些叶绿体基因逐渐丢失了？","202404/t20240426_7133204"]],"name:孟宏虎植物多样性演化与迁地保护团队":[["成片种植的人工经济林，为什么正在悄悄制造植物标本采集记录里的“盲区”？","202301/t20230112_6598691"],["保护三棱栎，哪些野生种群最值得优先保留？","202208/t20220822_6502295"],["东亚夏季风的一次次增强，在黄杞属树木的基因组里留下了怎样的适应印记？","202509/t20250926_7981165"]],"ucas:lisu":[["长在树上的植物，能在老叶凋落前收回多少养分？","202503/t20250321_7563120"],["根扎不到地里的附生植物，从哪里获得氮？","202310/t20231013_6901985"],["悬在雨林树冠上的三万多种附生维管植物，究竟有多缺氮？","202510/t20251015_7990450"]],"name:韩廷申植物多样性演化与迁地保护团队":[["同一种蔊菜，为什么热带种群的基因组通常更大？","202510/t20251028_7998644"],["长在横断山高海拔草甸的特有植物，怎样调整株型和叶片来扛住高寒？","https://en.xtbg.ac.cn/rh/rp/202406/t20240617_1186353.html"],["馆藏植物标本遇上机器学习，能帮分类学家认清频繁杂交的多倍体蔊菜吗？","202604/t20260409_8183486"]],"name:星耀武植物多样性演化与迁地保护团队":[["同一种蔊菜，为什么热带种群的基因组通常更大？","202510/t20251028_7998644"],["北半球不同高山上的寒带植物群落，是在同一时期兴起的吗？","202512/t20251220_8030592"],["远隔重洋的安第斯山脉与横断山系，高山植物快速分化的规律相同吗？","202607/t20260728_8256133"],["长在横断山高海拔草甸的特有植物，怎样调整株型和叶片来扛住高寒？","https://en.xtbg.ac.cn/rh/rp/202406/t20240617_1186353.html"],["有花植物崛起之后，经历了哪五个阶段才一步步主导今天的陆地生态系统？","202505/t20250531_7794822"],["馆藏植物标本遇上机器学习，能帮分类学家认清频繁杂交的多倍体蔊菜吗？","202604/t20260409_8183486"],["与撒哈拉沙漠同纬度的东亚，是在什么时候突破干旱带孕育出常绿阔叶林的？","202502/t20250214_7527667"]],"ucas:jieli":[["怎样从今天的楠木身上，读出整套基因组曾经翻倍的历史？","202512/t20251222_8031339"],["东亚夏季风的一次次增强，在黄杞属树木的基因组里留下了怎样的适应印记？","202509/t20250926_7981165"],["面对切好的木料，怎样靠 1550 种贸易木材的 DNA 条形码库识别非法采伐树种？","https://en.xtbg.ac.cn/rh/rp/202111/t20211116_1185919.html"]],"name:李朗植物系统与保护生物学研究组":[["怎样从今天的楠木身上，读出整套基因组曾经翻倍的历史？","202512/t20251222_8031339"],["在滇西南密林里发现果实格外硕大的樟科新树种「大果土楠」，分类学家凭什么认出它？","202305/t20230517_6755677"]],"ucas:chenyajun":[["观察幼苗的叶片，能提前选出长得快的轻木株系吗？","202608/t20260831_8274730"],["泡在高盐海水里又遭遇干旱，海岸边的红树植物靠怎样的导管结构安全输水？","202604/t20260427_8191759"],["旱季来临时，高大的竹子怎样靠叶片上的泡状细胞快速卷叶来锁住水分？","202509/t20250904_7959968"]],"name:张树斌植物适应性与生态恢复团队":[["观察幼苗的叶片，能提前选出长得快的轻木株系吗？","202608/t20260831_8274730"]],"ucas:panjinjingxtbg":[["除了橡胶树，续随子乳白色的汁液里也有天然橡胶吗？","202604/t20260402_8180869"],["橡胶树长出木材时，哪些基因在调控细胞壁的加厚？","202607/t20260727_8255697"]],"ucas:0019695":[["除了橡胶树，续随子乳白色的汁液里也有天然橡胶吗？","202604/t20260402_8180869"],["橡胶树长出木材时，哪些基因在调控细胞壁的加厚？","202607/t20260727_8255697"]],"ucas:jikailong":[["姜三七里，哪些成分能在细胞实验中抑制脂肪生成？","202512/t20251225_8032739"],["药食两用的传统傣药海南山姜里，藏着哪些具有抗炎活性的天然化合物？","202203/t20220325_6406952"]],"ucas:0041189":[["姜三七里，哪些成分能在细胞实验中抑制脂肪生成？","202512/t20251225_8032739"],["怎样提高稻米的含铁量，又不让水稻减产？","202207/t20220713_6476910"],["土壤里的铁元素忽多忽少，植物靠哪把分子开关精准控制根系的吸铁速度？","202606/t20260615_8228815"],["植物在缺铁与铁过量之间切换时，体内的多组蛋白怎样协同稳住全局铁平衡？","202601/t20260119_8110540"],["水稻根系在缺铁环境中吸收铁元素时，体内哪把分子刹车能防止铁中毒？","202207/t20220713_6476897"]],"name:路承凯热带稻种资源挖掘与利用团队":[["怎样提高稻米的含铁量，又不让水稻减产？","202207/t20220713_6476910"]],"ucas:kongxiangxiang":[["依兰花和依兰精油的香气，主要来自哪些物质？","202407/t20240724_7235243"],["世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","202601/t20260115_8108531"],["不同地方种植的蔓菁开花早晚不一，是哪个基因的自然变异在拨动开花时钟？","202609/t20260917_8284355"]],"ucas:yangyp":[["依兰花和依兰精油的香气，主要来自哪些物质？","202407/t20240724_7235243"],["牛油果为什么富含油脂，基因组里有哪些线索？","202405/t20240509_7156312"],["同属楝科，米仔兰和它的近亲为什么闻起来不一样？","202604/t20260409_8183397"],["世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","202601/t20260115_8108531"],["不同地方种植的蔓菁开花早晚不一，是哪个基因的自然变异在拨动开花时钟？","202609/t20260917_8284355"]],"name:杨云强橡胶树分子育种团队":[["依兰花和依兰精油的香气，主要来自哪些物质？","202407/t20240724_7235243"],["牛油果为什么富含油脂，基因组里有哪些线索？","202405/t20240509_7156312"],["同属楝科，米仔兰和它的近亲为什么闻起来不一样？","202604/t20260409_8183397"],["世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","202601/t20260115_8108531"]],"ucas:liuchangning":[["用机器学习给非编码 RNA 设计 CRISPR 基因编辑“剪刀”，怎么让它切得更准？","https://en.xtbg.ac.cn/rh/rp/202403/t20240306_1186303.html"],["豆科植物的叶片昼开夜合，驱动叶枕像关节一样运动的基因网络是什么？","202204/t20220428_6440265"],["植物基因组里大量不编码蛋白的长非编码 RNA，怎样靠新数据平台破解它们的表观调控密码？","https://en.xtbg.ac.cn/rh/rp/202512/t20251201_1186620.html"]],"name:万金鹏热带稻种资源挖掘与利用团队":[["土里盐多和碱性强，对籽粒苋幼苗的影响一样吗？","202609/t20260929_8287762"],["微量的铁锌氧化物纳米颗粒，怎样帮植物减轻土壤重金属镉带来的毒害？","202206/t20220628_6467498"]],"name:朱习爱生态水文团队":[["轻木越长越高，吸水的位置也会越来越深吗？","202606/t20260604_8215514"]],"ucas:liuchenggang":[["李树下种哪种药用植物，会影响果树吸收养分吗？","202609/t20260902_8276694"],["橡胶林里保留林下植被，土壤能多留住碳和氮吗？","202310/t20231016_6902701"],["在喀斯特山地的果树与药材间作园里，哪类稀有土壤细菌在帮作物活化磷养分？","202508/t20250821_7908619"]],"name:刘光裕环境教育中心":[["带游客逛热带雨林，解说系统怎样从“看奇观”升级成“读懂生态关系”？","https://xtbg.cas.cn/2022/kpjy01/kpbd_1/202608/t20260831_8274126.html"]],"name:徐国瑞西南跨境生物多样性与生态安全团队":[["落在菜叶上的微纳塑料会钻进蔬菜体内吗，对植物生理和食品安全有多大影响？","202411/t20241104_7417825"],["同一片热带雨林里的同种树木，为什么每棵树叶片合成的化学物质各不相同？","202504/t20250418_7604394"]],"name:杨斌植物适应性与生态恢复团队":[["橡胶林里套种茶树或可可，落叶能给土壤送回多少养分？","202403/t20240327_7054379"]],"name:陈江华高蛋白植物的功能基因研究与分子育种团队":[["想让豆科牧草和作物的叶片与种子长得更大，分子设计育种该动哪个基因开关？","https://en.xtbg.ac.cn/rh/rp/202310/t20231024_1186242.html"],["调控大豆叶片发育的基因，也能影响花的形成吗？","202502/t20250205_7524876"],["大豆的一片复叶，怎样在生长素信号引导下精准长出三枚小叶？","202604/t20260417_8187123"],["番茄植株里的哪组蛋白搭档，在幕后同时调控着叶片和果实能长多大？","202505/t20250507_7642940"],["同样是豆科植物的复叶，为什么有的长出三片小叶、有的能长出五片？","202402/t20240207_6962809"],["豆科植物的叶片昼开夜合，驱动叶枕像关节一样运动的基因网络是什么？","202204/t20220428_6440265"]],"ucas:heliangliang":[["调控大豆叶片发育的基因，也能影响花的形成吗？","202502/t20250205_7524876"],["大豆的一片复叶，怎样在生长素信号引导下精准长出三枚小叶？","202604/t20260417_8187123"],["同样是豆科植物的复叶，为什么有的长出三片小叶、有的能长出五片？","202402/t20240207_6962809"],["豌豆叶片前端用来攀爬的卷须，是由哪些关键基因调控长出来的？","202404/t20240428_7138683"]],"ucas:dongshihao":[["蜜蜂指示蜜源方位的摇摆舞，是天生就会还是向同伴学来的？","202303/t20230310_6692609"],["蜜蜂跳摇摆舞传递蜜源位置时，周围观众的多少会影响动作的精确度吗？","202603/t20260324_8168903"],["面对本土胡蜂的围攻，引入的西方蜜蜂为什么比本土东方蜜蜂更容易崩溃？","202305/t20230509_6750989"]],"name:汪正威动物行为与环境变化研究组":[["猎蝽怎样利用蜂巢口的树脂当工具，把无刺蜂引过来捕食？","202505/t20250514_7652767"]],"ucas:kylewarwicktomlinson":[["面对大型食草动物的啃食，植物是先演化出密枝还是先长出尖刺？","202404/t20240408_7083341"]],"ucas:fangzhou":[["守护全球受威胁的物种，每个国家都需要按同样比例划出三成陆地吗？","202610/t20261008_8289866"]],"ucas:yinxiangbo":[["储存了全球近三成土壤碳的苔藓植物，为什么常被自然保护规划忽略？","202603/t20260311_8158330"]],"ucas:songxiaoyang":[["如果用杀菌剂抑制土壤里的真菌，野生植物群落的多样性会发生什么变化？","202509/t20250910_7964845"]],"ucas:ahimsa":[["为什么许多野生亚洲象更喜欢在自然保护区的边缘和外围活动？","202210/t20221028_6541364"],["在密林上空飞行的红外无人机，怎样在不惊扰野生象群的前提下记录它们的行为？","202607/t20260708_8244164"]],"ucas:luokang":[["在密林上空飞行的红外无人机，怎样在不惊扰野生象群的前提下记录它们的行为？","202607/t20260708_8244164"]],"ucas:linluxiang":[["森林里鸟类帮植物传粉和传播种子这两张关系网，哪一张更受亲缘关系左右？","202510/t20251014_7988210"]],"ucas:0083112":[["五千六百万年前那场剧烈的地球升温，曾让陆地碳库发生过怎样的动荡？","202606/t20260604_8215528"]],"name:胡跃华植物适应性与生态恢复团队":[["相隔越远的两片森林，地下土壤真菌群落的差异和地上树种的差异遵循同一规律吗？","202408/t20240815_7273422"]],"ucas:sandhyamishra":[["原本偏爱碱性环境的磷酸酶基因，为什么在强酸性的森林土壤里也广泛存在？","202610/t20261019_8293391"]],"name:韩笑植物环境适应性团队":[["植物体内的生物钟，怎样感知昼夜节律来决定一粒种子何时萌发？","202508/t20250803_7900645"],["植物应对环境压力的茉莉酸信号，为什么也会参与决定种子的大小？","202508/t20250803_7900647"]],"ucas:caiyuerong":[["土壤里的铁元素忽多忽少，植物靠哪把分子开关精准控制根系的吸铁速度？","202606/t20260615_8228815"]],"ucas:yangliling":[["番茄植株里的哪组蛋白搭档，在幕后同时调控着叶片和果实能长多大？","202505/t20250507_7642940"]],"name:孙永帅橡胶树分子育种团队":[["远在青藏高原、日本列岛和北美的云杉，为什么在演化树上反而成了近亲？","202611/t20261110_8307589"]],"ucas:hanbolijx":[["欧洲黑山喀斯特山地里一株身份成谜的野草，怎样被确认为唇形科的新属植物？","202503/t20250303_7545309"],["紫苏和香薷所在的唇形科香薷族，八个近缘属之间的界限是怎样重新厘清的？","202511/t20251105_8006488"],["为什么传统分类里马鞭草科近三分之二的属，后来都被重新划归到了唇形科？","202603/t20260318_8161026"]],"ucas:amyaritsara":[["旱季来临时，高大的竹子怎样靠叶片上的泡状细胞快速卷叶来锁住水分？","202509/t20250904_7959968"]],"name:张玲自然教育与生态社会韧性团队":[["啄花鸟和绣眼鸟在不同树冠间觅食，会怎样塑造桑寄生植物的空间遗传格局？","202210/t20221009_6520699"]],"name:刘贵周作物保护与育种基地":[["健康的多花黄精根系，能招募哪类有益链霉菌来抵御棘手的根茎腐病？","202203/t20220310_6387555"]],"ucas:huangwei3002":[["番茄缺钾时叶片光合效率下降，主要是受解剖结构还是基因调控的限制？","202603/t20260320_8167121"],["借用苔藓体内的光保护蛋白基因，能帮作物在忽明忽暗的光照和低温下增产吗？","202603/t20260323_8168642"]],"name:付乾堂植物环境适应性团队":[["种植前用生石灰处理土穴，为什么能让油料作物星油藤的根腐病减半并大幅增产？","202601/t20260130_8121084"]],"name:刘长安植物适应性与生态恢复团队":[["种植前用生石灰处理土穴，为什么能让油料作物星油藤的根腐病减半并大幅增产？","202601/t20260130_8121084"]],"name:唐明勇橡胶树分子育种团队":[["同样长在地下，为什么油莎豆的块茎能攒下近三成油脂，近亲香附子却主要攒淀粉？","202408/t20240829_7327039"],["把种间杂交与基因技术结合起来，能同时提高木本油料植物麻风树的产量和抗病力吗？","202504/t20250410_7592470"]],"name:吴福川园林园艺中心":[["靠杂交与多倍体育种，怎样把野生的玉叶金花和羊蹄甲培育成花大色艳的新优园艺品种？","https://xtbg.cas.cn/2022/xinwen/zhxw/202604/t20260402_8181005.html"]],"ucas:zhengyan":[["世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","202601/t20260115_8108531"],["不同地方种植的蔓菁开花早晚不一，是哪个基因的自然变异在拨动开花时钟？","202609/t20260917_8284355"]],"ucas:chenqi0321":[["在动物体内调节睡眠节律的褪黑素，在植物体内怎样帮植株抵御干旱与盐碱胁迫？","202503/t20250323_7563481"]],"ucas:liren":[["横跨中缅老三国的 414 种热带香料植物，在当地人的餐桌、药箱和茶杯里各有怎样的妙用？","https://www.biodiversity-science.net/CN/10.17520/biods.2025041"]],"name:申健勇园林园艺中心":[["红河干热河谷里新发现的攀援藤本，凭什么特征被确立为夹竹桃科新属「再富藤属」？","202609/t20260916_8283722"]],"name:蒋小金生态水文团队":[["雨季落进胶园土壤里的充沛雨水，怎样留存下来变成旱季树木可用的有效水？","202607/t20260701_8236623"]],"ucas:ifern":[["广西喀斯特地区新发现的两种耳蕨，与近缘种有哪些不同的形态特征？","202506/t20250613_7868615"],["靠 DNA 条形码，能准确分清豆科锦鸡儿属里的近缘物种吗？","202410/t20241011_7397463"]],"ucas:zwj":[["极端干旱来袭时，哀牢山常绿阔叶林的落叶节律会发生什么变化？","202409/t20240927_7387033"],["落叶带进土壤里的氮，会改变热带雨林吸收甲烷的能力吗？","202208/t20220818_6501339"]],"name:ashutoshkumarsingh生态水文团队":[["热带雨林改种不同模式橡胶林后，土壤里的有机碳和碳氮比会怎样变化？","202410/t20241024_7407425"],["丛枝菌根真菌分泌的球囊霉素，在气候变化下怎样帮土壤固碳？","202410/t20241024_7407412"]],"ucas:katabuchi":[["同一树种的幼苗挤在一起更难活下来，这种制约在雨林不同树种间有多大差别？","202407/t20240729_7237660"]],"name:付培立气候变化和生态系统稳定性团队":[["冬春季干旱来袭时，常绿与落叶树种的树干生长和木质部形成有何不同？","202409/t20240912_7359039"],["气候变化下，西双版纳热带原始林和次生林谁的固碳生长更稳？","202408/t20240820_7301496"]],"ucas:hexinxing":[["沿着从热带到亚热带的森林样带，植物多样性怎样调节土壤氮磷对碳循环的限制？","202602/t20260209_8142087"]],"ucas:zhaideli":[["2023 年极端干旱后，水分状况与地形怎样共同决定了云南松和思茅松哪里会成片枯死？","202605/t20260518_8202938"]],"ucas:zhaoweiyue":[["一片由多枚小叶组成的复叶，背后有多套分子调控网络在协同发力？","202601/t20260104_8094832"]]};
    const REPORT_META = {"t20251011_7986543":{"q":"从雨林的空气里，能找到哪些食果动物的踪迹？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202510/t20251011_7986543.html","k":"cn","keys":["name:杨洁西南跨境生物多样性与生态安全团队"],"names":["杨洁"]},"t20260716_8250663":{"q":"干旱时，菌根真菌还能帮助望天树幼苗生长吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260716_8250663.html","k":"cn","keys":["name:杨洁西南跨境生物多样性与生态安全团队"],"names":["杨洁"]},"t20251205_8022704":{"q":"西双版纳的雨林，雨季和干季哪个季节净吸收的碳更多？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251205_8022704.html","k":"cn","keys":["name:宋清海气候变化和生态系统稳定性团队","ucas:gnanamoorthy"],"names":["宋清海","Palingamoorthy Gnanamoorthy"]},"t20211217_6310369":{"q":"极端热浪袭来时，不同气候带的植物叶片离“中暑极限”还剩几度安全余量？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202112/t20211217_6310369.html","k":"cn","keys":["ucas:xtbglinhua"],"names":["林华"]},"t20231130_6938845":{"q":"兰花螳螂腿上像花瓣的部分，能帮它在空中滑翔吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202311/t20231130_6938845.html","k":"cn","keys":["ucas:chenzhanqi"],"names":["陈占起"]},"t20250312_1186485":{"q":"不用满山架红外相机，靠分析蜣螂肚子里的残留 DNA 就能查清雨林里的动物和真菌吗？","s":"生态学","u":"https://en.xtbg.ac.cn/rh/rp/202503/t20250312_1186485.html","k":"en","keys":["ucas:a.nakamura"],"names":["Akihiro Nakamura"]},"t20250320_7561582":{"q":"气候变暖，亚洲象去哪里寻找合适的栖息地？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202503/t20250320_7561582.html","k":"cn","keys":["ucas:baiyang"],"names":["白杨"]},"t20241119_7442386":{"q":"从南亚松的年轮里，能读出老挝南部一百多年的旱涝变化吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202411/t20241119_7442386.html","k":"cn","keys":["ucas:fanzexin"],"names":["范泽鑫"]},"t20250616_7870162":{"q":"一片落叶，留在原来的林子里就分解得更快吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202506/t20250616_7870162.html","k":"cn","keys":["ucas:dossa","name:夏尚文气候变化和生态系统稳定性团队"],"names":["Gbadamassi G.O. Dossa","夏尚文"]},"t20250226_7535454":{"q":"两片森林听起来不同，发出这些声音的物种也一定不同吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202502/t20250226_7535454.html","k":"cn","keys":["name:和雪莲野生动物互作与保护团队"],"names":["和雪莲"]},"t20260623_8232111":{"q":"绞杀榕在城里更容易安家，为什么却不容易长大？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202606/t20260623_8232111.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20260828_8266423":{"q":"热带森林恢复时，微生物的残体怎样帮土壤留住碳？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202608/t20260828_8266423.html","k":"cn","keys":["ucas:cfchen","ucas:lllww"],"names":["陈春峰","刘文杰"]},"t20250826_7915446":{"q":"高黎贡山最需要保护的地方，都在保护区里吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202508/t20250826_7915446.html","k":"cn","keys":["ucas:baiyang"],"names":["白杨"]},"t20251219_8030390":{"q":"哀牢山一场大雪过后，为什么有的树恢复得更快？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251219_8030390.html","k":"cn","keys":["ucas:fanzexin"],"names":["范泽鑫"]},"t20251103_8005384":{"q":"隔着大洋，哪些因素共同决定一公顷雨林里有多少种树？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202511/t20251103_8005384.html","k":"cn","keys":["ucas:lisf"],"names":["李树峰"]},"t20220419_6431617":{"q":"让大蚁蛛照几天镜子，它对同伴的攻击会减少吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202204/t20220419_6431617.html","k":"cn","keys":["ucas:chenzhanqi","ucas:quanruichang"],"names":["陈占起","权锐昌"]},"t20251208_8023721":{"q":"到了干季，哀牢山的茶园、草地和常绿林哪里最能留住水？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251208_8023721.html","k":"cn","keys":["ucas:fanzexin","ucas:zjl"],"names":["范泽鑫","张教林"]},"t20250205_7524880":{"q":"一种植物分化成两个物种，为它传粉的昆虫也会跟着分化吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202502/t20250205_7524880.html","k":"cn","keys":["name:王刚快速进化与保护青年科学家小组"],"names":["王刚"]},"t20240228_1186301":{"q":"在西双版纳有限的土地里，怎样科学划出最值得优先守住的生物多样性保护区？","s":"生物与医药","u":"https://en.xtbg.ac.cn/rh/rp/202402/t20240228_1186301.html","k":"en","keys":["ucas:baiyang"],"names":["白杨"]},"t20260710_8246345":{"q":"桑寄生能熬过多严重的干旱，和它寄生在哪种树上有关吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260710_8246345.html","k":"cn","keys":["ucas:zhangyongjiang","ucas:zjl","name:张云冰气候变化和生态系统稳定性团队"],"names":["章永江","张教林","张云冰"]},"t20240516_1186338":{"q":"重引入尼泊尔的独角犀牛留下的“公共粪堆”，怎样帮森林播撒种子并重启生态功能？","s":"生态学","u":"https://en.xtbg.ac.cn/rh/rp/202405/t20240516_1186338.html","k":"en","keys":["ucas:chenjin"],"names":["陈进"]},"t20240702_7206399":{"q":"长在橡胶树上的裸叶石韦，断开相连的根茎后还能长好吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202407/t20240702_7206399.html","k":"cn","keys":["name:卢华正版纳生态站"],"names":["卢华正"]},"t20230130_6602949":{"q":"遭遇百年罕见极端干旱时，元江干热河谷的植物靠什么挺过来并在雨季快速恢复光合？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202301/t20230130_6602949.html","k":"cn","keys":["ucas:zhangyongjiang","ucas:zjl"],"names":["章永江","张教林"]},"t20220722_6489730":{"q":"从第四纪冰期到未来气候变暖，喜马拉雅与地中海的雪松分布区会退缩到哪里？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202207/t20220722_6489730.html","k":"cn","keys":["ucas:lisf"],"names":["李树峰"]},"t20221121_6551662":{"q":"给榕树传粉和不传粉的榕小蜂，携带的微生物有什么不同？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202211/t20221121_6551662.html","k":"cn","keys":["ucas:pengyq"],"names":["彭艳琼"]},"t20220701_6470322":{"q":"土沉香的果实，怎样靠气味引来胡蜂传播种子？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202207/t20220701_6470322.html","k":"cn","keys":["ucas:chenjin","name:王刚快速进化与保护青年科学家小组","name:文平自然教育与生态社会韧性团队"],"names":["陈进","王刚","文平"]},"t20261127_8317264":{"q":"云南三千万年前的叶片化石，能告诉我们枇杷从哪里来吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202611/t20261127_8317264.html","k":"cn","keys":["name:黄健植物多样性演化与迁地保护团队"],"names":["黄健"]},"t20260323_8168301":{"q":"为什么有的兰花长在地上，有的却长在树上？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260323_8168301.html","k":"cn","keys":["name:王刚快速进化与保护青年科学家小组"],"names":["王刚"]},"t20230428_6747562":{"q":"鼓槌石斛小小的种子里，哪部分将来会长成芽？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202304/t20230428_6747562.html","k":"cn","keys":["name:邵士成植物多样性演化与迁地保护团队","name:罗艳植物多样性演化与迁地保护团队"],"names":["邵士成","罗艳"]},"P020150213536434121567":{"q":"历经上亿年演化的“活化石”苏铁，它的叶片也遵循现代植物的叶片经济设计法则吗？","s":"植物学","u":"https://xtbg.cas.cn/sourcedb/zw/lw/201502/P020150213536434121567.pdf","k":"pdf","keys":["ucas:zhangyongjiang"],"names":["章永江"]},"t20260416_8186542":{"q":"一朵花能开多久，和它的对称方式有关吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260416_8186542.html","k":"cn","keys":["ucas:zjl","name:张云冰气候变化和生态系统稳定性团队"],"names":["张教林","张云冰"]},"t20230422_6742994":{"q":"蔓性野牡丹气生根上的黏液里，谁在帮它固定氮？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202304/t20230422_6742994.html","k":"cn","keys":["ucas:zhiqiang.pang","ucas:urxupeng"],"names":["庞志强","徐鹏"]},"t20231020_6904344":{"q":"两种近缘的榕树，会共用同一种榕小蜂传粉吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202310/t20231020_6904344.html","k":"cn","keys":["ucas:huangjianfeng","name:王波协同进化研究组"],"names":["黄建峰","王波"]},"t20260228_8146576":{"q":"干热河谷里的清香木，怎样靠叶面的一层蜡减少失水？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202602/t20260228_8146576.html","k":"cn","keys":["name:金艳强油脂合成与代谢研究组","ucas:tianbo"],"names":["金艳强","田波"]},"t20260312_8158673":{"q":"两株马先蒿长得几乎一样，怎样判断它们是不是同一种？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260312_8158673.html","k":"cn","keys":["ucas:wbyu"],"names":["郁文彬"]},"t20230314_6697091":{"q":"缅甸维多利亚山上，哪段海拔的附生兰种类最多？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202303/t20230314_6697091.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20260318_8161053":{"q":"旱季开花，藤本和树木怎样让花朵不缺水？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260318_8161053.html","k":"cn","keys":["ucas:zjl","name:张云冰气候变化和生态系统稳定性团队"],"names":["张教林","张云冰"]},"t20260831_8274731":{"q":"在泰国北部发现青冈化石，能推断那里曾长着怎样的森林吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202608/t20260831_8274731.html","k":"cn","keys":["name:黄健植物多样性演化与迁地保护团队"],"names":["黄健"]},"t20230112_6598691":{"q":"成片种植的人工经济林，为什么正在悄悄制造植物标本采集记录里的“盲区”？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202301/t20230112_6598691.html","k":"cn","keys":["name:孟宏虎植物多样性演化与迁地保护团队"],"names":["孟宏虎"]},"t20250620_7873050":{"q":"光照越强，树叶就越能耐高温吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202506/t20250620_7873050.html","k":"cn","keys":["ucas:xtbglinhua"],"names":["林华"]},"t20220822_6502295":{"q":"保护三棱栎，哪些野生种群最值得优先保留？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202208/t20220822_6502295.html","k":"cn","keys":["name:孟宏虎植物多样性演化与迁地保护团队"],"names":["孟宏虎"]},"t20260105_8095758":{"q":"为什么许多兰属植物的叶绿体里，有些基因逐渐失去了功能？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260105_8095758.html","k":"cn","keys":["ucas:wbyu"],"names":["郁文彬"]},"t20250321_7563120":{"q":"长在树上的植物，能在老叶凋落前收回多少养分？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202503/t20250321_7563120.html","k":"cn","keys":["ucas:lisu"],"names":["李苏"]},"t20251028_7998644":{"q":"同一种蔊菜，为什么热带种群的基因组通常更大？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202510/t20251028_7998644.html","k":"cn","keys":["name:韩廷申植物多样性演化与迁地保护团队","name:星耀武植物多样性演化与迁地保护团队"],"names":["韩廷申","星耀武"]},"t20240426_7133204":{"q":"菟丝子靠寄主生活后，哪些叶绿体基因逐渐丢失了？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202404/t20240426_7133204.html","k":"cn","keys":["ucas:wbyu"],"names":["郁文彬"]},"t20250522_7790046":{"q":"古地中海一步步退出欧亚大陆时，植物化石大数据怎样还原它对周边气候的重塑？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202505/t20250522_7790046.html","k":"cn","keys":["ucas:lisf"],"names":["李树峰"]},"t20231013_6901985":{"q":"根扎不到地里的附生植物，从哪里获得氮？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202310/t20231013_6901985.html","k":"cn","keys":["ucas:lisu"],"names":["李苏"]},"P020130521347711220900":{"q":"冬天不急着落叶的亚热带树木，延长叶片衰老期能多攒多少碳、多收回多少养分？","s":"生态学","u":"https://xtbg.cas.cn/sourcedb/zw/lw/201305/P020130521347711220900.pdf","k":"pdf","keys":["ucas:zhangyongjiang"],"names":["章永江"]},"t20251222_8031339":{"q":"怎样从今天的楠木身上，读出整套基因组曾经翻倍的历史？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251222_8031339.html","k":"cn","keys":["ucas:jieli","name:李朗植物系统与保护生物学研究组"],"names":["李捷","李朗"]},"t20230517_6755677":{"q":"在滇西南密林里发现果实格外硕大的樟科新树种「大果土楠」，分类学家凭什么认出它？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202305/t20230517_6755677.html","k":"cn","keys":["name:李朗植物系统与保护生物学研究组"],"names":["李朗"]},"t20220715_6481459":{"q":"借助元江野生稻，能让水稻收获后的茎节再长出新苗吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202207/t20220715_6481459.html","k":"cn","keys":["ucas:urxupeng"],"names":["徐鹏"]},"t20260831_8274730":{"q":"观察幼苗的叶片，能提前选出长得快的轻木株系吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202608/t20260831_8274730.html","k":"cn","keys":["ucas:chenyajun","name:张树斌植物适应性与生态恢复团队"],"names":["陈亚军","张树斌"]},"t20240218_6963008":{"q":"校园里的一座花园，怎样让孩子对自然产生兴趣？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202402/t20240218_6963008.html","k":"cn","keys":["ucas:chenjin"],"names":["陈进"]},"t20260604_8215543":{"q":"河岸上种下几片小树林，二十年后能恢复成什么样？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202606/t20260604_8215543.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20260402_8180869":{"q":"除了橡胶树，续随子乳白色的汁液里也有天然橡胶吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260402_8180869.html","k":"cn","keys":["ucas:panjinjingxtbg","ucas:0019695"],"names":["潘金晶","孙桂玲"]},"t20240509_7156348":{"q":"在茶树间种上大叶千斤拔，能把茶蚜引开吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202405/t20240509_7156348.html","k":"cn","keys":[],"names":[]},"t20251225_8032739":{"q":"姜三七里，哪些成分能在细胞实验中抑制脂肪生成？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251225_8032739.html","k":"cn","keys":["ucas:jikailong","ucas:0041189"],"names":["纪开龙","梁岗"]},"t20220713_6476910":{"q":"怎样提高稻米的含铁量，又不让水稻减产？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202207/t20220713_6476910.html","k":"cn","keys":["name:路承凯热带稻种资源挖掘与利用团队","ucas:0041189"],"names":["路承凯","梁岗"]},"t20240724_7235243":{"q":"依兰花和依兰精油的香气，主要来自哪些物质？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202407/t20240724_7235243.html","k":"cn","keys":["ucas:kongxiangxiang","ucas:yangyp","name:杨云强橡胶树分子育种团队"],"names":["孔祥翔","杨永平","杨云强"]},"t20240306_1186303":{"q":"用机器学习给非编码 RNA 设计 CRISPR 基因编辑“剪刀”，怎么让它切得更准？","s":"生物与医药","u":"https://en.xtbg.ac.cn/rh/rp/202403/t20240306_1186303.html","k":"en","keys":["ucas:liuchangning"],"names":["刘长宁"]},"t20260929_8287762":{"q":"土里盐多和碱性强，对籽粒苋幼苗的影响一样吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202609/t20260929_8287762.html","k":"cn","keys":["name:万金鹏热带稻种资源挖掘与利用团队","ucas:urxupeng"],"names":["万金鹏","徐鹏"]},"t20260727_8255697":{"q":"橡胶树长出木材时，哪些基因在调控细胞壁的加厚？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260727_8255697.html","k":"cn","keys":["ucas:panjinjingxtbg","ucas:0019695"],"names":["潘金晶","孙桂玲"]},"t20231226_6947593":{"q":"从孩子画的画里，能看出他们怎样理解自然吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202312/t20231226_6947593.html","k":"cn","keys":["ucas:chenjin"],"names":["陈进"]},"t20260604_8215514":{"q":"轻木越长越高，吸水的位置也会越来越深吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202606/t20260604_8215514.html","k":"cn","keys":["name:朱习爱生态水文团队"],"names":["朱习爱"]},"t20240509_7156312":{"q":"牛油果为什么富含油脂，基因组里有哪些线索？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202405/t20240509_7156312.html","k":"cn","keys":["ucas:yangyp","name:杨云强橡胶树分子育种团队"],"names":["杨永平","杨云强"]},"t20260902_8276694":{"q":"李树下种哪种药用植物，会影响果树吸收养分吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202609/t20260902_8276694.html","k":"cn","keys":["ucas:liuchenggang"],"names":["刘成刚"]},"t20260831_8274126":{"q":"带游客逛热带雨林，解说系统怎样从“看奇观”升级成“读懂生态关系”？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kpjy01/kpbd_1/202608/t20260831_8274126.html","k":"cn","keys":["name:刘光裕环境教育中心"],"names":["刘光裕"]},"t20250731_7899794":{"q":"茶园上方留多少树荫、茶树种多密，会影响春茶的品质吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202507/t20250731_7899794.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20241104_7417825":{"q":"落在菜叶上的微纳塑料会钻进蔬菜体内吗，对植物生理和食品安全有多大影响？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202411/t20241104_7417825.html","k":"cn","keys":["name:杨洁西南跨境生物多样性与生态安全团队","name:徐国瑞西南跨境生物多样性与生态安全团队"],"names":["杨洁","徐国瑞"]},"t20251211_8025740":{"q":"干热河谷里，围栏封育和人工造林哪种更利于草本植物恢复？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251211_8025740.html","k":"cn","keys":["name:金艳强油脂合成与代谢研究组"],"names":["金艳强"]},"t20260409_8183397":{"q":"同属楝科，米仔兰和它的近亲为什么闻起来不一样？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260409_8183397.html","k":"cn","keys":["ucas:yangyp","name:杨云强橡胶树分子育种团队"],"names":["杨永平","杨云强"]},"t20240327_7054379":{"q":"橡胶林里套种茶树或可可，落叶能给土壤送回多少养分？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202403/t20240327_7054379.html","k":"cn","keys":["name:杨斌植物适应性与生态恢复团队"],"names":["杨斌"]},"t20231024_1186242":{"q":"想让豆科牧草和作物的叶片与种子长得更大，分子设计育种该动哪个基因开关？","s":"植物学","u":"https://en.xtbg.ac.cn/rh/rp/202310/t20231024_1186242.html","k":"en","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队"],"names":["陈江华"]},"t20250205_7524876":{"q":"调控大豆叶片发育的基因，也能影响花的形成吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202502/t20250205_7524876.html","k":"cn","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队","ucas:heliangliang"],"names":["陈江华","贺亮亮"]},"t20231016_6902701":{"q":"橡胶林里保留林下植被，土壤能多留住碳和氮吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202310/t20231016_6902701.html","k":"cn","keys":["ucas:liuchenggang"],"names":["刘成刚"]},"t20230310_6692609":{"q":"蜜蜂指示蜜源方位的摇摆舞，是天生就会还是向同伴学来的？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202303/t20230310_6692609.html","k":"cn","keys":["ucas:dongshihao"],"names":["董诗浩"]},"t20260324_8168903":{"q":"蜜蜂跳摇摆舞传递蜜源位置时，周围观众的多少会影响动作的精确度吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260324_8168903.html","k":"cn","keys":["ucas:dongshihao"],"names":["董诗浩"]},"t20250514_7652767":{"q":"猎蝽怎样利用蜂巢口的树脂当工具，把无刺蜂引过来捕食？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202505/t20250514_7652767.html","k":"cn","keys":["name:汪正威动物行为与环境变化研究组"],"names":["汪正威"]},"t20240408_7083341":{"q":"面对大型食草动物的啃食，植物是先演化出密枝还是先长出尖刺？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202404/t20240408_7083341.html","k":"cn","keys":["ucas:kylewarwicktomlinson"],"names":["Kyle Tomlinson"]},"t20251220_8030592":{"q":"北半球不同高山上的寒带植物群落，是在同一时期兴起的吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251220_8030592.html","k":"cn","keys":["name:星耀武植物多样性演化与迁地保护团队"],"names":["星耀武"]},"t20260728_8256133":{"q":"远隔重洋的安第斯山脉与横断山系，高山植物快速分化的规律相同吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260728_8256133.html","k":"cn","keys":["name:星耀武植物多样性演化与迁地保护团队"],"names":["星耀武"]},"t20261008_8289866":{"q":"守护全球受威胁的物种，每个国家都需要按同样比例划出三成陆地吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202610/t20261008_8289866.html","k":"cn","keys":["ucas:baiyang","ucas:fangzhou"],"names":["白杨","方舟"]},"t20260204_8123829":{"q":"一场大旱过后，西南干热河谷的稀树灌草丛还会维持原有的碳水平衡吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202602/t20260204_8123829.html","k":"cn","keys":["name:宋清海气候变化和生态系统稳定性团队","ucas:gnanamoorthy"],"names":["宋清海","Palingamoorthy Gnanamoorthy"]},"t20260311_8158330":{"q":"储存了全球近三成土壤碳的苔藓植物，为什么常被自然保护规划忽略？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260311_8158330.html","k":"cn","keys":["ucas:yinxiangbo"],"names":["尹相博"]},"t20250418_7604394":{"q":"同一片热带雨林里的同种树木，为什么每棵树叶片合成的化学物质各不相同？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202504/t20250418_7604394.html","k":"cn","keys":["name:徐国瑞西南跨境生物多样性与生态安全团队","name:杨洁西南跨境生物多样性与生态安全团队"],"names":["徐国瑞","杨洁"]},"t20250910_7964845":{"q":"如果用杀菌剂抑制土壤里的真菌，野生植物群落的多样性会发生什么变化？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202509/t20250910_7964845.html","k":"cn","keys":["ucas:songxiaoyang","name:杨洁西南跨境生物多样性与生态安全团队"],"names":["宋晓阳","杨洁"]},"t20240627_7197992":{"q":"越靠近赤道的热带森林，树叶里的防御化学物质越丰富、虫食也越频繁吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202406/t20240627_7197992.html","k":"cn","keys":["name:杨洁西南跨境生物多样性与生态安全团队"],"names":["杨洁"]},"t20251015_7990450":{"q":"悬在雨林树冠上的三万多种附生维管植物，究竟有多缺氮？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202510/t20251015_7990450.html","k":"cn","keys":["ucas:lisu"],"names":["李苏"]},"t20221025_6539093":{"q":"从树干基部到几十米高的树冠顶层，微气候的差异怎样决定附生苔藓的分布？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202210/t20221025_6539093.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20221028_6541364":{"q":"为什么许多野生亚洲象更喜欢在自然保护区的边缘和外围活动？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202210/t20221028_6541364.html","k":"cn","keys":["ucas:ahimsa"],"names":["Ahimsa Campos-Arceiz"]},"t20260708_8244164":{"q":"在密林上空飞行的红外无人机，怎样在不惊扰野生象群的前提下记录它们的行为？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260708_8244164.html","k":"cn","keys":["ucas:luokang","ucas:ahimsa"],"names":["罗康","Ahimsa Campos-Arceiz"]},"t20251014_7988210":{"q":"森林里鸟类帮植物传粉和传播种子这两张关系网，哪一张更受亲缘关系左右？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202510/t20251014_7988210.html","k":"cn","keys":["name:和雪莲野生动物互作与保护团队","ucas:linluxiang"],"names":["和雪莲","林露湘"]},"t20230509_6750989":{"q":"面对本土胡蜂的围攻，引入的西方蜜蜂为什么比本土东方蜜蜂更容易崩溃？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202305/t20230509_6750989.html","k":"cn","keys":["ucas:dongshihao"],"names":["董诗浩"]},"t20260604_8215528":{"q":"五千六百万年前那场剧烈的地球升温，曾让陆地碳库发生过怎样的动荡？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202606/t20260604_8215528.html","k":"cn","keys":["ucas:lisf","ucas:0083112"],"names":["李树峰","Kenji Izumi"]},"t20260812_8260169":{"q":"地层里微小的古代花粉，能测算出青藏高原冈底斯山脉当年抬升了多高吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202608/t20260812_8260169.html","k":"cn","keys":["ucas:lisf"],"names":["李树峰"]},"t20260427_8191759":{"q":"泡在高盐海水里又遭遇干旱，海岸边的红树植物靠怎样的导管结构安全输水？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260427_8191759.html","k":"cn","keys":["ucas:chenyajun"],"names":["陈亚军"]},"t20260708_8244142":{"q":"极端干旱过去之后，东南亚哪类松树的年轮生长能更快恢复过来？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260708_8244142.html","k":"cn","keys":["ucas:fanzexin"],"names":["范泽鑫"]},"t20240815_7273422":{"q":"相隔越远的两片森林，地下土壤真菌群落的差异和地上树种的差异遵循同一规律吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202408/t20240815_7273422.html","k":"cn","keys":["name:胡跃华植物适应性与生态恢复团队"],"names":["胡跃华"]},"t20261019_8293391":{"q":"原本偏爱碱性环境的磷酸酶基因，为什么在强酸性的森林土壤里也广泛存在？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202610/t20261019_8293391.html","k":"cn","keys":["ucas:sandhyamishra"],"names":["Sandhya Mishra"]},"t20211216_6309453":{"q":"滇西北苍山的百年冷杉年轮里，藏着气候干暖化让高山林衰退的哪些证据？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202112/t20211216_6309453.html","k":"cn","keys":["ucas:fanzexin"],"names":["范泽鑫"]},"t20250803_7900645":{"q":"植物体内的生物钟，怎样感知昼夜节律来决定一粒种子何时萌发？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202508/t20250803_7900645.html","k":"cn","keys":["name:韩笑植物环境适应性团队"],"names":["韩笑"]},"t20250803_7900647":{"q":"植物应对环境压力的茉莉酸信号，为什么也会参与决定种子的大小？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202508/t20250803_7900647.html","k":"cn","keys":["name:韩笑植物环境适应性团队"],"names":["韩笑"]},"t20260615_8228815":{"q":"土壤里的铁元素忽多忽少，植物靠哪把分子开关精准控制根系的吸铁速度？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202606/t20260615_8228815.html","k":"cn","keys":["ucas:caiyuerong","ucas:0041189"],"names":["蔡月荣","梁岗"]},"t20260119_8110540":{"q":"植物在缺铁与铁过量之间切换时，体内的多组蛋白怎样协同稳住全局铁平衡？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260119_8110540.html","k":"cn","keys":["ucas:0041189"],"names":["梁岗"]},"t20260417_8187123":{"q":"大豆的一片复叶，怎样在生长素信号引导下精准长出三枚小叶？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260417_8187123.html","k":"cn","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队","ucas:heliangliang"],"names":["陈江华","贺亮亮"]},"t20250507_7642940":{"q":"番茄植株里的哪组蛋白搭档，在幕后同时调控着叶片和果实能长多大？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202505/t20250507_7642940.html","k":"cn","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队","ucas:yangliling"],"names":["陈江华","杨丽玲"]},"t20241114_7439828":{"q":"既要大量蒸腾水分又要防止导管气栓堵塞，桑寄生怎样兼顾这两件矛盾的事？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202411/t20241114_7439828.html","k":"cn","keys":["ucas:zhangyongjiang","ucas:zjl","name:张云冰气候变化和生态系统稳定性团队"],"names":["章永江","张教林","张云冰"]},"t20230128_6602650":{"q":"桑寄生叶片里的矿质养分含量，主要取决于它寄生在哪棵树上吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202301/t20230128_6602650.html","k":"cn","keys":["ucas:zjl","name:张云冰气候变化和生态系统稳定性团队"],"names":["张教林","张云冰"]},"t20261110_8307589":{"q":"远在青藏高原、日本列岛和北美的云杉，为什么在演化树上反而成了近亲？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202611/t20261110_8307589.html","k":"cn","keys":["name:孙永帅橡胶树分子育种团队"],"names":["孙永帅"]},"t20250303_7545309":{"q":"欧洲黑山喀斯特山地里一株身份成谜的野草，怎样被确认为唇形科的新属植物？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202503/t20250303_7545309.html","k":"cn","keys":["ucas:hanbolijx"],"names":["李波"]},"t20251105_8006488":{"q":"紫苏和香薷所在的唇形科香薷族，八个近缘属之间的界限是怎样重新厘清的？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202511/t20251105_8006488.html","k":"cn","keys":["ucas:hanbolijx"],"names":["李波"]},"t20260706_8242392":{"q":"东亚山地里外形极易混淆的几种硬叶栎树，怎样结合基因组与叶形划清物种边界？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260706_8242392.html","k":"cn","keys":["name:黄健植物多样性演化与迁地保护团队"],"names":["黄健"]},"t20240617_1186353":{"q":"长在横断山高海拔草甸的特有植物，怎样调整株型和叶片来扛住高寒？","s":"植物学","u":"https://en.xtbg.ac.cn/rh/rp/202406/t20240617_1186353.html","k":"en","keys":["name:星耀武植物多样性演化与迁地保护团队","name:韩廷申植物多样性演化与迁地保护团队"],"names":["星耀武","韩廷申"]},"t20260318_8161026":{"q":"为什么传统分类里马鞭草科近三分之二的属，后来都被重新划归到了唇形科？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260318_8161026.html","k":"cn","keys":["ucas:hanbolijx"],"names":["李波"]},"t20250531_7794822":{"q":"有花植物崛起之后，经历了哪五个阶段才一步步主导今天的陆地生态系统？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202505/t20250531_7794822.html","k":"cn","keys":["name:星耀武植物多样性演化与迁地保护团队"],"names":["星耀武"]},"t20260409_8183486":{"q":"馆藏植物标本遇上机器学习，能帮分类学家认清频繁杂交的多倍体蔊菜吗？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260409_8183486.html","k":"cn","keys":["name:韩廷申植物多样性演化与迁地保护团队","name:星耀武植物多样性演化与迁地保护团队"],"names":["韩廷申","星耀武"]},"t20250904_7959968":{"q":"旱季来临时，高大的竹子怎样靠叶片上的泡状细胞快速卷叶来锁住水分？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202509/t20250904_7959968.html","k":"cn","keys":["ucas:chenyajun","ucas:amyaritsara"],"names":["陈亚军","Amy Ny Aina Aritsara"]},"t20260104_8094925":{"q":"如今只原生于美国西海岸的北美红杉，三千多万年前为什么曾长在云南建水？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260104_8094925.html","k":"cn","keys":["ucas:lisf"],"names":["李树峰"]},"t20250214_7527667":{"q":"与撒哈拉沙漠同纬度的东亚，是在什么时候突破干旱带孕育出常绿阔叶林的？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202502/t20250214_7527667.html","k":"cn","keys":["name:星耀武植物多样性演化与迁地保护团队"],"names":["星耀武"]},"t20250926_7981165":{"q":"东亚夏季风的一次次增强，在黄杞属树木的基因组里留下了怎样的适应印记？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202509/t20250926_7981165.html","k":"cn","keys":["name:孟宏虎植物多样性演化与迁地保护团队","ucas:jieli"],"names":["孟宏虎","李捷"]},"t20240207_6962809":{"q":"同样是豆科植物的复叶，为什么有的长出三片小叶、有的能长出五片？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202402/t20240207_6962809.html","k":"cn","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队","ucas:heliangliang"],"names":["陈江华","贺亮亮"]},"t20221009_6520699":{"q":"啄花鸟和绣眼鸟在不同树冠间觅食，会怎样塑造桑寄生植物的空间遗传格局？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202210/t20221009_6520699.html","k":"cn","keys":["name:张玲自然教育与生态社会韧性团队"],"names":["张玲"]},"t20220428_6440265":{"q":"豆科植物的叶片昼开夜合，驱动叶枕像关节一样运动的基因网络是什么？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202204/t20220428_6440265.html","k":"cn","keys":["name:陈江华高蛋白植物的功能基因研究与分子育种团队","ucas:liuchangning"],"names":["陈江华","刘长宁"]},"t20240428_7138683":{"q":"豌豆叶片前端用来攀爬的卷须，是由哪些关键基因调控长出来的？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202404/t20240428_7138683.html","k":"cn","keys":["ucas:heliangliang"],"names":["贺亮亮"]},"t20230908_6876736":{"q":"两种共享传粉小蜂的近缘榕树，为什么在分布区的气候边缘地带更容易发生杂交？","s":"植物学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202309/t20230908_6876736.html","k":"cn","keys":["ucas:huangjianfeng","ucas:pengyq"],"names":["黄建峰","彭艳琼"]},"t20241105_7422657":{"q":"植物根系向土壤分泌的化合物，怎样筛选并留住对自身有益的功能微生物？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202411/t20241105_7422657.html","k":"cn","keys":["ucas:zhiqiang.pang","ucas:urxupeng"],"names":["庞志强","徐鹏"]},"t20220310_6387555":{"q":"健康的多花黄精根系，能招募哪类有益链霉菌来抵御棘手的根茎腐病？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202203/t20220310_6387555.html","k":"cn","keys":["name:刘贵周作物保护与育种基地","ucas:urxupeng"],"names":["刘贵周","徐鹏"]},"t20260407_8182543":{"q":"野生血桐属植物的种仁里，为什么能大量合成并积累有益大脑的神经酸？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202604/t20260407_8182543.html","k":"cn","keys":["ucas:tianbo"],"names":["田波"]},"t20260320_8167121":{"q":"番茄缺钾时叶片光合效率下降，主要是受解剖结构还是基因调控的限制？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260320_8167121.html","k":"cn","keys":["ucas:huangwei3002"],"names":["黄伟"]},"t20220713_6476897":{"q":"水稻根系在缺铁环境中吸收铁元素时，体内哪把分子刹车能防止铁中毒？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202207/t20220713_6476897.html","k":"cn","keys":["ucas:0041189"],"names":["梁岗"]},"t20260323_8168642":{"q":"借用苔藓体内的光保护蛋白基因，能帮作物在忽明忽暗的光照和低温下增产吗？","s":"生态学","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202603/t20260323_8168642.html","k":"cn","keys":["ucas:huangwei3002"],"names":["黄伟"]},"t20220325_6406952":{"q":"药食两用的传统傣药海南山姜里，藏着哪些具有抗炎活性的天然化合物？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202203/t20220325_6406952.html","k":"cn","keys":["ucas:jikailong"],"names":["纪开龙"]},"t20260130_8121084":{"q":"种植前用生石灰处理土穴，为什么能让油料作物星油藤的根腐病减半并大幅增产？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260130_8121084.html","k":"cn","keys":["name:付乾堂植物环境适应性团队","name:刘长安植物适应性与生态恢复团队"],"names":["付乾堂","刘长安"]},"t20240829_7327039":{"q":"同样长在地下，为什么油莎豆的块茎能攒下近三成油脂，近亲香附子却主要攒淀粉？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202408/t20240829_7327039.html","k":"cn","keys":["name:唐明勇橡胶树分子育种团队"],"names":["唐明勇"]},"t20260402_8181005":{"q":"靠杂交与多倍体育种，怎样把野生的玉叶金花和羊蹄甲培育成花大色艳的新优园艺品种？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/xinwen/zhxw/202604/t20260402_8181005.html","k":"cn","keys":["name:吴福川园林园艺中心"],"names":["吴福川"]},"t20250410_7592470":{"q":"把种间杂交与基因技术结合起来，能同时提高木本油料植物麻风树的产量和抗病力吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202504/t20250410_7592470.html","k":"cn","keys":["name:唐明勇橡胶树分子育种团队"],"names":["唐明勇"]},"t20260115_8108531":{"q":"世居高原的人们常种的蔓菁，靠怎样的基因变异适应了青藏高原的高寒环境？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260115_8108531.html","k":"cn","keys":["ucas:kongxiangxiang","ucas:yangyp","name:杨云强橡胶树分子育种团队","ucas:zhengyan"],"names":["孔祥翔","杨永平","杨云强","郑艳"]},"t20260917_8284355":{"q":"不同地方种植的蔓菁开花早晚不一，是哪个基因的自然变异在拨动开花时钟？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202609/t20260917_8284355.html","k":"cn","keys":["ucas:kongxiangxiang","ucas:yangyp","ucas:zhengyan"],"names":["孔祥翔","杨永平","郑艳"]},"t20250323_7563481":{"q":"在动物体内调节睡眠节律的褪黑素，在植物体内怎样帮植株抵御干旱与盐碱胁迫？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202503/t20250323_7563481.html","k":"cn","keys":["ucas:chenqi0321"],"names":["陈奇"]},"t20220628_6467498":{"q":"微量的铁锌氧化物纳米颗粒，怎样帮植物减轻土壤重金属镉带来的毒害？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202206/t20220628_6467498.html","k":"cn","keys":["name:万金鹏热带稻种资源挖掘与利用团队"],"names":["万金鹏"]},"biods.2025041":{"q":"横跨中缅老三国的 414 种热带香料植物，在当地人的餐桌、药箱和茶杯里各有怎样的妙用？","s":"生物与医药","u":"https://www.biodiversity-science.net/CN/10.17520/biods.2025041","k":"journal","keys":["ucas:liren"],"names":["李仁"]},"t20260916_8283722":{"q":"红河干热河谷里新发现的攀援藤本，凭什么特征被确立为夹竹桃科新属「再富藤属」？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202609/t20260916_8283722.html","k":"cn","keys":["name:申健勇园林园艺中心"],"names":["申健勇"]},"t20251201_1186620":{"q":"植物基因组里大量不编码蛋白的长非编码 RNA，怎样靠新数据平台破解它们的表观调控密码？","s":"生物与医药","u":"https://en.xtbg.ac.cn/rh/rp/202512/t20251201_1186620.html","k":"en","keys":["ucas:liuchangning"],"names":["刘长宁"]},"t20250821_7908619":{"q":"在喀斯特山地的果树与药材间作园里，哪类稀有土壤细菌在帮作物活化磷养分？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202508/t20250821_7908619.html","k":"cn","keys":["ucas:liuchenggang"],"names":["刘成刚"]},"t20251231_8094103":{"q":"单一橡胶林逐步向近自然生态恢复时，土壤微生物怎样一步步帮土地找回肥力？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202512/t20251231_8094103.html","k":"cn","keys":["ucas:cfchen","ucas:lllww"],"names":["陈春峰","刘文杰"]},"t20260701_8236623":{"q":"雨季落进胶园土壤里的充沛雨水，怎样留存下来变成旱季树木可用的有效水？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202607/t20260701_8236623.html","k":"cn","keys":["name:蒋小金生态水文团队"],"names":["蒋小金"]},"t20220614_6460708":{"q":"西双版纳旱季清晨弥漫的浓雾，能帮热带胶林提高水分利用效率吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202206/t20220614_6460708.html","k":"cn","keys":["name:宋清海气候变化和生态系统稳定性团队","ucas:gnanamoorthy"],"names":["宋清海","Palingamoorthy Gnanamoorthy"]},"t20230314_6697148":{"q":"设计怎样的生态补偿机制，才能让胶农愿意把低效橡胶林逐步恢复成热带雨林？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202303/t20230314_6697148.html","k":"cn","keys":["name:宋亮植物适应性与生态恢复团队"],"names":["宋亮"]},"t20260120_8111269":{"q":"从小熟悉并依恋家乡的山水草木，会让青少年在长大后更主动地参与自然保护吗？","s":"生物与医药","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260120_8111269.html","k":"cn","keys":["ucas:chenjin"],"names":["陈进"]},"t20211116_1185919":{"q":"面对切好的木料，怎样靠 1550 种贸易木材的 DNA 条形码库识别非法采伐树种？","s":"植物学","u":"https://en.xtbg.ac.cn/rh/rp/202111/t20211116_1185919.html","k":"en","keys":["ucas:jieli"],"names":["李捷"]},"t20250613_7868615":{"q":"广西喀斯特地区新发现的两种耳蕨，与近缘种有哪些不同的形态特征？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202506/t20250613_7868615.html","k":"cn","keys":["ucas:ifern"],"names":["刘红梅"]},"t20241011_7397463":{"q":"靠 DNA 条形码，能准确分清豆科锦鸡儿属里的近缘物种吗？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202410/t20241011_7397463.html","k":"cn","keys":["ucas:ifern"],"names":["刘红梅"]},"t20240927_7387033":{"q":"极端干旱来袭时，哀牢山常绿阔叶林的落叶节律会发生什么变化？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202409/t20240927_7387033.html","k":"cn","keys":["ucas:zwj"],"names":["周文君"]},"t20220818_6501339":{"q":"落叶带进土壤里的氮，会改变热带雨林吸收甲烷的能力吗？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202208/t20220818_6501339.html","k":"cn","keys":["ucas:zwj"],"names":["周文君"]},"t20241024_7407425":{"q":"热带雨林改种不同模式橡胶林后，土壤里的有机碳和碳氮比会怎样变化？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202410/t20241024_7407425.html","k":"cn","keys":["name:ashutoshkumarsingh生态水文团队"],"names":["Ashutosh Kumar Singh"]},"t20241024_7407412":{"q":"丛枝菌根真菌分泌的球囊霉素，在气候变化下怎样帮土壤固碳？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202410/t20241024_7407412.html","k":"cn","keys":["name:ashutoshkumarsingh生态水文团队"],"names":["Ashutosh Kumar Singh"]},"t20240729_7237660":{"q":"同一树种的幼苗挤在一起更难活下来，这种制约在雨林不同树种间有多大差别？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202407/t20240729_7237660.html","k":"cn","keys":["ucas:katabuchi"],"names":["Masatoshi Katabuchi"]},"t20240912_7359039":{"q":"冬春季干旱来袭时，常绿与落叶树种的树干生长和木质部形成有何不同？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202409/t20240912_7359039.html","k":"cn","keys":["name:付培立气候变化和生态系统稳定性团队"],"names":["付培立"]},"t20240820_7301496":{"q":"气候变化下，西双版纳热带原始林和次生林谁的固碳生长更稳？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202408/t20240820_7301496.html","k":"cn","keys":["name:付培立气候变化和生态系统稳定性团队"],"names":["付培立"]},"t20260209_8142087":{"q":"沿着从热带到亚热带的森林样带，植物多样性怎样调节土壤氮磷对碳循环的限制？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202602/t20260209_8142087.html","k":"cn","keys":["ucas:hexinxing"],"names":["何新星"]},"t20260518_8202938":{"q":"2023 年极端干旱后，水分状况与地形怎样共同决定了云南松和思茅松哪里会成片枯死？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202605/t20260518_8202938.html","k":"cn","keys":["ucas:zhaideli"],"names":["翟德利"]},"t20260104_8094832":{"q":"一片由多枚小叶组成的复叶，背后有多套分子调控网络在协同发力？","s":"","u":"https://xtbg.cas.cn/2022/kxyj01/kydt_1/202601/t20260104_8094832.html","k":"cn","keys":["ucas:zhaoweiyue"],"names":["赵维月"]}};
    const ADVISOR_SCHOLAR_SELF = {"陈亚军":"scholar-324d13c7bf","范泽鑫":"scholar-af862b575e","Gbadamassi Gouvide Olawole DOSSA":"scholar-24e03cc001","贺亮亮":"scholar-1c1de61eaf","黄健":"scholar-08fb0d2b57","刘光裕":"scholar-5b722a46e5","庞志强":"scholar-8d1c918d0f","王刚":"scholar-8ea9c083d5","杨洁":"scholar-c4b9bda5f5","张教林":"scholar-22deca8283","章永江":"scholar-794febb71c","林露湘":"scholar-550c980fc3","彭艳琼":"scholar-85e497f5bd","梁岗":"scholar-49c71ea3b2","宋亮":"scholar-68f0e05a57","李苏":"scholar-8e26b34228","陈利钢":"scholar-05d1c229fe","林华":"scholar-29baf6b389","田耀华":"scholar-f39d5ab66a","朱习爱":"scholar-98b02c7ac6","孟宏虎":"scholar-193cd5b927","胡思帆":"scholar-badb83b174"};
    const isXtbgProd = /(?:^|\.)xtbg\.(?:ac|cas)\.cn$/i.test(location.hostname);
    const siteRootPrefix = (document.body && document.body.dataset && document.body.dataset.siteRoot)
      ? document.body.dataset.siteRoot.replace(/\/+$/, '') + '/'
      : '';

    const deriveAdvisorKey = card => {
      if (card.dataset.advisorKey) return card.dataset.advisorKey;
      const prof = card.querySelector('.advisor-profile-link');
      const href = prof ? (prof.getAttribute('href') || '') : '';
      const mSub = /https?:\/\/([a-z0-9_-]+)\.ucas\.(?:edu|ac)\.cn/i.exec(href);
      if (mSub && mSub[1].toLowerCase() !== 'people') return 'ucas:' + mSub[1].toLowerCase();
      const m = /people\.ucas\.(?:edu|ac)\.cn\/~([A-Za-z0-9._-]+)(?:\/|$|\?)/i.exec(href);
      if (m && !m[1].toLowerCase().startsWith('http')) return 'ucas:' + m[1].toLowerCase();
      const raw = `${card.dataset.advisorName || ''}_${card.dataset.team || ''}`.toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]+/g, '');
      return 'name:' + raw;
    };

    cards.forEach(card => {
      const advKey = deriveAdvisorKey(card);
      card.dataset.advisorKey = advKey;
      const advName = card.dataset.advisorName || '';
      const qs = ADVISOR_INQUIRIES[advKey];
      const selfSchId = ADVISOR_SCHOLAR_SELF[advName];
      if ((!qs || !qs.length) && !selfSchId) return;
      if (card.querySelector('.ds-card-inquiry')) return;
      card.dataset.inquiries = (qs || []).map(x => x[0]).join(' ');
      card.dataset.inquiryKeys = (qs || []).map(x => String(x[1] || '').split('/').pop().replace(/\.(?:html|pdf)$/i, '')).join(' ');
      const det = document.createElement('details');
      det.className = 'ds-card-inquiry';
      const sum = document.createElement('summary');
      if (qs && qs.length) {
        sum.title = '节选自园网近期科研进展报道';
        sum.innerHTML = '<span>研究报道</span>';
      } else {
        sum.title = '这位导师在版纳读研时的故事';
        sum.innerHTML = '<span>求学故事</span>';
      }
      det.appendChild(sum);
      const list = document.createElement('div');
      list.className = 'ds-inquiry-list';
      if (qs && qs.length) {
        qs.forEach(([qText, slug]) => {
          const a = document.createElement('a');
          a.className = 'ds-inquiry-item';
          a.href = /^https?:\/\//i.test(slug) ? slug : ((isXtbgProd ? '' : 'https://xtbg.cas.cn') + '/2022/kxyj01/kydt_1/' + slug + '.html');
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          const tag = /\.pdf$/i.test(slug) ? '（论文 PDF） ↗' : (/en\.xtbg\.ac\.cn/i.test(slug) ? '（英文原文） ↗' : ' ↗');
          appendSemanticText(a, qText + tag);
          list.appendChild(a);
        });
      }
      if (selfSchId) {
        const sa = document.createElement('a');
        sa.className = 'ds-inquiry-scholar';
        sa.href = resolveSitePath('yjs_wmss_scholars.html#' + selfSchId);
        sa.textContent = '这位导师在版纳读研时的故事 →';
        list.appendChild(sa);
      }
      if (qs && qs.length) {
        const note = document.createElement('span');
        note.className = 'ds-inquiry-note';
        note.textContent = '节选自园网科研进展 · 完整方向与论文见个人主页';
        list.appendChild(note);
      }
      det.appendChild(list);
      const foot = card.querySelector('.ds-card-foot');
      if (foot) card.insertBefore(det, foot);
      else card.appendChild(det);
    });

    const ADVISOR_STD_ALIASES = {"Kyle Warwick Tomlinson":"Kyle Tomlinson","Jose Ahimsa Campos Arceiz":"Ahimsa Campos-Arceiz","Gbadamassi Gouvide Olawole DOSSA":"Gbadamassi G.O. Dossa","Kenji IZUMI":"Kenji Izumi","ARITSARA AMY NY AINA":"Amy Ny Aina Aritsara","Masatoshi KATABUCHI":"Masatoshi Katabuchi","Nadine Brigitte Ruppert":"Nadine Ruppert"};
    cards.forEach(card => {
      const nm = card.dataset.advisorName || '';
      if (ADVISOR_STD_ALIASES[nm]) card.dataset.advisorAlias = ADVISOR_STD_ALIASES[nm];
    });
    const pills = [...document.querySelectorAll('.advisor-card .subj-pill')];
    const normalize = value => (value || '').replace(/[\s.\-·]+/g, '').toLocaleLowerCase();
    // C3 降长任务：初始化时预计算并缓存每张导师卡的规范化检索字段，避免每次按键重复正则拼接
    cards.forEach(card => {
      const normAdv = normalize(card.dataset.advisorName);
      const normAlias = normalize(card.dataset.advisorAlias || '');
      const normInq = normalize(card.dataset.inquiries || '');
      card._normAdv = normAdv;
      card._normAlias = normAlias;
      card._normInq = normInq;
      card._searchHay = [
        normAdv,
        normAlias,
        (card.dataset.advisorName || '').toLocaleLowerCase(),
        (card.dataset.advisorAlias || '').toLocaleLowerCase(),
        normalize(card.dataset.team || ''),
        normalize(card.dataset.dept || ''),
        normalize(card.dataset.pinyin || ''),
        normalize(card.dataset.subjects || ''),
        normalize(card.dataset.category || ''),
        normalize(card.dataset.rank || ''),
        normInq,
      ].join(' ');
    });

    let activeReportKey = '';
    let reportBannerEl = null;

    function ensureReportBanner() {
      if (reportBannerEl) return reportBannerEl;
      reportBannerEl = document.createElement('div');
      reportBannerEl.className = 'ds-report-context';
      reportBannerEl.hidden = true;
      const host = advisorResults || document.getElementById('advisor-roster');
      if (host && host.parentNode) host.parentNode.insertBefore(reportBannerEl, host);
      return reportBannerEl;
    }

    function renderReportBanner(meta, matchedCount) {
      const box = ensureReportBanner();
      if (!meta) {
        box.hidden = true;
        box.innerHTML = '';
        return;
      }
      const kindText = meta.k === 'en' ? '阅读英文报道 ↗' : (meta.k === 'pdf' ? '阅读论文 PDF ↗' : (meta.k === 'journal' ? '阅读论文原文 ↗' : '阅读园方报道 ↗'));
      const catalogHref = resolveSitePath('yjs_zsxx.html#prospectus');
      box.innerHTML = '';
      const head = document.createElement('div');
      head.className = 'ds-report-context-head';
      const kicker = document.createElement('span');
      kicker.className = 'ds-report-kicker';
      kicker.textContent = meta.s ? `来自研究问题 · ${meta.s}` : '来自研究问题';
      const clearBtn = document.createElement('button');
      clearBtn.type = 'button';
      clearBtn.className = 'ds-report-clear';
      clearBtn.textContent = '查看全部导师';
      clearBtn.addEventListener('click', () => {
        activeReportKey = '';
        syncFilterUrl();
        filter();
      });
      head.append(kicker, clearBtn);

      const title = document.createElement('p');
      title.className = 'ds-report-q';
      appendSemanticText(title, meta.q);

      const note = document.createElement('p');
      note.className = 'ds-report-meta';
      if (matchedCount > 0) {
        note.textContent = `已核实相关在岗导师 ${matchedCount} 位（招生资格与当年招录专业请核对招生目录）`;
      } else {
        note.textContent = '该研究的在岗导师归属正在核实中，可直接阅读原文或按对应专业浏览全部在岗导师。';
      }

      const ops = document.createElement('div');
      ops.className = 'ds-report-ops';
      const origA = document.createElement('a');
      origA.className = 'ds-report-op is-primary';
      origA.href = meta.u;
      origA.target = '_blank';
      origA.rel = 'noopener noreferrer';
      origA.textContent = kindText;
      const catA = document.createElement('a');
      catA.className = 'ds-report-op';
      catA.href = catalogHref;
      catA.textContent = '查当年招生专业目录 →';
      ops.append(origA, catA);

      if (matchedCount === 0 && meta.s && subject) {
        const subjBtn = document.createElement('button');
        subjBtn.type = 'button';
        subjBtn.className = 'ds-report-op';
        subjBtn.textContent = `按「${meta.s}」专业浏览导师`;
        subjBtn.addEventListener('click', () => {
          activeReportKey = '';
          subject.value = meta.s;
          syncFilterUrl();
          filter();
          syncDsQuickUI();
        });
        ops.appendChild(subjBtn);
      }
      box.append(head, title, note, ops);
      box.hidden = false;
    }

    function syncPillStates() {
      const activeSubj = subject ? subject.value : '';
      pills.forEach(pill => {
        const txt = pill.textContent.trim();
        const pressed = Boolean(activeSubj && txt === activeSubj);
        pill.setAttribute('aria-pressed', String(pressed));
        pill.classList.toggle('is-active', pressed);
        pill.setAttribute('title', pressed ? `点击取消“${txt}”专业筛选` : `点击只看“${txt}”专业导师`);
      });
    }

    function syncFilterUrl() {
      const url = new URL(location.href);
      const fields = [
        ['report', activeReportKey],
        ['name', name.value.trim()],
        ['unit', unit?.value || ''],
        ['subject', subject.value],
        ['category', category.value],
      ];
      fields.forEach(([key, value]) => {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      });
      safeReplaceUrl(url.toString());
    }

    function filter() {
      const rawTerm = name.value.trim();
      const term = normalize(rawTerm);
      const uVal = unit ? unit.value : '';
      const sVal = subject.value;
      const cVal = category.value;
      const reportMeta = activeReportKey && REPORT_META[activeReportKey] ? REPORT_META[activeReportKey] : null;
      const reportKeySet = reportMeta ? new Set(reportMeta.keys || []) : null;
      const isFiltering = Boolean(term || uVal || sVal || cVal || reportMeta);
      let count = 0;

      const unionParts = /[、,，;；/|]/.test(rawTerm)
        ? rawTerm.split(/[、,，;；/|]+/).map(s => s.trim()).filter(Boolean)
        : [];
      const spaceTokens = rawTerm.split(/\s+/).map(normalize).filter(Boolean);
      const matchesExactAdvisor = (card, qNorm) =>
        card._normAdv === qNorm || (card._normAlias && card._normAlias === qNorm);
      const allExactAdvisorNames = !unionParts.length && spaceTokens.length > 1 && spaceTokens.every(tk =>
        cards.some(c => matchesExactAdvisor(c, tk))
      );

      cards.forEach(card => {
        const normAdv = card._normAdv;
        const normAlias = card._normAlias;
        const normInq = card._normInq;
        const hay = card._searchHay;
        const matchReport = !reportKeySet || reportKeySet.has(card.dataset.advisorKey);
        const matchSingleQuery = qRaw => {
          const qN = normalize(qRaw);
          if (!qN) return true;
          if (matchesExactAdvisor(card, qN) || hay.includes(qN)) return true;
          const qToks = qRaw.split(/\s+/).map(normalize).filter(Boolean);
          return qToks.length > 1 && qToks.every(tk => hay.includes(tk));
        };
        const matchName = !term
          || (unionParts.length > 0
              ? unionParts.some(matchSingleQuery)
              : (allExactAdvisorNames
                  ? spaceTokens.some(tk => matchesExactAdvisor(card, tk))
                  : matchSingleQuery(rawTerm)));
        const matchUnit = !uVal || card.dataset.unit === uVal;
        const matchSubj = !sVal || (card.dataset.subjects && card.dataset.subjects.split('、').includes(sVal));
        const matchCat = !cVal || card.dataset.category === cVal;
        const match = matchReport && matchName && matchUnit && matchSubj && matchCat;

        card.hidden = !match;
        const det = card.querySelector('.ds-card-inquiry');
        if (det) {
          const isAdvisorQuery = unionParts.length > 0 || allExactAdvisorNames || (term && (normAdv.includes(term) || (normAlias && normAlias.includes(term))));
          const hitInquiry = Boolean(
            reportMeta ||
            (term && !isAdvisorQuery && (normInq.includes(term) || (spaceTokens.length > 1 && spaceTokens.some(tk => normInq.includes(tk)))))
          );
          det.open = match && hitInquiry;
        }
        if (match) count++;
      });

      renderReportBanner(reportMeta, count);
      syncPillStates();
      document.querySelectorAll('[data-ds-team]').forEach(btn => {
        const active = Boolean(rawTerm && btn.dataset.dsTeam === rawTerm);
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-pressed', String(active));
      });
      if (resetBtn) resetBtn.hidden = !isFiltering;
      if (emptyEl) emptyEl.hidden = Boolean(reportMeta) || count !== 0;
      if (viewResults) viewResults.textContent = isFiltering ? `查看结果（${count}）↓` : '查看结果 ↓';

      if (countEl) {
        if (!isFiltering) {
          countEl.textContent = `共 ${cards.length} 位导师`;
        } else {
          const activeLabels = [reportMeta ? '相关研究报道' : '', uVal, sVal, cVal, rawTerm ? `“${rawTerm}”` : ''].filter(Boolean);
          countEl.textContent = `当前筛选：${activeLabels.join(' · ')} — 符合条件 ${count} 位 / 共 ${cards.length} 位`;
        }
      }
      document.dispatchEvent(new CustomEvent('edu:list-updated'));
    }

    const params = new URLSearchParams(location.search);
    const paramReport = (params.get('report') || '').trim();
    const paramSubject = params.get('subject');
    const paramUnit = params.get('unit');
    const paramCategory = params.get('category');
    const paramName = params.get('name');

    if (paramReport && REPORT_META[paramReport]) activeReportKey = paramReport;
    if (paramSubject && subject && [...subject.options].some(o => o.value === paramSubject)) subject.value = paramSubject;
    if (paramUnit && unit && [...unit.options].some(o => o.value === paramUnit)) unit.value = paramUnit;
    if (paramCategory && category && [...category.options].some(o => o.value === paramCategory)) category.value = paramCategory;
    if (paramName && name && !activeReportKey) name.value = paramName;

    function doReset() {
      activeReportKey = '';
      name.value = '';
      if (unit) unit.value = '';
      subject.value = '';
      category.value = '';
      safeReplaceUrl(location.pathname + (location.hash === '#advisor-results' ? '' : (location.hash || '')));
      filter();
      name.focus();
    }

    name.addEventListener('input', () => { filter(); syncFilterUrl(); });
    name.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) {
        event.preventDefault();
        advisorResults?.focus({preventScroll:true});
        advisorResults?.scrollIntoView({block:'start'});
      }
    });
    bindEscapeClear(name, () => { filter(); syncFilterUrl(); });
    if (unit) unit.addEventListener('change', () => { filter(); syncFilterUrl(); });
    subject.addEventListener('change', () => { filter(); syncFilterUrl(); });
    category.addEventListener('change', () => { filter(); syncFilterUrl(); });

    if (resetBtn) resetBtn.addEventListener('click', doReset);
    if (emptyResetBtn) emptyResetBtn.addEventListener('click', doReset);

    function scrollRosterIfOffscreen() {
      const roster = document.getElementById('advisor-roster');
      if (!roster) return;
      const rect = roster.getBoundingClientRect();
      if (rect.top < 0 || rect.top > window.innerHeight * 0.65) {
        roster.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
      }
    }

    // 招生专业按钮：首次点击筛选，再次点击收回取消
    pills.forEach(pill => {
      pill.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        const txt = pill.textContent.trim();
        if (!subject) return;
        subject.value = subject.value === txt ? '' : txt;
        filter();
        syncFilterUrl();
        scrollRosterIfOffscreen();
      });
    });

    // 研究单元概况卡片与新账簿点击同页定位与过滤
    document.querySelectorAll('.unit-overview-head a, .ds-ledger-head a').forEach(link => {
      link.addEventListener('click', e => {
        const u = new URL(link.href, location.href);
        const targetUnit = u.searchParams.get('unit');
        if (targetUnit && unit) {
          e.preventDefault();
          unit.value = targetUnit;
          filter();
          syncFilterUrl();
          syncDsQuickUI();
          const roster = document.getElementById('advisor-roster');
          if (roster) roster.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        }
      });
    });

    // 体系化研究团队标签点击直筛该团队在岗导师
    document.querySelectorAll('[data-ds-team]').forEach(btn => {
      btn.addEventListener('click', () => {
        const teamName = btn.dataset.dsTeam || '';
        const teamUnit = btn.dataset.dsTeamUnit || '';
        const isSame = name.value.trim() === teamName;
        name.value = isSame ? '' : teamName;
        if (unit) unit.value = isSame ? '' : teamUnit;
        subject.value = '';
        category.value = '';
        filter();
        syncFilterUrl();
        syncDsQuickUI();
        if (!isSame) {
          const roster = document.getElementById('advisor-roster');
          if (roster) roster.scrollIntoView({ behavior: scrollBehavior(), block: 'start' });
        }
      });
    });

    // v10.45 导师名录快捷视觉触发器（顶部统计 / 深林绿四大研究单元带 / 学科底线标签）双向同步
    const dsStatBtns = Array.from(document.querySelectorAll('.ds-stat-btn'));
    const dsUnitTiles = Array.from(document.querySelectorAll('.ds-unit-tile'));
    const dsSubjBtns = Array.from(document.querySelectorAll('.ds-subj-tabs button'));
    function syncDsQuickUI() {
      const curCat = category ? category.value : '';
      const curUnit = unit ? unit.value : '';
      const curSubj = subject ? subject.value : '';
      dsStatBtns.forEach(b => {
        const on = (b.dataset.dsCat || '') === curCat;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      dsUnitTiles.forEach(b => {
        const on = Boolean(curUnit) && b.dataset.dsUnit === curUnit;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
      dsSubjBtns.forEach(b => {
        const on = (b.dataset.dsSubj || '') === curSubj;
        b.classList.toggle('active', on);
        b.setAttribute('aria-pressed', String(on));
      });
    }
    dsStatBtns.forEach(b => {
      b.addEventListener('click', () => {
        if (!category) return;
        const val = b.dataset.dsCat || '';
        category.value = category.value === val && val !== '' ? '' : val;
        filter(); syncFilterUrl(); syncDsQuickUI();
      });
    });
    dsUnitTiles.forEach(b => {
      b.addEventListener('click', () => {
        if (!unit) return;
        const val = b.dataset.dsUnit || '';
        unit.value = unit.value === val ? '' : val;
        filter(); syncFilterUrl(); syncDsQuickUI();
      });
    });
    dsSubjBtns.forEach(b => {
      b.addEventListener('click', () => {
        if (!subject) return;
        subject.value = b.dataset.dsSubj || '';
        filter(); syncFilterUrl(); syncDsQuickUI();
      });
    });
    document.addEventListener('edu:list-updated', syncDsQuickUI);

    toolbar.hidden = false;
    filter();
    syncDsQuickUI();

    if (location.hash === '#advisor-results') {
      requestAnimationFrame(() => {
        const anchorTarget = (reportBannerEl && !reportBannerEl.hidden) ? reportBannerEl : advisorResults;
        if (anchorTarget) anchorTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    } else if (location.hash === '#advisor-roster' || paramSubject || paramUnit || paramCategory || paramName || activeReportKey) {
      requestAnimationFrame(() => {
        const roster = document.getElementById('advisor-roster');
        const anchorTarget = (reportBannerEl && !reportBannerEl.hidden) ? reportBannerEl : roster;
        if (anchorTarget) anchorTarget.scrollIntoView({ behavior: 'auto', block: 'start' });
      });
    }
  })();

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

      document.addEventListener('scroll', update, { passive: true });
      window.addEventListener('resize', update);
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
      box.addEventListener('scroll', refresh, { passive: true });
      window.addEventListener('resize', refresh);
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

    window.addEventListener('scroll', syncFloatNav, { passive: true });
    window.addEventListener('resize', syncFloatNav);
    syncFloatNav();
  })();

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
      emptyEl.innerHTML = `<p>没有找到符合条件的西园学子。</p><button type="button" class="scholar-empty-reset">查看全部 ${scholarCards.length} 位学子</button>`;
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

      function openDrawer(card, triggerEl, opts) {
        if (!card) return;
        const options = opts || {};
        if (closeTimer) { clearTimeout(closeTimer); closeTimer = null; }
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
        const emptyChips = ['请假', '报销', '延毕', '开题', '答辩', '宿舍', '常用表格']
          .map(t => `<button type="button" class="discover-chip" data-quick-term="${esc(t)}">${esc(t)}</button>`).join('');
        resultsEl.innerHTML =
          `<div class="edu-search-empty">` +
            `<p>没有找到与“<strong>${esc(raw)}</strong>”匹配的内容。</p>${other}` +
            `<div class="discover-chips" style="justify-content:center;margin:14px 0 10px">${emptyChips}</div>` +
            `<p class="empty-sub">试试上方常用词，或查看 <a href="${esc(resolveHref('yjs_fuwu.html'))}">办事大厅</a>、<a href="${esc(resolveHref('yjs_lxwm.html'))}">联系我们</a>。</p>` +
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
      window.visualViewport?.addEventListener('resize', fitSearch);
      window.visualViewport?.addEventListener('scroll', fitSearch);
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
    window.addEventListener('scroll', syncScroll, { passive: true });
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
