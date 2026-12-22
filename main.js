import { THEMES, getThemeGroup, detectTone, loadCfg, saveCfg } from './themes.js';
import { TERMINAL_CSS } from './styles.js';
import {
  META_MARK, FEED_MAX, LOCK_MAX, CHANNELS, CH_CLASS, esc, itemKey, popToast,
  readChatMeta, writeChatMeta, countActivePins, readChatBadge, writeChatBadge,
  getLatestStatData, getLatestNewFeedKeys, getLatestHeaderInfo,
  syncAndTrimFeed, loadWorldbookData, auditMessage
} from './core.js';
import {
  ANIM_SVG_DEFS, ANIMATIONS_CSS,
  getChannelIconHtml, renderSignalBarsHtml,
  toggleCollapse, triggerLockShake,
  scrambleRollText, setFabWaiting, triggerFabSyncPulse,
  createUtGlitchController
} from './animations.js';

const TERM_VER = window.__arkLoadedVer || 'v1.0';
const ARK_GEN = (window.__arkTermGen = (window.__arkTermGen || 0) + 1);
const isAlive = () => window.__arkTermGen === ARK_GEN;

let topWin = window;
try {
  if (window.top && window.top.document) topWin = window.top;
  else if (window.parent && window.parent.document) topWin = window.parent;
} catch {}
const doc = topWin.document;

const POS_KEY = 'ark_fab_pos_v1';
const FLOAT_SIZE_KEY = 'ark_term_float_size_v1';
const FLOAT_POS_KEY = 'ark_term_float_pos_v1';
const BOOT_KEY = 'ark_boot_chat_day_v2';
const W = 50, H = 50, EDGE = 35;
const MARQUEE_DUR = 22000;
const PING_SYNC_COUNT = 5;
const clamp = (v, a, b) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(Math.max(n, a), b) : a;
};

const SVG_UNLOCK = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6"><rect x="3" y="7" width="10" height="7"/><path d="M5 7V5a3 3 0 0 1 5.6-1.5"/></svg>`;
const SVG_LOCK   = `<svg viewBox="0 0 16 16" fill="currentColor"><path d="M5 7V5a3 3 0 0 1 6 0v2h2v8H3V7h2zm1.6 0h2.8V5a1.4 1.4 0 0 0-2.8 0v2z"/></svg>`;
const RED_MSG = '【赤港市公共卫生署提醒】当前已进入红季，近海赤潮毒素富集。公共卫生署提醒您：不打捞、不贩卖、不购买，不食用无证摊贩售卖的超低价死鱼与贝类。如出现肢体麻木、视野重影或呕吐症状，请立即前往中心医院就医。';

const state = {
  isOpen: false, tab: 'home', _lastTab: 'home',
  settingsScrollTop: 0, fontFoldOpen: false, _silentCfgEmit: false,
  feedChannel: 'all', feedMode: 'active', marqueeStartAt: 0,
  roster: [], staticFeed: [], isUT: false, wbLoaded: false,
  diagnostics: [], diagAutoJumped: false, pings: {}, netPing: 14, _feedView: [], _bootTimers: [],
  collapsedCases: new Set(), collapsedTasks: new Set(), collapsedEvs: new Set(),
  justPinnedKey: null, _shouldRollBadge: false,
  _scheduleTuck: null, _cancelTuck: null, _syncViewport: null
};

const utGlitch = createUtGlitchController(() => doc.getElementById('ark-term-shell'));
let fabWaitFallbackTimer = null;
let fabWaitWatchTimer = null;
let fabWaitStartedAt = 0;
let fabIdleHits = 0;
let diagToastTimer = null;
let pingReqTimer = null;
let feedSyncTimers = [];
let chatLoadMuteUntil = Date.now() + 1800;
let pendingPinMeta = null;
let pinFlushTimer = null;
let charRenderTimer = null;
let statusSyncTimer = null;

function flushPendingPins() {
  clearTimeout(pinFlushTimer);
  pinFlushTimer = null;
  if (!pendingPinMeta) return;
  const m = pendingPinMeta;
  pendingPinMeta = null;
  writeChatMeta(m);
}

function scheduleStatusBarSync(ms = 120) {
  clearTimeout(statusSyncTimer);
  statusSyncTimer = setTimeout(() => {
    statusSyncTimer = null;
    if (isAlive()) syncStatusBars();
  }, ms);
}

const isOffDuty = stat => /下班|休假/.test(String(stat?.['执勤状态'] || ''));
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };

function computeInvertColor(vars) {
  const p = s => {
    const m = String(s || '').replace('#', '');
    return m.length === 6 ? [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)] : [10, 10, 10];
  };
  const lum = rgb => (0.299 * rgb[0] + 0.587 * rgb[1] + 0.114 * rgb[2]) / 255;
  const bg = p(vars['--ark-bg']), acc = p(vars['--ark-sys'] || vars['--ark-acc']);
  let inv = [255 - acc[0], 255 - acc[1], 255 - acc[2]];
  const bgL = lum(bg);
  if (Math.abs(bgL - lum(inv)) < 0.35) {
    const target = bgL < 0.5 ? [255, 255, 255] : [0, 0, 0];
    inv = inv.map((c, i) => c * 0.45 + target[i] * 0.55);
  }
  return '#' + inv.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
}

function clearFeedSyncTimers() {
  feedSyncTimers.forEach(clearTimeout);
  feedSyncTimers = [];
}

function scheduleFeedSync(delays = [220, 650, 1400]) {
  clearFeedSyncTimers();
  delays.forEach(ms => {
    const t = setTimeout(() => {
      if (!isAlive() || isGeneratingNow()) return;
      if (syncAndTrimFeed()) {
        clearFeedSyncTimers();
        syncStatusBars();
        if (state.isOpen) renderAll();
      }
    }, ms);
    feedSyncTimers.push(t);
  });
}

function isStreamingBusy() {
  try {
    const st = topWin.SillyTavern?.getContext?.();
    return Boolean(st?.isStreaming || st?.streamingProcessor || topWin.is_send_press);
  } catch { return false; }
}

function isStopBtnVisible() {
  try {
    const stopBtn = doc.getElementById('mes_stop');
    if (!stopBtn) return false;
    const cs = topWin.getComputedStyle(stopBtn);
    return cs.display !== 'none' && cs.visibility !== 'hidden' && stopBtn.getClientRects().length > 0;
  } catch { return false; }
}

function isGeneratingNow() {
  return isStreamingBusy() || isStopBtnVisible();
}

function stopFabWaiting() {
  clearTimeout(fabWaitFallbackTimer);
  clearInterval(fabWaitWatchTimer);
  fabWaitFallbackTimer = null;
  fabWaitWatchTimer = null;
  fabIdleHits = 0;
  setFabWaiting(doc.getElementById('ark-term-fab'), false);
}

function startFabWaiting() {
  clearTimeout(fabWaitFallbackTimer);
  clearInterval(fabWaitWatchTimer);
  fabWaitFallbackTimer = null;
  fabWaitStartedAt = Date.now();
  fabIdleHits = 0;
  setFabWaiting(doc.getElementById('ark-term-fab'), true);
  fabWaitWatchTimer = setInterval(() => {
    if (!isAlive()) { clearInterval(fabWaitWatchTimer); fabWaitWatchTimer = null; return; }
    if (Date.now() - fabWaitStartedAt < 1500) return;
    if (isGeneratingNow()) {
      fabIdleHits = 0;
      return;
    }
    fabIdleHits += 1;
    if (fabIdleHits >= 2) stopFabWaiting();
  }, 800);
}

function isOpeningGreeting(msg) {
  try {
    const ctx = topWin.SillyTavern?.getContext?.();
    const chat = ctx?.chat;
    if (!Array.isArray(chat) || chat.length <= 1) return true;
    const m0 = chat[0];
    const clean = s => String(s || '').replace(/\r\n/g, '\n').trim();
    const cMsg = clean(msg);
    if (!m0 || !cMsg) return false;
    const candidates = [m0.mes, ...(Array.isArray(m0.swipes) ? m0.swipes : [])].map(clean).filter(Boolean);
    return candidates.some(src => src === cMsg || src.includes(cMsg));
  } catch {}
  return false;
}

function getMarqueeDelay() {
  if (!state.marqueeStartAt) state.marqueeStartAt = Date.now();
  const elapsed = (Date.now() - state.marqueeStartAt) % MARQUEE_DUR;
  return `-${(elapsed / 1000).toFixed(3)}s`;
}

function getActiveCfg() {
  const cfg = loadCfg();
  cfg.badgeId = readChatBadge();
  return cfg;
}

function emitSilentCfg(cfg) {
  state._silentCfgEmit = true;
  try { saveCfg(cfg); } finally { state._silentCfgEmit = false; }
}

function commitCfg(cfg) {
  saveCfg(cfg);
  if (typeof eventEmit !== 'function') {
    applyThemeAndFont();
    if (state.isOpen) renderAll();
  }
}

function syncChatBadge() {
  const cfg = loadCfg();
  const chatBadge = readChatBadge();
  if (cfg.badgeId !== chatBadge) {
    cfg.badgeId = chatBadge;
    emitSilentCfg(cfg);
  }
  syncStatusBars();
}

function getViewport() {
  const vv = topWin.visualViewport;
  const vw = Math.max(1, vv?.width || topWin.innerWidth || doc.documentElement.clientWidth || 1);
  const vh = Math.max(1, vv?.height || topWin.innerHeight || doc.documentElement.clientHeight || 1);
  return { vw, vh, left: vv?.offsetLeft || 0, top: vv?.offsetTop || 0 };
}

function randPing(isMira) {
  const r = Math.random();
  if (isMira) return r < 0.9 ? (Math.floor(Math.random() * 6) + 2) : (Math.floor(Math.random() * 140) + 60);
  if (r < 0.65) return Math.floor(Math.random() * 38) + 8;
  if (r < 0.88) return Math.floor(Math.random() * 280) + 110;
  return Math.floor(Math.random() * 1400) + 650;
}
function rollPings() {
  state.netPing = randPing(false);
  state.roster.forEach(m => { if (m.badge) state.pings[m.name] = randPing(m.name === 'Mira'); });
  syncStatusBarPing();
}

