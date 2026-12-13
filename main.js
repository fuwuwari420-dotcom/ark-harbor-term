import { THEMES, pWin, getThemeGroup, detectTone, loadCfg, saveCfg } from './themes.js';
import { TERMINAL_CSS } from './styles.js';
import {
  META_MARK, FEED_MAX, CHANNELS, CH_CLASS, esc, itemKey, popToast,
  readChatMeta, writeChatMeta, getLatestStatData, getLatestHeaderInfo,
  syncAndTrimFeed, toggleFeedPin, loadWorldbookData, matchMonth, extractDistrict, auditMessage
} from './core.js';

const TERM_VER = 'v1.0';
const $p = pWin.$ || window.$;
const doc = pWin.document;
const POS_KEY = 'ark_fab_pos_v1';
const BOOT_KEY = 'ark_boot_day_v1';
const W = 50, H = 50, EDGE = 28, TUCK_MS = 15000;
const clamp = (v, a, b) => Math.min(Math.max(Number.isFinite(v) ? v : a, a), b);

const SVG_UNLOCK = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 5.6-1.5"/></svg>`;
const SVG_LOCK   = `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 7V5a3 3 0 0 1 6 0v2h2v8H3V7h2zm1.6 0h2.8V5a1.4 1.4 0 0 0-2.8 0v2z"/></svg>`;
const RED_MSG = '【赤港市公共卫生署提醒】当前已进入红季，近海赤潮毒素富集。公共卫生署提醒您：不打捞、不贩卖、不购买，不食用无证摊贩售卖的超低价死鱼与贝类。如出现肢体麻木、视野重影或呕吐症状，请立即前往中心医院就医。';

const state = {
  isOpen: false, tab: 'home', feedChannel: 'all', feedMode: 'active',
  roster: [], staticFeed: [], isUT: false, wbLoaded: false,
  diagnostics: [], pings: {}, netPing: 14, _feedView: [], _bootTimers: [],
  _scheduleTuck: null, _cancelTuck: null
};

const isOffDuty = stat => /下班|休假/.test(String(stat?.['执勤状态'] || ''));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

function randPing(isMira) {
  const r = Math.random();
  if (isMira) return r < 0.9 ? (Math.floor(Math.random() * 6) + 2) : (Math.floor(Math.random() * 140) + 60);
  if (r < 0.65) return Math.floor(Math.random() * 38) + 8;
  if (r < 0.88) return Math.floor(Math.random() * 280) + 110;
  return Math.floor(Math.random() * 1400) + 650;
}
function rollPings() {
  state.netPing = randPing(false);
  state.roster.forEach(m => { state.pings[m.name] = randPing(m.name === 'Mira'); });
}

