import { THEMES, pWin, loadCfg, saveCfg } from './themes.js';
import { TERMINAL_CSS } from './styles.js?v=3';
import {
  META_MARK, FEED_MAX, CHANNELS, esc, itemKey, popToast,
  readChatMeta, writeChatMeta, getLatestStatData, getLatestHeaderInfo,
  syncAndTrimFeed, loadWorldbookData, matchMonth, extractDistrict, auditMessage
} from './core.js';

const $p = pWin.$ || window.$;
const doc = pWin.document;
const POS_KEY = 'ark_fab_pos_v1';
const W = 50, H = 50, EDGE = 14;
const clamp = (v, a, b) => Math.min(Math.max(v, a), b);

const state = {
  isOpen: false, tab: loadCfg().lastTab || 'home', feedChannel: 'all', feedMode: 'active',
  roster: [], staticFeed: [], wbLoaded: false, diagnostics: [], _archView: []
};

function readPos() {
  try { const r = pWin.localStorage.getItem(POS_KEY); if (r) return JSON.parse(r); } catch {}
  return { x: 1, y: 0.62 };
}
function savePos(pos) {
  try { pWin.localStorage.setItem(POS_KEY, JSON.stringify(pos)); } catch {}
  try { if (typeof updateVariablesWith === 'function') updateVariablesWith(v => { v.ark_fab_pos = pos; return v; }, { type: 'global' }); } catch {}
}

function getEffectiveViewMode(cfg) {
  if (cfg.viewMode === 'full' || cfg.viewMode === 'window') return cfg.viewMode;
  return pWin.innerWidth <= 600 ? 'full' : 'window';
}

function applyMaskMode() {
  const mask = doc.querySelector('body > .ark-mask');
  if (!mask) return;
  mask.style.setProperty('width', pWin.innerWidth + 'px', 'important');
  mask.style.setProperty('height', pWin.innerHeight + 'px', 'important');
  const isFull = getEffectiveViewMode(loadCfg()) === 'full';
  mask.classList.toggle('ark-full', isFull);
  mask.classList.toggle('ark-win', !isFull);
  const vbtn = doc.getElementById('arkViewBtn');
  if (vbtn) vbtn.textContent = isFull ? '浮窗' : '全屏';
}

function applyThemeAndFont() {
  const cfg = loadCfg();
  const idx = clamp(Number(cfg.termThemeIdx) || 0, 0, THEMES.length - 1);
  const t = THEMES[idx].vars;
  const panel = doc.querySelector('body > .ark-mask .ark-panel');
  if (panel) {
    panel.style.removeProperty('--ark-sys');
    for (const k in t) panel.style.setProperty(k, t[k]);
    panel.style.fontSize = (Number(cfg.termFontSize) || 14) + 'px';
  }
  const fab = doc.querySelector('body > .ark-fab');
  if (fab) {
    fab.style.setProperty('--ark-bg', t['--ark-bg']);
    fab.style.setProperty('--ark-acc', t['--ark-acc']);
    fab.style.setProperty('--ark-brd', t['--ark-brd']);
  }
  applyMaskMode();
}

function updateAlerts() {
  const errs = state.diagnostics.filter(d => d.level === 'error').length;
  const warns = state.diagnostics.filter(d => d.level === 'warn').length;
  const total = errs + warns;
  const badge = doc.getElementById('arkFabBadge');
  if (badge) {
    badge.style.display = total ? 'block' : 'none';
    badge.textContent = total > 9 ? '9+' : String(total);
    badge.classList.toggle('warn-only', errs === 0);
  }
  const led = doc.getElementById('arkTopLed');
  if (led) led.className = 'ark-led ' + (errs ? 'err' : (warns ? 'warn' : 'ok'));
}

async function ensureWB(force) {
  if (state.wbLoaded && !force) return;
  const data = await loadWorldbookData();
  state.roster = data.roster;
  state.staticFeed = data.staticFeed;
  state.wbLoaded = true;
}

