export const ANIM_SVG_DEFS = `
<svg id="ark-anim-defs" style="position:absolute;width:0;height:0;overflow:hidden;pointer-events:none;" aria-hidden="true">
  <defs>
    <clipPath id="arkShieldClip" clipPathUnits="userSpaceOnUse">
      <path d="M12 2L4 5v6c0 5.5 3.4 9.3 8 11 4.6-1.7 8-5.5 8-11V5l-8-3z"/>
    </clipPath>
  </defs>
</svg>`;

export const ANIMATIONS_CSS = `
/* ==================== 1. 原版保留 / 去光整合的关键帧 ==================== */
@keyframes arkBlink { 0%{opacity:1} 50%{opacity:.28} 100%{opacity:1} }
@keyframes arkBreatheOk { 0%,100%{opacity:.45} 50%{opacity:1} }
@keyframes arkBreatheErr { 0%,100%{opacity:.4} 50%{opacity:1} }
@keyframes arkGlitch { 0%,92%,100%{transform:translate(0);opacity:1} 94%{transform:translate(-2px,0);opacity:.7} 96%{transform:translate(2px,0);opacity:.85} }
@keyframes arkMarquee { 0%{transform:translateX(0)} 100%{transform:translateX(-50%)} }

.ark-led-orb.ok { animation: arkBreatheOk 2.6s ease-in-out infinite; }
.ark-led-orb.err { animation: arkBreatheErr 1.5s ease-in-out infinite; }
.ark-boot-err { animation: arkGlitch .35s linear 2; }
.ark-ut-glitch { animation: arkGlitch 4.5s infinite; }
.ark-red-track { animation: arkMarquee 22s linear infinite; }
.ark-red-ticker:hover .ark-red-track { animation-play-state: paused; }

/* ==================== 2. 全局 CRT 慢速扫描带（纯 GPU translate3d）& 切页淡入 ==================== */
@keyframes arkCrtSweep {
  0%   { transform: translate3d(0, -120%, 0); opacity: 0; }
  10%  { opacity: .045; }
  85%  { opacity: .045; }
  100% { transform: translate3d(0, 525%, 0); opacity: 0; }
}
.ark-crt-beam {
  position: absolute; left: 0; right: 0; top: 0; height: 20%;
  background: linear-gradient(to bottom, transparent, var(--ark-acc), transparent);
  pointer-events: none; z-index: 1;
  will-change: transform, opacity;
  animation: arkCrtSweep 7.5s linear infinite;
}

@keyframes arkTabFade {
  from { opacity: 0; transform: translate3d(0, 3px, 0); }
  to   { opacity: 1; transform: translate3d(0, 0, 0); }
}
.ark-tab-fade { animation: arkTabFade .16s ease-out; }

/* ==================== 3. 悬浮球：报错红点纯缩放 + 等待纯透明度呼吸 + 成功落盘环 ==================== */
@keyframes arkDotPulse {
  0%, 100% { transform: scale(.92); }
  50%      { transform: scale(1.22); }
}
@keyframes arkFabWait {
  0%, 100% { opacity: 1; }
  50%      { opacity: .35; }
}
@keyframes arkFabRing {
  0%   { transform: scale(1); opacity: .95; }
  100% { transform: scale(1.85); opacity: 0; }
}
#ark-term-fab .ark-fab-dot.show {
  animation: arkDotPulse 1.35s ease-in-out infinite;
}
#ark-term-fab.ark-fab-waiting {
  animation: arkFabWait 1.05s ease-in-out infinite !important;
}
.ark-fab-ring {
  position: absolute; inset: -2px; border-radius: 50% !important;
  border: 1.5px solid var(--ark-sys, var(--ark-acc));
  opacity: 0; pointer-events: none;
}
#ark-term-fab.ark-fab-pulsed .ark-fab-ring {
  animation: arkFabRing .75s cubic-bezier(.15, .7, .3, 1);
}

/* ==================== 4. 待机 1A 打字机步进省略号 ==================== */
@keyframes arkDotsStep {
  0%   { content: ""; }
  25%  { content: "."; }
  50%  { content: ".."; }
  75%  { content: "..."; }
  100% { content: ""; }
}
.ark-sb-dots::after {
  display: inline-block; content: ""; width: 1.5em; text-align: left;
  animation: arkDotsStep 1.8s steps(1) infinite;
}

/* ==================== 5. 统一纯 GPU 平滑抽屉（大任务 / 子阶段 / 证物 / 字号）+ 证物依次滑入 ==================== */
.ark-collapse {
  overflow: hidden;
  contain: layout style;
}
.ark-collapse-inner {
  opacity: 1;
}
.ark-collapse.is-closed > .ark-collapse-inner {
  opacity: 0;
}

.ark-maj-head {
  all: unset; box-sizing: border-box; width: 100%;
  display: flex; justify-content: space-between; align-items: center;
  color: var(--ark-hi); font-weight: bold; font-size: .98em;
  cursor: pointer; user-select: none;
}
.ark-case.is-collapsed > .ark-maj-head .ark-caret,
.ark-ev-block.is-collapsed > .ark-ev-head .ark-caret {
  transform: rotate(-90deg);
}

.ark-tas-head {
  all: unset; box-sizing: border-box; width: 100%; display: block;
  cursor: pointer; color: var(--ark-txt); font-weight: bold; font-size: .88em;
  margin-bottom: 4px; user-select: none;
}
.ark-tas-head:hover { color: var(--ark-hi); }

.ark-fold-head {
  all: unset; box-sizing: border-box; width: 100%;
  display: flex; align-items: center; justify-content: space-between;
  font-size: .72em; color: var(--ark-acc); letter-spacing: 1.3px;
  margin: 2px 0 0; border-bottom: 1px dashed var(--ark-brd) !important;
  padding-bottom: 4px; cursor: pointer; user-select: none;
}
.ark-fold:not(.is-open) .ark-fold-caret { transform: rotate(-90deg); }
.ark-fold.is-open .ark-fold-caret { transform: rotate(0deg); }
.ark-fold .ark-fold-body { padding: 9px 0 0; }

#ark-term-shell .ark-case { transition: border-top-color .15s ease; }
#ark-term-shell .ark-case:hover { border-top-color: var(--ark-anc-bd); }
#ark-term-shell .ark-case:hover > .ark-case-bg { border-right-color: var(--ark-anc-bd); }
#ark-term-shell .ark-case:hover > .ark-case-bline { background: var(--ark-anc-bd); }
#ark-term-shell .ark-act-row {
  border-left: 1px solid transparent;
  transition: padding-left .14s ease, border-color .14s ease;
}
#ark-term-shell .ark-act-row:hover {
  padding-left: 13px; border-left-color: var(--ark-acc);
}

#ark-term-shell .ark-ev-row {
  opacity: 1;
  transform: translate3d(0, 0, 0);
}
@keyframes arkEvSlideIn {
  0%   { opacity: 0; transform: translate3d(-16px, 0, 0); }
  100% { opacity: 1; transform: translate3d(0, 0, 0); }
}
#ark-term-shell .ark-ev-row.ev-enter {
  opacity: 0;
  transform: translate3d(-16px, 0, 0);
  animation: arkEvSlideIn .28s cubic-bezier(.22, 1, .36, 1) forwards;
  animation-delay: var(--ev-delay, 0ms);
}
@keyframes arkEvSlideOut {
  0%   { opacity: 1; transform: translate3d(0, 0, 0); }
  100% { opacity: 0; transform: translate3d(-10px, 0, 0); }
}
#ark-term-shell .ark-ev-row.ev-leave {
  animation: arkEvSlideOut .16s cubic-bezier(.4, 0, .2, 1) forwards;
  animation-delay: var(--ev-out-delay, 0ms);
}

/* ==================== 6. 队友 3 格硬像素信号柱（无发光） ==================== */
@keyframes arkBarMidTwitch {
  0%, 90%, 100% { opacity: .9; }
  93%           { opacity: .18; }
}
@keyframes arkBarWarn {
  0%, 100% { opacity: .22; }
  50%      { opacity: 1; }
}
.ark-unit-ping {
  display: inline-flex; align-items: center; gap: 6px;
}
.ark-sig-bars {
  display: inline-flex; align-items: flex-end; gap: 1.6px; height: 10px; flex-shrink: 0;
}
.ark-sig-bars i {
  display: block; width: 2.3px; background: var(--ark-acc); font-style: normal;
}
.ark-sig-bars i:nth-child(1) { height: 3px; }
.ark-sig-bars i:nth-child(2) { height: 6px; }
.ark-sig-bars i:nth-child(3) { height: 9px; }
.ark-sig-bars.s3 i { background: var(--ark-acc); opacity: 1; }
.ark-sig-bars.s2 i:nth-child(1) { opacity: .9; }
.ark-sig-bars.s2 i:nth-child(2) { animation: arkBarMidTwitch 3.8s infinite; }
.ark-sig-bars.s2 i:nth-child(3) { opacity: .18; }
.ark-sig-bars.s1 i:nth-child(1) { background: #f59e0b; animation: arkBarWarn 1.35s ease-in-out infinite; }
.ark-sig-bars.s1 i:nth-child(2),
.ark-sig-bars.s1 i:nth-child(3) { opacity: .16; }
.ark-sig-bars.s0 i { height: 2px !important; background: var(--ark-dim); opacity: .45; }

/* ==================== 7. 资讯：7 大渠道图标动效 & 上锁扫光 & 上限震颤 ==================== */
.ark-ch-ico {
  display: inline-flex; align-items: center; justify-content: center;
  margin-right: 5px; flex-shrink: 0;
}
.ark-ch-ico svg { width: 11px; height: 11px; display: block; overflow: visible; }

/* 内网通报：安保盾自上而下竖直硬切扫纹 */
@keyframes arkShieldDown {
  0%, 66%   { transform: translateY(-4px); opacity: 0; }
  68%       { opacity: .92; }
  92%       { transform: translateY(25px); opacity: .92; }
  94%, 100% { transform: translateY(25px); opacity: 0; }
}
.ark-shield-scan { animation: arkShieldDown 3.0s linear infinite; }

/* 官方公告：平时三弧常驻显示，播报两拍时清空后 1→2→3 逐步出现 */
@keyframes arkHornBody {
  0%, 51%, 100% { transform: rotate(0deg); }
  54% { transform: rotate(-6deg); }
  63% { transform: rotate(0deg); }
  67% { transform: rotate(-6deg); }
  77% { transform: rotate(0deg); }
}
@keyframes arkHornA1 {
  0%, 51%   { opacity: 1; }
  52%, 53%  { opacity: 0; }
  54%, 64%  { opacity: 1; }
  65%, 66%  { opacity: 0; }
  67%, 100% { opacity: 1; }
}
@keyframes arkHornA2 {
  0%, 51%   { opacity: 1; }
  52%, 56%  { opacity: 0; }
  57%, 64%  { opacity: 1; }
  65%, 69%  { opacity: 0; }
  70%, 100% { opacity: 1; }
}
@keyframes arkHornA3 {
  0%, 51%   { opacity: 1; }
  52%, 59%  { opacity: 0; }
  60%, 64%  { opacity: 1; }
  65%, 72%  { opacity: 0; }
  73%, 100% { opacity: 1; }
}
.ark-horn-body { transform-origin: 5px 12px; animation: arkHornBody 2.8s linear infinite; }
.ark-horn-a1   { animation: arkHornA1 2.8s steps(1, end) infinite; }
.ark-horn-a2   { animation: arkHornA2 2.8s steps(1, end) infinite; }
.ark-horn-a3   { animation: arkHornA3 2.8s steps(1, end) infinite; }

/* 新闻电台：3 根均衡器音柱 */
@keyframes arkEq1 { 0%,100%{height:3px} 50%{height:8px} }
@keyframes arkEq2 { 0%,100%{height:7px} 50%{height:3px} }
@keyframes arkEq3 { 0%,100%{height:4px} 50%{height:9px} }
.ark-eq-mini {
  display: inline-flex; align-items: flex-end; gap: 1.5px; height: 9px; margin-right: 5px;
}
.ark-eq-mini i { display: block; width: 1.5px; background: currentColor; font-style: normal; }
.ark-eq-mini i:nth-child(1) { animation: arkEq1 1.1s ease-in-out infinite; }
.ark-eq-mini i:nth-child(2) { animation: arkEq2 .85s ease-in-out infinite; }
.ark-eq-mini i:nth-child(3) { animation: arkEq3 1.25s ease-in-out infinite; }

/* 同城招聘：标准开口扳手（收窄幅度 -11°~+2°，低频轻敲两下） */
@keyframes arkWrenchKnock {
  0%, 72%   { transform: rotate(0deg); animation-timing-function: ease-out; }
  76%       { transform: rotate(-11deg); animation-timing-function: cubic-bezier(.55, 0, .95, .45); }
  79.5%     { transform: rotate(2deg); animation-timing-function: ease-out; }
  83%       { transform: rotate(-11deg); animation-timing-function: cubic-bezier(.55, 0, .95, .45); }
  86.5%     { transform: rotate(2deg); animation-timing-function: ease-out; }
  91%, 100% { transform: rotate(0deg); }
}
.ark-wrench-svg { transform-origin: 22% 78%; animation: arkWrenchKnock 3.4s infinite; }

/* 网络论坛：气泡上下轻浮 + 内部 ... 步进打字 */
@keyframes arkBubbleNod { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-1px)} }
@keyframes arkFbD1 { 0%,18%{opacity:0} 19%,84%{opacity:1} 85%,100%{opacity:0} }
@keyframes arkFbD2 { 0%,38%{opacity:0} 39%,84%{opacity:1} 85%,100%{opacity:0} }
@keyframes arkFbD3 { 0%,58%{opacity:0} 59%,84%{opacity:1} 85%,100%{opacity:0} }
.ark-bubble-ico { animation: arkBubbleNod 2.4s ease-in-out infinite; }
.ark-fb-d1 { animation: arkFbD1 1.9s steps(1, end) infinite; }
.ark-fb-d2 { animation: arkFbD2 1.9s steps(1, end) infinite; }
.ark-fb-d3 { animation: arkFbD3 1.9s steps(1, end) infinite; }

/* 娱乐资讯：正圆形 LIVE 呼吸点 */
@keyframes arkLiveDot { 0%,100%{opacity:.35} 50%{opacity:1} }
#ark-term-shell .ch-tag .ark-live-dot {
  width: 5px !important; height: 5px !important;
  border-radius: 50% !important;
  background: currentColor; display: inline-block; margin-right: 5px; flex-shrink: 0;
  animation: arkLiveDot 2s ease-in-out infinite;
}

/* 暗网频道：2×2 密钥矩阵异步跳动 */
@keyframes arkMatrix1 { 0%,45%,100%{opacity:.25} 50%,80%{opacity:1} }
@keyframes arkMatrix2 { 0%,20%,75%,100%{opacity:1} 35%,65%{opacity:.2} }
.ark-enc-matrix {
  display: inline-grid; grid-template-columns: repeat(2, 2.5px); gap: 1.5px; margin-right: 5px;
}
.ark-enc-matrix i { display: block; width: 2.5px; height: 2.5px; background: currentColor; font-style: normal; }
.ark-enc-matrix i:nth-child(1) { animation: arkMatrix1 2.2s infinite; }
.ark-enc-matrix i:nth-child(2) { animation: arkMatrix2 1.8s infinite; }
.ark-enc-matrix i:nth-child(3) { animation: arkMatrix2 2.5s infinite reverse; }
.ark-enc-matrix i:nth-child(4) { animation: arkMatrix1 1.9s infinite .4s; }

/* 资讯 LOCK 上锁左内框微扫光（1:1 原版样式纯 GPU 实现） */
@keyframes arkLockBar {
  0%   { transform: scaleX(1); opacity: 1; }
  100% { transform: scaleX(0); opacity: 0; }
}
@keyframes arkLockGlow {
  0%   { opacity: 1; }
  100% { opacity: 0; }
}
#ark-term-shell .ark-feed.ark-lock-flash::before {
  content: ""; position: absolute; left: 0; top: 0; bottom: 0; width: 4px;
  background: var(--ark-sys, var(--ark-acc));
  transform-origin: left center; pointer-events: none; will-change: transform, opacity;
  animation: arkLockBar .42s ease-out forwards;
}
#ark-term-shell .ark-feed.ark-lock-flash::after {
  content: ""; position: absolute; top: -1px; right: -1px; bottom: -1px; left: -3px;
  pointer-events: none;
  box-shadow: 0 0 12px var(--ark-anc-bd);
  will-change: opacity;
  animation: arkLockGlow .42s ease-out forwards;
}

/* 资讯 LOCK 达上限：卡住左右快速震颤 + 透明底自动反色描边 */
@keyframes arkLockShake {
  0%, 100% { transform: translate3d(0, 0, 0); }
  15%      { transform: translate3d(-4px, 0, 0); }
  30%      { transform: translate3d(4px, 0, 0); }
  45%      { transform: translate3d(-3px, 0, 0); }
  60%      { transform: translate3d(3px, 0, 0); }
  75%      { transform: translate3d(-1.5px, 0, 0); }
  90%      { transform: translate3d(1.5px, 0, 0); }
}
#ark-term-shell .ark-lock-btn.ark-lock-shake {
  animation: arkLockShake .36s cubic-bezier(.36, .07, .19, .97);
  border-color: var(--ark-inv-color, #ff3b30) !important;
  color: var(--ark-inv-color, #ff3b30) !important;
  font-weight: bold;
}

/* ==================== 8. UT 全局随机字词微故障 ==================== */
.ark-ut-word-shift {
  display: inline-block;
  transform: translateY(-1.2px) skewX(-2deg);
  opacity: .85;
}
`;