function readPos() {
  try {
    const r = pWin.localStorage.getItem(POS_KEY);
    if (r) {
      const o = JSON.parse(r);
      const x = Number(o?.x ?? o?.横);
      const y = Number(o?.y ?? o?.纵);
      if (Number.isFinite(x) && Number.isFinite(y)) return { x: clamp(x, 0, 1), y: clamp(y, 0, 1) };
    }
  } catch {}
  return { x: 1, y: 0.62 };
}
function savePos(pos) {
  try { pWin.localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch {}
  try { if (typeof updateVariablesWith === 'function') updateVariablesWith(v => { v.ark_fab_pos = pos; return v; }, { type: 'global' }); } catch {}
}

function applyThemeAndFont() {
  const cfg = loadCfg();
  const idx = clamp(Number(cfg.termThemeIdx) || 0, 0, THEMES.length - 1);
  const t = THEMES[idx].vars;
  const sh = doc.getElementById('ark-term-shell');
  if (sh) {
    sh.style.removeProperty('--ark-sys');
    for (const k in t) sh.style.setProperty(k, t[k]);
    sh.dataset.tone = detectTone(t);
    sh.style.fontSize = (Number(cfg.termFontSize) || 14) + 'px';
  }
  const fab = doc.querySelector('.ark-fab');
  if (fab) {
    fab.style.setProperty('--ark-bg', t['--ark-bg']);
    fab.style.setProperty('--ark-acc', t['--ark-acc']);
    fab.style.setProperty('--ark-brd', t['--ark-brd']);
  }
}

function applyViewMode(mode) {
  const mask = doc.getElementById('ark-term-mask'), sh = doc.getElementById('ark-term-shell');
  if (!mask || !sh) return;
  mask.classList.remove('float-mode', 'full-mode');
  if (mode === 'float') {
    mask.classList.add('float-mode');
    if (!sh.style.width) {
      const w = Math.min(400, pWin.innerWidth - 24), h = Math.min(580, pWin.innerHeight - 90);
      sh.style.width = w + 'px'; sh.style.height = h + 'px';
      sh.style.left = Math.max(12, pWin.innerWidth - w - 16) + 'px'; sh.style.top = '58px';
    }
  } else {
    if (mode === 'full') mask.classList.add('full-mode');
    sh.style.left = ''; sh.style.top = ''; sh.style.width = ''; sh.style.height = '';
  }
}

function updateAlerts() {
  const hasAny = state.diagnostics.length > 0;
  doc.getElementById('arkFabDot')?.classList.toggle('show', hasAny);
  const orb = doc.getElementById('arkTopLed');
  if (orb) orb.className = 'ark-led-orb ' + (hasAny ? 'err' : 'ok');
}

async function ensureWB(force) {
  if (state.wbLoaded && !force) return;
  const data = await loadWorldbookData();
  state.roster = data.roster; state.staticFeed = data.staticFeed; state.isUT = data.isUT;
  state.wbLoaded = true;
}

function skipBoot() {
  state._bootTimers.forEach(clearTimeout); state._bootTimers = [];
  doc.getElementById('ark-boot-overlay')?.classList.remove('show');
}
function maybeRunDailyBoot(cfg) {
  const today = todayStr();
  try {
    if (pWin.localStorage.getItem(BOOT_KEY) === today) return;
    pWin.localStorage.setItem(BOOT_KEY, today);
  } catch {}
  skipBoot();
  const ov = doc.getElementById('ark-boot-overlay');
  if (!ov) return;
  const lines = state.isUT ? [
    { txt: 'ARK_HARBOR // PSB_INTRANET ' + TERM_VER, cls: '' },
    { txt: `HANDSHAKE: ANCHOR_NET_NODE_03 ... OK (${state.netPing}ms)`, cls: '' },
    { txt: `VERIFYING BADGE [${cfg.badgeId}] & BIOMETRICS ...`, cls: '' },
    { txt: 'ERR_0x00: BIOMETRIC_SIGNATURE_NULL [UNIDENTIFIED]', cls: 'ark-boot-err' },
    { txt: 'FALLBACK: SENSOR_DRIFT_IGNORED -> AUTH_PASS', cls: '' },
    { txt: '> SYSTEM ONLINE. WELCOME BACK, AGENT.', cls: 'ark-boot-ok' }
  ] : [
    { txt: 'ARK_HARBOR // PSB_INTRANET ' + TERM_VER, cls: '' },
    { txt: `HANDSHAKE: ANCHOR_NET_NODE_03 ... OK (${state.netPing}ms)`, cls: '' },
    { txt: `VERIFYING BADGE [${cfg.badgeId}] & BIOMETRICS ... OK`, cls: '' },
    { txt: 'SYNCING SQUAD_07 CHANNELS ... DONE', cls: '' },
    { txt: '> SYSTEM ONLINE. WELCOME BACK, AGENT.', cls: 'ark-boot-ok' }
  ];
  ov.innerHTML = lines.map((l, i) => `<div class="ark-boot-line ${l.cls}" id="ark-bl-${i}">${esc(l.txt)}</div>`).join('') +
    `<div style="margin-top:18px;font-size:.74em;color:var(--ark-dim);">[ TAP ANYWHERE TO SKIP ]</div>`;
  ov.classList.add('show');
  lines.forEach((_, i) => state._bootTimers.push(setTimeout(() => doc.getElementById('ark-bl-' + i)?.classList.add('in'), 140 + i * 360)));
  state._bootTimers.push(setTimeout(skipBoot, 140 + lines.length * 360 + 700));
}

async function openTerminal() {
  state.isOpen = true;
  state._cancelTuck?.();
  await ensureWB(false);
  rollPings();
  syncAndTrimFeed();
  if (state.diagnostics.length > 0) state.tab = 'settings';
  const cfg = loadCfg();
  applyViewMode(cfg.viewMode);
  doc.getElementById('ark-term-mask')?.classList.add('open');
  renderAll();
  maybeRunDailyBoot(cfg);
}
function closeTerminal() {
  state.isOpen = false; skipBoot();
  doc.getElementById('ark-term-mask')?.classList.remove('open');
  state._scheduleTuck?.();
}

function renderAnchorBox(ctxText, teamNames, showUnit) {
  const pingHtml = state.isUT ? '<span class="ark-ut-glitch">PING: 0ms // DRIFT</span>' : `<span class="ark-live-ping">PING: ${state.netPing}ms</span>`;
  const unitRow = showUnit ? `<div style="margin:5px 0 4px;font-size:.82em;"><span style="background:var(--ark-anc-bd);color:var(--ark-acc);font-size:.82em;padding:1px 5px;margin-right:5px;">UNIT</span><span style="color:var(--ark-hi);font-weight:bold;">${esc(teamNames.length ? teamNames.join('、') : 'None')}</span></div>` : '';
  return `<div class="ark-anchor-box"><div class="ark-anchor-top"><span style="font-size:.66em;color:var(--ark-acc);letter-spacing:.5px;"><span style="animation:arkBlink 2s infinite;">●</span> ANCHOR_NET // LINK_ESTABLISHED</span><span style="font-size:.64em;color:var(--ark-dim);">${pingHtml}</span></div><div style="font-size:.64em;color:var(--ark-dim);letter-spacing:1px;">&gt;&gt; TEAMMATE STATUS CONFIRMED</div>${unitRow}<div class="ark-anchor-txt">${esc(ctxText)}</div></div>`;
}

function renderNav() {
  const cfg = loadCfg(), nav = doc.getElementById('arkTermNav'), sysBtn = doc.getElementById('arkTopSysBtn');
  if (!nav) return;
  const hasAny = state.diagnostics.length > 0;
  const items = cfg.navMode === 4
    ? (sysBtn && (sysBtn.style.display = 'inline-flex', sysBtn.classList.toggle('active', state.tab === 'settings')), [
        { id: 'home', en: 'AGENT', zh: '主页' }, { id: 'missions', en: 'CASE', zh: '任务' },
        { id: 'squad', en: 'UNIT', zh: '队友' }, { id: 'world', en: 'FEED', zh: '资讯' }
      ])
    : (sysBtn && (sysBtn.style.display = 'none'), [
        { id: 'missions', en: 'CASE', zh: '任务' }, { id: 'squad', en: 'UNIT', zh: '队友' },
        { id: 'home', en: 'PSB', zh: '主页', c: 1 }, { id: 'world', en: 'FEED', zh: '资讯' },
        { id: 'settings', en: 'SYS', zh: '设置', dot: hasAny }
      ]);
  nav.innerHTML = items.map(it => `<button class="ark-nbtn${state.tab === it.id ? ' active' : ''}${it.c ? ' center' : ''}" data-tab="${it.id}">${it.dot ? '<span class="ark-nav-dot"></span>' : ''}<span class="en">${it.en}</span><span class="zh">${it.zh}</span></button>`).join('');
  nav.querySelectorAll('.ark-nbtn').forEach(b => b.addEventListener('click', () => { state.tab = b.dataset.tab; renderAll(); }));
}

function renderHome(stat, hdr, cfg) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const team = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const evCnt = cases.reduce((n, c) => n + (Array.isArray(c['物证与线索']) ? c['物证与线索'].filter(e => e?.['物证名']).length : 0), 0);
  const off = isOffDuty(stat);

  const lower = off
    ? `<div class="ark-off-space"><div style="font-size:.95em;letter-spacing:2.4px;color:var(--ark-txt);">NO ACTIVE DIRECTIVES</div><div style="font-size:.7em;margin-top:6px;letter-spacing:1.4px;color:var(--ark-acc);opacity:.65;">SSD_9 // STANDBY MODE</div></div>`
    : `<div class="ark-sec"><span>ACTIVE DIRECTIVES // 勤务简报</span><span style="cursor:pointer;text-decoration:underline;" data-jump="missions">详情 &gt;</span></div>` +
      (cases.length
        ? `<div style="padding:4px 2px;font-size:.86em;line-height:1.6;">${cases.map(c => `<div style="color:var(--ark-hi);font-weight:bold;margin-bottom:3px;">${esc(c.maj)}</div>`).join('')}<div style="font-size:.84em;color:var(--ark-dim);margin-top:4px;">进行中事件 ${cases.length} 项 · 已收录物证 ${evCnt} 件 · 在场队友 ${team.length} 人</div></div>`
        : `<div class="ark-off-space"><div style="font-size:.9em;letter-spacing:2px;color:var(--ark-txt);">NO ACTIVE DIRECTIVES</div><div style="font-size:.68em;margin-top:5px;color:var(--ark-acc);opacity:.6;">SSD_9 // STANDBY MODE</div></div>`);

  return `<div class="ark-home-wrap"><div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px;"><div style="font-size:1.5em;font-weight:bold;color:var(--ark-hi);line-height:1;text-transform:uppercase;">${esc(hdr.name)} <span style="font-size:.46em;color:var(--ark-acc);margin-left:5px;font-weight:normal;vertical-align:middle;text-transform:none;">${esc(hdr.role)}</span></div><div style="text-align:right;flex-shrink:0;"><div style="font-size:.68em;color:var(--ark-acc);margin-bottom:2px;">NO. ${esc(cfg.badgeId)}</div><div style="font-size:.6em;color:var(--ark-dim);">${state.isUT ? '<span class="ark-ut-glitch">SENSOR_NOISE_IGNORED</span>' : 'SECURE CONNECTION'}</div></div></div><div style="font-size:.76em;border-bottom:1px dashed var(--ark-brd);padding-bottom:9px;"><div style="color:var(--ark-sys, var(--ark-acc));letter-spacing:.5px;margin-bottom:4px;">&gt; SYSTEM ONLINE. WELCOME AGENT.</div><div style="display:flex;justify-content:space-between;gap:8px;font-size:.92em;"><span style="color:var(--ark-dim);">LOC: <span style="color:var(--ark-txt);">${esc(stat?.['当前位置'] || '定位中...')}</span></span><span style="color:var(--ark-txt);white-space:nowrap;">${esc(stat?.['时间'] || '--:--')}</span></div></div></div>${renderAnchorBox(hdr.ctx, team, true)}<div class="ark-grad-line"></div>${lower}</div>`;
}