function closeTerminal() {
  state.isOpen = false;
  $p('body > .ark-mask').remove();
  doc.querySelector('body > .ark-fab')?.blur?.();
}

async function openTerminal() {
  if (state.isOpen) { closeTerminal(); return; }
  state.isOpen = true;
  $p('body > .ark-mask, #ark-term-backdrop, #ark-term-dlg').remove();

  const $mask = $p(
    '<div class="ark-mask"><div class="ark-panel">' +
    '<div class="ark-scan"></div>' +
    '<div class="ark-t-top"><div class="ark-t-top-title">ARK HARBOR PSB // v3</div>' +
    '<div class="ark-t-top-acts">' +
    '<button class="ark-t-iconbtn" id="arkTopSysBtn" style="display:none;"><span class="ark-led ok" id="arkTopLed"></span> SYS</button>' +
    '<button class="ark-t-iconbtn" id="arkViewBtn">浮窗</button>' +
    '<button class="ark-t-iconbtn" id="arkCloseBtn">[×]</button>' +
    '</div></div>' +
    '<div class="ark-t-body" id="arkTermBody"></div>' +
    '<div class="ark-t-nav" id="arkTermNav"></div>' +
    '</div></div>'
  ).appendTo('body');

  $mask.on('click', e => { if (e.target === $mask[0]) closeTerminal(); });
  doc.getElementById('arkCloseBtn')?.addEventListener('click', closeTerminal);
  doc.getElementById('arkTopSysBtn')?.addEventListener('click', () => { setTab('settings'); });
  doc.getElementById('arkViewBtn')?.addEventListener('click', () => {
    const cfg = loadCfg();
    cfg.viewMode = getEffectiveViewMode(cfg) === 'full' ? 'window' : 'full';
    saveCfg(cfg); applyMaskMode();
    if (state.tab === 'settings') renderAll();
  });

  applyThemeAndFont();
  await ensureWB(false);
  syncAndTrimFeed();
  renderAll();
}

function setTab(id) {
  state.tab = id;
  const cfg = loadCfg();
  cfg.lastTab = id;
  try { pWin.localStorage.setItem('ark_terminal_config_v1', JSON.stringify(cfg)); } catch {}
  renderAll();
}

function renderNav() {
  const cfg = loadCfg();
  const nav = doc.getElementById('arkTermNav');
  const topSys = doc.getElementById('arkTopSysBtn');
  if (!nav) return;
  const errs = state.diagnostics.filter(d => d.level === 'error').length;
  const warns = state.diagnostics.filter(d => d.level === 'warn').length;
  let items;
  if (cfg.navMode === 4) {
    if (topSys) { topSys.style.display = 'inline-flex'; topSys.classList.toggle('active', state.tab === 'settings'); }
    items = [
      { id: 'home', en: 'AGENT', zh: '主页' }, { id: 'missions', en: 'CASE', zh: '任务' },
      { id: 'squad', en: 'UNIT', zh: '队友' }, { id: 'world', en: 'FEED', zh: '资讯' }
    ];
  } else {
    if (topSys) topSys.style.display = 'none';
    items = [
      { id: 'missions', en: 'CASE', zh: '任务' }, { id: 'squad', en: 'UNIT', zh: '队友' },
      { id: 'home', en: 'PSB', zh: '主页', center: true }, { id: 'world', en: 'FEED', zh: '资讯' },
      { id: 'settings', en: 'SYS', zh: '设置', dot: (errs + warns) > 0, warnOnly: errs === 0 }
    ];
  }
  nav.innerHTML = items.map(it =>
    `<button class="ark-nav-btn${state.tab === it.id ? ' active' : ''}${it.center ? ' center' : ''}" data-tab="${it.id}">` +
    (it.dot ? `<span class="ark-nav-dot${it.warnOnly ? ' warn' : ''}"></span>` : '') +
    `<span class="en">${it.en}</span><span class="zh">${it.zh}</span></button>`
  ).join('');
  nav.querySelectorAll('.ark-nav-btn').forEach(b => b.addEventListener('click', () => setTab(b.dataset.tab)));
}