function readPos() {
  try {
    const r = JSON.parse(topWin.localStorage.getItem(POS_KEY) || '{}');
    const x = Number(r?.x ?? r?.横);
    const y = Number(r?.y ?? r?.纵);
    if (Number.isFinite(x) && Number.isFinite(y)) {
      return { x: clamp(x, 0, 1), y: clamp(y, 0.08, 0.9) };
    }
  } catch {}
  return { x: 1, y: 0.62 };
}
function savePos(pos) {
  const clean = { x: clamp(pos.x, 0, 1), y: clamp(pos.y, 0.08, 0.9) };
  try { topWin.localStorage.setItem(POS_KEY, JSON.stringify(clean)); } catch {}
  try { if (typeof updateVariablesWith === 'function') updateVariablesWith(v => { v.ark_fab_pos = clean; return v; }, { type: 'global' }); } catch {}
}

function readFloatSize() {
  try {
    const size = JSON.parse(topWin.localStorage.getItem(FLOAT_SIZE_KEY) || '{}');
    const width = Number(size?.width), height = Number(size?.height);
    if (Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0) return { width, height };
  } catch {}
  return null;
}
function saveFloatSize(width, height) {
  if (!(Number.isFinite(width) && width > 0 && Number.isFinite(height) && height > 0)) return;
  try { topWin.localStorage.setItem(FLOAT_SIZE_KEY, JSON.stringify({ width, height })); } catch {}
}
function readFloatPos() {
  try {
    const pos = JSON.parse(topWin.localStorage.getItem(FLOAT_POS_KEY) || 'null');
    if (Number.isFinite(pos?.left) && Number.isFinite(pos?.top)) return { left: pos.left, top: pos.top };
  } catch {}
  return null;
}
function saveFloatPos(left, top) {
  if (!Number.isFinite(left) || !Number.isFinite(top)) return;
  try { topWin.localStorage.setItem(FLOAT_POS_KEY, JSON.stringify({ left, top })); } catch {}
}

function saveCurrentFloatGeom() {
  if (loadCfg().viewMode !== 'float') return;
  const sh = doc.getElementById('ark-term-shell');
  const rect = sh?.getBoundingClientRect();
  if (sh && rect?.width > 0 && rect?.height > 0) {
    saveFloatSize(sh.offsetWidth || rect.width, sh.offsetHeight || rect.height);
    const vp = getViewport();
    saveFloatPos(rect.left - vp.left, rect.top - vp.top);
  }
}

function getRecentStatusMinId() {
  try {
    if (typeof getLastMessageId !== 'function') return -1;
    const lastId = getLastMessageId();
    const start = Math.max(0, lastId - 30);
    if (typeof getChatMessages === 'function') {
      const msgs = getChatMessages(start + '-' + lastId) || [];
      let found = 0;
      for (let i = msgs.length - 1; i >= 0; i--) {
        if (/<status_ark>/i.test(msgs[i]?.message || '')) {
          found++;
          if (found >= PING_SYNC_COUNT) return msgs[i].message_id ?? (start + i);
        }
      }
      return -1;
    }
    return Math.max(0, lastId - 10);
  } catch { return -1; }
}

function syncStatusBarPing() {
  const payload = {
    ping: state.netPing,
    isUT: state.isUT,
    minMsgId: getRecentStatusMinId()
  };
  try { topWin.__arkNetStatus = payload; } catch {}
  if (typeof eventEmit === 'function') {
    eventEmit('ark_ping_update', payload);
  }
}

function syncStatusBars() {
  const cfg = getActiveCfg();
  const bIdx = clamp(Number(cfg.syncTheme ? cfg.termThemeIdx : cfg.barThemeIdx) || 0, 0, THEMES.length - 1);
  const t = THEMES[bIdx].vars;
  const fs = (Number(cfg.barFontSize) || 1.1) + 'em';
  const badge = 'NO. ' + (cfg.badgeId || 'PSB-87-5033');
  doc.querySelectorAll('iframe').forEach(ifr => {
    try {
      const d = ifr.contentDocument;
      const wrap = d?.getElementById('arkStatusWrap');
      if (!wrap) return;
      wrap.style.removeProperty('--ark-sys');
      for (const k in t) wrap.style.setProperty(k, t[k]);
      wrap.style.fontSize = fs;
      const bEl = d.getElementById('arkBadgeNo');
      if (bEl) bEl.textContent = badge;
    } catch {}
  });
  syncStatusBarPing();
}

function applyThemeAndFont() {
  const cfg = getActiveCfg();
  const idx = clamp(Number(cfg.termThemeIdx) || 0, 0, THEMES.length - 1);
  const t = THEMES[idx].vars;
  const sh = doc.getElementById('ark-term-shell');
  if (sh) {
    sh.style.removeProperty('--ark-sys');
    for (const k in t) sh.style.setProperty(k, t[k]);
    sh.style.setProperty('--ark-inv-color', computeInvertColor(t));
    sh.dataset.tone = detectTone(t);
    sh.style.fontSize = (Number(cfg.termFontSize) || 14) + 'px';
  }
  const fab = doc.getElementById('ark-term-fab');
  if (fab) {
    fab.style.setProperty('--ark-bg', t['--ark-bg']);
    fab.style.setProperty('--ark-acc', t['--ark-acc']);
    fab.style.setProperty('--ark-brd', t['--ark-brd']);
    if (t['--ark-sys']) fab.style.setProperty('--ark-sys', t['--ark-sys']);
    else fab.style.removeProperty('--ark-sys');
  }
  syncStatusBars();
  scheduleStatusBarSync(80);
}

function applyViewMode(mode, anchorRect = null) {
  const mask = doc.getElementById('ark-term-mask'), sh = doc.getElementById('ark-term-shell');
  if (!mask || !sh) return;
  state._syncViewport?.();
  mask.classList.remove('center-mode', 'float-mode', 'full-mode');

  if (mode === 'float') {
    mask.classList.add('float-mode');
    const { vw, vh, left: vpLeft, top: vpTop } = getViewport();
    const maxW = Math.max(1, vw - 16), maxH = Math.max(1, vh - 16);
    const minW = Math.min(vw * 0.45, maxW), minH = Math.min(vh * 0.35, maxH);
    const rect = sh.getBoundingClientRect();
    const savedSize = readFloatSize();
    const inlineW = Number.parseFloat(sh.style.width);
    const inlineH = Number.parseFloat(sh.style.height);
    const rememberedW = savedSize?.width || (inlineW > 0 ? inlineW : rect.width);
    const rememberedH = savedSize?.height || (inlineH > 0 ? inlineH : rect.height);
    const w = clamp(rememberedW > 0 ? rememberedW : Math.min(400, maxW), minW, maxW);
    const h = clamp(rememberedH > 0 ? rememberedH : Math.min(560, maxH), minH, maxH);
    saveFloatSize(w, h);
    sh.style.setProperty('min-width', minW + 'px', 'important');
    sh.style.setProperty('min-height', minH + 'px', 'important');
    sh.style.setProperty('max-width', maxW + 'px', 'important');
    sh.style.setProperty('max-height', maxH + 'px', 'important');
    sh.style.setProperty('width', w + 'px', 'important');
    sh.style.setProperty('height', h + 'px', 'important');
    if (anchorRect) {
      const fromLeft = (anchorRect.left + anchorRect.width / 2) < (vpLeft + vw / 2);
      const fromTop = (anchorRect.top + anchorRect.height / 2) < (vpTop + vh / 2);
      const left = fromLeft ? 8 : vw - w - 8;
      const top = fromTop ? 8 : vh - h - 8;
      sh.style.left = clamp(left, 0, Math.max(0, vw - w)) + 'px';
      sh.style.top = clamp(top, 0, Math.max(0, vh - h)) + 'px';
    } else {
      const savedPos = readFloatPos();
      const left = savedPos ? savedPos.left : Math.max(0, vw - w - 16);
      const top = savedPos ? savedPos.top : 54;
      sh.style.left = clamp(left, 0, Math.max(0, vw - w)) + 'px';
      sh.style.top = clamp(top, 0, Math.max(0, vh - h)) + 'px';
    }
    return;
  }

  sh.style.left = ''; sh.style.top = ''; sh.style.removeProperty('position'); sh.style.removeProperty('width'); sh.style.removeProperty('height'); sh.style.removeProperty('min-width'); sh.style.removeProperty('min-height'); sh.style.removeProperty('max-width'); sh.style.removeProperty('max-height');
  if (mode === 'full') mask.classList.add('full-mode');
  else mask.classList.add('center-mode');
}

function updateAlerts() {
  const hasAny = state.diagnostics.length > 0;
  doc.getElementById('arkFabDot')?.classList.toggle('show', hasAny);
  const orb = doc.getElementById('arkTopSysBtn') ? doc.getElementById('arkTopLed') : null;
  if (orb) orb.className = 'ark-led-orb ' + (hasAny ? 'err' : 'ok');
}

async function ensureWB(force) {
  if (state.wbLoaded && !force) return;
  const data = await loadWorldbookData();
  if (!isAlive()) return;
  state.roster = data.roster; state.staticFeed = data.staticFeed; state.isUT = data.isUT;
  state.wbLoaded = true;
  syncStatusBarPing();
}