const SVG_SHIELD = `<svg viewBox="0 0 24 24"><path d="M12 2L4 5v6c0 5.5 3.4 9.3 8 11 4.6-1.7 8-5.5 8-11V5l-8-3z" fill="currentColor"/><g clip-path="url(#arkShieldClip)"><rect class="ark-shield-scan" x="2" y="0" width="20" height="2.4" fill="var(--ark-bg)"/></g></svg>`;
const SVG_HORN_64 = `<svg viewBox="0 0 24 24" fill="none"><path class="ark-horn-body" d="M1.5 8.4h4.3L12.6 3.6v16.8L5.8 15.6H1.5V8.4z" fill="currentColor"/><path class="ark-horn-a1" d="M15.0 9.7a3.8 3.8 0 0 1 0 4.6" stroke="currentColor" stroke-width="1.35" stroke-linecap="butt"/><path class="ark-horn-a2" d="M17.3 7.9a6.7 6.7 0 0 1 0 8.2" stroke="currentColor" stroke-width="1.35" stroke-linecap="butt"/><path class="ark-horn-a3" d="M19.6 6.1a9.6 9.6 0 0 1 0 11.8" stroke="currentColor" stroke-width="1.35" stroke-linecap="butt"/></svg>`;
const SVG_WRENCH = `<svg class="ark-wrench-svg" viewBox="0 0 24 24" fill="currentColor"><path d="M17.8 3.2A5.1 5.1 0 0 0 11.5 9.6L3.3 17.8A2.1 2.1 0 0 0 6.2 20.7L14.4 12.5A5.1 5.1 0 0 0 20.8 6.2L17.3 9.7L14.3 6.7Z"/></svg>`;
const SVG_BUBBLE = `<svg viewBox="0 0 24 24"><path d="M3 4h18v12H9.5L4.5 20v-4H3V4z" fill="currentColor"/><rect class="ark-fb-d1" x="6.5" y="8.8" width="2.4" height="2.4" fill="var(--ark-bg)"/><rect class="ark-fb-d2" x="10.8" y="8.8" width="2.4" height="2.4" fill="var(--ark-bg)"/><rect class="ark-fb-d3" x="15.1" y="8.8" width="2.4" height="2.4" fill="var(--ark-bg)"/></svg>`;