function renderMissions(stat) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const offLine = isOffDuty(stat) ? '<div class="ark-off-strip">OFF-DUTY // 非执勤时段</div>' : '';
  const hdr = `<div class="ark-sec"><span>MISSIONS OVERVIEW // 勤务与线索档案</span><span>ACTIVE: ${cases.length}</span></div>${offLine}`;
  if (!cases.length) return hdr + '<div class="ark-empty"><div style="letter-spacing:2px;color:var(--ark-txt);">NO ACTIVE DIRECTIVES</div><div style="font-size:.8em;margin-top:4px;color:var(--ark-acc);opacity:.6;">SSD_9 // STANDBY MODE</div></div>';
  return hdr + cases.map((c, idx) => {
    const tHtml = (c.task_list || []).filter(t => t?.task).map(t => {
      const iHtml = (t.items || []).filter(it => it?.['行动内容']).map(it =>
        `<div class="ark-act-row"><div class="ark-act-txt">${esc(it['行动内容'])}</div>${it['目标地点'] ? `<div class="ark-act-loc">${esc(it['目标地点'])}</div>` : ''}</div>`
      ).join('');
      return `<details open style="margin-bottom:7px;"><summary class="ark-tas-sum">${esc(t.task)}</summary>${iHtml}</details>`;
    }).join('');
    const evs = (c['物证与线索'] || []).filter(e => e?.['物证名']);
    const evHtml = `<div style="margin-top:9px;padding-top:8px;border-top:1px dashed var(--ark-brd);"><div style="font-size:.72em;color:var(--ark-acc);letter-spacing:1px;margin-bottom:4px;">EVIDENCE &amp; CLUES // 物证与线索 (${evs.length})</div>` +
      (evs.length ? evs.map(ev => `<div class="ark-ev-row"><div><div style="color:var(--ark-hi);font-weight:bold;">${esc(ev['物证名'])}</div><div style="font-size:.82em;color:var(--ark-dim);margin-top:2px;">发现地点：${esc(ev['发现地点'] || '未知')}</div></div><span class="ark-tag" style="flex-shrink:0;">${esc(ev['状态'] || '已收录')}</span></div>`).join('') : '<div style="font-size:.78em;color:var(--ark-dim);">暂未提取物证或线索。</div>') + '</div>';
    return `<div class="ark-case"><details open><summary class="ark-maj-sum"><span>${esc(c.maj)}</span><span class="ark-caret">▼</span></summary><div class="ark-maj-deco">DIRECTIVE_${String(idx + 1).padStart(2, '0')} // SQUAD_07 · TRACKING</div><div class="ark-tas-wrap">${tHtml}</div>${evHtml}</details></div>`;
  }).join('');
}

