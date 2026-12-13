export const TERMINAL_CSS = `
@keyframes arkTermBlink { 0%{opacity:1} 50%{opacity:.28} 100%{opacity:1} }

.ark-fab {
  --ark-bg:#050505; --ark-acc:#00f3ff; --ark-brd:#333;
  position:fixed; z-index:9980; width:50px; height:50px; border-radius:50%;
  box-sizing:border-box; background:var(--ark-bg); color:var(--ark-acc);
  border:2px solid var(--ark-acc); font-family:Consolas,Monaco,monospace;
  display:flex; flex-direction:column; align-items:center; justify-content:center;
  cursor:pointer; user-select:none; touch-action:none;
  box-shadow:0 4px 16px rgba(0,0,0,.55);
  transition:transform .22s ease, opacity .22s ease, border-color .2s ease;
}
.ark-fab.ark-drag { transition:none; opacity:1; }
.ark-fab[data-edge="right"]:not(:hover):not(:focus-visible):not(.ark-drag) {
  transform:translateX(50%); opacity:.45;
}
.ark-fab[data-edge="left"]:not(:hover):not(:focus-visible):not(.ark-drag) {
  transform:translateX(-50%); opacity:.45;
}
.ark-fab-m { font-size:11px; font-weight:bold; letter-spacing:.8px; line-height:1.1; }
.ark-fab-s { font-size:7px; opacity:.72; letter-spacing:.5px; margin-top:1px; }
.ark-fab-badge {
  position:absolute; top:-2px; right:-2px; min-width:16px; height:16px; padding:0 4px;
  border-radius:99px; background:#ff3b30; color:#fff; font-size:10px; line-height:16px;
  text-align:center; font-weight:bold; display:none; animation:arkTermBlink 1.5s infinite;
}
.ark-fab[data-edge="right"] .ark-fab-badge { right:auto; left:-2px; }
.ark-fab-badge.warn-only { background:#f59e0b; color:#000; }

dialog#ark-term-dlg:not([open]) { display:none !important; }
dialog#ark-term-dlg[open] {
  display:block !important;
  position:fixed !important; inset:0 !important; margin:auto !important; padding:0 !important;
  border:none !important; background:transparent !important; color:inherit;
  width:min(calc(100vw - 24px), 440px) !important;
  height:min(82dvh, 720px) !important;
  max-width:calc(100vw - 24px) !important;
  max-height:calc(100dvh - 24px) !important;
  overflow:visible !important; box-sizing:border-box !important;
}
dialog#ark-term-dlg::backdrop { background:rgba(0,0,0,.68); backdrop-filter:blur(3px); }
dialog#ark-term-dlg.full[open] {
  width:100vw !important; height:100dvh !important;
  max-width:100vw !important; max-height:100dvh !important;
  margin:0 !important;
}
dialog#ark-term-dlg.full::backdrop { background:#050505; }

#ark-term-shell {
  --ark-bg:#050505; --ark-txt:#a0a0a0; --ark-hi:#ffffff; --ark-dim:#555555;
  --ark-acc:#00f3ff; --ark-brd:#333333; --ark-tint:rgba(0,0,0,0.12);
  --ark-anc-bg:rgba(0,243,255,0.03); --ark-anc-bd:rgba(0,243,255,0.3);
  width:100%; height:100%;
  background:var(--ark-bg); color:var(--ark-txt);
  border:1px solid var(--ark-brd); border-top:3px solid var(--ark-acc);
  font-family:Consolas,Monaco,'PingFang SC','Microsoft YaHei',monospace;
  font-size:14px; display:flex; flex-direction:column; position:relative; overflow:hidden;
  box-shadow:0 20px 56px rgba(0,0,0,.78);
}
dialog#ark-term-dlg.full #ark-term-shell {
  border-left:none; border-right:none; border-bottom:none; box-shadow:none;
  padding-top:env(safe-area-inset-top, 0px); padding-bottom:env(safe-area-inset-bottom, 0px);
}
#ark-term-shell * { box-sizing:border-box; }
#ark-term-shell .ark-scan {
  position:absolute; inset:0; pointer-events:none; z-index:1;
  background:linear-gradient(rgba(0,0,0,0) 50%, var(--ark-tint) 50%); background-size:100% 2px;
}

.ark-t-top {
  position:relative; z-index:3; display:flex; align-items:center; justify-content:space-between;
  padding:8px 12px; border-bottom:1px solid var(--ark-brd); background:var(--ark-anc-bg); font-size:.75em;
}
.ark-t-top-title { color:var(--ark-dim); letter-spacing:1.2px; text-transform:uppercase; }
.ark-t-top-acts { display:flex; align-items:center; gap:6px; }
.ark-t-iconbtn {
  background:transparent; border:1px solid var(--ark-brd); color:var(--ark-txt);
  padding:2px 8px; font-family:inherit; font-size:.95em; cursor:pointer;
  display:inline-flex; align-items:center; gap:5px;
}
.ark-t-iconbtn:hover, .ark-t-iconbtn.active { border-color:var(--ark-acc); color:var(--ark-acc); }
.ark-led { width:7px; height:7px; border-radius:50%; display:inline-block; }
.ark-led.ok { background:#22c55e; }
.ark-led.warn { background:#f59e0b; animation:arkTermBlink 1.5s infinite; }
.ark-led.err { background:#ff3b30; animation:arkTermBlink 1.2s infinite; }

.ark-t-body { position:relative; z-index:2; flex:1; overflow-y:auto; padding:14px; }
.ark-t-body::-webkit-scrollbar { width:4px; }
.ark-t-body::-webkit-scrollbar-thumb { background:var(--ark-brd); }

.ark-sec-hdr {
  font-size:.74em; color:var(--ark-acc); letter-spacing:1.3px; margin:2px 0 8px;
  display:flex; align-items:center; justify-content:space-between;
  border-bottom:1px dashed var(--ark-brd); padding-bottom:4px;
}
.ark-box { background:var(--ark-anc-bg); border:1px solid var(--ark-anc-bd); padding:10px; margin-bottom:12px; }
.ark-box-sub { border:1px solid var(--ark-brd); padding:9px 10px; margin-bottom:10px; }
.ark-tag { display:inline-block; font-size:.72em; padding:1px 6px; border:1px solid var(--ark-anc-bd); color:var(--ark-acc); background:var(--ark-anc-bg); }
.ark-tag.dim { border-color:var(--ark-brd); color:var(--ark-dim); background:transparent; }
.ark-tag.warn { border-color:#f59e0b; color:#f59e0b; background:rgba(245,158,11,.08); }
.ark-tag.err { border-color:#ff3b30; color:#ff5c52; background:rgba(255,59,48,.08); }

.ark-agent-name { font-size:1.55em; font-weight:bold; color:var(--ark-hi); text-transform:uppercase; letter-spacing:1px; line-height:1.1; }
.ark-sys-welcome { font-size:.78em; color:var(--ark-sys, var(--ark-acc)); margin:9px 0 4px; letter-spacing:.3px; }
.ark-meta-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-top:10px; font-size:.82em; }
.ark-meta-cell { border-left:2px solid var(--ark-brd); padding-left:7px; }
.ark-meta-cell .k { font-size:.76em; color:var(--ark-dim); }
.ark-meta-cell .v { color:var(--ark-hi); margin-top:2px; word-break:break-word; }

.ark-case { border:1px solid var(--ark-brd); border-left:3px solid var(--ark-acc); padding:10px; margin-bottom:12px; background:var(--ark-anc-bg); }
.ark-case details summary::-webkit-details-marker { display:none; }
.ark-case details > summary { list-style:none; cursor:pointer; }
.ark-stage { margin:7px 0; padding-left:9px; border-left:1px solid var(--ark-brd); }
.ark-ev-row { display:flex; justify-content:space-between; align-items:flex-start; gap:8px; padding:6px 8px; margin-top:5px; border:1px solid var(--ark-brd); background:rgba(0,0,0,.16); font-size:.82em; }

.ark-unit-row { border:1px solid var(--ark-brd); border-left:3px solid var(--ark-acc); background:var(--ark-anc-bg); padding:9px 10px; margin-bottom:7px; }
.ark-unit-row.off { opacity:.52; border-left-color:var(--ark-brd); background:transparent; }
.ark-unit-top { display:flex; align-items:center; justify-content:space-between; gap:8px; }
.ark-unit-name { color:var(--ark-hi); font-weight:bold; font-size:.96em; }
.ark-unit-role { font-size:.78em; color:var(--ark-txt); margin-top:4px; }
.ark-divider { margin:16px 0 9px; font-size:.7em; color:var(--ark-dim); letter-spacing:1px; display:flex; align-items:center; gap:8px; }
.ark-divider::after { content:""; flex:1; height:1px; background:var(--ark-brd); }

.ark-chips { display:flex; gap:5px; flex-wrap:wrap; margin-bottom:10px; }
.ark-chip { background:transparent; border:1px solid var(--ark-brd); color:var(--ark-txt); font-family:inherit; font-size:.74em; padding:3px 8px; cursor:pointer; }
.ark-chip.active { border-color:var(--ark-acc); color:var(--ark-acc); background:var(--ark-anc-bg); font-weight:bold; }
.ark-feed-card { border:1px solid var(--ark-brd); padding:9px 10px; margin-bottom:8px; background:rgba(0,0,0,.12); }
.ark-feed-card.pinned { border-color:var(--ark-anc-bd); border-left:3px solid var(--ark-acc); background:var(--ark-anc-bg); }
.ark-feed-head { display:flex; justify-content:space-between; align-items:center; gap:6px; margin-bottom:5px; font-size:.74em; }
.ark-feed-title { color:var(--ark-hi); font-weight:bold; font-size:.9em; margin-bottom:4px; }
.ark-feed-body { font-size:.82em; line-height:1.55; color:var(--ark-txt); }
.ark-mini-btn { background:transparent; border:1px solid var(--ark-brd); color:var(--ark-txt); font-family:inherit; font-size:.92em; padding:1px 6px; cursor:pointer; }
.ark-mini-btn:hover, .ark-mini-btn.on { border-color:var(--ark-acc); color:var(--ark-acc); }

.ark-set-block { margin-bottom:14px; font-size:.84em; }
.ark-set-lbl { display:flex; justify-content:space-between; color:var(--ark-dim); font-size:.88em; margin-bottom:5px; }
.ark-input { background:rgba(0,0,0,.22); border:1px solid var(--ark-brd); color:var(--ark-hi); font-family:inherit; padding:6px 8px; font-size:.92em; outline:none; }
.ark-input:focus { border-color:var(--ark-acc); }
.ark-btn { background:var(--ark-anc-bg); border:1px solid var(--ark-anc-bd); color:var(--ark-acc); font-family:inherit; padding:5px 10px; font-size:.86em; cursor:pointer; }

.ark-slider { -webkit-appearance:none; appearance:none; width:100%; height:6px; background:var(--ark-brd); outline:none; cursor:pointer; border:1px solid var(--ark-anc-bd); }
.ark-slider::-webkit-slider-thumb { -webkit-appearance:none; appearance:none; width:14px; height:18px; background:var(--ark-acc); border:1px solid var(--ark-hi); cursor:pointer; }
.ark-slider::-moz-range-thumb { width:14px; height:18px; background:var(--ark-acc); border:1px solid var(--ark-hi); border-radius:0; cursor:pointer; }

.ark-theme-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:5px; max-height:165px; overflow-y:auto; padding-right:2px; }
.ark-swatch { border:1px solid var(--ark-brd); background:transparent; color:var(--ark-txt); font-family:inherit; font-size:.76em; padding:5px 4px; cursor:pointer; display:flex; align-items:center; gap:4px; overflow:hidden; white-space:nowrap; }
.ark-swatch.active { border-color:var(--ark-acc); color:var(--ark-hi); background:var(--ark-anc-bg); font-weight:bold; }
.ark-dot-c { width:8px; height:8px; flex-shrink:0; display:inline-block; }

.ark-diag { border:1px solid var(--ark-brd); border-left:3px solid #ff3b30; background:rgba(255,59,48,.07); padding:8px 10px; margin-bottom:8px; font-size:.82em; }
.ark-diag.warn { border-left-color:#f59e0b; background:rgba(245,158,11,.07); }
.ark-diag-fix { margin-top:5px; padding-top:5px; border-top:1px dashed var(--ark-brd); color:var(--ark-hi); line-height:1.45; }
.ark-seg { display:flex; gap:6px; }
.ark-seg button { flex:1; background:transparent; border:1px solid var(--ark-brd); color:var(--ark-txt); font-family:inherit; font-size:.82em; padding:6px 4px; cursor:pointer; }
.ark-seg button.active { border-color:var(--ark-acc); color:var(--ark-acc); background:var(--ark-anc-bg); font-weight:bold; }

.ark-t-nav { position:relative; z-index:3; display:flex; border-top:1px solid var(--ark-brd); background:var(--ark-bg); }
.ark-nav-btn { flex:1; background:transparent; border:none; border-top:2px solid transparent; color:var(--ark-dim); font-family:inherit; padding:8px 2px 7px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px; position:relative; }
.ark-nav-btn .en { font-size:.6em; letter-spacing:.6px; opacity:.75; }
.ark-nav-btn .zh { font-size:.84em; font-weight:bold; }
.ark-nav-btn.active { color:var(--ark-acc); border-top-color:var(--ark-acc); background:var(--ark-anc-bg); }
.ark-nav-btn.center { border-left:1px solid var(--ark-brd); border-right:1px solid var(--ark-brd); }
.ark-nav-dot { position:absolute; top:5px; right:16%; width:6px; height:6px; border-radius:50%; background:#ff3b30; }
.ark-nav-dot.warn { background:#f59e0b; }
.ark-empty { text-align:center; padding:22px 12px; color:var(--ark-dim); border:1px dashed var(--ark-brd); background:var(--ark-tint); font-size:.84em; }
`;