export const CHANNEL_ICONS = {
  '内网通报': `<span class="ark-ch-ico">${SVG_SHIELD}</span>`,
  '官方公告': `<span class="ark-ch-ico">${SVG_HORN_64}</span>`,
  '新闻电台': `<span class="ark-eq-mini"><i></i><i></i><i></i></span>`,
  '同城招聘': `<span class="ark-ch-ico">${SVG_WRENCH}</span>`,
  '网络论坛': `<span class="ark-ch-ico ark-bubble-ico">${SVG_BUBBLE}</span>`,
  '街区论坛': `<span class="ark-ch-ico ark-bubble-ico">${SVG_BUBBLE}</span>`,
  '娱乐资讯': `<span class="ark-live-dot"></span>`,
  '暗网频道': `<span class="ark-enc-matrix"><i></i><i></i><i></i><i></i></span>`,
  '暗网悬赏': `<span class="ark-enc-matrix"><i></i><i></i><i></i><i></i></span>`
};

export function getChannelIconHtml(ch) {
  return CHANNEL_ICONS[ch] || '';
}

export function renderSignalBarsHtml(ms, isOff) {
  const lvl = isOff ? 's0' : (ms < 180 ? 's3' : (ms < 600 ? 's2' : 's1'));
  return `<span class="ark-sig-bars ${lvl}"><i></i><i></i><i></i></span>`;
}