function renderHome(stat, hdr, cfg) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const team = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const evCnt = cases.reduce((n, c) => n + (Array.isArray(c['物证与线索']) ? c['物证与线索'].filter(e => e?.['物证名']).length : 0), 0);
  const brief = cases.length
    ? cases.map(c => `<div style="margin-bottom:5px;"><div style="color:var(--ark-hi);font-weight:bold;">▸ ${esc(c.maj)}</div><div style="font-size:.86em;color:var(--ark-dim);">定性：${esc(c['立案定性'] || '未定性')}</div></div>`).join('')
      + `<div style="font-size:.8em;color:var(--ark-acc);margin-top:4px;">进行中案件 ${cases.length} 起 · 物证 ${evCnt} 件 · 在场队友 ${team.length} 人</div>`
    : '<div style="color:var(--ark-dim);">NO ACTIVE DIRECTIVES // 当前无活跃任务</div>';
  return `<div class="ark-box">
      <div style="font-size:.66em;color:var(--ark-dim);letter-spacing:2px;text-transform:uppercase;">Ark Harbor Public Safety Bureau</div>
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:8px;margin-top:6px;">
        <div><div class="ark-agent-name">${esc(hdr.name)}</div><div style="font-size:.82em;color:var(--ark-acc);margin-top:3px;">${esc(hdr.role)}</div></div>
        <div style="text-align:right;flex-shrink:0;"><div class="ark-tag">NO. ${esc(cfg.badgeId)}</div><div style="font-size:.64em;color:var(--ark-dim);margin-top:4px;">SECURE CONNECTION</div></div>
      </div>
      <div class="ark-sys-welcome">&gt; SYSTEM ONLINE. WELCOME AGENT.</div>
      <div class="ark-meta-grid">
        <div class="ark-meta-cell"><div class="k">TIME // 当前时间</div><div class="v">${esc(stat?.['时间'] || '--:--')}</div></div>
        <div class="ark-meta-cell"><div class="k">DUTY // 执勤状态</div><div class="v" style="color:var(--ark-acc);">${esc(stat?.['执勤状态'] || '未知')}</div></div>
        <div class="ark-meta-cell" style="grid-column:1 / -1;"><div class="k">LOC // 当前位置</div><div class="v">${esc(stat?.['当前位置'] || '定位中...')}</div></div>
      </div>
    </div>
    <div class="ark-sec-hdr"><span>ACTIVE BRIEF // 勤务简报</span><span style="cursor:pointer;text-decoration:underline;" data-jump="missions">详情 &gt;</span></div>
    <div class="ark-box-sub" style="font-size:.84em;line-height:1.55;">${brief}</div>
    <div class="ark-sec-hdr"><span>ANCHOR_NET // 实时态势</span><span style="cursor:pointer;text-decoration:underline;" data-jump="squad">队友 &gt;</span></div>
    <div class="ark-box-sub" style="font-size:.82em;line-height:1.55;border-left:2px solid var(--ark-acc);">${esc(hdr.ctx)}</div>`;
}

