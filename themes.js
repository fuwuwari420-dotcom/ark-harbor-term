export const CFG_KEY = 'ark_terminal_config_v1';
export const pWin = (window.parent && window.parent !== window) ? window.parent : window;

// 以后新增配色只需在数组里加一行 { name: '名字', vars: {...} }
// 脚本会自动按背景亮度/是否含 --ark-sys 归入「单重点色 / 多色 / 浅色」，并同步给楼层状态栏！
export const THEMES = [
  { name: '默认黑蓝', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#00f3ff','--ark-brd':'#333333','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(0,243,255,0.02)','--ark-anc-bd':'rgba(0,243,255,0.3)'} },
  { name: '黑红', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#ff003c','--ark-brd':'#441111','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(255,0,60,0.05)','--ark-anc-bd':'rgba(255,0,60,0.3)'} },
  { name: '黑橙', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#ff8c00','--ark-brd':'#442200','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(255,140,0,0.05)','--ark-anc-bd':'rgba(255,140,0,0.3)'} },
  { name: '黑绿', vars: {'--ark-bg':'#030803','--ark-txt':'#7fbf7f','--ark-hi':'#d6ffd6','--ark-dim':'#3f5f3f','--ark-acc':'#00ff66','--ark-brd':'#1a3320','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(0,255,102,0.03)','--ark-anc-bd':'rgba(0,255,102,0.3)'} },
  { name: '黑紫', vars: {'--ark-bg':'#08040d','--ark-txt':'#b9a8d6','--ark-hi':'#ffffff','--ark-dim':'#5a4a75','--ark-acc':'#b46bff','--ark-brd':'#2e1f45','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(180,107,255,0.05)','--ark-anc-bd':'rgba(180,107,255,0.3)'} },
  { name: 'TA牌', vars: {'--ark-bg':'#101010','--ark-txt':'#B8B8B8','--ark-hi':'#F2F0E8','--ark-dim':'#696969','--ark-acc':'#F2F0E8','--ark-brd':'#414141','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(230,50,50,0.07)','--ark-anc-bd':'rgba(230,50,50,0.65)','--ark-sys':'#E63232'} },
  { name: '工业灰金', vars: {'--ark-bg':'#1C1C1C','--ark-txt':'#A49E98','--ark-hi':'#EDE7DE','--ark-dim':'#787069','--ark-acc':'#C89848','--ark-brd':'#3A3532','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(160,72,56,0.06)','--ark-anc-bd':'rgba(160,72,56,0.45)','--ark-sys':'#A04838'} },
  { name: '玫瑰金', vars: {'--ark-bg':'#14100E','--ark-txt':'#B0A098','--ark-hi':'#F5EAE0','--ark-dim':'#6A5A50','--ark-acc':'#D4A088','--ark-brd':'#2E2520','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(45,110,104,0.06)','--ark-anc-bd':'rgba(45,110,104,0.6)','--ark-sys':'#6DC4B8'} },
  { name: '铜锈', vars: {'--ark-bg':'#12100d','--ark-txt':'#a89a85','--ark-hi':'#f0e5d0','--ark-dim':'#6a5f50','--ark-acc':'#e08a3c','--ark-brd':'#3a3025','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(78,201,160,0.05)','--ark-anc-bd':'rgba(78,201,160,0.55)','--ark-sys':'#4EC9A0'} },
  { name: '轮回酒吧', vars: {'--ark-bg':'#100E17','--ark-txt':'#B1A9BD','--ark-hi':'#F6F0FF','--ark-dim':'#71647F','--ark-acc':'#4AB9FF','--ark-brd':'#393048','--ark-tint':'rgba(0,0,0,0.19)','--ark-anc-bg':'rgba(255,55,160,0.09)','--ark-anc-bd':'rgba(255,55,160,0.7)','--ark-sys':'#FF37A0'} },
  { name: '合成波', vars: {'--ark-bg':'#0D0618','--ark-txt':'#B0A0C8','--ark-hi':'#F5E8FF','--ark-dim':'#5A4A78','--ark-acc':'#FF3E8E','--ark-brd':'#2A1A40','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(155,77,255,0.06)','--ark-anc-bd':'rgba(155,77,255,0.6)','--ark-sys':'#FF88BB'} },
  { name: '霓虹浪潮', vars: {'--ark-bg':'#101719','--ark-txt':'#9ABDB8','--ark-hi':'#E8FFF8','--ark-dim':'#55736E','--ark-acc':'#00E5C3','--ark-brd':'#29433F','--ark-tint':'rgba(0,0,0,0.15)','--ark-anc-bg':'rgba(255,85,119,0.07)','--ark-anc-bd':'rgba(255,85,119,0.6)','--ark-sys':'#FF5577'} },
  { name: '电气石', vars: {'--ark-bg':'#17151D','--ark-txt':'#B9AFC8','--ark-hi':'#F0EAF5','--ark-dim':'#756B86','--ark-acc':'#B68AFF','--ark-brd':'#484052','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(91,220,194,0.07)','--ark-anc-bd':'rgba(91,220,194,0.55)','--ark-sys':'#5BDCC2'} },
  { name: '铋晶体', vars: {'--ark-bg':'#191821','--ark-txt':'#BDB8C9','--ark-hi':'#F0EDF5','--ark-dim':'#817B91','--ark-acc':'#D2A1E8','--ark-brd':'#494454','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(118,203,207,0.08)','--ark-anc-bd':'rgba(118,203,207,0.55)','--ark-sys':'#76CBCF'} },
  { name: '苔原', vars: {'--ark-bg':'#202421','--ark-txt':'#B7C0B3','--ark-hi':'#E8E8D9','--ark-dim':'#7A887C','--ark-acc':'#D1A96B','--ark-brd':'#48534A','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(177,199,169,0.07)','--ark-anc-bd':'rgba(177,199,169,0.5)','--ark-sys':'#A9C28D'} },
  { name: '叶绿素', vars: {'--ark-bg':'#101810','--ark-txt':'#A9BBA3','--ark-hi':'#ECF5E6','--ark-dim':'#61775A','--ark-acc':'#85B96A','--ark-brd':'#354A32','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(211,174,91,0.08)','--ark-anc-bd':'rgba(211,174,91,0.65)','--ark-sys':'#D3AE5B'} },
  { name: '液态汞', vars: {'--ark-bg':'#171B1E','--ark-txt':'#B6C0C3','--ark-hi':'#EDF2F0','--ark-dim':'#77868B','--ark-acc':'#91D7D0','--ark-brd':'#3E4B50','--ark-tint':'rgba(0,0,0,0.2)','--ark-anc-bg':'rgba(190,203,210,0.07)','--ark-anc-bd':'rgba(190,203,210,0.5)','--ark-sys':'#C4D2D5'} },
  { name: '轨道银', vars: {'--ark-bg':'#171B22','--ark-txt':'#B7C0CB','--ark-hi':'#F4F7FA','--ark-dim':'#707D8C','--ark-acc':'#AEBBC9','--ark-brd':'#3B4653','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(91,151,211,0.08)','--ark-anc-bd':'rgba(91,151,211,0.65)','--ark-sys':'#6CB8D8'} },
  { name: '深空勘探', vars: {'--ark-bg':'#10161C','--ark-txt':'#A9BAC4','--ark-hi':'#F0F5F7','--ark-dim':'#586E7C','--ark-acc':'#D5DCE0','--ark-brd':'#35434C','--ark-tint':'rgba(0,0,0,0.17)','--ark-anc-bg':'rgba(255,126,56,0.1)','--ark-anc-bd':'rgba(255,126,56,0.65)','--ark-sys':'#51D9CF'} },
  { name: '日落公路', vars: {'--ark-bg':'#21131B','--ark-txt':'#D1AAA0','--ark-hi':'#FFF0D7','--ark-dim':'#88615E','--ark-acc':'#FF9B54','--ark-brd':'#57323B','--ark-tint':'rgba(0,0,0,0.15)','--ark-anc-bg':'rgba(244,93,138,0.09)','--ark-anc-bd':'rgba(244,93,138,0.6)','--ark-sys':'#F45D8A'} },
  { name: '酸性工业', vars: {'--ark-bg':'#10120C','--ark-txt':'#B7BA9B','--ark-hi':'#F0F0D5','--ark-dim':'#686C4D','--ark-acc':'#D6FF00','--ark-brd':'#41452A','--ark-tint':'rgba(0,0,0,0.2)','--ark-anc-bg':'rgba(255,91,35,0.07)','--ark-anc-bd':'rgba(255,91,35,0.65)','--ark-sys':'#FF5B23'} },
  { name: '蓝图', vars: {'--ark-bg':'#F2EFE8','--ark-txt':'#4A5568','--ark-hi':'#1A202C','--ark-dim':'#7E8C9F','--ark-acc':'#2B6CB0','--ark-brd':'#D6D0C4','--ark-tint':'rgba(0,0,0,0.04)','--ark-anc-bg':'rgba(192,86,33,0.04)','--ark-anc-bd':'rgba(192,86,33,0.45)','--ark-sys':'#C05621'} },
  { name: '混凝土', vars: {'--ark-bg':'#D4D2CE','--ark-txt':'#4A4A48','--ark-hi':'#1A1A1A','--ark-dim':'#747472','--ark-acc':'#2A2A2A','--ark-brd':'#B0AEAA','--ark-tint':'rgba(0,0,0,0.05)','--ark-anc-bg':'rgba(138,100,0,0.06)','--ark-anc-bd':'rgba(138,100,0,0.55)','--ark-sys':'#8A6400'} },
  { name: '重要便签', vars: {'--ark-bg':'#f4f4f4','--ark-txt':'#333333','--ark-hi':'#000000','--ark-dim':'#888888','--ark-acc':'#d90429','--ark-brd':'#cccccc','--ark-tint':'rgba(0,0,0,0.05)','--ark-anc-bg':'rgba(217,4,41,0.03)','--ark-anc-bd':'rgba(217,4,41,0.15)'} },
  { name: '极地', vars: {'--ark-bg':'#DCE5E8','--ark-txt':'#52636A','--ark-hi':'#182B32','--ark-dim':'#778C93','--ark-acc':'#287F91','--ark-brd':'#B2C4C9','--ark-tint':'rgba(30,60,70,0.045)','--ark-anc-bg':'rgba(40,127,145,0.055)','--ark-anc-bd':'rgba(40,127,145,0.45)','--ark-sys':'#B05E45'} }
];

function parseHex(s) {
  const m = String(s || '').replace('#', '');
  return m.length === 6 ? [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)] : [10, 10, 10];
}

export function getThemeGroup(vars) {
  const [r, g, b] = parseHex(vars['--ark-bg']);
  if ((0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55) return 'light';
  return (vars['--ark-sys'] && vars['--ark-sys'].toLowerCase() !== String(vars['--ark-acc'] || '').toLowerCase()) ? 'multi' : 'mono';
}

export function detectTone(vars) {
  if (getThemeGroup(vars) === 'light') return 'light';
  const [r, g, b] = parseHex(vars['--ark-acc']);
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255;
  return ((max === 0 ? 0 : (max - min) / max) > 0.62 && max > 0.75) ? 'vivid' : 'muted';
}

export function loadCfg() {
  const def = { badgeId: 'PSB-87-5033', navMode: 5, viewMode: 'center', termFontSize: 14, barFontSize: 1.1, syncTheme: true, termThemeIdx: 0, barThemeIdx: 0 };
  try {
    const raw = pWin.localStorage.getItem(CFG_KEY);
    if (raw) Object.assign(def, JSON.parse(raw));
  } catch {}
  def.termThemeIdx = Math.max(0, Math.min(THEMES.length - 1, Number(def.termThemeIdx) || 0));
  def.barThemeIdx = Math.max(0, Math.min(THEMES.length - 1, Number(def.barThemeIdx) || 0));
  return def;
}

export function saveCfg(cfg) {
  const bIdx = cfg.syncTheme ? cfg.termThemeIdx : cfg.barThemeIdx;
  const safeIdx = Math.max(0, Math.min(THEMES.length - 1, Number(bIdx) || 0));
  const payload = { ...cfg, barThemeVars: THEMES[safeIdx].vars };
  try { pWin.localStorage.setItem(CFG_KEY, JSON.stringify(payload)); } catch {}
  if (typeof eventEmit === 'function') eventEmit('ark_config_changed', payload);
}