function cancelAnimList(list) {
  if (!Array.isArray(list)) return;
  list.forEach(a => { try { a.cancel(); } catch {} });
}

function collectFollowingSiblings(box, stopEl) {
  const list = [];
  let cur = box;
  while (cur && cur !== stopEl && cur.parentElement) {
    let sib = cur.nextElementSibling;
    while (sib) {
      if (
        sib.tagName !== 'STYLE' && sib.tagName !== 'SCRIPT' &&
        !sib.classList.contains('ark-case-bg') && !sib.classList.contains('ark-case-bline')
      ) {
        list.push(sib);
      }
      sib = sib.nextElementSibling;
    }
    cur = cur.parentElement;
  }
  return list;
}

export function toggleCollapse(box, open, opts = {}) {
  if (!box) return;
  const body = box.closest('#arkTermBody');
  const card = opts.card || null;
  const bg = card ? card.querySelector(':scope > .ark-case-bg') : null;
  const bline = card ? card.querySelector(':scope > .ark-case-bline') : null;
  const inner = box.firstElementChild;
  const dur = open ? (opts.openMs || 280) : (opts.closeMs || 220);
  const ease = open ? 'cubic-bezier(.22, 1, .36, 1)' : 'cubic-bezier(.4, 0, .2, 1)';
  const animId = (box._animId || 0) + 1;
  box._animId = animId;

  cancelAnimList(box._gpuAnims);
  box._gpuAnims = [];
  if (card) {
    cancelAnimList(card._layerAnims);
    card._layerAnims = [];
  }

  const anims = [];
  let master = null;
  let masterEnd = -1;
  const pushAnim = (el, kf, o, isCardLayer = false) => {
    if (!el || typeof el.animate !== 'function') return null;
    const a = el.animate(kf, o);
    anims.push(a);
    if (isCardLayer && card) card._layerAnims.push(a);
    const end = (o.duration || 0) + (o.delay || 0);
    if (end >= masterEnd) {
      masterEnd = end;
      master = a;
    }
    return a;
  };

  const sibs = collectFollowingSiblings(box, body);

  if (open) {
    const beforeTops = sibs.map(el => el.getBoundingClientRect().top);
    const cardH0 = card ? card.getBoundingClientRect().height : 0;

    box.classList.remove('is-closed');
    box.style.height = 'auto';

    const H = box.getBoundingClientRect().height;
    if (H < 1 || typeof box.animate !== 'function') return;

    const cardH1 = card ? card.getBoundingClientRect().height : 0;
    const dCard = card ? Math.max(0, cardH1 - cardH0) : H;

    const afterTops = sibs.map(el => el.getBoundingClientRect().top);
    sibs.forEach((el, i) => {
      const dy = beforeTops[i] - afterTops[i];
      if (Math.abs(dy) >= 1) {
        pushAnim(el, [
          { transform: `translate3d(0, ${dy}px, 0)` },
          { transform: 'translate3d(0, 0, 0)' }
        ], { duration: dur, easing: ease });
      }
    });

    if (bg && cardH1 > 1 && dCard >= 1) {
      const s0 = Math.max(0.01, (cardH0 - 1) / (cardH1 - 1));
      pushAnim(bg, [
        { transform: `scaleY(${s0})` },
        { transform: 'scaleY(1)' }
      ], { duration: dur, easing: ease }, true);
    }
    if (bline && dCard >= 1) {
      pushAnim(bline, [
        { transform: `translate3d(0, ${-dCard}px, 0)` },
        { transform: 'translate3d(0, 0, 0)' }
      ], { duration: dur, easing: ease }, true);
    }

    if (inner) {
      pushAnim(inner, [
        { transform: 'translate3d(0, -10px, 0)', opacity: 0 },
        { transform: 'translate3d(0, 0, 0)', opacity: 1 }
      ], { duration: dur, easing: ease });
    }

    if (opts.evList) {
      Array.from(opts.evList.querySelectorAll('.ark-ev-row')).forEach((row, idx) => {
        pushAnim(row, [
          { transform: 'translate3d(-14px, 0, 0)', opacity: 0 },
          { transform: 'translate3d(0, 0, 0)', opacity: 1 }
        ], { duration: 240, delay: Math.min(idx * 35, 200), easing: ease, fill: 'backwards' });
      });
    }

    box._gpuAnims = anims;
    if (master) {
      master.onfinish = () => {
        if (box._animId !== animId) return;
        box._gpuAnims = [];
        if (card) card._layerAnims = [];
      };
    }
  } else {
    const H = box.getBoundingClientRect().height;
    const cardH1 = card ? card.getBoundingClientRect().height : 0;
    if (H < 1 || typeof box.animate !== 'function') {
      box.classList.add('is-closed');
      box.style.height = '0px';
      opts.onCollapsed?.();
      return;
    }

    sibs.forEach(el => {
      pushAnim(el, [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: `translate3d(0, ${-H}px, 0)` }
      ], { duration: dur, easing: ease, fill: 'forwards' });
    });

    if (bg && cardH1 > 1) {
      const s1 = Math.max(0.01, (cardH1 - H - 1) / (cardH1 - 1));
      pushAnim(bg, [
        { transform: 'scaleY(1)' },
        { transform: `scaleY(${s1})` }
      ], { duration: dur, easing: ease, fill: 'forwards' }, true);
    }
    if (bline) {
      pushAnim(bline, [
        { transform: 'translate3d(0, 0, 0)' },
        { transform: `translate3d(0, ${-H}px, 0)` }
      ], { duration: dur, easing: ease, fill: 'forwards' }, true);
    }

    if (inner) {
      pushAnim(inner, [
        { transform: 'translate3d(0, 0, 0)', opacity: 1 },
        { transform: 'translate3d(0, -8px, 0)', opacity: 0 }
      ], { duration: Math.round(dur * 0.55), easing: ease, fill: 'forwards' });
    }

    box._gpuAnims = anims;
    if (master) {
      master.onfinish = () => {
        if (box._animId !== animId) return;
        cancelAnimList(box._gpuAnims);
        box._gpuAnims = [];
        if (card) {
          cancelAnimList(card._layerAnims);
          card._layerAnims = [];
        }
        box.classList.add('is-closed');
        box.style.height = '0px';
        opts.onCollapsed?.();
      };
    } else {
      box.classList.add('is-closed');
      box.style.height = '0px';
      opts.onCollapsed?.();
    }
  }
}