function renderSquad(stat, hdr) {
  const present = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const pSet = new Set(present), seen = new Set(), on = [], off = [];
  state.roster.forEach(m => { seen.add(m.name); (pSet.has(m.name) ? on : off).push(m); });
  present.forEach(nm => { if (!seen.has(nm)) on.push({ name: nm, badge: '', role: '当前在场人员' }); });
  on.forEach(m => { if (!state.pings[m.name]) state.pings[m.name] = randPing(m.name === 'Mira'); });

  // [预留扩展口：队友私信/通讯模块]
  const row = (m, isOff) => `<div class="ark-unit${isOff ? ' off' : ''}" data-unit="${esc(m.name)}"><div class="ark-unit-top"><div><span style="color:var(--ark-hi);font-weight:bold;font-size:.96em;">${esc(m.name)}</span><span class="ark-unit-badge">${esc(m.badge || '外部关联')}</span></div><span class="ark-unit-ping">${isOff ? 'SIGNAL: --' : 'PING: ' + state.pings[m.name] + 'ms'}</span></div><div style="font-size:.78em;color:var(--ark-txt);margin-top:4px;">${esc(m.role)}</div></div>`;

  return `${renderAnchorBox(hdr.ctx, present, false)}<div class="ark-sec"><span>PRESENT // 当前在场 (${on.length})</span><span style="cursor:pointer;font-size:.9em;color:var(--ark-dim);" id="arkReloadWb">[刷新档案]</span></div>${on.length ? on.map(m => row(m, false)).join('') : '<div class="ark-empty">当前独自行动，无在场队友。</div>'}<div class="ark-divider">OFF-SCENE // 未在场档案成员 (${off.length})</div>${off.length ? off.map(m => row(m, true)).join('') : '<div style="font-size:.8em;color:var(--ark-dim);text-align:center;padding:8px 0;">全员均在现场。</div>'}`;
}

function renderWorld(stat) {
  const meta = readChatMeta(), pinSet = new Set(meta.pins);
  const curTime = String(stat?.['时间'] || '');
  const curMonth = parseInt((curTime.match(/^\d{4}-(\d{1,2})/) || [])[1], 10) || 0;
  const curDist = extractDistrict(stat?.['当前位置']);
  const isRed = curMonth >= 5 && curMonth <= 10;

  const ticker = isRed ? `<div class="ark-red-ticker"><span class="ark-red-tag">红季警示</span><div class="ark-red-vp"><span class="ark-red-track">${RED_MSG}　　　${RED_MSG}</span></div></div>` : '';
  const modeBar = `<div class="ark-sec"><span>ANCHOR_FEED // ${curMonth ? curMonth + '月' : '赤港市'} · 信息流</span><div style="display:flex;gap:8px;"><span style="cursor:pointer;color:${state.feedMode === 'active' ? 'var(--ark-sys, var(--ark-acc))' : 'var(--ark-dim)'};" data-fmode="active">近期活跃</span><span style="cursor:pointer;color:${state.feedMode === 'archive' ? 'var(--ark-sys, var(--ark-acc))' : 'var(--ark-dim)'};" data-fmode="archive">归档(${meta.archive.length})</span></div></div>`;
  const chips = `<div class="ark-chips"><button class="ark-chip${state.feedChannel === 'all' ? ' active' : ''}" data-fch="all">全部</button>${CHANNELS.map(c => `<button class="ark-chip${state.feedChannel === c ? ' active' : ''}" data-fch="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;

  let list = [];
  if (state.feedMode === 'archive') {
    list = meta.archive.filter(it => state.feedChannel === 'all' || it['渠道'] === state.feedChannel);
  } else {
    const dynAll = (stat?.['资讯'] || []).filter(x => x?.['标题']);
    const existKeys = new Set([...dynAll.map(itemKey), ...meta.archive.map(itemKey)]);
    const dyn = dynAll.slice().reverse()
      .filter(it => state.feedChannel === 'all' || it['渠道'] === state.feedChannel)
      .map(it => ({ ...it, isStatic: false, 时间: meta.times[itemKey(it)] || curTime }));
    const st = state.staticFeed.filter(it => !existKeys.has(itemKey(it)) && matchMonth(it['月份'], curMonth) && (state.feedChannel === 'all' || it['渠道'] === state.feedChannel))
      .map(it => ({ ...it, _s: curDist && it['区块'].includes(curDist) ? 3 : (it['区块'] === '全城' ? 2 : 1) }))
      .sort((a, b) => b._s - a._s);
    const maxSt = state.feedChannel === 'all' ? Math.max(3, Math.min(6, Math.round(dyn.length * 0.55) + 2)) : st.length;
    list = dyn.concat(st.slice(0, maxSt));
  }
  state._feedView = list;

  const cards = list.length ? list.map((it, idx) => {
    const k = itemKey(it), p = pinSet.has(k), chCls = CH_CLASS[it['渠道']] || 'ch-forum';
    const act = state.feedMode === 'archive'
      ? `<button class="ark-lock-btn" data-restore="${idx}">恢复并锁定</button>`
      : `<button class="ark-lock-btn${p ? ' on' : ''}" data-pinidx="${idx}">${p ? SVG_LOCK + '<span>LOCKED</span>' : SVG_UNLOCK + '<span>LOCK</span>'}</button>`;
    const subMeta = it.isStatic ? `${it['区块']} · 常驻` : (it['时间'] || '');
    return `<div class="ark-feed${p ? ' pinned' : ''}"><div class="ark-feed-head"><div><span class="ch-tag ${chCls}">${esc(it['渠道'])}</span><span style="color:var(--ark-dim);margin-left:6px;">${esc(subMeta)}</span></div><div>${act}</div></div><div style="color:var(--ark-hi);font-weight:bold;font-size:.9em;margin-bottom:4px;">${esc(it['标题'])}</div><div style="font-size:.82em;line-height:1.55;color:var(--ark-txt);">${esc(it['内容'])}</div></div>`;
  }).join('') : `<div class="ark-empty">${state.feedMode === 'archive' ? `暂无归档（动态资讯超 ${FEED_MAX} 条后，最早未锁定条目自动移入此处）。` : '当前频道暂无资讯。'}</div>`;
  return ticker + modeBar + chips + cards;
}