function renderMissions(stat) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const hdr = `<div class="ark-sec-hdr"><span>CASE FILES // 任务与物证详情</span><span>ACTIVE: ${cases.length}</span></div>`;
  if (!cases.length) return hdr + '<div class="ark-empty"><div style="letter-spacing:2px;color:var(--ark-txt);">NO ACTIVE DIRECTIVES</div><div style="font-size:.8em;margin-top:4px;color:var(--ark-acc);opacity:.6;">SSD_9 // STANDBY MODE</div></div>';
  return hdr + cases.map(c => {
    const tHtml = (c.task_list || []).filter(t => t?.task).map(t => {
      const iHtml = (t.items || []).filter(it => it?.['行动内容']).map(it =>
        `<div style="font-size:.84em;margin-bottom:4px;color:var(--ark-txt);">• ${esc(it['行动内容'])}${it['目标地点'] ? `<span style="color:var(--ark-dim);font-size:.88em;margin-left:5px;">@${esc(it['目标地点'])}</span>` : ''}</div>`
      ).join('');
      return `<details open class="ark-stage"><summary style="font-weight:bold;color:var(--ark-hi);font-size:.88em;margin-bottom:4px;">▸ ${esc(t.task)}</summary>${iHtml}</details>`;
    }).join('');
    const evs = (c['物证与线索'] || []).filter(e => e?.['物证名']);
    const evHtml = `<div style="margin-top:9px;padding-top:8px;border-top:1px dashed var(--ark-brd);"><div style="font-size:.74em;color:var(--ark-acc);letter-spacing:1px;margin-bottom:4px;">EVIDENCE &amp; CLUES // 物证与线索 (${evs.length})</div>` +
      (evs.length ? evs.map(ev => `<div class="ark-ev-row"><div><div style="color:var(--ark-hi);font-weight:bold;">${esc(ev['物证名'])}</div><div style="font-size:.86em;color:var(--ark-dim);margin-top:2px;">发现地点：${esc(ev['发现地点'] || '未知')}</div></div><span class="ark-tag" style="flex-shrink:0;">${esc(ev['状态'] || '已收录')}</span></div>`).join('') : '<div style="font-size:.78em;color:var(--ark-dim);">暂未提取物证或线索。</div>') + '</div>';
    return `<div class="ark-case"><div style="color:var(--ark-hi);font-weight:bold;font-size:1em;">${esc(c.maj)}</div><div style="font-size:.78em;color:var(--ark-acc);margin:3px 0 8px;">立案定性：${esc(c['立案定性'] || '待定性')}</div>${tHtml}${evHtml}</div>`;
  }).join('');
}

function renderSquad(stat, hdr) {
  const present = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const pSet = new Set(present), seen = new Set(), on = [], off = [];
  state.roster.forEach(m => { seen.add(m.name); (pSet.has(m.name) ? on : off).push(m); });
  present.forEach(nm => { if (!seen.has(nm)) on.push({ name: nm, badge: '', role: '当前在场人员' }); });
  const row = (m, isOff) => `<div class="ark-unit-row${isOff ? ' off' : ''}"><div class="ark-unit-top"><span class="ark-unit-name">${esc(m.name)}</span><span class="ark-tag${isOff || !m.badge ? ' dim' : ''}">${esc(m.badge || '外部关联')}</span></div><div class="ark-unit-role">${esc(m.role)}</div></div>`;
  return `<div class="ark-box"><div style="font-size:.7em;color:var(--ark-acc);margin-bottom:4px;"><span style="animation:arkTermBlink 2s infinite;">●</span> CTX SNAPSHOT // 实时态势快照</div><div style="font-size:.82em;line-height:1.55;">${esc(hdr.ctx)}</div></div>
    <div class="ark-sec-hdr"><span>PRESENT // 当前在场 (${on.length})</span><span style="cursor:pointer;font-size:.9em;color:var(--ark-dim);" id="arkReloadWb">[刷新档案]</span></div>
    ${on.length ? on.map(m => row(m, false)).join('') : '<div class="ark-empty">当前独自行动，无在场队友。</div>'}
    <div class="ark-divider">OFF-SCENE // 未在场档案成员 (${off.length})</div>
    ${off.length ? off.map(m => row(m, true)).join('') : '<div style="font-size:.8em;color:var(--ark-dim);text-align:center;padding:8px 0;">全员均在现场。</div>'}`;
}

