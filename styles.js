export const TERMINAL_CSS = `
#ark-term-fab, .ark-fab {
  --ark-bg:#050505; --ark-acc:#00f3ff; --ark-brd:#333;
  position:fixed !important; z-index:2147483000 !important;
  width:50px !important; height:50px !important; border-radius:50% !important;
  right:auto !important; bottom:auto !important; margin:0 !important;
  box-sizing:border-box; background:var(--ark-bg); color:var(--ark-acc);
  border:2px solid var(--ark-acc); font-family:Consolas,Monaco,monospace;
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  cursor:pointer; user-select:none; touch-action:none; box-shadow:0 4px 16px rgba(0,0,0,.55);
  transform:translateX(0) !important; opacity:1;
  transition:transform .22s ease, opacity .22s ease, border-color .2s ease !important;
}
#ark-term-fab.ark-drag { transition:none !important; transform:translateX(0) !important; opacity:1 !important; }
#ark-term-fab[data-edge="right"][data-tucked="1"]:not(.ark-drag):not(.ark-fab-waiting):not(.ark-fab-pulsed) { transform:translateX(50%) !important; opacity:.45 !important; }
#ark-term-fab[data-edge="left"][data-tucked="1"]:not(.ark-drag):not(.ark-fab-waiting):not(.ark-fab-pulsed) { transform:translateX(-50%) !important; opacity:.45 !important; }
.ark-fab-m { font-size:11px; font-weight:bold; letter-spacing:.8px; line-height:1.1; }
.ark-fab-s { font-size:7px; opacity:.72; letter-spacing:.5px; margin-top:1px; }
.ark-fab-dot {
  position:absolute; top:1px; right:1px; width:9px; height:9px; border-radius:50% !important;
  background:#e53935; border:1.5px solid var(--ark-bg); display:none;
}
.ark-fab[data-edge="right"] .ark-fab-dot { right:auto; left:1px; }
.ark-fab-dot.show { display:block; }

#ark-term-mask {
  position:fixed !important; inset:auto !important;
  margin:0 !important; transform:none !important; z-index:2147483010 !important;
  display:none; align-items:center; justify-content:center;
  box-sizing:border-box !important; border-radius:0 !important;
  padding:clamp(8px, 2vw, 24px);
  background:rgba(0,0,0,.62);
  contain:layout style;
}
#ark-term-mask.open { display:flex !important; }

#ark-term-shell, #ark-term-shell * { border-radius:0 !important; box-shadow:none; }
#ark-term-shell .ark-led-orb, #ark-term-shell .ark-nav-dot, #ark-term-shell .ark-live-dot { border-radius:50% !important; }

#ark-term-shell {
  --ark-bg:#050505; --ark-txt:#a0a0a0; --ark-hi:#ffffff; --ark-dim:#555555;
  --ark-acc:#00f3ff; --ark-brd:#333333; --ark-tint:rgba(0,0,0,0.12);
  --ark-anc-bg:rgba(0,243,255,0.03); --ark-anc-bd:rgba(0,243,255,0.3);
  width:min(500px, 96vw); height:min(760px, 88vh);
  background:var(--ark-bg); color:var(--ark-txt);
  border:1px solid var(--ark-brd); border-top:3px solid var(--ark-acc);
  font-family:Consolas,Monaco,'PingFang SC','Microsoft YaHei',monospace;
  font-size:14px; display:flex; flex-direction:column; position:relative; overflow:hidden;
  box-shadow:0 18px 50px rgba(0,0,0,.72) !important; pointer-events:auto;
  contain:layout style; isolation:isolate;
}

/* 中心弹窗：桌面和手机都保持独立窗口，不跟随全屏模式 */
#ark-term-mask.center-mode #ark-term-shell {
  width:min(450px, calc(90vw - 28px)) !important;
  height:min(684px, calc(90dvh - 28px)) !important;
  max-width:calc(90vw - 14px) !important;
  max-height:calc(90dvh - 14px) !important;
  box-sizing:border-box !important;
}
@media (max-width: 600px) and (orientation: portrait) {
  #ark-term-mask.center-mode { padding:12px !important; }
  #ark-term-mask.center-mode #ark-term-shell {
    width:calc(90vw - 22px) !important;
    height:min(684px, calc(90dvh - 43px)) !important;
    max-width:calc(90vw - 22px) !important;
    max-height:calc(90dvh - 22px) !important;
  }
}
@media (max-height: 520px) and (orientation: landscape) {
  #ark-term-mask.center-mode { padding:8px !important; }
  #ark-term-mask.center-mode #ark-term-shell {
    width:min(450px, calc(90vw - 29px)) !important;
    height:calc(90dvh - 14px) !important;
    max-height:calc(90dvh - 14px) !important;
  }
}

/* 浮动窗由 JS 按当前可视视口计算尺寸与位置 */
#ark-term-mask.float-mode {
  display:none; align-items:initial; justify-content:initial;
  padding:0 !important; background:transparent !important;
  pointer-events:none !important;
}
#ark-term-mask.float-mode.open { display:block !important; }
#ark-term-mask.float-mode #ark-term-shell {
  position:absolute !important;
  max-width:calc(100% - 16px) !important;
  max-height:calc(100% - 16px) !important;
  box-sizing:border-box !important;
  pointer-events:auto !important;
  transition:transform .30s cubic-bezier(.22, .61, .36, 1), opacity .22s ease !important;
  will-change:transform;
}
#ark-term-mask.float-mode #ark-term-shell.ark-corner-preview {
  transform:scale(.82) !important;
  transform-origin:var(--ark-tuck-origin, right top) !important;
}
#ark-term-mask.float-mode #ark-term-shell.ark-corner-tucking {
  transform:translate(var(--ark-tuck-x, 0), var(--ark-tuck-y, 0)) scale(.66) !important;
  transform-origin:var(--ark-tuck-origin, right top) !important;
  opacity:.96 !important;
  filter:brightness(1.08) saturate(1.05) !important;
  transition:
    transform .26s cubic-bezier(.35, 0, .2, 1),
    opacity .14s linear,
    filter .18s ease-out !important;
  pointer-events:none !important;
}

/* 全屏模式单独铺满视口 */
#ark-term-mask.full-mode { padding:0 !important; }
#ark-term-mask.full-mode #ark-term-shell {
  width:100% !important; height:100% !important;
  max-width:none !important; max-height:none !important;
  border-radius:0 !important; box-sizing:border-box !important;
  left:0 !important; top:0 !important; border-left:0; border-right:0; border-bottom:0;
}

#ark-term-shell * { box-sizing:border-box; }
#ark-term-shell button, #ark-term-shell input { font-family:inherit !important; }
.ark-scan { position:absolute; inset:0; pointer-events:none; z-index:1; background:linear-gradient(rgba(0,0,0,0) 50%, var(--ark-tint) 50%); background-size:100% 2px; transform:translateZ(0); contain:strict; }

#ark-boot-overlay {
  position:absolute; inset:0; z-index:50; background:var(--ark-bg); color:var(--ark-txt);
  padding:24px 18px; display:none; flex-direction:column; justify-content:center;
  cursor:pointer; font-size:.84em; line-height:1.75;
}
#ark-boot-overlay.show { display:flex; }
.ark-boot-line { opacity:0; transform:translateY(3px); transition:opacity .18s, transform .18s; }
.ark-boot-line.in { opacity:1; transform:translateY(0); }
.ark-boot-err { color:#ff3b30; font-weight:bold; }
.ark-boot-ok { color:var(--ark-sys, var(--ark-acc)); font-weight:bold; }

.ark-top {
  position:relative; z-index:3; display:flex; align-items:center; justify-content:space-between;
  padding:8px 12px; border-bottom:1px solid var(--ark-brd); background:var(--ark-anc-bg);
  user-select:none; touch-action:none; gap:8px;
}
#ark-term-mask.float-mode .ark-top { cursor:move; }
.ark-top-title { font-size:.68em; color:var(--ark-dim); letter-spacing:1.4px; text-transform:uppercase; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.ark-top-acts { display:flex; align-items:center; gap:8px; flex-shrink:0; }
.ark-ibtn {
  all:unset; box-sizing:border-box; border:1px solid var(--ark-brd) !important; color:var(--ark-txt) !important;
  padding:2px 8px !important; font-family:inherit; font-size:.78em; cursor:pointer;
  display:inline-flex; align-items:center; gap:6px; background:transparent !important;
}
.ark-ibtn:hover, .ark-ibtn.active { border-color:var(--ark-acc) !important; color:var(--ark-acc) !important; }
.ark-led-orb { width:8px; height:8px; display:inline-block; flex-shrink:0; }
.ark-led-orb.ok { background:#22c55e; }
.ark-led-orb.err { background:#ff3b30; }

#ark-resize-grip {
  position:absolute !important; right:0 !important; bottom:0 !important;
  width:28px !important; height:28px !important; z-index:20 !important;
  cursor:nwse-resize !important; touch-action:none !important;
  pointer-events:auto !important; display:none;
  background:linear-gradient(135deg, transparent 58%, var(--ark-acc) 58%, var(--ark-acc) 66%, transparent 66%, transparent 76%, var(--ark-acc) 76%);
  opacity:.65;
}
#ark-term-mask.float-mode #ark-resize-grip { display:block; }

.ark-body { position:relative; z-index:2; flex:1; overflow-y:auto; padding:14px; contain:layout paint style; transform:translateZ(0); }
.ark-body::-webkit-scrollbar { width:4px; }
.ark-body::-webkit-scrollbar-thumb { background:var(--ark-brd); }
.ark-home-wrap { min-height:100%; display:flex; flex-direction:column; }

.ark-sec { font-size:.72em; color:var(--ark-acc); letter-spacing:1.3px; margin:2px 0 9px; display:flex; align-items:center; justify-content:space-between; border-bottom:1px dashed var(--ark-brd); padding-bottom:4px; }
.ark-grad-line { height:1px; background:linear-gradient(90deg, var(--ark-acc) 0%, transparent 100%); margin:12px 0; opacity:.5; }
.ark-tag { display:inline-block; font-size:.72em; padding:1px 6px; border:1px solid var(--ark-anc-bd); color:var(--ark-acc); background:var(--ark-anc-bg); }
.ark-tag.dim { border-color:var(--ark-brd); color:var(--ark-dim); background:transparent; }

.ark-anchor-box { margin-bottom:12px; background:var(--ark-anc-bg); border:1px solid var(--ark-anc-bd); padding:9px 10px; }
.ark-anchor-top { display:flex; justify-content:space-between; align-items:center; border-bottom:1px solid var(--ark-brd); padding-bottom:4px; margin-bottom:4px; }
.ark-anchor-txt { font-size:.82em; color:var(--ark-txt); border-left:2px solid var(--ark-brd); padding-left:7px; line-height:1.55; margin-top:5px; }

.ark-off-space { flex:1; display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; padding:26px 10px; min-height:150px; }
.ark-off-strip { font-size:.72em; letter-spacing:1px; color:var(--ark-sys, var(--ark-acc)); border-left:2px solid var(--ark-sys, var(--ark-acc)); padding:3px 8px; margin-bottom:10px; background:var(--ark-anc-bg); }

.ark-case { position:relative; border:1px solid transparent; border-top-color:var(--ark-brd); border-left-width:3px; padding:10px; margin-bottom:12px; background:transparent; }
.ark-case > *:not(.ark-case-bg):not(.ark-case-bline) { position:relative; z-index:1; }
.ark-case-bg { position:absolute; top:0; bottom:-1px; left:-3px; right:-1px; z-index:0; background:var(--ark-anc-bg); border-left:3px solid var(--ark-acc); border-right:1px solid var(--ark-brd); transform-origin:top center; pointer-events:none; will-change:transform; transition:border-color .15s ease; }
.ark-case-bline { position:absolute; left:0; right:-1px; bottom:-1px; height:1px; z-index:2; background:var(--ark-brd); pointer-events:none; will-change:transform; transition:background-color .15s ease; }
.ark-caret { font-size:.68em; color:var(--ark-dim); transition:transform .26s cubic-bezier(.22, 1, .36, 1); display:inline-block; }
.ark-maj-deco { font-size:.66em; color:var(--ark-sys, var(--ark-acc)); letter-spacing:1.2px; margin:3px 0 8px; opacity:.82; }
.ark-tas-wrap { padding-left:12px; margin-top:5px; border-left:1px solid var(--ark-brd); }
.ark-act-row { padding-left:10px; margin-bottom:6px; }
.ark-act-txt { font-size:.84em; color:var(--ark-hi); }
.ark-act-loc { font-size:.68em; color:var(--ark-dim); margin-top:2px; padding-left:10px; }

.ark-ev-block { margin-top:9px; padding-top:8px; border-top:1px dashed var(--ark-brd); }
.ark-ev-head { all:unset; box-sizing:border-box; width:100%; display:flex; justify-content:space-between; align-items:center; font-size:.72em; color:var(--ark-acc); letter-spacing:1px; margin-bottom:2px; cursor:pointer; user-select:none; }
.ark-ev-head:hover { color:var(--ark-hi); }
.ark-ev-head .ark-caret { color:var(--ark-acc); opacity:.75; }
.ark-ev-list { padding-top:2px; }
.ark-ev-row { display:block; padding:6px 8px; margin-top:5px; border:1px solid var(--ark-brd); background:var(--ark-tint); font-size:.82em; }
.ark-ev-top { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; }
.ark-ev-name { flex:1; min-width:0; color:var(--ark-hi); font-weight:bold; line-height:1.35; word-break:break-word; }
.ark-ev-status { flex-shrink:0; max-width:calc(5em + 15px); white-space:normal; word-break:break-all; line-height:1.35; text-align:center; }
.ark-ev-loc { font-size:.82em; color:var(--ark-dim); margin-top:4px; line-height:1.4; word-break:break-word; }

.ark-unit { border:1px solid var(--ark-brd); border-left:3px solid var(--ark-acc); background:var(--ark-anc-bg); padding:9px 10px; margin-bottom:7px; }
.ark-unit.off { opacity:.48; border-left-color:var(--ark-brd); background:transparent; }
.ark-unit-top { display:flex; align-items:baseline; justify-content:space-between; gap:8px; }
.ark-unit-badge { font-size:.74em; color:var(--ark-dim); letter-spacing:.5px; margin-left:8px; }
.ark-unit-ping { font-size:.7em; color:var(--ark-sys, var(--ark-acc)); white-space:nowrap; }
.ark-divider { margin:16px 0 9px; font-size:.7em; color:var(--ark-dim); letter-spacing:1px; display:flex; align-items:center; gap:8px; }
.ark-divider::after { content:""; flex:1; height:1px; background:var(--ark-brd); }

.ark-red-ticker { display:flex; align-items:center; overflow:hidden; border:1px solid color-mix(in srgb, #e53935 52%, var(--ark-brd)); background:color-mix(in srgb, #e53935 10%, transparent); margin-bottom:10px; height:24px; font-size:.72em; }
.ark-red-tag { background:#c62828; color:#fff; font-weight:bold; padding:0 7px; height:100%; display:flex; align-items:center; flex-shrink:0; letter-spacing:.8px; }
.ark-red-vp { flex:1; overflow:hidden; white-space:nowrap; padding-left:10px; }
.ark-red-track { display:inline-block; color:color-mix(in srgb, #e53935 55%, var(--ark-hi) 45%); }

.ark-chips { display:flex; gap:5px; flex-wrap:wrap; margin-bottom:10px; }
.ark-chip { all:unset; box-sizing:border-box; border:1px solid var(--ark-brd) !important; color:var(--ark-txt) !important; font-family:inherit; font-size:.73em; padding:3px 7px; cursor:pointer; background:transparent !important; }
.ark-chip.active { border-color:var(--ark-sys, var(--ark-acc)) !important; color:var(--ark-sys, var(--ark-acc)) !important; background:var(--ark-anc-bg) !important; font-weight:bold; }
.ark-feed { position:relative; border:1px solid var(--ark-brd); padding:9px 10px; margin-bottom:8px; background:transparent; }
.ark-feed.pinned { border-color:var(--ark-anc-bd); border-left:3px solid var(--ark-sys, var(--ark-acc)); background:var(--ark-anc-bg); }
.ark-feed-head { display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; font-size:.74em; }

.ch-tag { display:inline-flex; align-items:center; font-size:.92em; padding:1px 6px; font-weight:bold; border:1px solid; }
#ark-term-shell[data-tone="vivid"] .ch-intranet { color:#00e5ff; border-color:rgba(0,229,255,.55); background:rgba(0,229,255,.1); }
#ark-term-shell[data-tone="vivid"] .ch-official { color:#ffb800; border-color:rgba(255,184,0,.55); background:rgba(255,184,0,.1); }
#ark-term-shell[data-tone="vivid"] .ch-radio    { color:#c084fc; border-color:rgba(192,132,252,.55); background:rgba(192,132,252,.1); }
#ark-term-shell[data-tone="vivid"] .ch-jobs     { color:#00ff9d; border-color:rgba(0,255,157,.55); background:rgba(0,255,157,.1); }
#ark-term-shell[data-tone="vivid"] .ch-forum    { color:#ff8a3d; border-color:rgba(255,138,61,.55); background:rgba(255,138,61,.1); }
#ark-term-shell[data-tone="vivid"] .ch-ent      { color:#ff47a3; border-color:rgba(255,71,163,.55); background:rgba(255,71,163,.1); }
#ark-term-shell[data-tone="vivid"] .ch-darknet  { color:#ff3b5c; border-color:rgba(255,59,92,.6); background:rgba(255,59,92,.12); }

#ark-term-shell[data-tone="muted"] .ch-intranet { color:#7fa9bd; border-color:rgba(127,169,189,.42); background:rgba(127,169,189,.08); }
#ark-term-shell[data-tone="muted"] .ch-official { color:#c7a467; border-color:rgba(199,164,103,.42); background:rgba(199,164,103,.08); }
#ark-term-shell[data-tone="muted"] .ch-radio    { color:#a592be; border-color:rgba(165,146,190,.42); background:rgba(165,146,190,.08); }
#ark-term-shell[data-tone="muted"] .ch-jobs     { color:#7ea892; border-color:rgba(126,168,146,.42); background:rgba(126,168,146,.08); }
#ark-term-shell[data-tone="muted"] .ch-forum    { color:#c48a6a; border-color:rgba(196,138,106,.42); background:rgba(196,138,106,.08); }
#ark-term-shell[data-tone="muted"] .ch-ent      { color:#c2889f; border-color:rgba(194,136,159,.42); background:rgba(194,136,159,.08); }
#ark-term-shell[data-tone="muted"] .ch-darknet  { color:#c46a6a; border-color:rgba(196,106,106,.48); background:rgba(196,106,106,.1); }

#ark-term-shell[data-tone="light"] .ch-intranet { color:#1d5f8a; border-color:rgba(29,95,138,.45); background:rgba(29,95,138,.08); }
#ark-term-shell[data-tone="light"] .ch-official { color:#8f5e0c; border-color:rgba(143,94,12,.45); background:rgba(143,94,12,.08); }
#ark-term-shell[data-tone="light"] .ch-radio    { color:#5e3f91; border-color:rgba(94,63,145,.45); background:rgba(94,63,145,.08); }
#ark-term-shell[data-tone="light"] .ch-jobs     { color:#1f6f54; border-color:rgba(31,111,84,.45); background:rgba(31,111,84,.08); }
#ark-term-shell[data-tone="light"] .ch-forum    { color:#9c4a1d; border-color:rgba(156,74,29,.45); background:rgba(156,74,29,.08); }
#ark-term-shell[data-tone="light"] .ch-ent      { color:#993264; border-color:rgba(153,50,100,.45); background:rgba(153,50,100,.08); }
#ark-term-shell[data-tone="light"] .ch-darknet  { color:#a32424; border-color:rgba(163,36,36,.5); background:rgba(163,36,36,.09); }

.ark-lock-btn { all:unset; box-sizing:border-box; display:inline-flex; align-items:center; gap:4px; font-family:inherit !important; border:1px solid var(--ark-brd) !important; color:var(--ark-dim) !important; padding:2px 6px; font-size:.88em; cursor:pointer; background:transparent !important; }
.ark-lock-btn.on { border-color:var(--ark-sys, var(--ark-acc)) !important; color:var(--ark-sys, var(--ark-acc)) !important; background:var(--ark-anc-bg) !important; }
.ark-lock-btn svg { width:11px; height:11px; display:block; }

#ark-term-shell input[type="text"].ark-in { all:unset; box-sizing:border-box; background:var(--ark-tint) !important; border:1px solid var(--ark-brd) !important; color:var(--ark-hi) !important; font-family:inherit !important; padding:6px 8px !important; font-size:.92em !important; width:100%; }
#ark-term-shell input[type="text"].ark-in:focus { border-color:var(--ark-acc) !important; }

#ark-term-shell input[type="range"].ark-range {
  -webkit-appearance:none !important; appearance:none !important; width:100% !important; height:2px !important;
  margin:11px 0 !important; padding:0 !important; border:none !important; outline:none !important; cursor:pointer !important;
  background:linear-gradient(to right, var(--ark-sys, var(--ark-acc)) 0%, var(--ark-sys, var(--ark-acc)) var(--pct, 50%), var(--ark-brd) var(--pct, 50%), var(--ark-brd) 100%) !important;
}
#ark-term-shell input[type="range"].ark-range::-webkit-slider-thumb { -webkit-appearance:none !important; appearance:none !important; width:5px !important; height:13px !important; background:var(--ark-sys, var(--ark-acc)) !important; border:none !important; border-radius:0 !important; box-shadow:none !important; cursor:pointer !important; }
#ark-term-shell input[type="range"].ark-range::-moz-range-thumb { width:5px !important; height:13px !important; background:var(--ark-sys, var(--ark-acc)) !important; border:none !important; box-shadow:none !important; cursor:pointer !important; border-radius:0 !important; }

.ark-switch-lbl { display:inline-flex; align-items:center; gap:7px; cursor:pointer; color:var(--ark-txt); font-size:.92em; user-select:none; position:relative; }
#ark-term-shell input[type="checkbox"].ark-switch { position:absolute !important; opacity:0 !important; width:0 !important; height:0 !important; margin:0 !important; padding:0 !important; pointer-events:none !important; }
#ark-term-shell input[type="checkbox"].ark-switch::before,
#ark-term-shell input[type="checkbox"].ark-switch::after { content:none !important; display:none !important; }
.ark-switch-ui { display:inline-block; width:28px; height:14px; border:1px solid var(--ark-brd); background:transparent; position:relative; flex-shrink:0; transition:border-color .16s; }
.ark-switch-ui::after { content:""; position:absolute; top:2px; left:2px; width:10px; height:8px; background:var(--ark-dim); transition:transform .16s, background .16s; }
#ark-term-shell input[type="checkbox"].ark-switch:checked + .ark-switch-ui { border-color:var(--ark-sys, var(--ark-acc)); }
#ark-term-shell input[type="checkbox"].ark-switch:checked + .ark-switch-ui::after { transform:translateX(12px); background:var(--ark-sys, var(--ark-acc)); }

.ark-btn { all:unset; box-sizing:border-box; background:var(--ark-anc-bg) !important; border:1px solid var(--ark-anc-bd) !important; color:var(--ark-acc) !important; padding:5px 10px; font-size:.85em; cursor:pointer; text-align:center; }
.ark-link-btn { all:unset; box-sizing:border-box; font-family:inherit !important; font-size:1em; color:var(--ark-txt) !important; opacity:.55; cursor:pointer; transition:color .15s ease, opacity .15s ease; }
.ark-link-btn:hover, .ark-link-btn:active, .ark-link-btn.active { color:var(--ark-sys, var(--ark-acc)) !important; opacity:1; }
.ark-seg { display:flex; gap:6px; }
.ark-seg button { all:unset; box-sizing:border-box; flex:1; text-align:center; border:1px solid var(--ark-brd) !important; color:var(--ark-txt) !important; padding:6px 4px; font-size:.82em; cursor:pointer; background:transparent !important; }
.ark-seg button.active { border-color:var(--ark-sys, var(--ark-acc)) !important; color:var(--ark-sys, var(--ark-acc)) !important; background:var(--ark-anc-bg) !important; font-weight:bold; }

.ark-theme-cat { font-size:.7em; color:var(--ark-dim); letter-spacing:1px; margin:8px 0 5px; }
.ark-theme-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:5px; margin-bottom:4px; }
.ark-theme-grid.faction { grid-template-columns:repeat(2, 1fr); gap:6px; }
.ark-sw { all:unset; box-sizing:border-box; border:1px solid var(--ark-brd) !important; color:var(--ark-txt) !important; font-size:.75em; padding:5px; cursor:pointer; display:flex; align-items:center; gap:5px; overflow:hidden; white-space:nowrap; }
.ark-sw.active { border-color:var(--ark-sys, var(--ark-acc)) !important; color:var(--ark-hi) !important; background:var(--ark-anc-bg) !important; font-weight:bold; }
.ark-dot { width:8px; height:8px; flex-shrink:0; display:inline-block; }
.ark-sw-stack { display:flex; flex-direction:column; line-height:1.25; min-width:0; }
.ark-sw-main { color:inherit; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
.ark-sw-sub { font-size:.82em; color:var(--ark-dim); font-weight:normal; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }

.ark-fold { margin-bottom:14px; }
.ark-fold-meta { display:inline-flex; align-items:center; gap:6px; color:var(--ark-dim); font-size:.95em; letter-spacing:0; }
.ark-fold-caret { display:inline-block; transition:transform .26s cubic-bezier(.22, 1, .36, 1); font-size:.85em; }
.ark-fold-body { padding:2px 0 0; }

.ark-diag { border:1px solid var(--ark-brd); border-left:3px solid #ff3b30; background:rgba(255,59,48,.07); padding:8px 10px; margin-bottom:8px; font-size:.82em; }
.ark-diag.warn { border-left-color:#f59e0b; background:rgba(245,158,11,.07); }
.ark-diag-fix { margin-top:5px; padding-top:5px; border-top:1px dashed var(--ark-brd); color:var(--ark-hi); line-height:1.45; }

.ark-nav { position:relative; z-index:3; display:flex; border-top:1px solid var(--ark-brd); background:var(--ark-bg); }
.ark-nbtn { all:unset; box-sizing:border-box; flex:1; border-top:2px solid transparent !important; color:var(--ark-dim) !important; padding:8px 2px 7px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; position:relative; }
.ark-nbtn .en { font-size:.6em; letter-spacing:.6px; opacity:.75; }
.ark-nbtn .zh { font-size:.84em; font-weight:bold; }
.ark-nbtn.active { color:var(--ark-sys, var(--ark-acc)) !important; border-top-color:var(--ark-sys, var(--ark-acc)) !important; background:var(--ark-anc-bg) !important; }
.ark-nbtn.center { border-left:1px solid var(--ark-brd) !important; border-right:1px solid var(--ark-brd) !important; }
.ark-nav-dot { position:absolute; top:6px; right:18%; width:7px; height:7px; background:#ff3b30; }
.ark-empty { text-align:center; padding:18px 10px; color:var(--ark-dim); border:1px dashed var(--ark-brd); background:var(--ark-tint); font-size:.84em; }
`;