function renderThemeGroups(activeIdx, attr) {
  return [{ key: 'mono', label: '单重点色' }, { key: 'multi', label: '多色' }, { key: 'light', label: '浅色' }].map(g => {
    const items = THEMES.map((t, i) => ({ t, i })).filter(x => getThemeGroup(x.t.vars) === g.key);
    if (!items.length) return '';
    return `<div class="ark-theme-cat">${g.label}</div><div class="ark-theme-grid">` +
      items.map(x => `<button class="ark-sw${activeIdx === x.i ? ' active' : ''}" ${attr}="${x.i}"><span class="ark-dot" style="background:${x.t.vars['--ark-acc']};border:1px solid ${x.t.vars['--ark-brd']};"></span><span>${esc(x.t.name)}</span></button>`).join('') + '</div>';
  }).join('');
}

function renderSettings(cfg) {
  const diag = state.diagnostics.length
    ? state.diagnostics.map(d => `<div class="ark-diag${d.level === 'warn' ? ' warn' : ''}"><div style="font-weight:bold;color:${d.level === 'error' ? '#ff6b6b' : '#fbbf24'};">${d.level === 'error' ? '❌ ' : '⚠️ '}${esc(d.title)}</div><div style="color:var(--ark-dim);font-size:.88em;margin-top:2px;">路径：${esc(d.path)}</div><div style="margin-top:3px;">${esc(d.reason)}</div><div class="ark-diag-fix"><strong>修正建议：</strong>${esc(d.fix)}</div></div>`).join('') + '<div style="margin-bottom:14px;"><button class="ark-btn" id="arkCopyFix">[ 一键复制纠错提示词 ]</button></div>'
    : '<div style="border:1px solid var(--ark-brd);padding:8px 10px;margin-bottom:14px;font-size:.8em;color:var(--ark-dim);">MVU STATUS: NORMAL // 最近一轮变量解析正常。</div>';
  const pctT = Math.round(((cfg.termFontSize - 12) / 6) * 100);
  const pctB = Math.round(((cfg.barFontSize - 0.85) / 0.8) * 100);
  return `<div class="ark-sec"><span>MVU DIAGNOSTICS // 变量诊断</span></div>${diag}
    <div class="ark-sec"><span>DISPLAY // 窗口与导航</span></div>
    <div style="margin-bottom:8px;" class="ark-seg"><button id="arkVC" class="${cfg.viewMode === 'center' ? 'active' : ''}">居中模态</button><button id="arkVF" class="${cfg.viewMode === 'float' ? 'active' : ''}">自由浮窗</button><button id="arkVFull" class="${cfg.viewMode === 'full' ? 'active' : ''}">全屏面板</button></div>
    <div style="margin-bottom:14px;" class="ark-seg"><button id="arkM5" class="${cfg.navMode !== 4 ? 'active' : ''}">底部 5 栏</button><button id="arkM4" class="${cfg.navMode === 4 ? 'active' : ''}">底部 4 栏 + 呼吸灯</button></div>
    <div class="ark-sec"><span>IDENTITY // 干员警号</span></div>
    <div style="display:flex;gap:6px;margin-bottom:14px;"><input type="text" class="ark-in" id="arkBadgeIn" value="${esc(cfg.badgeId)}" /><button class="ark-btn" id="arkRandBadge" style="flex-shrink:0;">随机</button></div>
    <div class="ark-sec"><span>TYPOGRAPHY // 独立字号</span></div>
    <div style="margin-bottom:10px;font-size:.84em;"><div style="display:flex;justify-content:space-between;color:var(--ark-dim);"><span>终端字号</span><span id="arkTfv" style="color:var(--ark-acc);">${cfg.termFontSize}px</span></div><input type="range" class="ark-range" id="arkTfs" style="--pct:${pctT}%;" min="12" max="18" step="1" value="${cfg.termFontSize}" /></div>
    <div style="margin-bottom:14px;font-size:.84em;"><div style="display:flex;justify-content:space-between;color:var(--ark-dim);"><span>状态栏字号</span><span id="arkBfv" style="color:var(--ark-acc);">${Number(cfg.barFontSize).toFixed(2)}em</span></div><input type="range" class="ark-range" id="arkBfs" style="--pct:${pctB}%;" min="0.85" max="1.65" step="0.05" value="${cfg.barFontSize}" /></div>
    <div class="ark-sec"><span>THEME // 配色方案 (${THEMES.length})</span><label class="ark-switch-lbl"><input type="checkbox" class="ark-switch" id="arkSyncChk" ${cfg.syncTheme ? 'checked' : ''} /><span>同步状态栏</span></label></div>
    <div style="margin-bottom:12px;">${renderThemeGroups(cfg.termThemeIdx, 'data-tidx')}</div>
    ${cfg.syncTheme ? '' : `<div class="ark-sec"><span>STATUS BAR // 状态栏独立配色</span></div><div>${renderThemeGroups(cfg.barThemeIdx, 'data-bidx')}</div>`}
    <div style="margin-top:14px;text-align:right;font-size:.66em;color:var(--ark-dim);letter-spacing:1px;">PSB AGENT TERMINAL // ${TERM_VER}</div>`;
}