function renderWorld(stat) {
  const meta = readChatMeta(), pinSet = new Set(meta.pins);
  const curTime = String(stat?.['时间'] || '');
  const curMonth = parseInt((curTime.match(/^\d{4}-(\d{1,2})/) || [])[1], 10) || 0;
  const curDist = extractDistrict(stat?.['当前位置']);
  const modeBar = `<div class="ark-sec-hdr"><span>ANCHOR_FEED // ${curMonth >= 5 && curMonth <= 10 ? '红季 · ' : ''}${curMonth ? curMonth + '月' : '赤港市'}</span><div style="display:flex;gap:4px;"><button class="ark-mini-btn${state.feedMode === 'active' ? ' on' : ''}" data-fmode="active">近期活跃</button><button class="ark-mini-btn${state.feedMode === 'archive' ? ' on' : ''}" data-fmode="archive">归档(${meta.archive.length})</button></div></div>`;
  const chips = `<div class="ark-chips"><button class="ark-chip${state.feedChannel === 'all' ? ' active' : ''}" data-fch="all">全部</button>${CHANNELS.map(c => `<button class="ark-chip${state.feedChannel === c ? ' active' : ''}" data-fch="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;

  let list = [];
  if (state.feedMode === 'archive') {
    list = meta.archive.filter(it => state.feedChannel === 'all' || it['渠道'] === state.feedChannel);
  } else {
    const dyn = (stat?.['资讯'] || []).filter(x => x?.['标题']).slice().reverse()
      .filter(it => state.feedChannel === 'all' || it['渠道'] === state.feedChannel)
      .map(it => ({ ...it, isStatic: false, 时间: meta.times[itemKey(it)] || curTime }));
    const st = state.staticFeed.filter(it => matchMonth(it['月份'], curMonth) && (state.feedChannel === 'all' || it['渠道'] === state.feedChannel))
      .map(it => ({ ...it, _s: curDist && it['区块'].includes(curDist) ? 3 : (it['区块'] === '全城' ? 2 : 1) }))
      .sort((a, b) => b._s - a._s);
    const maxSt = state.feedChannel === 'all' ? Math.max(3, Math.min(6, Math.round(dyn.length * 0.55) + 2)) : st.length;
    list = dyn.concat(st.slice(0, maxSt));
  }
  state._archView = state.feedMode === 'archive' ? list : [];

  const cards = list.length ? list.map((it, idx) => {
    const k = itemKey(it), pinned = pinSet.has(k);
    const cls = it['渠道'] === '暗网悬赏' ? ' err' : (it['渠道'] === '街区论坛' || it['渠道'] === '同城招聘' ? ' warn' : '');
    const act = state.feedMode === 'archive'
      ? `<button class="ark-mini-btn" data-restore="${idx}">恢复并锁定</button>`
      : (!it.isStatic ? `<button class="ark-mini-btn${pinned ? ' on' : ''}" data-pin="${esc(k)}">${pinned ? '📌 已锁定' : '📌 锁定'}</button>` : `<span style="color:var(--ark-dim);">${esc(it['区块'])} · 常驻</span>`);
    return `<div class="ark-feed-card${pinned && !it.isStatic ? ' pinned' : ''}"><div class="ark-feed-head"><div><span class="ark-tag${cls}">${esc(it['渠道'])}</span>${it['时间'] ? `<span style="color:var(--ark-dim);margin-left:6px;">${esc(it['时间'])}</span>` : ''}</div><div>${act}</div></div><div class="ark-feed-title">${esc(it['标题'])}</div><div class="ark-feed-body">${esc(it['内容'])}</div></div>`;
  }).join('') : `<div class="ark-empty">${state.feedMode === 'archive' ? `暂无归档（动态资讯超 ${FEED_MAX} 条后，最早未锁定条目自动移入此处）。` : '当前频道暂无资讯。'}</div>`;
  return modeBar + chips + cards;
}