export function animateEvidenceRows(listEl, open) {
  if (!listEl) return;
  const rows = Array.from(listEl.querySelectorAll('.ark-ev-row'));
  if (!rows.length) return;
  const total = rows.length;
  rows.forEach(row => row.classList.remove('ev-enter', 'ev-leave'));
  void listEl.offsetWidth;
  rows.forEach((row, idx) => {
    if (open) {
      const delay = Math.min(idx * 40, 240);
      row.style.setProperty('--ev-delay', delay + 'ms');
      row.classList.add('ev-enter');
    } else {
      const revIdx = total - 1 - idx;
      const delay = Math.min(revIdx * 14, 80);
      row.style.setProperty('--ev-out-delay', delay + 'ms');
      row.classList.add('ev-leave');
    }
  });
}

export function triggerLockShake(btn) {
  if (!btn) return;
  btn.classList.remove('ark-lock-shake');
  void btn.offsetWidth;
  btn.classList.add('ark-lock-shake');
  clearTimeout(btn._shakeTimer);
  btn._shakeTimer = setTimeout(() => btn.classList.remove('ark-lock-shake'), 420);
}

export function scrambleRollText(el, finalStr, ms = 170) {
  if (!el || !finalStr) return;
  const chars = '0123456789ABCDEFPSB';
  const target = String(finalStr);
  const start = Date.now();
  const iv = setInterval(() => {
    if (!el.isConnected || Date.now() - start >= ms) {
      clearInterval(iv);
      if (el.isConnected) el.textContent = target;
      return;
    }
    let res = '';
    for (let i = 0; i < target.length; i++) {
      res += target[i] === '-' ? '-' : chars[Math.floor(Math.random() * chars.length)];
    }
    el.textContent = res;
  }, 35);
}