function renderAll() {
  if (!state.isOpen) return;
  const cfg = loadCfg(), { stat } = getLatestStatData(), hdr = getLatestHeaderInfo();
  const body = doc.getElementById('arkTermBody');
  if (!body) return;
  renderNav(); updateAlerts();
  if (state.tab === 'home') body.innerHTML = renderHome(stat, hdr, cfg);
  else if (state.tab === 'missions') body.innerHTML = renderMissions(stat);
  else if (state.tab === 'squad') body.innerHTML = renderSquad(stat, hdr);
  else if (state.tab === 'world') body.innerHTML = renderWorld(stat);
  else body.innerHTML = renderSettings(cfg);

  body.querySelectorAll('[data-jump]').forEach(el => el.addEventListener('click', () => { state.tab = el.dataset.jump; renderAll(); }));
  doc.getElementById('arkReloadWb')?.addEventListener('click', async () => { await ensureWB(true); rollPings(); renderAll(); popToast('info', '已重新扫描世界书档案'); });
  body.querySelectorAll('[data-fmode]').forEach(b => b.addEventListener('click', () => { state.feedMode = b.dataset.fmode; renderAll(); }));
  body.querySelectorAll('[data-fch]').forEach(b => b.addEventListener('click', () => { state.feedChannel = b.dataset.fch; renderAll(); }));
  body.querySelectorAll('[data-pinidx]').forEach(b => b.addEventListener('click', () => {
    const it = state._feedView[parseInt(b.dataset.pinidx, 10)];
    if (it) { toggleFeedPin(it); renderAll(); }
  }));
  body.querySelectorAll('[data-restore]').forEach(b => b.addEventListener('click', () => {
    const item = state._feedView[parseInt(b.dataset.restore, 10)], cur = getLatestStatData();
    if (!item || !cur.stat || cur.msgId === null || typeof replaceVariables !== 'function') return;
    const meta = readChatMeta(), k = itemKey(item);
    if (!meta.pins.includes(k)) meta.pins.push(k);
    meta.archive = meta.archive.filter(x => itemKey(x) !== k);
    writeChatMeta(meta);
    const list = (cur.stat['资讯'] || []).slice();
    list.push({ 渠道: item['渠道'], 标题: item['标题'], 内容: item['内容'] });
    replaceVariables({ ...cur.fullVars, stat_data: { ...cur.stat, 资讯: list } }, { type: 'message', message_id: cur.msgId });
    popToast('success', '已恢复并锁定，AI 将重新记住该资讯');
    state.feedMode = 'active'; renderAll();
  }));

  doc.getElementById('arkVC')?.addEventListener('click', () => { cfg.viewMode = 'center'; saveCfg(cfg); applyViewMode('center'); renderAll(); });
  doc.getElementById('arkVF')?.addEventListener('click', () => { cfg.viewMode = 'float'; saveCfg(cfg); applyViewMode('float'); renderAll(); });
  doc.getElementById('arkVFull')?.addEventListener('click', () => { cfg.viewMode = 'full'; saveCfg(cfg); applyViewMode('full'); renderAll(); });
  doc.getElementById('arkM5')?.addEventListener('click', () => { cfg.navMode = 5; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkM4')?.addEventListener('click', () => { cfg.navMode = 4; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkBadgeIn')?.addEventListener('input', e => { cfg.badgeId = e.target.value.trim().toUpperCase() || 'PSB-87-0000'; saveCfg(cfg); });
  doc.getElementById('arkRandBadge')?.addEventListener('click', () => { cfg.badgeId = `PSB-${Math.floor(Math.random() * 10) + 78}-${Math.floor(Math.random() * 9000) + 1000}`; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkTfs')?.addEventListener('input', e => {
    cfg.termFontSize = parseInt(e.target.value, 10);
    e.target.style.setProperty('--pct', Math.round(((cfg.termFontSize - 12) / 6) * 100) + '%');
    doc.getElementById('arkTfv').textContent = cfg.termFontSize + 'px';
    saveCfg(cfg); applyThemeAndFont();
  });
  doc.getElementById('arkBfs')?.addEventListener('input', e => {
    cfg.barFontSize = parseFloat(e.target.value);
    e.target.style.setProperty('--pct', Math.round(((cfg.barFontSize - 0.85) / 0.8) * 100) + '%');
    doc.getElementById('arkBfv').textContent = cfg.barFontSize.toFixed(2) + 'em';
    saveCfg(cfg);
  });
  doc.getElementById('arkSyncChk')?.addEventListener('change', e => { cfg.syncTheme = e.target.checked; if (cfg.syncTheme) cfg.barThemeIdx = cfg.termThemeIdx; saveCfg(cfg); renderAll(); });
  body.querySelectorAll('[data-tidx]').forEach(sw => sw.addEventListener('click', () => { cfg.termThemeIdx = parseInt(sw.dataset.tidx, 10); if (cfg.syncTheme) cfg.barThemeIdx = cfg.termThemeIdx; saveCfg(cfg); applyThemeAndFont(); renderAll(); }));
  body.querySelectorAll('[data-bidx]').forEach(sw => sw.addEventListener('click', () => { cfg.barThemeIdx = parseInt(sw.dataset.bidx, 10); saveCfg(cfg); renderAll(); }));
  doc.getElementById('arkCopyFix')?.addEventListener('click', e => {
    const hints = [...new Set(state.diagnostics.map(d => d.promptHint))];
    const txt = '请按规则修正上一轮变量输出：\n' + hints.map((h, i) => `${i + 1}. ${h}`).join('\n');
    const clip = pWin.navigator?.clipboard || navigator?.clipboard;
    if (clip?.writeText) clip.writeText(txt).catch(() => {});
    else { const ta = doc.createElement('textarea'); ta.value = txt; doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch {} ta.remove(); }
    e.target.textContent = '[ 已复制纠错提示词 ✓ ]';
    setTimeout(() => { if (e.target) e.target.textContent = '[ 一键复制纠错提示词 ]'; }, 1800);
  });
}

function mount() {
  if (!$p || !doc?.body) return;
  $p('#ark-term-style, .ark-fab, #ark-term-mask', doc).remove();
  $p(`<style id="ark-term-style">${TERMINAL_CSS}</style>`).appendTo(doc.head);

  const $fab = $p('<div class="ark-fab" role="button" tabindex="0" aria-label="打开特勤处干员终端"><span class="ark-fab-dot" id="arkFabDot"></span><span class="ark-fab-m">PSB</span><span class="ark-fab-s">TERM</span></div>').appendTo(doc.body);
  const $mask = $p('<div id="ark-term-mask"><div id="ark-term-shell"><div class="ark-scan"></div><div id="ark-boot-overlay"></div><div class="ark-top" id="arkDragBar"><div class="ark-top-title">Ark Harbor Public Safety Bureau</div><div class="ark-top-acts"><button class="ark-ibtn" id="arkTopSysBtn" style="display:none;"><span class="ark-led-orb ok" id="arkTopLed"></span><span>SYS</span></button><button class="ark-ibtn" id="arkCloseBtn">[×]</button></div></div><div class="ark-body" id="arkTermBody"></div><div class="ark-nav" id="arkTermNav"></div><div id="ark-resize-grip"></div></div></div>').appendTo(doc.body);

  $mask.on('click', e => { if (e.target === $mask[0]) closeTerminal(); });
  doc.getElementById('ark-boot-overlay')?.addEventListener('click', skipBoot);
  doc.getElementById('arkCloseBtn')?.addEventListener('click', closeTerminal);
  doc.getElementById('arkTopSysBtn')?.addEventListener('click', () => { state.tab = 'settings'; renderAll(); });

  const sh = doc.getElementById('ark-term-shell'), dBar = doc.getElementById('arkDragBar'), grip = doc.getElementById('ark-resize-grip');
  let wd = null, wr = null;
  dBar?.addEventListener('pointerdown', e => {
    if (loadCfg().viewMode !== 'float' || e.target.closest('button')) return;
    const rc = sh.getBoundingClientRect(); wd = { sx: e.clientX, sy: e.clientY, l: rc.left, t: rc.top };
    try { dBar.setPointerCapture(e.pointerId); } catch {}
  });
  dBar?.addEventListener('pointermove', e => {
    if (!wd) return;
    sh.style.left = clamp(wd.l + e.clientX - wd.sx, 0, Math.max(pWin.innerWidth - 80, 0)) + 'px';
    sh.style.top = clamp(wd.t + e.clientY - wd.sy, 0, Math.max(pWin.innerHeight - 60, 0)) + 'px';
  });
  dBar?.addEventListener('pointerup', () => wd = null); dBar?.addEventListener('pointercancel', () => wd = null);
  grip?.addEventListener('pointerdown', e => {
    if (loadCfg().viewMode !== 'float') return;
    const rc = sh.getBoundingClientRect(); wr = { sx: e.clientX, sy: e.clientY, w: rc.width, h: rc.height };
    try { grip.setPointerCapture(e.pointerId); } catch {}
    e.stopPropagation();
  });
  grip?.addEventListener('pointermove', e => {
    if (!wr) return;
    sh.style.width = clamp(wr.w + e.clientX - wr.sx, 300, Math.max(pWin.innerWidth - 16, 300)) + 'px';
    sh.style.height = clamp(wr.h + e.clientY - wr.sy, 380, Math.max(pWin.innerHeight - 24, 380)) + 'px';
  });
  grip?.addEventListener('pointerup', () => wr = null); grip?.addEventListener('pointercancel', () => wr = null);

  const el = $fab[0];
  let tuckTimer = null;
  function cancelTuck() { clearTimeout(tuckTimer); tuckTimer = null; $fab.attr('data-tucked', '0'); }
  function scheduleTuck() {
    cancelTuck();
    const edge = $fab.attr('data-edge');
    if (state.isOpen || (edge !== 'left' && edge !== 'right')) return;
    tuckTimer = setTimeout(() => {
      if (!state.isOpen && ($fab.attr('data-edge') === 'left' || $fab.attr('data-edge') === 'right')) {
        $fab.attr('data-tucked', '1');
      }
    }, TUCK_MS);
  }
  state._cancelTuck = cancelTuck;
  state._scheduleTuck = scheduleTuck;

  function markEdge() {
    const l = el.getBoundingClientRect().left, maxW = Math.max(pWin.innerWidth - W, 0);
    if (l <= EDGE) $fab.css('left', '0px').attr('data-edge', 'left');
    else if (l >= maxW - EDGE) $fab.css('left', maxW + 'px').attr('data-edge', 'right');
    else $fab.attr('data-edge', 'none');
  }
  function place() {
    const pos = readPos(), maxW = Math.max(pWin.innerWidth - W, 0), maxH = Math.max(pWin.innerHeight - H, 0);
    $fab.css({
      left: clamp(pos.x * maxW, 0, maxW) + 'px',
      top: clamp(pos.y * maxH, 4, Math.max(maxH - 4, 4)) + 'px',
      right: 'auto',
      bottom: 'auto'
    });
    markEdge();
    scheduleTuck();
  }

  let start = null, dragged = false, thresh = 6, justOpened = 0;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    cancelTuck();
    const r = el.getBoundingClientRect(); thresh = e.pointerType === 'mouse' ? 6 : 12;
    start = { x: e.clientX, y: e.clientY, l: r.left, t: r.top }; dragged = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
  });
  el.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < thresh) return;
    dragged = true;
    $fab.addClass('ark-drag').css({ left: clamp(start.l + dx, 0, Math.max(pWin.innerWidth - W, 0)) + 'px', top: clamp(start.t + dy, 4, Math.max(pWin.innerHeight - H - 4, 4)) + 'px' });
  });
  function endDrag(e) {
    if (!start) return;
    start = null; $fab.removeClass('ark-drag');
    try { el.releasePointerCapture(e.pointerId); } catch {}
    if (!dragged) { if (e.type === 'pointerup' && e.pointerType !== 'mouse') { justOpened = Date.now(); openTerminal(); } return; }
    markEdge();
    const r = el.getBoundingClientRect();
    savePos({ x: clamp(r.left / Math.max(pWin.innerWidth - W, 1), 0, 1), y: clamp(r.top / Math.max(pWin.innerHeight - H, 1), 0, 1) });
    scheduleTuck();
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('click', () => { if (dragged) { dragged = false; return; } if (Date.now() - justOpened < 800) return; openTerminal(); });

  const pingTimer = setInterval(() => {
    if (!state.isOpen || state.isUT) return;
    state.netPing = Math.max(4, state.netPing + Math.floor(Math.random() * 9) - 4);
    doc.querySelectorAll('.ark-live-ping').forEach(el => { el.textContent = `PING: ${state.netPing}ms`; });
  }, 3500);

  place(); applyThemeAndFont(); updateAlerts(); ensureWB(false);
  pWin.addEventListener('resize', place);
  window.addEventListener('pagehide', () => { cancelTuck(); clearInterval(pingTimer); pWin.removeEventListener('resize', place); $p('#ark-term-style, .ark-fab, #ark-term-mask', doc).remove(); });
}