function renderSettings(cfg) {
  const isFull = getEffectiveViewMode(cfg) === 'full';
  const errs = state.diagnostics.filter(d => d.level === 'error').length;
  const warns = state.diagnostics.filter(d => d.level === 'warn').length;
  const tag = errs ? `<span class="ark-tag err">${errs}错/${warns}警</span>` : (warns ? `<span class="ark-tag warn">${warns}警告</span>` : '<span class="ark-tag">NORMAL</span>');
  const diag = state.diagnostics.length
    ? state.diagnostics.map(d => `<div class="ark-diag${d.level === 'warn' ? ' warn' : ''}"><div style="font-weight:bold;color:${d.level === 'error' ? '#ff6b6b' : '#fbbf24'};">${d.level === 'error' ? '❌ ' : '⚠️ '}${esc(d.title)}</div><div style="color:var(--ark-dim);font-size:.9em;margin-top:2px;">路径：${esc(d.path)}</div><div style="margin-top:3px;">${esc(d.reason)}</div><div class="ark-diag-fix"><strong>修正建议：</strong>${esc(d.fix)}</div></div>`).join('') + '<div style="margin-bottom:14px;"><button class="ark-btn" id="arkCopyFix">[ 一键复制纠错提示词 ]</button></div>'
    : '<div class="ark-box-sub" style="font-size:.82em;color:var(--ark-dim);margin-bottom:14px;">最近一轮 MVU 变量更新格式完整，未检测到异常。</div>';
  const swatches = (active, attr) => THEMES.map((t, i) => `<button class="ark-swatch${active === i ? ' active' : ''}" ${attr}="${i}"><span class="ark-dot-c" style="background:${t.vars['--ark-acc']};border:1px solid ${t.vars['--ark-brd']};"></span><span>${esc(t.name)}</span></button>`).join('');
  return `<div class="ark-sec-hdr"><span>MVU DIAGNOSTICS // 变量诊断</span>${tag}</div>${diag}
    <div class="ark-sec-hdr"><span>DISPLAY // 显示模式</span></div>
    <div class="ark-set-block"><div class="ark-seg"><button id="arkVWin" class="${!isFull ? 'active' : ''}">手机浮窗</button><button id="arkVFull" class="${isFull ? 'active' : ''}">全屏终端</button></div></div>
    <div class="ark-sec-hdr"><span>NAVIGATION // 导航模式</span></div>
    <div class="ark-set-block"><div class="ark-seg"><button id="arkM5" class="${cfg.navMode !== 4 ? 'active' : ''}">底部 5 栏（主页居中）</button><button id="arkM4" class="${cfg.navMode === 4 ? 'active' : ''}">底部 4 栏 + 顶栏灯</button></div></div>
    <div class="ark-sec-hdr"><span>IDENTITY // 干员警号</span></div>
    <div class="ark-set-block" style="display:flex;gap:6px;"><input class="ark-input" id="arkBadgeIn" value="${esc(cfg.badgeId)}" style="flex:1;" /><button class="ark-btn" id="arkRandBadge">随机</button></div>
    <div class="ark-sec-hdr"><span>TYPOGRAPHY // 独立字号</span></div>
    <div class="ark-set-block"><div class="ark-set-lbl"><span>干员终端字号</span><span id="arkTfv" style="color:var(--ark-acc);">${cfg.termFontSize}px</span></div><input class="ark-slider" id="arkTfs" type="range" min="12" max="18" step="1" value="${cfg.termFontSize}" /></div>
    <div class="ark-set-block"><div class="ark-set-lbl"><span>楼层状态栏字号</span><span id="arkBfv" style="color:var(--ark-acc);">${Number(cfg.barFontSize).toFixed(2)}em</span></div><input class="ark-slider" id="arkBfs" type="range" min="0.85" max="1.65" step="0.05" value="${cfg.barFontSize}" /></div>
    <div class="ark-sec-hdr"><span>THEME // 配色 (25)</span><label style="display:inline-flex;align-items:center;gap:4px;cursor:pointer;color:var(--ark-txt);"><input type="checkbox" id="arkSyncChk" ${cfg.syncTheme ? 'checked' : ''} /> 同步状态栏</label></div>
    <div class="ark-set-block"><div class="ark-set-lbl"><span>干员终端配色</span><span>${esc(THEMES[cfg.termThemeIdx || 0].name)}</span></div><div class="ark-theme-grid">${swatches(cfg.termThemeIdx || 0, 'data-tidx')}</div></div>
    <div class="ark-set-block" style="display:${cfg.syncTheme ? 'none' : 'block'};"><div class="ark-set-lbl"><span>楼层状态栏独立配色</span><span>${esc(THEMES[cfg.barThemeIdx || 0].name)}</span></div><div class="ark-theme-grid">${swatches(cfg.barThemeIdx || 0, 'data-bidx')}</div></div>`;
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

  body.querySelectorAll('[data-jump]').forEach(el => el.addEventListener('click', () => setTab(el.dataset.jump)));
  doc.getElementById('arkReloadWb')?.addEventListener('click', async () => { await ensureWB(true); renderAll(); popToast('info', '已重新扫描世界书档案'); });
  body.querySelectorAll('[data-fmode]').forEach(b => b.addEventListener('click', () => { state.feedMode = b.dataset.fmode; renderAll(); }));
  body.querySelectorAll('[data-fch]').forEach(b => b.addEventListener('click', () => { state.feedChannel = b.dataset.fch; renderAll(); }));
  body.querySelectorAll('[data-pin]').forEach(b => b.addEventListener('click', () => {
    const meta = readChatMeta(), k = b.dataset.pin, i = meta.pins.indexOf(k);
    if (i === -1) meta.pins.push(k); else meta.pins.splice(i, 1);
    writeChatMeta(meta); renderAll();
  }));
  body.querySelectorAll('[data-restore]').forEach(b => b.addEventListener('click', () => {
    const item = state._archView[parseInt(b.dataset.restore, 10)], cur = getLatestStatData();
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

  doc.getElementById('arkVWin')?.addEventListener('click', () => { cfg.viewMode = 'window'; saveCfg(cfg); applyMaskMode(); renderAll(); });
  doc.getElementById('arkVFull')?.addEventListener('click', () => { cfg.viewMode = 'full'; saveCfg(cfg); applyMaskMode(); renderAll(); });
  doc.getElementById('arkM5')?.addEventListener('click', () => { cfg.navMode = 5; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkM4')?.addEventListener('click', () => { cfg.navMode = 4; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkBadgeIn')?.addEventListener('input', e => { cfg.badgeId = e.target.value.trim().toUpperCase() || 'PSB-87-0000'; saveCfg(cfg); });
  doc.getElementById('arkRandBadge')?.addEventListener('click', () => { cfg.badgeId = `PSB-${Math.floor(Math.random() * 10) + 78}-${Math.floor(Math.random() * 9000) + 1000}`; saveCfg(cfg); renderAll(); });
  doc.getElementById('arkTfs')?.addEventListener('input', e => { cfg.termFontSize = parseInt(e.target.value, 10); doc.getElementById('arkTfv').textContent = cfg.termFontSize + 'px'; saveCfg(cfg); applyThemeAndFont(); });
  doc.getElementById('arkBfs')?.addEventListener('input', e => { cfg.barFontSize = parseFloat(e.target.value); doc.getElementById('arkBfv').textContent = cfg.barFontSize.toFixed(2) + 'em'; saveCfg(cfg); });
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
  if (!$p) return;
  $p('#ark-term-style, body > .ark-fab, body > .ark-mask, #ark-term-backdrop, #ark-term-dlg').remove();
  $p(`<style id="ark-term-style">${TERMINAL_CSS}</style>`).appendTo('head');

  const $fab = $p('<div class="ark-fab" role="button" tabindex="0" aria-label="打开特勤处干员终端"><span class="ark-fab-badge" id="arkFabBadge"></span><span class="ark-fab-m">PSB</span><span class="ark-fab-s">TERM</span></div>').appendTo('body');
  const el = $fab[0];

  function markEdge() {
    const l = el.getBoundingClientRect().left, maxW = Math.max(pWin.innerWidth - W, 0);
    if (l <= EDGE) { $fab.css('left', '0px').attr('data-edge', 'left'); }
    else if (l >= maxW - EDGE) { $fab.css('left', maxW + 'px').attr('data-edge', 'right'); }
    else { $fab.attr('data-edge', 'none'); }
  }
  function place() {
    const pos = readPos(), maxW = Math.max(pWin.innerWidth - W, 0), maxH = Math.max(pWin.innerHeight - H, 0);
    $fab.css({ left: clamp(pos.x * maxW, 0, maxW) + 'px', top: clamp(pos.y * maxH, 4, Math.max(maxH - 4, 4)) + 'px' });
    markEdge();
  }

  let start = null, dragged = false, thresh = 6, justOpened = 0;
  el.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const r = el.getBoundingClientRect();
    thresh = e.pointerType === 'mouse' ? 6 : 12;
    start = { x: e.clientX, y: e.clientY, l: r.left, t: r.top };
    dragged = false;
    try { el.setPointerCapture(e.pointerId); } catch {}
  });
  el.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < thresh) return;
    dragged = true;
    $fab.addClass('ark-drag').css({
      left: clamp(start.l + dx, 0, Math.max(pWin.innerWidth - W, 0)) + 'px',
      top: clamp(start.t + dy, 4, Math.max(pWin.innerHeight - H - 4, 4)) + 'px'
    });
  });
  function endDrag(e) {
    if (!start) return;
    start = null; $fab.removeClass('ark-drag');
    try { el.releasePointerCapture(e.pointerId); } catch {}
    if (!dragged) {
      if (e.type === 'pointerup' && e.pointerType !== 'mouse') { justOpened = Date.now(); openTerminal(); }
      return;
    }
    markEdge();
    const r = el.getBoundingClientRect();
    savePos({ x: clamp(r.left / Math.max(pWin.innerWidth - W, 1), 0, 1), y: clamp(r.top / Math.max(pWin.innerHeight - H, 1), 0, 1) });
  }
  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);
  el.addEventListener('click', () => { if (dragged) { dragged = false; return; } if (Date.now() - justOpened < 800) return; openTerminal(); });

  const onResize = () => { place(); applyMaskMode(); };
  place(); applyThemeAndFont(); updateAlerts(); ensureWB(false);
  popToast('success', '特勤处终端 v3 已就绪');
  pWin.addEventListener('resize', onResize);
  window.addEventListener('pagehide', () => { pWin.removeEventListener('resize', onResize); $p('#ark-term-style, body > .ark-fab, body > .ark-mask').remove(); });
}