function skipBoot() {
  state._bootTimers.forEach(clearTimeout); state._bootTimers = [];
  doc.getElementById('ark-boot-overlay')?.classList.remove('show');
}
function maybeRunDailyBoot(cfg) {
  const today = todayStr();
  let chatId = '';
  try {
    const ctx = topWin.SillyTavern?.getContext?.();
    chatId = String(ctx?.chatId || ctx?.groupId || '');
  } catch {}
  const bootKey = `${BOOT_KEY}:${today}:${chatId || 'default'}`;
  try {
    if (topWin.localStorage.getItem(bootKey) === 'played') return;
    topWin.localStorage.setItem(bootKey, 'played');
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
  if (state.isOpen || state._openingTerminal || !isAlive()) return;
  state._openingTerminal = true;
  try {
    const animateFromBall = state._openFromTucked === true && loadCfg().viewMode === 'float';
    const openingBallRect = state._tuckedBallRect || null;
    state._openFromTucked = false;
    state._tuckedBallRect = null;
    state.isOpen = true;
    state._cancelTuck?.();
    await ensureWB(true);
    if (!isAlive()) return;
    rollPings();
    if (!isGeneratingNow()) syncAndTrimFeed();
    syncChatBadge();
    if (state.diagnostics.length > 0 && !state.diagAutoJumped) {
      state.tab = 'settings';
      state.diagAutoJumped = true;
    }
    if (state.tab === 'home') state._shouldRollBadge = true;
    const cfg = getActiveCfg();
    applyViewMode(cfg.viewMode, null);
    const mask = doc.getElementById('ark-term-mask');
    if (mask) {
      if (mask.parentElement !== doc.documentElement) doc.documentElement.appendChild(mask);
      state._syncViewport?.();
      mask.classList.add('open');
    }
    renderAll();
    const track = doc.querySelector('#arkWorldTickerSlot .ark-red-track');
    if (track) track.style.animationDelay = getMarqueeDelay();

    doc.getElementById('ark-term-shell')?.classList.remove('ark-corner-tucking', 'ark-corner-preview');
    if (animateFromBall && mask) {
      const shell = doc.getElementById('ark-term-shell');
      const ball = doc.getElementById('ark-term-fab');
      if (shell && ball) {
        const sr = shell.getBoundingClientRect();
        const br = openingBallRect || ball.getBoundingClientRect();
        const originX = br.left + br.width / 2 - sr.left;
        const originY = br.top + br.height / 2 - sr.top;
        mask.classList.add('ark-opening');
        shell.style.transformOrigin = `${originX}px ${originY}px`;
        shell.style.setProperty('transition', 'none', 'important');
        shell.style.setProperty('transform', 'scale(0.08)', 'important');
        shell.style.setProperty('opacity', '0.55', 'important');
        void shell.offsetWidth;
        topWin.requestAnimationFrame(() => {
          shell.style.setProperty(
            'transition',
            'transform 340ms cubic-bezier(.2,.75,.25,1), opacity 240ms ease',
            'important'
          );
          shell.style.setProperty('transform', 'scale(1)', 'important');
          shell.style.setProperty('opacity', '1', 'important');
        });
        const finish = () => {
          shell.style.removeProperty('transform');
          shell.style.removeProperty('transform-origin');
          shell.style.removeProperty('transition');
          shell.style.removeProperty('opacity');
          mask.classList.remove('ark-opening');
        };
        shell.addEventListener('transitionend', e => { if (e.propertyName === 'transform') finish(); }, { once: true });
        setTimeout(finish, 500);
      }
    }
    maybeRunDailyBoot(cfg);
  } finally {
    state._openingTerminal = false;
  }
}

function closeTerminal(opts) {
  flushPendingPins();
  utGlitch.revert();
  const body = doc.getElementById('arkTermBody');
  if (state.tab === 'settings' && body) state.settingsScrollTop = body.scrollTop;
  if (!state._skipFloatSaveOnClose) saveCurrentFloatGeom();
  state._skipFloatSaveOnClose = false;
  state.isOpen = false; skipBoot();
  doc.getElementById('ark-term-mask')?.classList.remove('open');
  if (opts?.skipScheduleTuck !== true) state._scheduleTuck?.(10000);
}

function renderAnchorBox(ctxText, teamNames, showUnit) {
  const pingHtml = state.isUT ? '<span class="ark-ut-glitch">PING: 0ms // DRIFT</span>' : `<span class="ark-live-ping">PING: ${state.netPing}ms</span>`;
  const unitRow = showUnit ? `<div style="margin:5px 0 4px;font-size:.82em;"><span style="background:var(--ark-anc-bd);color:var(--ark-acc);font-size:.82em;padding:1px 5px;margin-right:5px;">UNIT</span><span style="color:var(--ark-hi);font-weight:bold;">${esc(teamNames.length ? teamNames.join('、') : 'None')}</span></div>` : '';
  return `<div class="ark-anchor-box"><div class="ark-anchor-top"><span style="font-size:.66em;color:var(--ark-acc);letter-spacing:.5px;"><span style="animation:arkBlink 2s infinite;">●</span> ANCHOR_NET // LINK_ESTABLISHED</span><span style="font-size:.64em;color:var(--ark-dim);">${pingHtml}</span></div><div style="font-size:.64em;color:var(--ark-dim);letter-spacing:1px;">&gt;&gt; TEAMMATE STATUS CONFIRMED</div>${unitRow}<div class="ark-anchor-txt">${esc(ctxText)}</div></div>`;
}

function renderStandbyBlock() {
  return `<div class="ark-off-space"><div style="font-size:.95em;letter-spacing:2.4px;color:var(--ark-txt);">NO ACTIVE DIRECTIVES<span class="ark-sb-dots"></span></div><div style="font-size:.7em;margin-top:6px;letter-spacing:1.4px;color:var(--ark-acc);opacity:.65;">SSD_9 // STANDBY MODE</div></div>`;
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
  nav.querySelectorAll('.ark-nbtn').forEach(b => b.addEventListener('click', () => {
    const nextTab = b.dataset.tab;
    if (nextTab === 'home' && state.tab !== 'home') state._shouldRollBadge = true;
    state.tab = nextTab;
    renderAll();
  }));
}

function renderHome(stat, hdr, cfg) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const team = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const evCnt = cases.reduce((n, c) => n + (Array.isArray(c['物证与线索']) ? c['物证与线索'].filter(e => e?.['物证名']).length : 0), 0);
  const off = isOffDuty(stat);

  const lower = off
    ? renderStandbyBlock()
    : `<div class="ark-sec"><span>ACTIVE DIRECTIVES // 勤务简报</span><span style="cursor:pointer;text-decoration:underline;" data-jump="missions">详情 &gt;</span></div>` +
      (cases.length
        ? `<div style="padding:4px 2px;font-size:.86em;line-height:1.6;">${cases.map(c => `<div style="color:var(--ark-hi);font-weight:bold;margin-bottom:3px;">${esc(c.maj)}</div>`).join('')}<div style="font-size:.84em;color:var(--ark-dim);margin-top:4px;">进行中事件 ${cases.length} 项 · 已收录物证 ${evCnt} 件 · 在场队友 ${team.length} 人</div></div>`
        : renderStandbyBlock());

  return `<div class="ark-home-wrap"><div style="margin-bottom:10px;"><div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;margin-bottom:10px;"><div style="font-size:1.5em;font-weight:bold;color:var(--ark-hi);line-height:1;text-transform:uppercase;">${esc(hdr.name)} <span style="font-size:.46em;color:var(--ark-acc);margin-left:5px;font-weight:normal;vertical-align:middle;text-transform:none;">${esc(hdr.role)}</span></div><div style="text-align:right;flex-shrink:0;"><div style="font-size:.68em;color:var(--ark-acc);margin-bottom:2px;">NO. <span id="arkHomeBadgeNo">${esc(cfg.badgeId)}</span></div><div style="font-size:.6em;color:var(--ark-dim);">${state.isUT ? '<span class="ark-ut-glitch">SENSOR_NOISE_IGNORED</span>' : 'SECURE CONNECTION'}</div></div></div><div style="font-size:.76em;border-bottom:1px dashed var(--ark-brd);padding-bottom:9px;"><div style="color:var(--ark-sys, var(--ark-acc));letter-spacing:.5px;margin-bottom:4px;">&gt; SYSTEM ONLINE. WELCOME AGENT.</div><div style="display:flex;justify-content:space-between;gap:8px;font-size:.92em;"><span style="color:var(--ark-dim);">LOC: <span style="color:var(--ark-txt);">${esc(stat?.['当前位置'] || '定位中...')}</span></span><span style="color:var(--ark-txt);white-space:nowrap;">${esc(stat?.['时间'] || '--:--')}</span></div></div></div>${renderAnchorBox(hdr.ctx, team, true)}<div class="ark-grad-line"></div>${lower}</div>`;
}

function renderMissions(stat) {
  const cases = (stat?.['任务清单'] || []).filter(c => c && typeof c === 'object' && c.maj);
  const offLine = isOffDuty(stat) ? '<div class="ark-off-strip">OFF-DUTY // 非执勤时段</div>' : '';
  const hdr = `<div class="ark-sec"><span>MISSIONS OVERVIEW // 勤务与线索档案</span><span>ACTIVE: ${cases.length}</span></div>${offLine}`;
  if (!cases.length) {
    return `<div class="ark-home-wrap">${hdr}${renderStandbyBlock()}</div>`;
  }
  return hdr + cases.map((c, idx) => {
    const ck = `${c.maj}::${idx}`;
    const caseCollapsed = state.collapsedCases.has(ck);
    const evCollapsed = state.collapsedEvs.has(ck);
    const tHtml = (c.task_list || []).filter(t => t?.task).map((t, j) => {
      const tk = `${c.maj}::${t.task}::${j}`;
      const collapsed = state.collapsedTasks.has(tk);
      const iHtml = (t.items || []).filter(it => it?.['行动内容']).map(it =>
        `<div class="ark-act-row"><div class="ark-act-txt">${esc(it['行动内容'])}</div>${it['目标地点'] ? `<div class="ark-act-loc">${esc(it['目标地点'])}</div>` : ''}</div>`
      ).join('');
      return `<div style="margin-bottom:7px;"><button type="button" class="ark-tas-head" data-taskey="${esc(tk)}">${esc(t.task)}</button><div class="ark-collapse${collapsed ? ' is-closed' : ''}" style="height:${collapsed ? '0px' : 'auto'};"><div class="ark-collapse-inner">${iHtml}</div></div></div>`;
    }).join('');
    const evs = (c['物证与线索'] || []).filter(e => e?.['物证名']);
    const evRowsHtml = evs.length
      ? evs.map(ev => `<div class="ark-ev-row"><div class="ark-ev-top"><div class="ark-ev-name">${esc(ev['物证名'])}</div><span class="ark-tag ark-ev-status">${esc(ev['状态'] || '已收录')}</span></div><div class="ark-ev-loc">发现地点：${esc(ev['发现地点'] || '未知')}</div></div>`).join('')
      : '<div style="font-size:.78em;color:var(--ark-dim);padding-top:3px;">暂未提取物证或线索。</div>';
    const evHtml = `<div class="ark-ev-block${evCollapsed ? ' is-collapsed' : ''}"><button type="button" class="ark-ev-head" data-evkey="${esc(ck)}"><span>EVIDENCE &amp; CLUES // 物证与线索 (${evs.length})</span><span class="ark-caret">▼</span></button><div class="ark-collapse${evCollapsed ? ' is-closed' : ''}" style="height:${evCollapsed ? '0px' : 'auto'};"><div class="ark-ev-list">${evRowsHtml}</div></div></div>`;
    return `<div class="ark-case${caseCollapsed ? ' is-collapsed' : ''}"><i class="ark-case-bg"></i><i class="ark-case-bline"></i><button type="button" class="ark-maj-head" data-casekey="${esc(ck)}"><span>${esc(c.maj)}</span><span class="ark-caret">▼</span></button><div class="ark-collapse${caseCollapsed ? ' is-closed' : ''}" style="height:${caseCollapsed ? '0px' : 'auto'};"><div class="ark-collapse-inner"><div class="ark-maj-deco">DIRECTIVE_${String(idx + 1).padStart(2, '0')} // SQUAD_07 · TRACKING</div><div class="ark-tas-wrap">${tHtml}</div>${evHtml}</div></div></div>`;
  }).join('');
}

