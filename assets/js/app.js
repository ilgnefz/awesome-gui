/* Awesome GUI Frameworks — 零依赖前端逻辑
 *
 * 数据分层：
 *   data/frameworks.json        结构骨架（id / 链接 / 标签 id / 图标 / 颜色），不含自然语言文案
 *   data/tags.json              标签结构（分组 / 颜色）
 *   data/i18n/<locale>.json     该语言的全部文案（meta / 语言介绍 / 框架介绍 / 标签 / 分组 / UI）
 *   data/stars.json             Star 快照
 *   GitHub REST API + localStorage  实时 Star 与缓存
 *
 * 切换语言只重新加载文案文件，骨架与 Star 缓存原样复用。
 */
(() => {
  'use strict';

  const CONFIG = {
    frameworksUrl: './data/frameworks.json',
    tagsUrl: './data/tags.json',
    starsSnapshotUrl: './data/stars.json',
    i18nUrl: (locale) => `./data/i18n/${locale}.json`,
    locales: ['zh-CN', 'zh-TW', 'en'],
    fallbackLocale: 'zh-CN',
    localeKey: 'agf:locale:v1',
    themeKey: 'agf:theme:v1',
    cacheKey: 'agf:stars:v1',
    starApiBase: 'https://api.github.com/repos/',
    cacheHours: 6,
    concurrency: 5,
    requestTimeout: 10000,
    resortDelay: 900,
    noStars: new URLSearchParams(location.search).has('nostars')
  };

  const SVG = {
    github: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>',
    globe: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>',
    star: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>',
    gitlab: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M23.955 13.587l-1.342-4.135-2.664-8.189a.455.455 0 0 0-.867 0L16.418 9.45H7.582L4.919 1.263a.455.455 0 0 0-.867 0L1.388 9.452.045 13.587a.924.924 0 0 0 .331 1.023L12 23.054l11.624-8.443a.92.92 0 0 0 .331-1.024"/></svg>',
    gitee: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M11.9 2.4C6.6 2.4 2.3 6.7 2.3 12s4.3 9.6 9.6 9.6c4.6 0 8.5-3.3 9.4-7.7l.1-.5a.6.6 0 0 0-.6-.7h-8.5a.6.6 0 0 0-.6.6v1.1c0 .3.3.6.6.6h6.3a.6.6 0 0 1 .5.7c-.6 3-3.2 5.2-6.3 5.2-3.6 0-6.5-2.9-6.5-6.5S9.2 5.9 12.8 5.9c1.6 0 3 .6 4.1 1.5.3.2.7.2.9 0l.7-.8c.2-.3.2-.7-.1-.9-1.5-1.2-3.4-1.9-5.5-1.9z"/></svg>',
    codeberg: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a10 10 0 1 0 4.5 18.9c-2.1-2.1-5-3.4-8.2-3.4a1.6 1.6 0 0 1 0-3.2c4.5 0 8.5 1.9 11.4 4.9A10 10 0 0 0 12 2z"/></svg>',
    repo: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 18l-6-6 6-6"/><path d="M15 6l6 6-6 6"/></svg>'
  };

  // 仓库托管平台：brand 决定按钮文案与图标，只有 GitHub 的 owner/repo 能取 Star
  const REPO_HOSTS = {
    github:   { label: 'cardGithub', icon: 'github' },
    gitlab:   { label: 'cardGitlab', icon: 'gitlab' },
    gitee:    { label: 'cardGitee', icon: 'gitee' },
    codeberg: { label: 'cardCodeberg', icon: 'codeberg' },
    other:    { label: 'cardRepoLink', icon: 'repo' }
  };

  function repoHost(value) {
    const s = String(value || '').trim();
    if (/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s)) return 'github';
    if (!/^https?:\/\//i.test(s)) return 'other';
    let host = '';
    try { host = new URL(s).hostname.toLowerCase(); } catch { return 'other'; }
    if (host === 'github.com' || host.endsWith('.github.com')) return 'github';
    if (host === 'gitlab.com' || host.includes('gitlab')) return 'gitlab';
    if (host === 'gitee.com' || host.endsWith('.gitee.com')) return 'gitee';
    if (host === 'codeberg.org' || host.endsWith('.codeberg.org')) return 'codeberg';
    return 'other';
  }

  const state = {
    locale: CONFIG.fallbackLocale,
    skeleton: null,
    tagSkeleton: null,
    copy: null,
    fallbackCopy: null,
    data: null,
    tagDefs: {},
    groups: [],
    query: '',
    activeTags: new Set(),
    activeStatuses: new Set(),
    sort: 'default',
    stars: new Map(),
    badges: new Map(),
    cache: loadCache(),
    snapshotAt: '',
    liveCount: 0,
    limited: false,
    queue: [],
    inFlight: 0,
    observer: null,
    resortTimer: null,
    toastTimer: null,
    scrollBound: false,
    activeLang: '',
    scrollTick: false,
    switching: false
  };

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  };

  /* ---------------- 文案 ---------------- */

  function t(key, vars) {
    let text = (state.copy && state.copy.ui && state.copy.ui[key]) ||
               (state.fallbackCopy && state.fallbackCopy.ui && state.fallbackCopy.ui[key]) || key;
    if (vars) {
      text = String(text).replace(/\{(\w+)\}/g, (match, name) =>
        Object.prototype.hasOwnProperty.call(vars, name) ? String(vars[name]) : match);
    }
    return text;
  }

  function metaText(field) {
    return (state.copy && state.copy.meta && state.copy.meta[field]) ||
           (state.fallbackCopy && state.fallbackCopy.meta && state.fallbackCopy.meta[field]) || '';
  }

  function sectionText(section, id) {
    return (state.copy && state.copy[section] && state.copy[section][id]) ||
           (state.fallbackCopy && state.fallbackCopy[section] && state.fallbackCopy[section][id]) || '';
  }

  function namedText(section, id, field) {
    const cur = state.copy && state.copy[section] && state.copy[section][id];
    const fb = state.fallbackCopy && state.fallbackCopy[section] && state.fallbackCopy[section][id];
    return (cur && cur[field]) || (fb && fb[field]) || '';
  }

  function mergeData() {
    state.data = {
      meta: {
        ...state.skeleton.meta,
        title: metaText('title'),
        subtitle: metaText('subtitle'),
        description: metaText('description')
      },
      languages: state.skeleton.languages.map(language => ({
        ...language,
        frameworks: language.frameworks.map(framework => ({
          ...framework,
          description: sectionText('frameworks', framework.id)
        }))
      }))
    };
    state.tagDefs = Object.fromEntries(
      Object.entries(state.tagSkeleton.tags).map(([id, def]) => [id, {
        ...def,
        label: namedText('tags', id, 'label') || id,
        description: namedText('tags', id, 'description')
      }])
    );
    state.groups = state.tagSkeleton.groups.map(group => ({
      ...group,
      name: namedText('groups', group.id, 'name') || group.id,
      hint: namedText('groups', group.id, 'hint')
    }));
  }

  function detectLocale() {
    const param = new URLSearchParams(location.search).get('lang');
    if (param && CONFIG.locales.includes(param)) return param;
    try {
      const saved = localStorage.getItem(CONFIG.localeKey);
      if (saved && CONFIG.locales.includes(saved)) return saved;
    } catch (_) { /* noop */ }
    const nav = (navigator.language || '').toLowerCase();
    if (/^zh/.test(nav)) return /hant|tw|hk|mo/.test(nav) ? 'zh-TW' : 'zh-CN';
    return 'en';
  }

  function persistLocale(locale) {
    try { localStorage.setItem(CONFIG.localeKey, locale); } catch (_) { /* noop */ }
    try {
      const url = new URL(location.href);
      url.searchParams.set('lang', locale);
      history.replaceState(null, '', url.pathname + url.search + url.hash);
    } catch (_) { /* file:// 下可能不可用 */ }
  }

  // 语言名用各自母语书写，不随界面语言变化；菜单项文字直接写在 index.html 里
  const LOCALE_LABELS = { 'zh-CN': '简', 'zh-TW': '繁', en: 'EN' };

  function updateLocaleSelect() {
    $('#locale-label').textContent = LOCALE_LABELS[state.locale] || 'EN';
    for (const option of document.querySelectorAll('#locale-menu [role="option"]')) {
      option.setAttribute('aria-selected', String(option.dataset.value === state.locale));
    }
  }

  function sortLabel(value) {
    const keys = { default: 'sortDefault', stars: 'sortStars' };
    return t(keys[value] || 'sortDefault');
  }

  function applyThemeLabels() {
    if (!state.copy) return;
    const dark = document.documentElement.dataset.theme === 'dark';
    const key = dark ? 'themeToLight' : 'themeToDark';
    const button = $('#theme-toggle');
    button.textContent = dark ? '☀' : '☾';
    button.setAttribute('aria-label', t(key));
    button.title = t(key);
  }

  function applyStaticText() {
    document.documentElement.lang = state.locale;
    for (const node of document.querySelectorAll('[data-i18n]')) {
      node.textContent = t(node.dataset.i18n);
    }
    for (const node of document.querySelectorAll('[data-i18n-html]')) {
      node.innerHTML = t(node.dataset.i18nHtml);
    }
    for (const node of document.querySelectorAll('[data-i18n-aria]')) {
      node.setAttribute('aria-label', t(node.dataset.i18nAria));
    }
    for (const node of document.querySelectorAll('[data-i18n-title]')) {
      node.title = t(node.dataset.i18nTitle);
    }
    for (const node of document.querySelectorAll('[data-i18n-placeholder]')) {
      node.placeholder = t(node.dataset.i18nPlaceholder);
    }
    document.title = metaText('title');
    const description = document.querySelector('meta[name="description"]');
    if (description) description.content = metaText('description');
    $('#sort-label').textContent = sortLabel(state.sort);
    applyThemeLabels();
    updateLocaleSelect();
    initHeader();
  }

  async function setLocale(locale, persist) {
    if (!CONFIG.locales.includes(locale) || state.switching) return;
    if (locale === state.locale) { if (persist) persistLocale(locale); return; }
    state.switching = true;
    const loaded = await fetchJson(CONFIG.i18nUrl(locale), false);
    if (loaded) {
      state.locale = locale;
      state.copy = loaded;
      if (persist) persistLocale(locale);
      mergeData();
      applyStaticText();
      renderFilters();
      render();
    } else {
      toast(t('loadFailTitle') + ' (' + locale + ')');
    }
    state.switching = false;
  }

  /* ---------------- 工具 ---------------- */

  function safeColor(value) {
    return /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#64748b';
  }

  function langColor(value) {
    return /^#[0-9a-fA-F]{6}$/.test(value || '')
      ? value
      : getComputedStyle(document.documentElement).getPropertyValue('--accent').trim() || '#5b8cff';
  }

  function safeUrl(value) {
    const s = String(value || '').trim();
    return /^https?:\/\//i.test(s) ? s : '';
  }

  // GitHub 仓库写 owner/repo；其他托管平台（GitLab / Gitee…）写完整 http(s) URL。
  // 只有前者能取 GitHub Star，后者只做跳转。
  function safeRepo(value) {
    const s = String(value || '').trim();
    return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s) ? s : '';
  }

  function repoHref(value) {
    const s = String(value || '').trim();
    if (/^https?:\/\//i.test(s)) return s;
    return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(s) ? 'https://github.com/' + s : '';
  }

  function iconSource(value) {
    const s = String(value || '').trim();
    if (!s) return '';
    if (/^https?:\/\//i.test(s)) return s;
    if (/^[A-Za-z0-9_.\-]+\.(svg|png|jpe?g|gif|webp|ico)$/i.test(s)) {
      return './assets/icons/' + encodeURIComponent(s);
    }
    return '';
  }

  function hueOf(text) {
    let h = 0;
    for (const ch of text) h = (h * 31 + ch.charCodeAt(0)) % 360;
    return h;
  }

  function formatStars(n) {
    if (!Number.isFinite(n)) return '—';
    if (n >= 1e6) return (n / 1e6).toFixed(1).replace(/\.0$/, '') + 'm';
    if (n >= 10000) return Math.round(n / 1000) + 'k';
    if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    return String(n);
  }

  function toast(message) {
    const node = $('#toast');
    node.textContent = message;
    node.classList.add('show');
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => node.classList.remove('show'), 2600);
  }

  function loadCache() {
    try {
      const raw = JSON.parse(localStorage.getItem(CONFIG.cacheKey) || 'null');
      if (raw && raw.v === 1 && raw.entries && typeof raw.entries === 'object') return raw.entries;
    } catch (_) { /* 隐私模式 / 损坏数据 */ }
    return {};
  }

  function saveCache() {
    try { localStorage.setItem(CONFIG.cacheKey, JSON.stringify({ v: 1, entries: state.cache })); }
    catch (_) { /* 忽略写入失败 */ }
  }

  function cachedStars(repo) {
    const hit = state.cache[repo];
    if (!hit || !Number.isFinite(hit.s)) return undefined;
    if (Date.now() - hit.t > CONFIG.cacheHours * 3600 * 1000) return undefined;
    return hit.s;
  }

  /* ---------------- 主题 ---------------- */

  function initTheme() {
    let theme;
    try { theme = localStorage.getItem(CONFIG.themeKey); } catch (_) { /* noop */ }
    if (theme !== 'light' && theme !== 'dark') theme = 'dark';
    applyTheme(theme);
    $('#theme-toggle').addEventListener('click', () => {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem(CONFIG.themeKey, next); } catch (_) { /* noop */ }
      // 主题切换后颜色变量变了，重绘语言色点
      if (state.data) render();
    });
  }

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.colorScheme = theme;
    applyThemeLabels();
  }

  /* ---------------- 数据加载 ---------------- */

  async function fetchJson(url, required) {
    try {
      const res = await fetch(url, { cache: 'no-cache' });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } catch (err) {
      if (required) throw new Error(`${url} 读取失败：${err.message}`);
      return null;
    }
  }

  async function loadData() {
    const [skeleton, tagSkeleton, fallbackCopy, snapshot] = await Promise.all([
      fetchJson(CONFIG.frameworksUrl, true),
      fetchJson(CONFIG.tagsUrl, true),
      fetchJson(CONFIG.i18nUrl(CONFIG.fallbackLocale), true),
      fetchJson(CONFIG.starsSnapshotUrl, false)
    ]);
    state.skeleton = skeleton;
    state.tagSkeleton = tagSkeleton;
    state.fallbackCopy = fallbackCopy;
    state.copy = fallbackCopy;

    if (state.locale !== CONFIG.fallbackLocale) {
      const loaded = await fetchJson(CONFIG.i18nUrl(state.locale), false);
      if (loaded) state.copy = loaded;
      else state.locale = CONFIG.fallbackLocale;
    }

    if (snapshot && snapshot.repos && typeof snapshot.repos === 'object') {
      state.snapshotAt = snapshot.updated_at || '';
      for (const [repo, stars] of Object.entries(snapshot.repos)) {
        if (Number.isFinite(stars) && !state.stars.has(repo)) state.stars.set(repo, stars);
      }
    }
    for (const [repo] of Object.entries(state.cache)) {
      const s = cachedStars(repo);
      if (s !== undefined) state.stars.set(repo, s);
    }
    mergeData();
  }

  /* ---------------- 头部 / 筛选器 ---------------- */

  function initHeader() {
    const meta = state.data.meta || {};
    if (meta.title) $('#site-title').textContent = meta.title;
    if (meta.subtitle) $('#site-subtitle').textContent = meta.subtitle;
    if (meta.description) $('#site-description').textContent = meta.description;
    if (meta.updated) $('#hero-updated').textContent = t('updatedPrefix') + ' ' + meta.updated;

    const languages = Array.isArray(state.data.languages) ? state.data.languages : [];
    $('#lang-total').textContent = languages.length + ' ' + t('langGroupSuffix');

    const repoLink = $('#repo-link');
    const siteRepo = safeUrl(meta.repo);
    if (siteRepo) {
      repoLink.href = siteRepo;
      const icon = repoLink.querySelector('.icon-github');
      if (icon) icon.innerHTML = SVG.github;
    }
    $('#footer-note').textContent = t('footerUpdated', { date: meta.updated || '—' });
  }

  function renderFilters() {
    const container = $('#filters');
    container.textContent = '';
    const byGroup = new Map();
    for (const [id, def] of Object.entries(state.tagDefs)) {
      const g = def.group || 'other';
      if (!byGroup.has(g)) byGroup.set(g, []);
      byGroup.get(g).push({ id, def });
    }
    const knownGroups = state.groups.map(g => g.id);
    const ordered = [...knownGroups, ...byGroup.keys()].filter((g, i, arr) => arr.indexOf(g) === i);

    for (const groupId of ordered) {
      const items = byGroup.get(groupId);
      if (!items || !items.length) continue;
      const groupDef = state.groups.find(g => g.id === groupId);
      const row = el('div', 'filter-group');
      const label = el('span', 'filter-group-name', groupDef ? groupDef.name : groupId);
      if (groupDef && groupDef.hint) label.title = groupDef.hint;
      row.appendChild(label);
      const chips = el('div', 'filter-chips');
      for (const { id, def } of items) {
        const chip = el('button', 'tag', def.label || id);
        chip.type = 'button';
        chip.dataset.tag = id;
        chip.style.setProperty('--tag-color', safeColor(def.color));
        chip.setAttribute('aria-pressed', String(state.activeTags.has(id)));
        if (def.description) chip.title = def.description;
        if (def.icon) chip.insertAdjacentHTML('afterbegin', platformIconSvg(def.icon));
        chips.appendChild(chip);
      }
      row.appendChild(chips);
      container.appendChild(row);
    }

    // 状态独立成组：已归档 / 实验性，和平台、渲染方式等标签分开
    const statusRow = el('div', 'filter-group');
    statusRow.appendChild(el('span', 'filter-group-name', t('filterStatus')));
    const statusChips = el('div', 'filter-chips');
    for (const [status, key] of Object.entries(STATUS_KEYS)) {
      const chip = el('button', 'tag status-filter', t(key));
      chip.type = 'button';
      chip.dataset.status = status;
      chip.style.setProperty('--tag-color', status === 'archived' ? '#ea580c' : '#ca8a04');
      chip.setAttribute('aria-pressed', String(state.activeStatuses.has(status)));
      statusChips.appendChild(chip);
    }
    statusRow.appendChild(statusChips);
    container.appendChild(statusRow);

    const tools = el('div', 'filter-tools');
    const clear = el('button', 'linklike', t('filterClear'));
    clear.type = 'button';
    clear.id = 'clear-filters';
    tools.appendChild(clear);
    container.appendChild(tools);
  }

  function bindFilterEvents() {
    const container = $('#filters');
    container.onclick = (event) => {
      const chip = event.target.closest('button.tag[data-tag]');
      if (chip) {
        const tag = chip.dataset.tag;
        if (state.activeTags.has(tag)) state.activeTags.delete(tag);
        else state.activeTags.add(tag);
        chip.setAttribute('aria-pressed', String(state.activeTags.has(tag)));
        render();
        return;
      }
      const statusChip = event.target.closest('button.tag[data-status]');
      if (statusChip) {
        const status = statusChip.dataset.status;
        if (state.activeStatuses.has(status)) state.activeStatuses.delete(status);
        else state.activeStatuses.add(status);
        statusChip.setAttribute('aria-pressed', String(state.activeStatuses.has(status)));
        render();
        return;
      }
      if (event.target.closest('#clear-filters')) {
        state.activeTags.clear();
        state.activeStatuses.clear();
        state.query = '';
        $('#search').value = '';
        container.querySelectorAll('button.tag').forEach(c => c.setAttribute('aria-pressed', 'false'));
        render();
      }
    };
  }

  function makeTag(id) {
    const def = state.tagDefs[id];
    const chip = el('span', 'tag', def ? (def.label || id) : id);
    chip.style.setProperty('--tag-color', safeColor(def && def.color));
    if (def && def.description) chip.title = def.description;
    if (def && def.icon) chip.insertAdjacentHTML('afterbegin', platformIconSvg(def.icon));
    return chip;
  }

  // 平台图标：SVG 片段存在 tags.json 的 icon 字段里（结构数据，不是文案）
  function platformIconSvg(fragment) {
    return '<svg class="platform-icon" viewBox="0 0 24 24" aria-hidden="true">' +
      String(fragment || '') + '</svg>';
  }

  /* ---------------- 渲染 ---------------- */

  function matches(framework, language) {
    const haystack = [
      framework.name, framework.description, framework.repo,
      licenseText(framework.license), framework.status,
      Array.isArray(framework.tags) ? framework.tags.join(' ') : '',
      language.name, language.id
    ].join(' ').toLowerCase();
    const words = state.query.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.every(w => haystack.includes(w))) return false;
    if (state.activeTags.size) {
      const tags = Array.isArray(framework.tags) ? framework.tags : [];
      if (!tags.some(tag => state.activeTags.has(tag))) return false;
    }
    if (state.activeStatuses.size && !state.activeStatuses.has(framework.status)) return false;
    return true;
  }

  /* 默认顺序就是构建时的顺序：按语言分区、分区内已按名字排好 */
  function sortedFrameworks(list) {
    const result = [...list];
    if (state.sort === 'stars') {
      result.sort((a, b) => {
        const sa = state.stars.get(safeRepo(a.repo)) ?? -1;
        const sb = state.stars.get(safeRepo(b.repo)) ?? -1;
        return sb - sa || a.name.localeCompare(b.name, 'en');
      });
    }
    return result;
  }

  function makeLogo(framework) {
    const box = el('div', 'framework-logo');
    const fallback = () => {
      if (box.classList.contains('is-fallback')) return;
      box.textContent = '';
      box.classList.add('is-fallback');
      box.style.setProperty('--hue', hueOf(framework.name || '?'));
      box.appendChild(el('span', '', (framework.name || '?').trim().charAt(0).toUpperCase()));
    };
    const src = iconSource(framework.icon);
    if (!src) { fallback(); return box; }
    const img = document.createElement('img');
    img.alt = '';
    img.loading = 'lazy';
    img.referrerPolicy = 'no-referrer';
    img.onerror = fallback;
    img.src = src;
    /* iconTone 由 build_data.py 根据图标文件算好：亮色 logo 在浅色主题、暗色 logo 在深色
       主题里会隐身，交给 CSS 在那种主题下翻转（彩色图标没有这个字段，保持原样）。 */
    if (framework.iconTone === 'light' || framework.iconTone === 'dark') {
      box.classList.add('tone-' + framework.iconTone);
    }
    box.appendChild(img);
    return box;
  }

  function makeStarBadge(repo) {
    const badge = el('span', 'star-badge is-empty');
    badge.dataset.repo = repo;
    const icon = el('span');
    icon.innerHTML = SVG.star;
    badge.appendChild(icon.firstElementChild);
    const value = el('span', '', '—');
    value.dataset.starValue = '1';
    badge.appendChild(value);
    if (!state.badges.has(repo)) state.badges.set(repo, []);
    state.badges.get(repo).push(badge);
    return badge;
  }

  const LICENSE_KEYS = {
    permissive: 'licensePermissive', copyleft: 'licenseCopyleft',
    commercial: 'licenseCommercial', unknown: 'licenseUnknown'
  };
  const STATUS_KEYS = { archived: 'statusArchived', beta: 'statusBeta' };
  const STATUS_NOTE_KEYS = { archived: 'statusArchivedBanner', beta: 'statusBetaBanner' };

  // 许可存成字符串，多个用 " / " 连接（如 MIT / Apache-2.0）；数组形式也认
  function licenseText(value) {
    if (Array.isArray(value)) return value.map((item) => String(item).trim()).filter(Boolean).join(' / ');
    return String(value == null ? '' : value).trim();
  }

  // 归类交给程序：先看 copyleft，再看商业，最后当宽松
  function licenseCategory(value) {
    const text = licenseText(value).toLowerCase();
    if (!text) return 'unknown';
    if (/gpl|mpl|epl|cddl|copyleft/.test(text)) return 'copyleft';
    if (/commercial|proprietary|closed/.test(text)) return 'commercial';
    return 'permissive';
  }

  // 许可证是灰色纯文字，不是标签：不要彩色、不要边框、不要圆点
  function makeLicenseChip(value) {
    const raw = licenseText(value);
    const category = licenseCategory(raw);
    const chip = el('span', 'license-text', raw || t('licenseUnknown'));
    chip.title = t(LICENSE_KEYS[category]) + (raw ? ' · ' + raw : '');
    return chip;
  }

  // 状态：短标记放卡片右下角，说明跟在介绍文字后面用小字显示
  function makeStatusNote(status) {
    if (!STATUS_NOTE_KEYS[status]) return null;
    return el('p', 'card-status-note status-' + status, t(STATUS_NOTE_KEYS[status]));
  }

  function makeStatusChip(status) {
    if (!STATUS_KEYS[status]) return null;
    const chip = el('span', 'tag tag-status status-' + status, t(STATUS_KEYS[status]));
    chip.style.setProperty('--tag-color', status === 'archived' ? '#ea580c' : '#ca8a04');
    chip.title = t(STATUS_NOTE_KEYS[status]);
    return chip;
  }

  function makeCard(framework, index) {
    const repo = safeRepo(framework.repo);
    const card = el('article', 'card');
    if (repo) card.dataset.repo = repo;
    card.style.setProperty('--i', String(index % 10));

    const top = el('div', 'card-top');
    top.appendChild(makeLogo(framework));
    const titleBox = el('div', 'card-title');
    titleBox.appendChild(el('h3', '', framework.name || '—'));
    // 许可紧跟名称，和名称同属图标右侧的一列
    titleBox.appendChild(makeLicenseChip(framework.license));
    top.appendChild(titleBox);
    if (repo) top.appendChild(makeStarBadge(repo));
    card.appendChild(top);

    if (framework.description) card.appendChild(el('p', 'card-desc', framework.description));
    const statusNote = makeStatusNote(framework.status);
    if (statusNote) card.appendChild(statusNote);

    const allTags = Array.isArray(framework.tags) ? framework.tags : [];
    // 平台单独占一行，用图标而不是文字积木；其余标签与许可仍在原行
    const platforms = allTags.filter(id => (state.tagDefs[id] || {}).group === 'platform');
    if (platforms.length) {
      const platformBox = el('div', 'card-platforms');
      for (const id of platforms) platformBox.appendChild(makeTag(id));
      card.appendChild(platformBox);
    }
    const tagsBox = el('div', 'card-tags');
    for (const id of allTags.filter(id => (state.tagDefs[id] || {}).group !== 'platform')) {
      tagsBox.appendChild(makeTag(id));
    }
    card.appendChild(tagsBox);

    const links = el('div', 'card-links');

    const homeUrl = safeUrl(framework.homepage);
    const home = el('a', 'link-btn globe' + (homeUrl ? '' : ' is-disabled'), t('cardHome'));
    if (homeUrl) { home.href = homeUrl; home.target = '_blank'; home.rel = 'noopener noreferrer'; }
    else { home.setAttribute('aria-disabled', 'true'); home.title = t('cardNoHome'); }
    home.insertAdjacentHTML('afterbegin', SVG.globe);
    links.appendChild(home);

    const repoValue = String(framework.repo || '').trim();
    const repoLink = repoHref(repoValue);
    const host = REPO_HOSTS[repoHost(repoValue)] || REPO_HOSTS.other;
    const repoLabel = repoLink ? t(host.label) : t('cardRepoLink');
    const gh = el('a', 'link-btn repo' + (host.icon === 'repo' ? ' is-generic' : '') + (repoLink ? '' : ' is-disabled'), repoLabel);
    if (repoLink) { gh.href = repoLink; gh.target = '_blank'; gh.rel = 'noopener noreferrer'; }
    else { gh.setAttribute('aria-disabled', 'true'); gh.title = t('cardNoRepo'); }
    gh.insertAdjacentHTML('afterbegin', SVG[host.icon]);
    links.appendChild(gh);

    const statusChip = makeStatusChip(framework.status);
    if (statusChip) links.appendChild(statusChip);

    card.appendChild(links);
    return card;
  }

  function updateStats(shown, total, languages, repos) {
    const box = $('#stats');
    box.textContent = '';
    for (const [label, value] of [
      [t('statsLanguages'), languages], [t('statsFrameworks'), total],
      [t('statsShown'), shown], [t('statsRepos'), repos]
    ]) {
      const item = el('div', 'stat');
      item.appendChild(el('strong', '', value));
      item.appendChild(el('span', '', label));
      box.appendChild(item);
    }
  }

  function makeLangItem(language, sectionId, count) {
    const link = el('a', 'lang-item');
    link.href = '#' + sectionId;
    link.dataset.lang = language.id || sectionId;
    const dot = el('span', 'lang-dot');
    dot.style.background = langColor(language.color);
    dot.style.color = langColor(language.color);
    link.appendChild(dot);
    link.appendChild(el('span', 'lang-name', language.name || '—'));
    link.appendChild(el('span', 'lang-count', count));
    return link;
  }

  function render() {
    const main = $('#content');
    const nav = $('#lang-nav');
    main.textContent = '';
    nav.textContent = '';
    nav.dataset.empty = t('langEmpty');
    state.badges = new Map();

    const languages = Array.isArray(state.data.languages) ? state.data.languages : [];
    let shown = 0, sections = 0;
    // 一个框架可能出现在多个语言分区（镜像），统计按 id 去重
    const seenFrameworks = new Set();
    const seenRepos = new Set();

    for (const language of languages) {
      const frameworks = Array.isArray(language.frameworks) ? language.frameworks : [];
      for (const f of frameworks) {
        seenFrameworks.add(f.id || f.name);
        const repoUrl = repoHref(f.repo);          // GitHub 与外部托管平台都计入仓库数
        if (repoUrl) seenRepos.add(repoUrl.toLowerCase());
      }
      const visible = sortedFrameworks(frameworks.filter(f => matches(f, language)));
      if (!visible.length) continue;
      sections++;
      shown += visible.length;

      const section = el('section', 'language-section');
      section.id = 'lang-' + (language.id || sections);
      section.dataset.lang = language.id || section.id;

      const head = el('div', 'language-head');
      const headDot = el('span', 'lang-head-dot');
      headDot.style.background = langColor(language.color);
      headDot.style.color = langColor(language.color);
      head.appendChild(headDot);
      head.appendChild(el('h2', '', language.name || '—'));
      head.appendChild(el('span', 'lang-count-badge', t('sectionBadge', { n: visible.length })));
      section.appendChild(head);

      const grid = el('div', 'grid');
      visible.forEach((f, i) => grid.appendChild(makeCard(f, i)));
      section.appendChild(grid);
      main.appendChild(section);

      nav.appendChild(makeLangItem(language, section.id, visible.length));
    }

    if (!sections) {
      const empty = el('div', 'empty-state');
      empty.appendChild(el('strong', '', t('emptyTitle')));
      empty.appendChild(el('span', '', t('emptyHint')));
      main.appendChild(empty);
    }

    updateStats(shown, seenFrameworks.size, languages.length, seenRepos.size);
    paintAllStars();
    setupObserver();
    syncActiveLanguage();
    updateStarStatus();
  }

  /* ---------------- 左侧导航滚动联动 ---------------- */

  function setActiveLanguage(id) {
    if (state.activeLang === id) return;
    state.activeLang = id;
    for (const item of document.querySelectorAll('.lang-item')) {
      item.classList.toggle('is-active', item.dataset.lang === id);
    }
  }

  function syncActiveLanguage() {
    const sections = [...document.querySelectorAll('.language-section')];
    if (!sections.length) { setActiveLanguage(''); return; }
    const line = Math.min(220, window.innerHeight * 0.32);
    let current = sections[0];
    for (const section of sections) {
      if (section.getBoundingClientRect().top <= line) current = section;
      else break;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 50) {
      current = sections[sections.length - 1];
    }
    setActiveLanguage(current.dataset.lang);
  }

  function bindScrollSync() {
    if (state.scrollBound) return;
    state.scrollBound = true;
    window.addEventListener('scroll', () => {
      if (state.scrollTick) return;
      state.scrollTick = true;
      requestAnimationFrame(() => { syncActiveLanguage(); state.scrollTick = false; });
    }, { passive: true });
    $('#lang-nav').addEventListener('click', (event) => {
      const item = event.target.closest('.lang-item');
      if (item) setActiveLanguage(item.dataset.lang);
    });
  }

  /* ---------------- Star ---------------- */

  function paintBadge(repo) {
    const value = state.stars.get(repo);
    for (const badge of (state.badges.get(repo) || [])) {
      const span = badge.querySelector('[data-star-value]');
      if (!span) continue;
      span.textContent = formatStars(value);
      badge.classList.toggle('is-empty', !Number.isFinite(value));
      badge.title = Number.isFinite(value)
        ? t('starTitle', { repo, n: value.toLocaleString() })
        : t('starNa');
    }
  }

  function paintAllStars() { for (const repo of state.badges.keys()) paintBadge(repo); }

  function setStar(repo, value, persist) {
    state.stars.set(repo, value);
    if (persist && Number.isFinite(value)) {
      state.cache[repo] = { s: value, t: Date.now() };
      saveCache();
    }
    paintBadge(repo);
    if (state.sort === 'stars') {
      clearTimeout(state.resortTimer);
      state.resortTimer = setTimeout(render, CONFIG.resortDelay);
    }
  }

  function updateStarStatus() {
    const parts = [];
    if (CONFIG.noStars) {
      parts.push(t('starOff'));
    } else {
      parts.push(t('starLive', { n: state.liveCount, h: CONFIG.cacheHours }));
      if (state.limited) parts.push(t('starLimited'));
    }
    if (state.snapshotAt) parts.push(t('starSnapshot', { at: state.snapshotAt }));
    $('#star-status').textContent = parts.join(' · ');
  }

  function queueStar(repo, force) {
    if (!repo || CONFIG.noStars || state.limited) return;
    if (!force && Number.isFinite(cachedStars(repo))) return;
    if (state.queue.some(item => item.repo === repo)) return;
    state.queue.push({ repo, force: !!force });
    pump();
  }

  function pump() {
    while (state.inFlight < CONFIG.concurrency && state.queue.length && !state.limited) {
      const job = state.queue.shift();
      state.inFlight++;
      fetchStar(job).finally(() => { state.inFlight--; pump(); });
    }
  }

  async function fetchStar({ repo, force }) {
    if (!force && Number.isFinite(cachedStars(repo))) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), CONFIG.requestTimeout);
    try {
      const res = await fetch(CONFIG.starApiBase + encodeURI(repo), { signal: controller.signal });
      if (!res.ok) {
        const remaining = res.headers.get('x-ratelimit-remaining');
        if ((res.status === 403 || res.status === 429) && remaining === '0') {
          state.limited = true;
          state.queue.length = 0;
          updateStarStatus();
          toast(t('toastRateLimit'));
        } else if (!Number.isFinite(state.stars.get(repo))) {
          setStar(repo, null, false);
        }
        return;
      }
      const json = await res.json();
      const stars = Number(json.stargazers_count);
      if (Number.isFinite(stars)) {
        state.liveCount++;
        setStar(repo, stars, true);
        updateStarStatus();
      }
    } catch (_) {
      if (!Number.isFinite(state.stars.get(repo))) setStar(repo, null, false);
    } finally {
      clearTimeout(timer);
    }
  }

  function setupObserver() {
    if (state.observer) state.observer.disconnect();
    const cards = document.querySelectorAll('.card[data-repo]');
    if (CONFIG.noStars) return;
    if (!('IntersectionObserver' in window)) {
      cards.forEach(card => queueStar(card.dataset.repo, false));
      return;
    }
    state.observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        queueStar(entry.target.dataset.repo, false);
        state.observer.unobserve(entry.target);
      }
    }, { rootMargin: '400px 0px' });
    cards.forEach(card => state.observer.observe(card));
  }

  function refreshStars() {
    if (CONFIG.noStars) { toast(t('toastNoStars')); return; }
    state.limited = false;
    state.liveCount = 0;
    state.cache = {};
    saveCache();
    document.querySelectorAll('.card[data-repo]').forEach(card => queueStar(card.dataset.repo, true));
    updateStarStatus();
    toast(t('toastRefresh'));
  }

  /* ---------------- 自绘排序下拉 ---------------- */

  function openSortMenu() {
    $('#sort-menu').hidden = false;
    $('#sort-trigger').setAttribute('aria-expanded', 'true');
    $('#sort-select').classList.add('is-open');
  }

  function closeSortMenu() {
    $('#sort-menu').hidden = true;
    $('#sort-trigger').setAttribute('aria-expanded', 'false');
    $('#sort-select').classList.remove('is-open');
  }

  function chooseSort(value) {
    if (!['default', 'stars'].includes(value)) return;
    state.sort = value;
    $('#sort-label').textContent = sortLabel(value);
    for (const option of document.querySelectorAll('#sort-menu [role="option"]')) {
      option.setAttribute('aria-selected', String(option.dataset.value === value));
    }
    closeSortMenu();
    render();
  }

  function initSortSelect() {
    const trigger = $('#sort-trigger');
    const menu = $('#sort-menu');
    const options = [...menu.querySelectorAll('[role="option"]')];

    trigger.addEventListener('click', () => { if (menu.hidden) openSortMenu(); else closeSortMenu(); });
    menu.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (option) chooseSort(option.dataset.value);
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('#sort-select')) closeSortMenu();
    });

    trigger.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openSortMenu();
        (options.find(o => o.getAttribute('aria-selected') === 'true') || options[0]).focus();
      }
    });
    menu.addEventListener('keydown', (event) => {
      const index = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = event.key === 'ArrowDown'
          ? (index + 1 + options.length) % options.length
          : (index - 1 + options.length) % options.length;
        options[next].focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        options[event.key === 'Home' ? 0 : options.length - 1].focus();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (index >= 0) chooseSort(options[index].dataset.value);
        trigger.focus();
      }
    });
  }

  /* ---------------- 自绘语言下拉 ---------------- */

  function openLocaleMenu() {
    $('#locale-menu').hidden = false;
    $('#locale-trigger').setAttribute('aria-expanded', 'true');
    $('#locale-select').classList.add('is-open');
  }

  function closeLocaleMenu() {
    $('#locale-menu').hidden = true;
    $('#locale-trigger').setAttribute('aria-expanded', 'false');
    $('#locale-select').classList.remove('is-open');
  }

  function chooseLocale(value) {
    closeLocaleMenu();
    $('#locale-trigger').focus();
    setLocale(value, true);
  }

  function initLocaleSelect() {
    const trigger = $('#locale-trigger');
    const menu = $('#locale-menu');
    const options = [...menu.querySelectorAll('[role="option"]')];

    trigger.addEventListener('click', () => { if (menu.hidden) openLocaleMenu(); else closeLocaleMenu(); });
    menu.addEventListener('click', (event) => {
      const option = event.target.closest('[role="option"]');
      if (option) chooseLocale(option.dataset.value);
    });
    document.addEventListener('click', (event) => {
      if (!event.target.closest('#locale-select')) closeLocaleMenu();
    });

    trigger.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openLocaleMenu();
        (options.find(o => o.getAttribute('aria-selected') === 'true') || options[0]).focus();
      }
    });
    menu.addEventListener('keydown', (event) => {
      const index = options.indexOf(document.activeElement);
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        const next = event.key === 'ArrowDown'
          ? (index + 1 + options.length) % options.length
          : (index - 1 + options.length) % options.length;
        options[next].focus();
      } else if (event.key === 'Home' || event.key === 'End') {
        event.preventDefault();
        options[event.key === 'Home' ? 0 : options.length - 1].focus();
      } else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        if (index >= 0) chooseLocale(options[index].dataset.value);
        trigger.focus();
      }
    });
  }

  /* ---------------- 回到顶部 / 移动端顶栏背景 ---------------- */

  function initBackToTop() {
    const button = $('#back-to-top');
    const headerBar = $('.header-bar');
    if (!button && !headerBar) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let tick = false;
    const sync = () => {
      tick = false;
      if (button) button.classList.toggle('is-visible', window.scrollY > 480);
      // 小屏顶栏：页面在顶部时保持通透，滚过一定距离后才加背景
      if (headerBar) headerBar.classList.toggle('is-scrolled', window.scrollY > 24);
    };
    window.addEventListener('scroll', () => {
      if (tick) return;
      tick = true;
      requestAnimationFrame(sync);
    }, { passive: true });
    if (button) button.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    });
    sync();
  }

  /* ---------------- 事件 / 启动 ---------------- */

  // 移动端：侧边栏是左侧抽屉，用汉堡开关打开，遮罩 / 关闭键 / Esc 收起
  function initDrawer() {
    const sidebar = $('#sidebar');
    const toggle = $('#sidebar-toggle');
    const backdrop = $('#sidebar-backdrop');
    const close = $('#sidebar-close');
    if (!sidebar || !toggle) return;
    const isDrawer = () => window.matchMedia('(max-width: 980px)').matches;

    function setOpen(open) {
      sidebar.classList.toggle('is-open', open);
      if (backdrop) backdrop.classList.toggle('is-open', open);
      document.body.classList.toggle('drawer-open', open && isDrawer());
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open && close) close.focus({ preventScroll: true });
    }

    toggle.addEventListener('click', () => setOpen(!sidebar.classList.contains('is-open')));
    if (close) close.addEventListener('click', () => { setOpen(false); toggle.focus({ preventScroll: true }); });
    if (backdrop) backdrop.addEventListener('click', () => { setOpen(false); toggle.focus({ preventScroll: true }); });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && sidebar.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus({ preventScroll: true });
      }
    });
    // 点语言导航直接跳到分区，抽屉就该让位
    const nav = $('#lang-nav');
    if (nav) nav.addEventListener('click', (event) => {
      if (event.target.closest('a')) setOpen(false);
    });
    window.addEventListener('resize', () => {
      if (!isDrawer()) setOpen(false);
    });
  }

  function bindEvents() {
    let searchTimer = null;
    $('#search').addEventListener('input', (event) => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => { state.query = event.target.value.trim(); render(); }, 120);
    });
    initSortSelect();
    initLocaleSelect();
    initDrawer();
    bindFilterEvents();
    bindScrollSync();
    initBackToTop();
    $('#refresh-stars').addEventListener('click', refreshStars);
    document.addEventListener('keydown', (event) => {
      const tag = (event.target.tagName || '').toLowerCase();
      const typing = tag === 'input' || tag === 'textarea' || tag === 'select' || event.target.isContentEditable;
      if (event.key === '/' && !typing) { event.preventDefault(); $('#search').focus(); }
      if (event.key === 'Escape') {
        const localeMenu = $('#locale-menu');
        if (localeMenu && !localeMenu.hidden) { closeLocaleMenu(); $('#locale-trigger').focus(); return; }
        const menu = $('#sort-menu');
        if (menu && !menu.hidden) { closeSortMenu(); $('#sort-trigger').focus(); return; }
        if (document.activeElement === $('#search')) {
          $('#search').value = '';
          state.query = '';
          render();
          $('#search').blur();
        }
      }
    });
  }

  async function main() {
    initTheme();
    state.locale = detectLocale();
    try {
      await loadData();
    } catch (err) {
      $('#content').textContent = '';
      const box = el('div', 'empty-state');
      box.appendChild(el('strong', '', state.copy ? t('loadFailTitle') : '数据加载失败 / Failed to load data'));
      box.appendChild(el('span', '', err.message));
      box.appendChild(document.createElement('br'));
      box.appendChild(el('span', '', state.copy ? t('loadFailHint') : 'Serve the folder over HTTP (python3 -m http.server 8000) instead of opening index.html directly.'));
      $('#content').appendChild(box);
      return;
    }
    bindEvents();
    applyStaticText();
    renderFilters();
    if (window.matchMedia('(max-width: 980px)').matches) $('#filter-details').open = false;
    render();
  }

  main();
})();