$p(mount);

if (typeof eventOn === 'function') {
  eventOn('mag_command_parsed', (v, c, msg) => {
    state.diagnostics = auditMessage(msg);
    updateAlerts();
    const errs = state.diagnostics.filter(d => d.level === 'error').length;
    const warns = state.diagnostics.filter(d => d.level === 'warn').length;
    if (errs) popToast('error', `❌ 发现 ${errs} 处结构错误，打开终端设置页查看建议`);
    else if (warns) popToast('warning', `⚠️ 发现 ${warns} 处不规范，打开终端设置页查看详情`);
    if (state.isOpen) renderAll();
  });
  eventOn('mag_variable_update_ended', () => { syncAndTrimFeed(); if (state.isOpen) renderAll(); });
  eventOn('mag_variable_initialized', () => { syncAndTrimFeed(); if (state.isOpen) renderAll(); });
  eventOn('ark_config_changed', () => { applyThemeAndFont(); if (state.isOpen) renderAll(); });
  if (typeof tavern_events !== 'undefined') {
    ['CHAT_CHANGED', 'MESSAGE_SWIPED', 'MESSAGE_DELETED', 'MESSAGE_EDITED'].forEach(ev => {
      if (tavern_events[ev]) eventOn(tavern_events[ev], () => { if (ev === 'CHAT_CHANGED') state.diagnostics = []; updateAlerts(); if (state.isOpen) renderAll(); });
    });
  }
}