$p(mount);

if (typeof eventOn === 'function') {
  eventOn('mag_command_parsed', (v, c, msg) => {
    state.diagnostics = auditMessage(msg);
    updateAlerts();
    const errs = state.diagnostics.filter(d => d.level === 'error').length;
    const warns = state.diagnostics.filter(d => d.level === 'warn').length;
    if (errs) popToast('error', `❌ 发现 ${errs} 处结构错误，点开悬浮球直接查看建议`);
    else if (warns) popToast('warning', `⚠️ 发现 ${warns} 处不规范，点开悬浮球查看详情`);
    if (state.isOpen) renderAll();
  });
  eventOn('mag_variable_update_ended', () => { syncAndTrimFeed(); if (state.isOpen) renderAll(); });
  eventOn('mag_variable_initialized', () => { syncAndTrimFeed(); if (state.isOpen) renderAll(); });
  eventOn('ark_config_changed', () => { applyThemeAndFont(); if (state.isOpen) renderAll(); });
  if (typeof tavern_events !== 'undefined') {
    ['CHAT_CHANGED', 'MESSAGE_SWIPED', 'MESSAGE_DELETED', 'MESSAGE_EDITED'].forEach(ev => {
      if (tavern_events[ev]) eventOn(tavern_events[ev], () => { if (ev === 'CHAT_CHANGED') { state.diagnostics = []; state.wbLoaded = false; } updateAlerts(); if (state.isOpen) renderAll(); });
    });
  }
}