function renderSquad(stat, hdr) {
  const present = (stat?.['在场人员'] || []).filter(x => typeof x === 'string' && x !== META_MARK);
  const pSet = new Set(present), seen = new Set(), on = [], off = [];
  state.roster.forEach(m => { seen.add(m.name); (pSet.has(m.name) ? on : off).push(m); });
  present.forEach(nm => { if (!seen.has(nm)) on.push({ name: nm, badge: '', role: '当前在场人员' }); });
  on.forEach(m => { if (m.badge && !state.pings[m.name]) state.pings[m.name] = randPing(m.name === 'Mira'); });

  const row = (m, isOff) => {
    let pingHtml = '';
    if (m.badge) {
      const ms = state.pings[m.name] || 20;
      const bars = renderSignalBarsHtml(ms, isOff);
      const txt = isOff ? 'SIGNAL: --' : 'PING: ' + ms + 'ms';
      pingHtml = `<span class="ark-unit-ping">${bars}<span>${txt}</span></span>`;
    }
    return `<div class="ark-unit${isOff ? ' off' : ''}" data-unit="${esc(m.name)}"><div class="ark-unit-top"><div><span style="color:var(--ark-hi);font-weight:bold;font-size:.96em;">${esc(m.name)}</span><span class="ark-unit-badge">${esc(m.badge || 'NON-PSB//非内部人员')}</span></div>${pingHtml}</div><div style="font-size:.78em;color:var(--ark-txt);margin-top:4px;">${esc(m.role)}</div></div>`;
  };

  return `${renderAnchorBox(hdr.ctx, present, false)}<div class="ark-sec"><span>PRESENT // 当前在场 (${on.length})</span><span style="cursor:pointer;font-size:.9em;color:var(--ark-dim);" id="arkReloadWb">[刷新档案]</span></div>${on.length ? on.map(m => row(m, false)).join('') : '<div class="ark-empty">当前独自行动，无在场队友。</div>'}<div class="ark-divider">OFF-SCENE // 未在场档案成员 (${off.length})</div>${off.length ? off.map(m => row(m, true)).join('') : '<div style="font-size:.8em;color:var(--ark-dim);text-align:center;padding:8px 0;">全员均在现场。</div>'}`;
}

function renderRedTicker(isRed) {
  if (!isRed) return '';
  return `<div class="ark-red-ticker"><span class="ark-red-tag">红季警示</span><div class="ark-red-vp"><span class="ark-red-track" style="animation-delay:${getMarqueeDelay()};">${RED_MSG}　　　${RED_MSG}　　　</span></div></div>`;
}

function renderWorldMain(stat, curMonth, latestObj) {
  flushPendingPins();
  const meta = readChatMeta(), pinSet = new Set(meta.pins);
  const normCh = ch => (ch === '暗网悬赏' ? '暗网频道' : (ch === '街区论坛' ? '网络论坛' : ch));
  const newKeys = state.feedMode === 'active' ? getLatestNewFeedKeys(latestObj) : new Set();

  const modeBar = `<div class="ark-sec"><span>ANCHOR_FEED // ${curMonth ? curMonth + '月' : '赤港市'} · 信息流</span><div style="display:flex;gap:8px;"><span style="cursor:pointer;color:${state.feedMode === 'active' ? 'var(--ark-sys, var(--ark-acc))' : 'var(--ark-dim)'};" data-fmode="active">近期活跃</span><span style="cursor:pointer;color:${state.feedMode === 'archive' ? 'var(--ark-sys, var(--ark-acc))' : 'var(--ark-dim)'};" data-fmode="archive">归档(${meta.archive.length})</span></div></div>`;
  const chips = `<div class="ark-chips"><button class="ark-chip${state.feedChannel === 'all' ? ' active' : ''}" data-fch="all">全部</button>${CHANNELS.map(c => `<button class="ark-chip${state.feedChannel === c ? ' active' : ''}" data-fch="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;

  const sourceList = (state.feedMode === 'archive'
    ? meta.archive
    : (stat?.['资讯'] || []).filter(x => x?.['标题']).slice().reverse()
  ).map(it => ({ ...it, 渠道: normCh(it['渠道']) }));

  const list = sourceList.filter(it => state.feedChannel === 'all' || it['渠道'] === state.feedChannel);
  state._feedView = list;

  const flashKey = state.justPinnedKey;
  state.justPinnedKey = null;

  const cards = list.length ? list.map((it, idx) => {
    const k = itemKey(it), p = pinSet.has(k), chCls = CH_CLASS[it['渠道']] || 'ch-forum';
    const ico = (state.feedMode === 'active' && newKeys.has(k)) ? getChannelIconHtml(it['渠道']) : '';
    const act = state.feedMode === 'archive'
      ? `<button class="ark-lock-btn" data-restore="${idx}">恢复并锁定</button>`
      : `<button class="ark-lock-btn${p ? ' on' : ''}" data-pinidx="${idx}">${p ? SVG_LOCK + '<span>LOCKED</span>' : SVG_UNLOCK + '<span>LOCK</span>'}</button>`;
    const flashCls = (flashKey && flashKey === k) ? ' ark-lock-flash' : '';
    return `<div class="ark-feed${p ? ' pinned' : ''}${flashCls}"><div class="ark-feed-head"><div><span class="ch-tag ${chCls}">${ico}${esc(it['渠道'])}</span></div><div>${act}</div></div><div style="color:var(--ark-hi);font-weight:bold;font-size:.9em;margin-bottom:4px;">${esc(it['标题'])}</div><div style="font-size:.82em;line-height:1.55;color:var(--ark-txt);">${esc(it['内容'])}</div></div>`;
  }).join('') : `<div class="ark-empty">${state.feedMode === 'archive' ? `暂无归档（未锁定资讯超 ${FEED_MAX} 条后，最早条目自动移入此处）。` : '当前频道暂无资讯。'}</div>`;
  return modeBar + chips + cards;
}

function bindWorldEvents(container) {
  if (!container) return;
  container.querySelectorAll('[data-fmode]').forEach(b => b.addEventListener('click', () => { state.feedMode = b.dataset.fmode; renderAll(); }));
  container.querySelectorAll('[data-fch]').forEach(b => b.addEventListener('click', () => { state.feedChannel = b.dataset.fch; renderAll(); }));
  container.querySelectorAll('[data-pinidx]').forEach(b => b.addEventListener('click', () => {
    const it = state._feedView[parseInt(b.dataset.pinidx, 10)];
    if (!it) return;
    const curFeed = getLatestStatData().stat?.['资讯'];
    const meta = pendingPinMeta || readChatMeta();
    const k = itemKey(it);
    const idx = meta.pins.indexOf(k);
    const willPin = idx === -1;

    if (willPin && countActivePins(curFeed, meta.pins) >= LOCK_MAX) {
      triggerLockShake(b);
      popToast('warning', `已达锁定上限（${LOCK_MAX}/${LOCK_MAX}），请先解锁其他资讯`);
      return;
    }

    if (willPin) meta.pins.push(k);
    else meta.pins.splice(idx, 1);
    pendingPinMeta = meta;

    const card = b.closest('.ark-feed');
    b.classList.toggle('on', willPin);
    b.innerHTML = willPin ? (SVG_LOCK + '<span>LOCKED</span>') : (SVG_UNLOCK + '<span>LOCK</span>');
    if (card) {
      card.classList.toggle('pinned', willPin);
      clearTimeout(card._flashTimer);
      card.classList.remove('ark-lock-flash');
      if (willPin) {
        void card.offsetWidth;
        card.classList.add('ark-lock-flash');
        card._flashTimer = setTimeout(() => card.classList.remove('ark-lock-flash'), 460);
      }
    }

    clearTimeout(pinFlushTimer);
    pinFlushTimer = setTimeout(() => {
      if (isAlive()) flushPendingPins();
    }, 460);
  }));
  container.querySelectorAll('[data-restore]').forEach(b => b.addEventListener('click', () => {
    flushPendingPins();
    const item = state._feedView[parseInt(b.dataset.restore, 10)], cur = getLatestStatData();
    if (!item || !cur.stat || cur.msgId === null || typeof replaceVariables !== 'function') return;
    const meta = readChatMeta(), k = itemKey(item);
    if (!meta.pins.includes(k) && countActivePins(cur.stat['资讯'], meta.pins) >= LOCK_MAX) {
      triggerLockShake(b);
      popToast('warning', `已达锁定上限（${LOCK_MAX}/${LOCK_MAX}），请先解锁其他资讯`);
      return;
    }
    if (!meta.pins.includes(k)) meta.pins.push(k);
    meta.archive = meta.archive.filter(x => itemKey(x) !== k);
    writeChatMeta(meta);
    const list = (cur.stat['资讯'] || []).slice();
    list.push({ 渠道: item['渠道'], 标题: item['标题'], 内容: item['内容'] });
    replaceVariables({ ...cur.fullVars, stat_data: { ...cur.stat, 资讯: list } }, { type: 'message', message_id: cur.msgId });
    popToast('success', '已恢复并锁定，AI 将重新记住该资讯');
    state.justPinnedKey = k;
    state.feedMode = 'active';
    renderAll();
  }));
}