export function setFabWaiting(fab, waiting) {
  if (!fab) return;
  if (waiting) {
    fab.classList.remove('ark-fab-pulsed');
    fab.classList.add('ark-fab-waiting');
  } else {
    fab.classList.remove('ark-fab-waiting');
  }
}

export function triggerFabSyncPulse(fab) {
  if (!fab) return;
  fab.classList.remove('ark-fab-waiting', 'ark-fab-pulsed');
  void fab.offsetWidth;
  fab.classList.add('ark-fab-pulsed');
  setTimeout(() => fab.classList.remove('ark-fab-pulsed'), 800);
}

export function createUtGlitchController(getShellEl) {
  let activeRevert = null;
  let timer = null;
  const SCRAMBLE_POOL = ['0x7F', '§¤░', '░▒▓', 'ERR_0', 'NULL', '█░'];
  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'SVG', 'PATH', 'RECT', 'CLIPPATH', 'G', 'DEFS', 'INPUT', 'TEXTAREA']);

  function revert() {
    if (timer) { clearTimeout(timer); timer = null; }
    if (activeRevert) {
      const fn = activeRevert;
      activeRevert = null;
      fn();
    }
  }

  function trigger() {
    revert();
    const shell = getShellEl();
    if (!shell || !shell.isConnected) return;
    const ownerDoc = shell.ownerDocument || document;
    const NodeFilterRef = ownerDoc.defaultView?.NodeFilter || NodeFilter;

    const walker = ownerDoc.createTreeWalker(shell, NodeFilterRef.SHOW_TEXT, {
      acceptNode(node) {
        const s = (node.nodeValue || '').trim();
        const pTag = node.parentNode?.nodeName?.toUpperCase() || '';
        if (!s || s.length < 3 || SKIP_TAGS.has(pTag)) return NodeFilterRef.FILTER_REJECT;
        if (node.parentElement?.closest('#ark-boot-overlay')) return NodeFilterRef.FILTER_REJECT;
        return NodeFilterRef.FILTER_ACCEPT;
      }
    });

    const nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);
    if (!nodes.length) return;

    const count = Math.min(nodes.length, Math.floor(Math.random() * 3) + 2);
    const used = new Set();
    const records = [];

    for (let g = 0; g < count; g++) {
      const idx = Math.floor(Math.random() * nodes.length);
      if (used.has(idx)) continue;
      used.add(idx);
      const origNode = nodes[idx];
      const parent = origNode.parentNode;
      if (!parent) continue;

      const text = origNode.nodeValue;
      const len = Math.min(text.length, Math.floor(Math.random() * 5) + 1);
      const start = Math.floor(Math.random() * (text.length - len + 1));
      const word = text.slice(start, start + len);

      const span = ownerDoc.createElement('span');
      span.className = 'ark-ut-word-shift';
      const doScramble = Math.random() < 0.5;
      span.textContent = doScramble
        ? SCRAMBLE_POOL[Math.floor(Math.random() * SCRAMBLE_POOL.length)].slice(0, Math.max(1, word.length))
        : word;

      const inserted = [];
      if (start > 0) inserted.push(ownerDoc.createTextNode(text.slice(0, start)));
      inserted.push(span);
      if (start + len < text.length) inserted.push(ownerDoc.createTextNode(text.slice(start + len)));

      const frag = ownerDoc.createDocumentFragment();
      inserted.forEach(n => frag.appendChild(n));
      parent.replaceChild(frag, origNode);
      records.push({ parent, origNode, inserted });
    }

    activeRevert = () => {
      for (let i = records.length - 1; i >= 0; i--) {
        const { parent, origNode, inserted } = records[i];
        if (inserted[0] && inserted[0].parentNode === parent) {
          parent.insertBefore(origNode, inserted[0]);
        }
        inserted.forEach(n => { if (n.parentNode) n.parentNode.removeChild(n); });
      }
    };

    timer = setTimeout(revert, 95);
  }

  return { trigger, revert };
}
