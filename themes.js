export const CFG_KEY = 'ark_terminal_config_v1';
export const pWin = (window.parent && window.parent !== window) ? window.parent : window;

// 以后新增常规配色会自动按亮度/是否含 --ark-sys 归入「单重点色 / 多色 / 浅色」；
// 带有 '--ark-grp': 'faction' 的主题会自动归入「印象色」分组（支持 sub 副标题）
export const THEMES = [
  // ==================== 常规主题 ====================
  { name: '默认黑蓝', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#00f3ff','--ark-brd':'#333333','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(0,243,255,0.02)','--ark-anc-bd':'rgba(0,243,255,0.3)'} },
  { name: '黑红', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#ff003c','--ark-brd':'#441111','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(255,0,60,0.05)','--ark-anc-bd':'rgba(255,0,60,0.3)'} },
  { name: '黑橙', vars: {'--ark-bg':'#050505','--ark-txt':'#a0a0a0','--ark-hi':'#ffffff','--ark-dim':'#555555','--ark-acc':'#ff8c00','--ark-brd':'#442200','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(255,140,0,0.05)','--ark-anc-bd':'rgba(255,140,0,0.3)'} },
  { name: '黑绿', vars: {'--ark-bg':'#030803','--ark-txt':'#7fbf7f','--ark-hi':'#d6ffd6','--ark-dim':'#3f5f3f','--ark-acc':'#00ff66','--ark-brd':'#1a3320','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(0,255,102,0.03)','--ark-anc-bd':'rgba(0,255,102,0.3)'} },
  { name: '黑紫', vars: {'--ark-bg':'#08040d','--ark-txt':'#b9a8d6','--ark-hi':'#ffffff','--ark-dim':'#5a4a75','--ark-acc':'#b46bff','--ark-brd':'#2e1f45','--ark-tint':'rgba(0,0,0,0.12)','--ark-anc-bg':'rgba(180,107,255,0.05)','--ark-anc-bd':'rgba(180,107,255,0.3)'} },
  { name: 'TA牌', vars: {'--ark-bg':'#101010','--ark-txt':'#B8B8B8','--ark-hi':'#F2F0E8','--ark-dim':'#696969','--ark-acc':'#F2F0E8','--ark-brd':'#414141','--ark-tint':'rgba(0,0,0,0.18)','--ark-anc-bg':'rgba(230,50,50,0.07)','--ark-anc-bd':'rgba(230,50,50,0.65)','--ark-sys':'#E63232'} },
  { name: '工业灰金', vars: {'--ark-bg':'#1C1C1C','--ark-txt':'#A49E98','--ark-hi':'#EDE7DE','--ark-dim':'#787069','--ark-acc':'#C89848','--ark-brd':'#3A3532','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(160,72,56,0.06)','--ark-anc-bd':'rgba(160,72,56,0.45)','--ark-sys':'#A04838'} },
  { name: '铜锈', vars: {'--ark-bg':'#12100d','--ark-txt':'#a89a85','--ark-hi':'#f0e5d0','--ark-dim':'#6a5f50','--ark-acc':'#e08a3c','--ark-brd':'#3a3025','--ark-tint':'rgba(0,0,0,0.14)','--ark-anc-bg':'rgba(78,201,160,0.05)','--ark-anc-bd':'rgba(78,201,160,0.55)','--ark-sys':'#4EC9A0'} },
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
  { name: '极地', vars: {'--ark-bg':'#DCE5E8','--ark-txt':'#52636A','--ark-hi':'#182B32','--ark-dim':'#778C93','--ark-acc':'#287F91','--ark-brd':'#B2C4C9','--ark-tint':'rgba(30,60,70,0.045)','--ark-anc-bg':'rgba(40,127,145,0.055)','--ark-anc-bd':'rgba(40,127,145,0.45)','--ark-sys':'#B05E45'} },

  // ==================== 阵营与企业印象色 (21) ====================
  { name: '胡记茶楼', sub: '四水帮', vars: {'--ark-bg':'#14110E','--ark-txt':'#B8ADA0','--ark-hi':'#F2EAE0','--ark-dim':'#6E6358','--ark-acc':'#3B9E78','--ark-brd':'#332B24','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(59,158,120,0.08)','--ark-anc-bg':'rgba(212,154,74,0.07)','--ark-anc-bd':'rgba(212,154,74,0.52)','--ark-sys':'#DEB062','--ark-grp':'faction'} },
  { name: '野火', sub: '红狗帮', vars: {'--ark-bg':'#6E1A0C','--ark-txt':'#F0D5C5','--ark-hi':'#FFFBF5','--ark-dim':'#B87F6A','--ark-acc':'#EAE000','--ark-brd':'#962B19','--ark-tint':'rgba(0,0,0,0.08)','--ark-ln':'rgba(234,224,0,0.14)','--ark-anc-bg':'rgba(24,6,3,0.42)','--ark-anc-bd':'rgba(128,140,60,0.68)','--ark-sys':'#F7B720','--ark-grp':'faction'} },
  { name: '旧港', sub: '港九联运', vars: {'--ark-bg':'#0F161A','--ark-txt':'#9EB0B8','--ark-hi':'#EBF2F5','--ark-dim':'#54666E','--ark-acc':'#36A69B','--ark-brd':'#22333B','--ark-tint':'rgba(0,0,0,0.17)','--ark-ln':'rgba(54,166,155,0.08)','--ark-anc-bg':'rgba(217,107,78,0.08)','--ark-anc-bd':'rgba(217,107,78,0.55)','--ark-sys':'#D96B4E','--ark-grp':'faction'} },
  { name: '轮回酒吧', sub: '伊舍堂', vars: {'--ark-bg':'#100E17','--ark-txt':'#B1A9BD','--ark-hi':'#F6F0FF','--ark-dim':'#71647F','--ark-acc':'#4AB9FF','--ark-brd':'#393048','--ark-tint':'rgba(0,0,0,0.19)','--ark-ln':'rgba(74,185,255,0.1)','--ark-anc-bg':'rgba(255,55,160,0.09)','--ark-anc-bd':'rgba(255,55,160,0.7)','--ark-sys':'#FF37A0','--ark-grp':'faction'} },
  { name: '蜘蛛巢', sub: '阿特拉克', vars: {'--ark-bg':'#110F18','--ark-txt':'#ABA4BF','--ark-hi':'#F2EEFF','--ark-dim':'#5E5773','--ark-acc':'#9B8BF0','--ark-brd':'#2B253D','--ark-tint':'rgba(0,0,0,0.17)','--ark-ln':'rgba(155,139,240,0.08)','--ark-anc-bg':'rgba(242,179,61,0.06)','--ark-anc-bd':'rgba(242,179,61,0.42)','--ark-sys':'#F2B33D','--ark-grp':'faction'} },
  { name: '火花塞', sub: '锁骨帮', vars: {'--ark-bg':'#02182B','--ark-txt':'#8AC7D6','--ark-hi':'#EBF8FC','--ark-dim':'#448FA3','--ark-acc':'#68C5DB','--ark-brd':'#184A63','--ark-tint':'rgba(0,8,16,0.2)','--ark-ln':'rgba(1,151,246,0.12)','--ark-anc-bg':'rgba(215,38,61,0.16)','--ark-anc-bd':'rgba(215,38,61,0.52)','--ark-sys':'#EE3B52','--ark-grp':'faction'} },
  { name: '高频噪音', sub: '醒门', vars: {'--ark-bg':'#292D28','--ark-txt':'#B8C2B4','--ark-hi':'#FFFFFF','--ark-dim':'#788274','--ark-acc':'#FFFFFF','--ark-brd':'#464D43','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(255,255,255,0.1)','--ark-anc-bg':'rgba(14,16,13,0.55)','--ark-anc-bd':'rgba(140,176,0,0.48)','--ark-sys':'#CCFF00','--ark-grp':'faction'} },
  { name: '海啸', sub: '津波重工', vars: {'--ark-bg':'#0C0F14','--ark-txt':'#96A1AE','--ark-hi':'#E6ECF2','--ark-dim':'#505A66','--ark-acc':'#3273C7','--ark-brd':'#212A36','--ark-tint':'rgba(0,0,0,0.18)','--ark-ln':'rgba(50,115,199,0.09)','--ark-anc-bg':'rgba(142,155,168,0.07)','--ark-anc-bd':'rgba(142,155,168,0.48)','--ark-sys':'#9AA8B8','--ark-grp':'faction'} },
  { name: '红树林（浅色）', sub: '曼格罗生物', vars: {'--ark-bg':'#F0F5F2','--ark-txt':'#3B5249','--ark-hi':'#0F241C','--ark-dim':'#7A968A','--ark-acc':'#168A5C','--ark-brd':'#C2D6CC','--ark-tint':'rgba(15,36,28,0.035)','--ark-ln':'rgba(22,138,92,0.08)','--ark-anc-bg':'rgba(217,67,78,0.05)','--ark-anc-bd':'rgba(217,67,78,0.45)','--ark-sys':'#D9434E','--ark-grp':'faction'} },
  { name: '急救处置（浅色）', sub: '安普药械', vars: {'--ark-bg':'#D6EEF0','--ark-txt':'#1E4347','--ark-hi':'#072024','--ark-dim':'#5A858A','--ark-acc':'#F04318','--ark-brd':'#9ECAD0','--ark-tint':'rgba(0,60,70,0.045)','--ark-ln':'rgba(240,67,24,0.09)','--ark-anc-bg':'rgba(0,122,135,0.11)','--ark-anc-bd':'rgba(0,122,135,0.55)','--ark-sys':'#007A87','--ark-grp':'faction'} },
  { name: '一线天', sub: '大椿地产', vars: {'--ark-bg':'#171615','--ark-txt':'#A8A29B','--ark-hi':'#F0ECE6','--ark-dim':'#635E58','--ark-acc':'#C9BBAE','--ark-brd':'#33302C','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(201,187,174,0.08)','--ark-anc-bg':'rgba(181,101,87,0.08)','--ark-anc-bd':'rgba(181,101,87,0.52)','--ark-sys':'#C47162','--ark-grp':'faction'} },
  { name: '太阳耀斑（浅色）', sub: '通用聚变', vars: {'--ark-bg':'#D2D6DC','--ark-txt':'#323740','--ark-hi':'#0D1014','--ark-dim':'#6C7380','--ark-acc':'#D91E2E','--ark-brd':'#A6AEBA','--ark-tint':'rgba(13,16,20,0.045)','--ark-ln':'rgba(217,30,46,0.09)','--ark-anc-bg':'rgba(38,42,48,0.1)','--ark-anc-bd':'rgba(38,42,48,0.48)','--ark-sys':'#262A30','--ark-grp':'faction'} },
  { name: '备用电池', sub: '普罗廷能源', vars: {'--ark-bg':'#1A1C20','--ark-txt':'#A8AEB8','--ark-hi':'#F2F4F7','--ark-dim':'#646B75','--ark-acc':'#F27427','--ark-brd':'#353A42','--ark-tint':'rgba(0,0,0,0.15)','--ark-ln':'rgba(242,116,39,0.09)','--ark-anc-bg':'rgba(216,220,226,0.06)','--ark-anc-bd':'rgba(216,220,226,0.48)','--ark-sys':'#D8DCE2','--ark-grp':'faction'} },
  { name: '超频', sub: '塞纳科电子', vars: {'--ark-bg':'#100730','--ark-txt':'#C0B6E8','--ark-hi':'#F4FF80','--ark-dim':'#6E5FA6','--ark-acc':'#00F5E1','--ark-brd':'#321E70','--ark-tint':'rgba(0,0,0,0.18)','--ark-ln':'rgba(0,245,225,0.12)','--ark-anc-bg':'rgba(255,20,147,0.16)','--ark-anc-bd':'rgba(255,20,147,0.72)','--ark-sys':'#FF2E97','--ark-grp':'faction'} },
  { name: '平流层（浅色）', sub: '轨道动力', vars: {'--ark-bg':'#EBF0F5','--ark-txt':'#424B57','--ark-hi':'#0F151E','--ark-dim':'#7E8999','--ark-acc':'#27303B','--ark-brd':'#BFC9D6','--ark-tint':'rgba(15,21,30,0.04)','--ark-ln':'rgba(39,48,59,0.08)','--ark-anc-bg':'rgba(45,56,72,0.15)','--ark-anc-bd':'rgba(55,68,86,0.52)','--ark-sys':'#3B4757','--ark-grp':'faction'} },
  { name: '流水线', sub: '标准弹道ARS', vars: {'--ark-bg':'#171A1E','--ark-txt':'#A2AAB3','--ark-hi':'#EAEFF5','--ark-dim':'#5E6670','--ark-acc':'#7C98B3','--ark-brd':'#313740','--ark-tint':'rgba(0,0,0,0.15)','--ark-ln':'rgba(124,152,179,0.08)','--ark-anc-bg':'rgba(204,160,78,0.07)','--ark-anc-bd':'rgba(204,160,78,0.52)','--ark-sys':'#D4AC5E','--ark-grp':'faction'} },
  { name: '出勤', sub: '红箭防卫', vars: {'--ark-bg':'#121316','--ark-txt':'#ACA8A2','--ark-hi':'#F2EFE9','--ark-dim':'#66625C','--ark-acc':'#E02B38','--ark-brd':'#332729','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(224,43,56,0.09)','--ark-anc-bg':'rgba(189,162,110,0.07)','--ark-anc-bd':'rgba(189,162,110,0.5)','--ark-sys':'#C9AE78','--ark-grp':'faction'} },
  { name: '微波炉炸弹（浅色）', sub: '沙暴工业', vars: {'--ark-bg':'#D4BC8E','--ark-txt':'#3B3020','--ark-hi':'#1C150B','--ark-dim':'#756347','--ark-acc':'#8C621E','--ark-brd':'#B09666','--ark-tint':'rgba(28,21,11,0.055)','--ark-ln':'rgba(140,98,30,0.09)','--ark-anc-bg':'rgba(89,83,58,0.11)','--ark-anc-bd':'rgba(89,83,58,0.55)','--ark-sys':'#59533A','--ark-grp':'faction'} },
  { name: '瞄准中', sub: '地平线武器', vars: {'--ark-bg':'#0B111C','--ark-txt':'#99A8BF','--ark-hi':'#FFFFFF','--ark-dim':'#506078','--ark-acc':'#F0F5FA','--ark-brd':'#213047','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(240,245,250,0.08)','--ark-anc-bg':'rgba(64,158,255,0.08)','--ark-anc-bd':'rgba(64,158,255,0.58)','--ark-sys':'#4DA6FF','--ark-grp':'faction'} },
  { name: '铁幕', sub: '斯卡托夫军工', vars: {'--ark-bg':'#2B322A','--ark-txt':'#C6C1A8','--ark-hi':'#EBEDE4','--ark-dim':'#77837A','--ark-acc':'#B8AF5C','--ark-brd':'#485346','--ark-tint':'rgba(0,0,0,0.16)','--ark-ln':'rgba(167,159,81,0.12)','--ark-anc-bg':'rgba(89,92,68,0.28)','--ark-anc-bd':'rgba(167,159,81,0.62)','--ark-sys':'#D7D9CD','--ark-grp':'faction'} },
  { name: '警戒线', sub: '沃邦防御', vars: {'--ark-bg':'#0D0E10','--ark-txt':'#A6AAB0','--ark-hi':'#F5F7FA','--ark-dim':'#585C63','--ark-acc':'#F2C000','--ark-brd':'#332E1C','--ark-tint':'rgba(0,0,0,0.18)','--ark-ln':'rgba(242,192,0,0.09)','--ark-anc-bg':'rgba(140,148,158,0.07)','--ark-anc-bd':'rgba(140,148,158,0.48)','--ark-sys':'#8C949E','--ark-grp':'faction'} }
];

function parseHex(s) {
  const m = String(s || '').replace('#', '');
  return m.length === 6 ? [parseInt(m.slice(0, 2), 16), parseInt(m.slice(2, 4), 16), parseInt(m.slice(4, 6), 16)] : [10, 10, 10];
}

function isLightBg(vars) {
  const [r, g, b] = parseHex(vars['--ark-bg']);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
}

export function getThemeGroup(vars) {
  if (vars && vars['--ark-grp']) return vars['--ark-grp'];
  if (isLightBg(vars)) return 'light';
  return (vars['--ark-sys'] && vars['--ark-sys'].toLowerCase() !== String(vars['--ark-acc'] || '').toLowerCase()) ? 'multi' : 'mono';
}

export function detectTone(vars) {
  if (isLightBg(vars)) return 'light';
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