function renderThemeGroups(activeIdx, attr) {
  return [
    { key: 'mono', label: '单重点色' },
    { key: 'multi', label: '多色' },
    { key: 'light', label: '浅色' },
    { key: 'faction', label: '印象色' }
  ].map(g => {
    const items = THEMES.map((t, i) => ({ t, i })).filter(x => getThemeGroup(x.t.vars) === g.key);
    if (!items.length) return '';
    const gridCls = g.key === 'faction' ? 'ark-theme-grid faction' : 'ark-theme-grid';
    return `<div class="ark-theme-cat">${g.label}</div><div class="${gridCls}">` +
      items.map(x => {
        const bgDot = x.t.vars['--ark-sys']
          ? `linear-gradient(135deg, ${x.t.vars['--ark-acc']} 50%, ${x.t.vars['--ark-sys']} 50%)`
          : x.t.vars['--ark-acc'];
        const dot = `<span class="ark-dot" style="background:${bgDot};border:1px solid ${x.t.vars['--ark-brd']};"></span>`;
        const label = x.t.sub
          ? `<span class="ark-sw-stack"><span class="ark-sw-main">${esc(x.t.name)}</span><span class="ark-sw-sub">· ${esc(x.t.sub)}</span></span>`
          : `<span>${esc(x.t.name)}</span>`;
        return `<button class="ark-sw${activeIdx === x.i ? ' active' : ''}" ${attr}="${x.i}">${dot}${label}</button>`;
      }).join('') + '</div>';
  }).join('');
}

function renderSettings(cfg) {
  const diag = state.diagnostics.length
    ? state.diagnostics.map(d => `<div class="ark-diag${d.level === 'warn' ? ' warn' : ''}"><div style="font-weight:bold;color:${d.level === 'error' ? '#ff6b6b' : '#fbbf24'};">${d.level === 'error' ? '❌ ' : '⚠️ '}${esc(d.title)}</div><div style="color:var(--ark-dim);font-size:.88em;margin-top:2px;">路径：${esc(d.path)}</div><div style="margin-top:3px;">${esc(d.reason)}</div><div class="ark-diag-fix"><strong>修正建议：</strong>${esc(d.fix)}</div></div>`).join('') + '<div style="margin-bottom:14px;"><button class="ark-btn" id="arkCopyFix">[ 一键复制纠错提示词 ]</button></div>'
    : '<div style="border:1px solid var(--ark-brd);padding:8px 10px;margin-bottom:14px;font-size:.8em;color:var(--ark-dim);">MVU STATUS: NORMAL // 最近一轮变量解析正常。</div>';
  const pctT = Math.round(((cfg.termFontSize - 12) / 6) * 100);
  const pctB = Math.round(((cfg.barFontSize - 0.85) / 0.8) * 100);
  const fontPreview = `${cfg.termFontSize}px · ${Number(cfg.barFontSize).toFixed(2)}em`;
  return `<div class="ark-sec"><span>MVU DIAGNOSTICS // 变量诊断</span></div>${diag}
    <div class="ark-sec"><span>DISPLAY // 窗口与导航</span></div>
    <div style="margin-bottom:8px;" class="ark-seg"><button id="arkVC" class="${cfg.viewMode === 'center' ? 'active' : ''}">居中模态</button><button id="arkVF" class="${cfg.viewMode === 'float' ? 'active' : ''}">自由浮窗</button><button id="arkVFull" class="${cfg.viewMode === 'full' ? 'active' : ''}">全屏面板</button></div>
    <div style="margin-bottom:14px;" class="ark-seg"><button id="arkM5" class="${cfg.navMode !== 4 ? 'active' : ''}">底部 5 栏</button><button id="arkM4" class="${cfg.navMode === 4 ? 'active' : ''}">底部 4 栏 + 呼吸灯</button></div>
    <div class="ark-sec"><span>IDENTITY // 干员警号（仅当前对话）</span></div>
    <div style="display:flex;gap:6px;margin-bottom:14px;"><input type="text" class="ark-in" id="arkBadgeIn" value="${esc(cfg.badgeId)}" /><button class="ark-btn" id="arkRandBadge" style="flex-shrink:0;">随机</button></div>
    <div class="ark-fold${state.fontFoldOpen ? ' is-open' : ''}" id="arkFontFold">
      <button type="button" class="ark-fold-head" id="arkFontHead"><span>TYPOGRAPHY // 独立字号调节</span><span class="ark-fold-meta"><span id="arkFontPreview">${fontPreview}</span><span class="ark-fold-caret">▼</span></span></button>
      <div class="ark-collapse${state.fontFoldOpen ? '' : ' is-closed'}" id="arkFontDrawer" style="height:${state.fontFoldOpen ? 'auto' : '0px'};">
        <div class="ark-collapse-inner">
          <div class="ark-fold-body">
            <div style="margin-bottom:10px;font-size:.84em;"><div style="display:flex;justify-content:space-between;color:var(--ark-dim);"><span>终端字号</span><span id="arkTfv" style="color:var(--ark-acc);">${cfg.termFontSize}px</span></div><input type="range" class="ark-range" id="arkTfs" style="--pct:${pctT}%;" min="12" max="18" step="1" value="${cfg.termFontSize}" /></div>
            <div style="margin-bottom:6px;font-size:.84em;"><div style="display:flex;justify-content:space-between;color:var(--ark-dim);"><span>状态栏字号</span><span id="arkBfv" style="color:var(--ark-acc);">${Number(cfg.barFontSize).toFixed(2)}em</span></div><input type="range" class="ark-range" id="arkBfs" style="--pct:${pctB}%;" min="0.85" max="1.65" step="0.05" value="${cfg.barFontSize}" /></div>
          </div>
        </div>
      </div>
    </div>
    <div class="ark-sec"><span>THEME // 配色方案 (${THEMES.length})</span><label class="ark-switch-lbl"><input type="checkbox" class="ark-switch" id="arkSyncChk" ${cfg.syncTheme ? 'checked' : ''} /><span class="ark-switch-ui"></span><span>同步状态栏</span></label></div>
    <div style="margin-bottom:12px;">${renderThemeGroups(cfg.termThemeIdx, 'data-tidx')}</div>
    ${cfg.syncTheme ? '' : `<div class="ark-sec"><span>STATUS BAR // 状态栏独立配色</span></div><div>${renderThemeGroups(cfg.barThemeIdx, 'data-bidx')}</div>`}
    <div class="ark-sec" style="margin-top:16px;"><span>TERMINAL // 终端版本</span></div>
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:.82em;color:var(--ark-txt);padding:2px 0 4px;"><span>当前版本：${esc(TERM_VER)}</span><button class="ark-link-btn" id="arkCheckUpd">检查更新</button></div>`;
}

function renderAll() {
  if (!state.isOpen || !isAlive()) return;
  utGlitch.revert();
  const cfg = getActiveCfg(), latestObj = getLatestStatData(), { stat } = latestObj, hdr = getLatestHeaderInfo();
  const body = doc.getElementById('arkTermBody');
  if (!body) return;

  const prevTab = state._lastTab;
  const isTabChange = prevTab !== state.tab;
  const prevScroll = body.scrollTop;
  if (prevTab === 'settings') state.settingsScrollTop = prevScroll;
  state._lastTab = state.tab;

  renderNav(); updateAlerts();

  if (state.tab === 'world') {
    const curTime = String(stat?.['时间'] || '');
    const curMonth = parseInt((curTime.match(/^\d{4}-(\d{1,2})/) || [])[1], 10) || 0;
    const isRed = curMonth >= 5 && curMonth <= 10;
    const redFlag = isRed ? '1' : '0';

    let slot = doc.getElementById('arkWorldTickerSlot');
    let main = doc.getElementById('arkWorldMain');
    if (prevTab !== 'world' || !slot || !main) {
      body.innerHTML = '<div id="arkWorldTickerSlot"></div><div id="arkWorldMain"></div>';
      slot = doc.getElementById('arkWorldTickerSlot');
      main = doc.getElementById('arkWorldMain');
      slot.dataset.red = redFlag;
      slot.innerHTML = renderRedTicker(isRed);
    } else if (slot.dataset.red !== redFlag) {
      slot.dataset.red = redFlag;
      slot.innerHTML = renderRedTicker(isRed);
    }
    main.className = isTabChange ? 'ark-tab-fade' : '';
    main.innerHTML = renderWorldMain(stat, curMonth, latestObj);
    body.scrollTop = prevTab === 'world' ? prevScroll : 0;
    bindWorldEvents(main);
    return;
  }

  let inner = '';
  const hasCases = (stat?.['任务清单'] || []).some(c => c && typeof c === 'object' && c.maj);
  const isFullWrap = state.tab === 'home' || (state.tab === 'missions' && !hasCases);
  if (state.tab === 'home') inner = renderHome(stat, hdr, cfg);
  else if (state.tab === 'missions') inner = renderMissions(stat);
  else if (state.tab === 'squad') inner = renderSquad(stat, hdr);
  else inner = renderSettings(cfg);

  if (isFullWrap) {
    body.innerHTML = inner;
    if (isTabChange) body.firstElementChild?.classList.add('ark-tab-fade');
  } else {
    body.innerHTML = isTabChange ? `<div class="ark-tab-fade">${inner}</div>` : inner;
  }

  if (state.tab === 'home' && state._shouldRollBadge) {
    state._shouldRollBadge = false;
    const badgeEl = doc.getElementById('arkHomeBadgeNo');
    if (badgeEl) scrambleRollText(badgeEl, cfg.badgeId, 170);
  }

  if (state.tab === 'settings') body.scrollTop = state.settingsScrollTop;
  else if (prevTab === state.tab) body.scrollTop = prevScroll;
  else body.scrollTop = 0;

  body.querySelectorAll('.ark-maj-head').forEach(btn => {
    btn.addEventListener('click', () => {
      const ck = btn.dataset.casekey;
      const card = btn.closest('.ark-case');
      const box = btn.nextElementSibling;
      const willOpen = state.collapsedCases.has(ck);
      if (willOpen) state.collapsedCases.delete(ck);
      else state.collapsedCases.add(ck);
      card?.classList.toggle('is-collapsed', !willOpen);
      toggleCollapse(box, willOpen, { card, openMs: 300, closeMs: 230 });
    });
  });

  body.querySelectorAll('.ark-tas-head').forEach(btn => {
    btn.addEventListener('click', () => {
      const tk = btn.dataset.taskey;
      const card = btn.closest('.ark-case');
      const box = btn.nextElementSibling;
      const willOpen = state.collapsedTasks.has(tk);
      if (willOpen) state.collapsedTasks.delete(tk);
      else state.collapsedTasks.add(tk);
      toggleCollapse(box, willOpen, { card, openMs: 240, closeMs: 200 });
    });
  });

  body.querySelectorAll('.ark-ev-head').forEach(btn => {
    btn.addEventListener('click', () => {
      const ek = btn.dataset.evkey;
      const card = btn.closest('.ark-case');
      const block = btn.closest('.ark-ev-block');
      const box = btn.nextElementSibling;
      const listEl = box?.querySelector('.ark-ev-list');
      const willOpen = state.collapsedEvs.has(ek);
      if (willOpen) state.collapsedEvs.delete(ek);
      else state.collapsedEvs.add(ek);
      block?.classList.toggle('is-collapsed', !willOpen);
      toggleCollapse(box, willOpen, { card, evList: listEl, openMs: 300, closeMs: 230 });
    });
  });

  body.querySelectorAll('[data-jump]').forEach(el => el.addEventListener('click', () => { state.tab = el.dataset.jump; renderAll(); }));
  doc.getElementById('arkReloadWb')?.addEventListener('click', async () => { await ensureWB(true); rollPings(); renderAll(); popToast('info', '已重新扫描世界书档案'); });
  doc.getElementById('arkCheckUpd')?.addEventListener('click', e => {
    const btn = e.currentTarget;
    btn.classList.add('active');
    setTimeout(() => btn?.classList.remove('active'), 1000);
    if (typeof eventEmit === 'function') eventEmit('ark_check_update', { manual: true });
    else popToast('info', '当前加载器不支持热更新检测');
  });

  doc.getElementById('arkVC')?.addEventListener('click', () => { saveCurrentFloatGeom(); cfg.viewMode = 'center'; applyViewMode('center'); commitCfg(cfg); });
  doc.getElementById('arkVF')?.addEventListener('click', () => { cfg.viewMode = 'float'; applyViewMode('float'); commitCfg(cfg); });
  doc.getElementById('arkVFull')?.addEventListener('click', () => { saveCurrentFloatGeom(); cfg.viewMode = 'full'; applyViewMode('full'); commitCfg(cfg); });
  doc.getElementById('arkM5')?.addEventListener('click', () => { cfg.navMode = 5; commitCfg(cfg); });
  doc.getElementById('arkM4')?.addEventListener('click', () => { cfg.navMode = 4; commitCfg(cfg); });

  doc.getElementById('arkBadgeIn')?.addEventListener('input', e => {
    const val = writeChatBadge(e.target.value);
    cfg.badgeId = val;
    emitSilentCfg(cfg);
    syncStatusBars();
  });
  doc.getElementById('arkRandBadge')?.addEventListener('click', () => {
    const val = writeChatBadge(`PSB-${Math.floor(Math.random() * 10) + 78}-${Math.floor(Math.random() * 9000) + 1000}`);
    cfg.badgeId = val;
    state._shouldRollBadge = true;
    commitCfg(cfg);
  });

  doc.getElementById('arkFontHead')?.addEventListener('click', () => {
    state.fontFoldOpen = !state.fontFoldOpen;
    doc.getElementById('arkFontFold')?.classList.toggle('is-open', state.fontFoldOpen);
    toggleCollapse(doc.getElementById('arkFontDrawer'), state.fontFoldOpen, { openMs: 240, closeMs: 200 });
  });

  doc.getElementById('arkTfs')?.addEventListener('input', e => {
    cfg.termFontSize = parseInt(e.target.value, 10);
    e.target.style.setProperty('--pct', Math.round(((cfg.termFontSize - 12) / 6) * 100) + '%');
    doc.getElementById('arkTfv').textContent = cfg.termFontSize + 'px';
    const fp = doc.getElementById('arkFontPreview');
    if (fp) fp.textContent = `${cfg.termFontSize}px · ${Number(cfg.barFontSize).toFixed(2)}em`;
    emitSilentCfg(cfg); applyThemeAndFont();
  });
  doc.getElementById('arkBfs')?.addEventListener('input', e => {
    cfg.barFontSize = parseFloat(e.target.value);
    e.target.style.setProperty('--pct', Math.round(((cfg.barFontSize - 0.85) / 0.8) * 100) + '%');
    doc.getElementById('arkBfv').textContent = cfg.barFontSize.toFixed(2) + 'em';
    const fp = doc.getElementById('arkFontPreview');
    if (fp) fp.textContent = `${cfg.termFontSize}px · ${cfg.barFontSize.toFixed(2)}em`;
    emitSilentCfg(cfg); syncStatusBars();
  });

  doc.getElementById('arkSyncChk')?.addEventListener('change', e => { cfg.syncTheme = e.target.checked; if (cfg.syncTheme) cfg.barThemeIdx = cfg.termThemeIdx; commitCfg(cfg); });
  body.querySelectorAll('[data-tidx]').forEach(sw => sw.addEventListener('click', () => { cfg.termThemeIdx = parseInt(sw.dataset.tidx, 10); if (cfg.syncTheme) cfg.barThemeIdx = cfg.termThemeIdx; commitCfg(cfg); }));
  body.querySelectorAll('[data-bidx]').forEach(sw => sw.addEventListener('click', () => { cfg.barThemeIdx = parseInt(sw.dataset.bidx, 10); commitCfg(cfg); }));
  doc.getElementById('arkCopyFix')?.addEventListener('click', e => {
    const hints = [...new Set(state.diagnostics.map(d => d.promptHint))];
    const txt = '请按规则修正上一轮变量输出：\n' + hints.map((h, i) => `${i + 1}. ${h}`).join('\n');
    const clip = topWin.navigator?.clipboard || navigator?.clipboard;
    if (clip?.writeText) clip.writeText(txt).catch(() => {});
    else { const ta = doc.createElement('textarea'); ta.value = txt; doc.body.appendChild(ta); ta.select(); try { doc.execCommand('copy'); } catch {} ta.remove(); }
    e.target.textContent = '[ 已复制纠错提示词 ✓ ]';
    setTimeout(() => { if (e.target) e.target.textContent = '[ 一键复制纠错提示词 ]'; }, 1800);
  });
}

function mount() {
  if (!doc || !doc.body || !isAlive()) return;
  try { topWin.__arkCleanup?.(); } catch {}
  ['ark-term-style', 'ark-anim-defs', 'ark-term-fab', 'ark-term-mask', 'ark-term-backdrop'].forEach(id => doc.getElementById(id)?.remove());
  doc.querySelectorAll('body > .ark-fab').forEach(el => el.remove());

  const styleEl = doc.createElement('style');
  styleEl.id = 'ark-term-style';
  styleEl.textContent = TERMINAL_CSS + '\n' + ANIMATIONS_CSS;
  doc.head.appendChild(styleEl);

  doc.body.insertAdjacentHTML('beforeend', ANIM_SVG_DEFS);

  const fab = doc.createElement('div');
  fab.id = 'ark-term-fab';
  fab.className = 'ark-fab';
  fab.setAttribute('role', 'button');
  fab.setAttribute('tabindex', '0');
  fab.innerHTML = '<span class="ark-fab-ring"></span><span class="ark-fab-dot" id="arkFabDot"></span><span class="ark-fab-m">PSB</span><span class="ark-fab-s">TERM</span>';
  doc.body.appendChild(fab);

  const mask = doc.createElement('div');
  mask.id = 'ark-term-mask';
  mask.innerHTML = '<div id="ark-term-shell"><div class="ark-scan"></div><div class="ark-crt-beam"></div><div id="ark-boot-overlay"></div><div class="ark-top" id="arkDragBar"><div class="ark-top-title">Ark Harbor Public Safety Bureau</div><div class="ark-top-acts"><button class="ark-ibtn" id="arkTopSysBtn" style="display:none;"><span class="ark-led-orb ok" id="arkTopLed"></span><span>SYS</span></button><button class="ark-ibtn" id="arkCloseBtn">[×]</button></div></div><div class="ark-body" id="arkTermBody"></div><div class="ark-nav" id="arkTermNav"></div><div id="ark-resize-grip"></div></div>';
  doc.documentElement.appendChild(mask);

  doc.getElementById('arkTermBody')?.addEventListener('scroll', e => {
    if (state.tab === 'settings') state.settingsScrollTop = e.target.scrollTop;
  }, { passive: true });

  function syncViewport() {
    const { vw, vh, left, top } = getViewport();
    mask.style.setProperty('position', 'fixed', 'important');
    mask.style.setProperty('top', top + 'px', 'important');
    mask.style.setProperty('left', left + 'px', 'important');
    mask.style.setProperty('right', 'auto', 'important');
    mask.style.setProperty('bottom', 'auto', 'important');
    mask.style.setProperty('inset', 'auto', 'important');
    mask.style.setProperty('width', vw + 'px', 'important');
    mask.style.setProperty('height', vh + 'px', 'important');
    mask.style.setProperty('max-width', 'none', 'important');
    mask.style.setProperty('max-height', 'none', 'important');
    mask.style.setProperty('box-sizing', 'border-box', 'important');
  }
  state._syncViewport = syncViewport;
  syncViewport();

  const handleViewportChange = () => {
    if (!isAlive()) return;
    syncViewport();
    place();
    if (state.isOpen && loadCfg().viewMode === 'float') {
      const { vw, vh } = getViewport();
      const maxW = Math.max(1, vw - 16), maxH = Math.max(1, vh - 16);
      const minW = Math.min(vw * 0.45, maxW), minH = Math.min(vh * 0.35, maxH);
      const rc = sh.getBoundingClientRect();
      const w = clamp(rc.width, minW, maxW), h = clamp(rc.height, minH, maxH);
      sh.style.setProperty('min-width', minW + 'px', 'important');
      sh.style.setProperty('min-height', minH + 'px', 'important');
      sh.style.setProperty('max-width', maxW + 'px', 'important');
      sh.style.setProperty('max-height', maxH + 'px', 'important');
      sh.style.setProperty('width', w + 'px', 'important');
      sh.style.setProperty('height', h + 'px', 'important');
      sh.style.left = clamp(sh.offsetLeft, 0, Math.max(0, vw - w)) + 'px';
      sh.style.top = clamp(sh.offsetTop, 0, Math.max(0, vh - h)) + 'px';
    }
  };

  mask.addEventListener('click', e => { if (e.target === mask) closeTerminal(); });
  doc.getElementById('ark-boot-overlay')?.addEventListener('click', skipBoot);
  doc.getElementById('arkCloseBtn')?.addEventListener('click', closeTerminal);
  doc.getElementById('arkTopSysBtn')?.addEventListener('click', () => { state.tab = 'settings'; renderAll(); });

  const sh = doc.getElementById('ark-term-shell'), dBar = doc.getElementById('arkDragBar'), grip = doc.getElementById('ark-resize-grip');
  let wd = null, wr = null;
  dBar?.addEventListener('pointerdown', e => {
    if (loadCfg().viewMode !== 'float' || e.target.closest('button')) return;
    const startRect = sh.getBoundingClientRect();
    const anchorX = clamp(e.clientX - startRect.left, 0, sh.offsetWidth);
    const anchorY = clamp(e.clientY - startRect.top, 0, sh.offsetHeight);
    sh.style.setProperty('--ark-tuck-origin', `${anchorX}px ${anchorY}px`);
    wd = { pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, l: sh.offsetLeft, t: sh.offsetTop, moved: false, previewing: false, anchorX, anchorY };
    try { dBar.setPointerCapture(e.pointerId); } catch {}
  });
  dBar?.addEventListener('pointermove', e => {
    if (!wd || wd.pointerId !== e.pointerId) return;
    const dx = e.clientX - wd.sx, dy = e.clientY - wd.sy;
    if (Math.hypot(dx, dy) > 3) wd.moved = true;
    const { vw, vh } = getViewport();
    const layoutW = sh.offsetWidth;
    const layoutH = sh.offsetHeight;
    const overshoot = 24;
    const left = clamp(wd.l + dx, -overshoot, Math.max(-overshoot, vw - layoutW + overshoot));
    const top = clamp(wd.t + dy, -overshoot, Math.max(-overshoot, vh - layoutH + overshoot));
    sh.style.left = left + 'px';
    sh.style.top = top + 'px';

    const rightGap = vw - left - layoutW;
    const bottomGap = vh - top - layoutH;
    const sensor = 22;
    const nearLeft = left <= sensor;
    const nearRight = rightGap <= sensor;
    const nearTop = top <= sensor;
    const nearBottom = bottomGap <= sensor;
    const atCorner = (nearTop || nearBottom) && (nearLeft || nearRight);
    if (atCorner && !wd.previewing) {
      sh.classList.add('ark-corner-preview');
      wd.previewing = true;
    } else if (!atCorner && wd.previewing) {
      sh.classList.remove('ark-corner-preview');
      wd.previewing = false;
    }
  });
  const finishFloatDrag = e => {
    if (!wd || wd.pointerId !== e.pointerId) return;
    const drag = wd;
    wd = null;
    try { dBar.releasePointerCapture(e.pointerId); } catch {}
    if (!drag.moved || e.type !== 'pointerup' || loadCfg().viewMode !== 'float') {
      sh.classList.remove('ark-corner-preview');
      return;
    }

    const vp = getViewport();
    const layoutLeft = sh.offsetLeft;
    const layoutTop = sh.offsetTop;
    const layoutW = sh.offsetWidth;
    const layoutH = sh.offsetHeight;
    const leftGap = layoutLeft;
    const rightGap = vp.vw - layoutLeft - layoutW;
    const topGap = layoutTop;
    const bottomGap = vp.vh - layoutTop - layoutH;
    const cornerThreshold = 22;
    const nearLeft = leftGap <= cornerThreshold;
    const nearRight = rightGap <= cornerThreshold;
    const nearTop = topGap <= cornerThreshold;
    const nearBottom = bottomGap <= cornerThreshold;
    const atCorner = (nearTop || nearBottom) && (nearLeft || nearRight);
    if (!atCorner) {
      sh.classList.remove('ark-corner-preview');
      const finalLeft = clamp(layoutLeft, 0, Math.max(0, vp.vw - layoutW));
      const finalTop = clamp(layoutTop, 0, Math.max(0, vp.vh - layoutH));
      sh.style.left = finalLeft + 'px';
      sh.style.top = finalTop + 'px';
      saveFloatPos(finalLeft, finalTop);
      saveFloatSize(layoutW, layoutH);
      return;
    }

    saveFloatSize(layoutW, layoutH);
    saveFloatPos(layoutLeft, layoutTop);
    state._skipFloatSaveOnClose = true;
    sh.style.setProperty('--ark-tuck-x', nearLeft ? '-7px' : '7px');
    sh.style.setProperty('--ark-tuck-y', nearTop ? '-5px' : '5px');
    sh.classList.add('ark-corner-tucking');
    let finished = false;
    const finishOnce = () => {
      if (finished) return;
      finished = true;
      sh.removeEventListener('transitionend', onEnd);
      closeTerminal({ skipScheduleTuck: true });
      state._cancelTuck?.();
      fab.setAttribute('data-tucked', '1');
    };
    const onEnd = ev => {
      if (ev.target === sh && ev.propertyName === 'transform') finishOnce();
    };
    sh.addEventListener('transitionend', onEnd);
    topWin.setTimeout(finishOnce, 360);
  };
  dBar?.addEventListener('pointerup', finishFloatDrag);
  dBar?.addEventListener('pointercancel', e => { if (wd?.pointerId === e.pointerId) { wd = null; sh.classList.remove('ark-corner-preview'); } });
  grip?.addEventListener('pointerdown', e => {
    if (loadCfg().viewMode !== 'float') return;
    const rc = sh.getBoundingClientRect(); wr = { sx: e.clientX, sy: e.clientY, w: rc.width, h: rc.height };
    try { grip.setPointerCapture(e.pointerId); } catch {}
    e.stopPropagation();
  });
  grip?.addEventListener('pointermove', e => {
    if (!wr) return;
    const { vw, vh } = getViewport();
    const maxW = Math.max(1, vw - 16), maxH = Math.max(1, vh - 16);
    const minW = Math.min(vw * 0.45, maxW), minH = Math.min(vh * 0.35, maxH);
    let left = sh.offsetLeft, top = sh.offsetTop;
    left = clamp(left, 0, Math.max(0, vw - minW - 8));
    top = clamp(top, 0, Math.max(0, vh - minH - 8));
    sh.style.left = left + 'px';
    sh.style.top = top + 'px';
    const availableW = Math.max(minW, Math.min(maxW, vw - left - 8));
    const availableH = Math.max(minH, Math.min(maxH, vh - top - 8));
    sh.style.setProperty('min-width', minW + 'px', 'important');
    sh.style.setProperty('min-height', minH + 'px', 'important');
    sh.style.setProperty('max-width', maxW + 'px', 'important');
    sh.style.setProperty('max-height', maxH + 'px', 'important');
    sh.style.setProperty('width', clamp(wr.w + e.clientX - wr.sx, minW, availableW) + 'px', 'important');
    sh.style.setProperty('height', clamp(wr.h + e.clientY - wr.sy, minH, availableH) + 'px', 'important');
  });
  const finishFloatResize = () => {
    if (!wr) return;
    saveCurrentFloatGeom();
    wr = null;
  };
  grip?.addEventListener('pointerup', finishFloatResize);
  grip?.addEventListener('pointercancel', finishFloatResize);

  let curLeft = 0, curTop = 220, tuckTimer = null;
  function getBounds() {
    const { vw, vh } = getViewport();
    return { maxW: Math.max(vw - W, 0), maxH: Math.max(vh - H, 60) };
  }
  function cancelTuck() {
    clearTimeout(tuckTimer); tuckTimer = null;
    fab.setAttribute('data-tucked', '0');
  }
  function scheduleTuck(ms = 10000) {
    cancelTuck();
    const edge = fab.getAttribute('data-edge');
    if (state.isOpen || (edge !== 'left' && edge !== 'right')) return;
    if (ms <= 200) {
      fab.setAttribute('data-tucked', '1');
      return;
    }
    tuckTimer = setTimeout(() => {
      const curEdge = fab.getAttribute('data-edge');
      if (!state.isOpen && (curEdge === 'left' || curEdge === 'right')) {
        fab.setAttribute('data-tucked', '1');
      }
    }, ms);
  }
  state._cancelTuck = cancelTuck;
  state._scheduleTuck = scheduleTuck;

  function applyBallPos(nx, ny, snap) {
    const { maxW, maxH } = getBounds();
    curLeft = clamp(nx, 0, maxW);
    curTop = clamp(ny, 16, Math.max(maxH - 16, 16));
    if (snap) {
      if (curLeft <= EDGE) { curLeft = 0; fab.setAttribute('data-edge', 'left'); }
      else if (curLeft >= maxW - EDGE) { curLeft = maxW; fab.setAttribute('data-edge', 'right'); }
      else { fab.setAttribute('data-edge', 'none'); }
    }
    fab.style.setProperty('left', curLeft + 'px', 'important');
    fab.style.setProperty('top', curTop + 'px', 'important');
  }

  function place() {
    syncViewport();
    const pos = readPos(), { maxW, maxH } = getBounds();
    applyBallPos(pos.x * maxW, pos.y * maxH, true);
    scheduleTuck(10000);
  }

  let start = null, dragged = false, thresh = 6;
  fab.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    state._openFromTucked = !state.isOpen && fab.getAttribute('data-tucked') === '1';
    state._tuckedBallRect = state._openFromTucked ? fab.getBoundingClientRect() : null;
    cancelTuck();
    thresh = e.pointerType === 'mouse' ? 3 : 5;
    start = { x: e.clientX, y: e.clientY, l: curLeft, t: curTop };
    dragged = false;
    try { fab.setPointerCapture(e.pointerId); } catch {}
  });
  fab.addEventListener('pointermove', e => {
    if (!start) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y;
    if (!dragged && Math.hypot(dx, dy) < thresh) return;
    dragged = true;
    state._openFromTucked = false;
    state._tuckedBallRect = null;
    fab.classList.add('ark-drag');
    fab.setAttribute('data-edge', 'none');
    applyBallPos(start.l + dx, start.t + dy, false);
  });
  function endDrag(e) {
    if (!start) return;
    start = null;
    fab.classList.remove('ark-drag');
    try { fab.releasePointerCapture(e.pointerId); } catch {}
    if (!dragged) {
      if (e.type !== 'pointerup') {
        state._openFromTucked = false;
        state._tuckedBallRect = null;
        scheduleTuck(10000);
      }
      return;
    }
    applyBallPos(curLeft, curTop, true);
    const { maxW, maxH } = getBounds();
    savePos({ x: curLeft / Math.max(maxW, 1), y: curTop / Math.max(maxH, 1) });
    scheduleTuck(80);
  }
  fab.addEventListener('pointerup', endDrag);
  fab.addEventListener('pointercancel', endDrag);
  fab.addEventListener('click', () => {
    if (dragged) { dragged = false; return; }
    if (state.isOpen) closeTerminal();
    else openTerminal();
  });

  const onStopAction = e => {
    if (!isAlive()) return;
    if (e.type === 'keydown' && e.key !== 'Escape') return;
    if (e.type === 'click' && !e.target?.closest?.('#mes_stop')) return;
    setTimeout(() => {
      if (isAlive() && !isGeneratingNow()) stopFabWaiting();
    }, 250);
  };
  doc.addEventListener('click', onStopAction, true);
  doc.addEventListener('keydown', onStopAction, true);

  const pingTimer = setInterval(() => {
    if (!isAlive() || state.isUT) return;
    state.netPing = Math.max(4, state.netPing + Math.floor(Math.random() * 9) - 4);
    if (state.isOpen) {
      doc.querySelectorAll('.ark-live-ping').forEach(el => { el.textContent = `PING: ${state.netPing}ms`; });
    }
    syncStatusBarPing();
  }, 3500);

  const utInterval = setInterval(() => {
    if (!isAlive() || !state.isOpen || !state.isUT) return;
    utGlitch.trigger();
  }, 8500);

  const cleanup = () => {
    flushPendingPins();
    cancelTuck();
    clearFeedSyncTimers();
    clearTimeout(fabWaitFallbackTimer);
    clearInterval(fabWaitWatchTimer);
    clearTimeout(diagToastTimer);
    clearTimeout(pingReqTimer);
    clearTimeout(charRenderTimer);
    clearTimeout(statusSyncTimer);
    clearInterval(pingTimer);
    clearInterval(utInterval);
    utGlitch.revert();
    doc.removeEventListener('click', onStopAction, true);
    doc.removeEventListener('keydown', onStopAction, true);
    topWin.removeEventListener('resize', handleViewportChange);
    topWin.visualViewport?.removeEventListener('resize', handleViewportChange);
    topWin.visualViewport?.removeEventListener('scroll', syncViewport);
    window.removeEventListener('pagehide', cleanup);
    ['ark-term-style', 'ark-anim-defs', 'ark-term-fab', 'ark-term-mask'].forEach(id => doc.getElementById(id)?.remove());
  };
  topWin.__arkCleanup = cleanup;

  place(); syncChatBadge(); applyThemeAndFont(); updateAlerts(); ensureWB(false);
  setTimeout(() => { if (isAlive()) syncChatBadge(); }, 500);
  scheduleFeedSync([500, 1200]);
  setTimeout(() => { if (isAlive()) syncChatBadge(); }, 1500);
  topWin.addEventListener('resize', handleViewportChange);
  topWin.visualViewport?.addEventListener('resize', handleViewportChange);
  topWin.visualViewport?.addEventListener('scroll', syncViewport);
  window.addEventListener('pagehide', cleanup);
}

if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', mount);
else mount();

if (typeof eventOn === 'function') {
  eventOn('ark_ping_request', () => {
    if (!isAlive()) return;
    clearTimeout(pingReqTimer);
    pingReqTimer = setTimeout(() => { if (isAlive()) syncStatusBarPing(); }, 120);
  });
  eventOn('mag_command_parsed', (v, c, msg) => {
    if (!isAlive()) return;
    if (isOpeningGreeting(msg)) {
      state.diagnostics = [];
      state.diagAutoJumped = false;
      updateAlerts();
      if (state.isOpen) renderAll();
      return;
    }
    state.diagnostics = auditMessage(msg);
    state.diagAutoJumped = false;
    updateAlerts();

    if (state.diagnostics.length > 0) {
      stopFabWaiting();
    }

    if (Date.now() > chatLoadMuteUntil) {
      clearTimeout(diagToastTimer);
      diagToastTimer = setTimeout(() => {
        if (!isAlive() || !state.diagnostics.length) return;
        const errs = state.diagnostics.filter(d => d.level === 'error').length;
        const warns = state.diagnostics.filter(d => d.level === 'warn').length;
        if (errs) popToast('error', `❌ 发现 ${errs} 处结构错误，点开悬浮球直接查看建议`);
        else if (warns) popToast('warning', `⚠️ 发现 ${warns} 处不规范，点开悬浮球查看详情`);
      }, 280);
    }
    if (state.isOpen) renderAll();
  });
  eventOn('mag_variable_update_ended', () => {
    if (!isAlive()) return;
    stopFabWaiting();
    if (state.diagnostics.length === 0 && Date.now() > chatLoadMuteUntil) {
      triggerFabSyncPulse(doc.getElementById('ark-term-fab'));
    }
    scheduleStatusBarSync(80);
    if (state.isOpen) renderAll();
    scheduleFeedSync([220, 650, 1400]);
  });
  ['mag_variable_initialized', 'mag_variable_initiailized'].forEach(evName => {
    eventOn(evName, () => {
      if (!isAlive()) return;
      syncChatBadge();
      scheduleFeedSync([220, 650, 1400]);
    });
  });
  eventOn('ark_config_changed', () => {
    if (!isAlive()) return;
    applyThemeAndFont();
    if (state.isOpen && !state._silentCfgEmit) renderAll();
  });
  eventOn('ark_cycle_bar_theme', () => {
    if (!isAlive()) return;
    const cfg = getActiveCfg();
    if (cfg.syncTheme) {
      cfg.termThemeIdx = ((cfg.termThemeIdx || 0) + 1) % THEMES.length;
      cfg.barThemeIdx = cfg.termThemeIdx;
    } else {
      cfg.barThemeIdx = ((cfg.barThemeIdx || 0) + 1) % THEMES.length;
    }
    saveCfg(cfg);
  });
  const stEvents = (typeof tavern_events !== 'undefined' && tavern_events)
    || topWin.SillyTavern?.getContext?.()?.event_types
    || null;
  if (stEvents) {
    if (stEvents.GENERATION_STARTED) {
      eventOn(stEvents.GENERATION_STARTED, () => {
        if (!isAlive()) return;
        startFabWaiting();
      });
    }
    if (stEvents.GENERATION_STOPPED) {
      eventOn(stEvents.GENERATION_STOPPED, () => {
        if (!isAlive()) return;
        stopFabWaiting();
      });
    }
    if (stEvents.GENERATION_ENDED) {
      eventOn(stEvents.GENERATION_ENDED, () => {
        if (!isAlive()) return;
        clearTimeout(fabWaitFallbackTimer);
        fabWaitFallbackTimer = setTimeout(() => {
          if (isAlive()) stopFabWaiting();
        }, 2500);
      });
    }
    ['CHAT_CHANGED', 'MESSAGE_SWIPED', 'MESSAGE_DELETED', 'MESSAGE_EDITED', 'CHARACTER_MESSAGE_RENDERED'].forEach(ev => {
      if (stEvents[ev]) eventOn(stEvents[ev], () => {
        if (!isAlive()) return;
        if (ev === 'CHARACTER_MESSAGE_RENDERED') {
          clearTimeout(charRenderTimer);
          charRenderTimer = setTimeout(() => {
            charRenderTimer = null;
            if (!isAlive()) return;
            updateAlerts();
            syncStatusBars();
            if (state.isOpen) renderAll();
          }, 160);
          return;
        }
        if (ev === 'CHAT_CHANGED') {
          clearTimeout(pinFlushTimer);
          pinFlushTimer = null;
          pendingPinMeta = null;
          clearTimeout(charRenderTimer);
          charRenderTimer = null;
          chatLoadMuteUntil = Date.now() + 1800;
          clearTimeout(diagToastTimer);
          clearFeedSyncTimers();
          state.diagnostics = [];
          state.diagAutoJumped = false;
          state.wbLoaded = false;
          state.collapsedCases.clear();
          state.collapsedTasks.clear();
          state.collapsedEvs.clear();
          stopFabWaiting();
          syncChatBadge();
          setTimeout(() => { if (isAlive()) syncChatBadge(); }, 280);
          scheduleFeedSync([400, 1000]);
        }
        if (ev === 'MESSAGE_SWIPED' || ev === 'MESSAGE_DELETED') {
          setTimeout(() => {
            if (!isAlive()) return;
            const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : null;
            const ownStat = (lastId !== null && typeof getVariables === 'function')
              ? getVariables({ type: 'message', message_id: lastId })?.stat_data
              : null;
            if (!isGeneratingNow() && (ev === 'MESSAGE_DELETED' || ownStat)) {
              syncAndTrimFeed();
              if (state.isOpen) renderAll();
            }
          }, 80);
        }
        updateAlerts();
        scheduleStatusBarSync(120);
        if (state.isOpen) renderAll();
      });
    });
  }
}
