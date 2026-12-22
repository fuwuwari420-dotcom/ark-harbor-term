import { pWin } from './themes.js';

export const META_MARK = '$__META_EXTENSIBLE__$';
export const FEED_MAX = 15;
export const LOCK_MAX = 15;
// 同系列两条之间的最小楼层差（3 = 至少隔开2轮对话后才可能抽到下一集）
export const SERIES_GAP = 3;
export const CHANNELS = ['内网通报', '官方公告', '新闻电台', '同城招聘', '网络论坛', '娱乐资讯', '暗网频道'];
export const CH_CLASS = {
  '内网通报': 'ch-intranet', '官方公告': 'ch-official', '新闻电台': 'ch-radio',
  '同城招聘': 'ch-jobs', '网络论坛': 'ch-forum', '街区论坛': 'ch-forum',
  '娱乐资讯': 'ch-ent', '暗网频道': 'ch-darknet', '暗网悬赏': 'ch-darknet'
};
const TIME_RE = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/;
const FEED_ADD_ITEM_RE = /^\/资讯\/(?:-|\d+)$/;
const FEED_SCHEMA = {
  type: 'array',
  extensible: true,
  recursiveExtensible: true,
  elementType: {
    type: 'object',
    properties: {
      渠道: { type: 'string', required: false },
      标题: { type: 'string', required: false },
      内容: { type: 'string', required: false }
    },
    extensible: true,
    recursiveExtensible: true
  },
  required: false
};

let cachedStaticFeed = [];
let wbInFlight = null;
let syncingFeed = false;

export function normalizeChannel(ch) {
  const s = String(ch || '').trim();
  if (s === '暗网悬赏') return '暗网频道';
  if (s === '街区论坛') return '网络论坛';
  return s;
}

export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function itemKey(it) {
  return normalizeChannel(it?.['渠道']) + '::' + String(it?.['标题'] || '');
}

export function popToast(type, msg) {
  const t = pWin.toastr || window.toastr;
  if (t && typeof t[type] === 'function') {
    t[type](msg, '特勤处终端', { timeOut: 7000, positionClass: 'toast-top-right', preventDuplicates: true });
  }
}

export function readChatMeta() {
  try {
    if (typeof getVariables === 'function') {
      const cv = getVariables({ type: 'chat' }) || {};
      const lastMsg = typeof cv.$ark_feed_last_msg === 'number' ? cv.$ark_feed_last_msg : -1;
      const lastSwipe = typeof cv.$ark_feed_last_swipe === 'number' ? cv.$ark_feed_last_swipe : 0;
      const lastMsgSwipes = Array.isArray(cv.$ark_feed_last_swipes)
        ? cv.$ark_feed_last_swipes.slice()
        : (lastMsg >= 0 ? [lastSwipe] : []);
      return {
        pins: Array.isArray(cv.$ark_feed_pins) ? cv.$ark_feed_pins.slice() : [],
        archive: Array.isArray(cv.$ark_feed_archive) ? cv.$ark_feed_archive.slice() : [],
        drawn: (cv.$ark_feed_drawn && typeof cv.$ark_feed_drawn === 'object') ? { ...cv.$ark_feed_drawn } : {},
        series: (cv.$ark_feed_series && typeof cv.$ark_feed_series === 'object') ? { ...cv.$ark_feed_series } : {},
        swipeArchives: (cv.$ark_feed_swipe_arch && typeof cv.$ark_feed_swipe_arch === 'object') ? { ...cv.$ark_feed_swipe_arch } : {},
        lastDrawMsgId: lastMsg,
        lastDrawSwipeId: lastSwipe,
        lastMsgSwipes
      };
    }
  } catch {}
  return { pins: [], archive: [], drawn: {}, series: {}, swipeArchives: {}, lastDrawMsgId: -1, lastDrawSwipeId: 0, lastMsgSwipes: [] };
}

export function writeChatMeta(meta) {
  try {
    const payload = {
      $ark_feed_pins: meta.pins,
      $ark_feed_archive: meta.archive,
      $ark_feed_drawn: meta.drawn,
      $ark_feed_series: meta.series,
      $ark_feed_swipe_arch: meta.swipeArchives || {},
      $ark_feed_last_msg: meta.lastDrawMsgId,
      $ark_feed_last_swipe: meta.lastDrawSwipeId,
      $ark_feed_last_swipes: meta.lastMsgSwipes
    };
    // 优先整键替换，避免 insertOrAssignVariables 的 merge 语义导致 delete / filter 失效
    if (typeof getVariables === 'function' && typeof replaceVariables === 'function') {
      const cv = { ...(getVariables({ type: 'chat' }) || {}) };
      delete cv.$ark_feed_times;
      Object.assign(cv, payload);
      replaceVariables(cv, { type: 'chat' });
    } else if (typeof insertOrAssignVariables === 'function') {
      insertOrAssignVariables(payload, { type: 'chat' });
    }
  } catch (e) { console.warn('[特勤处终端] 归档写入失败:', e); }
}

export function countActivePins(activeItems, pins) {
  if (!Array.isArray(pins) || !pins.length) return 0;
  const pinSet = new Set(pins);
  if (!Array.isArray(activeItems)) return pinSet.size;
  const seen = new Set();
  let n = 0;
  activeItems.forEach(it => {
    if (!it || typeof it !== 'object' || !it['标题']) return;
    const k = itemKey(it);
    if (pinSet.has(k) && !seen.has(k)) {
      seen.add(k);
      n += 1;
    }
  });
  return n;
}

export const DEFAULT_BADGE = 'PSB-87-5033';

export function readChatBadge() {
  try {
    if (typeof getVariables === 'function') {
      const cv = getVariables({ type: 'chat' }) || {};
      if (typeof cv.$ark_badge_id === 'string' && cv.$ark_badge_id.trim()) {
        return cv.$ark_badge_id.trim().toUpperCase();
      }
    }
  } catch {}
  return DEFAULT_BADGE;
}

export function writeChatBadge(val) {
  const clean = String(val || '').trim().toUpperCase() || DEFAULT_BADGE;
  try {
    if (typeof insertOrAssignVariables === 'function') {
      insertOrAssignVariables({ $ark_badge_id: clean }, { type: 'chat' });
    } else if (typeof getVariables === 'function' && typeof replaceVariables === 'function') {
      const cv = getVariables({ type: 'chat' }) || {};
      cv.$ark_badge_id = clean;
      replaceVariables(cv, { type: 'chat' });
    }
  } catch (e) { console.warn('[特勤处终端] 警号写入失败:', e); }
  return clean;
}

function getLatestAiMessageId() {
  try {
    const st = window.top?.SillyTavern || pWin.SillyTavern || window.SillyTavern;
    const chat = st?.getContext?.()?.chat;
    if (Array.isArray(chat) && chat.length) {
      for (let i = chat.length - 1; i >= 0; i--) {
        if (chat[i] && !chat[i].is_user) return i;
      }
    }
  } catch {}
  return typeof getLastMessageId === 'function' ? getLastMessageId() : null;
}

export function getLatestStatData() {
  try {
    if (typeof getLastMessageId === 'function' && typeof getVariables === 'function') {
      const lastId = getLastMessageId();
      for (let i = lastId; i >= Math.max(0, lastId - 10); i--) {
        const v = getVariables({ type: 'message', message_id: i });
        if (v && v.stat_data) return { stat: v.stat_data, msgId: i, fullVars: v };
      }
    }
    if (typeof getAllVariables === 'function') {
      const all = getAllVariables();
      if (all && all.stat_data) return { stat: all.stat_data, msgId: null, fullVars: all };
    }
  } catch {}
  return { stat: null, msgId: null, fullVars: null };
}

function getPrevAiFeedKeys(msgId) {
  if (msgId === null || msgId === undefined || msgId <= 0 || typeof getVariables !== 'function') {
    return null;
  }
  let chatArr = null;
  try {
    const st = window.top?.SillyTavern || pWin.SillyTavern || window.SillyTavern;
    chatArr = st?.getContext?.()?.chat || null;
  } catch {}
  for (let i = msgId - 1; i >= Math.max(0, msgId - 10); i--) {
    if (chatArr && chatArr[i]?.is_user) continue;
    try {
      const pv = getVariables({ type: 'message', message_id: i });
      if (pv && pv.stat_data && Array.isArray(pv.stat_data['资讯'])) {
        return new Set(
          pv.stat_data['资讯']
            .filter(x => x && typeof x === 'object' && x['标题'])
            .map(itemKey)
        );
      }
    } catch {}
  }
  return null;
}

export function getLatestNewFeedKeys(latestObj) {
  const latest = latestObj || getLatestStatData();
  const out = new Set();
  if (!latest?.stat || !Array.isArray(latest.stat['资讯'])) return out;
  const curItems = latest.stat['资讯'].filter(x => x && typeof x === 'object' && x['标题']);
  if (!curItems.length) return out;

  if (latest.msgId === null || latest.msgId <= 0 || typeof getVariables !== 'function') {
    curItems.forEach(it => out.add(itemKey(it)));
    return out;
  }

  const prevKeys = getPrevAiFeedKeys(latest.msgId);
  curItems.forEach(it => {
    const k = itemKey(it);
    if (!prevKeys || !prevKeys.has(k)) out.add(k);
  });
  return out;
}

export function getLatestHeaderInfo() {
  let fallbackName = 'AGENT';
  try {
    const subFn = window.substituteMacros || window.substitudeMacros;
    if (typeof subFn === 'function') {
      const u = subFn('{{user}}');
      if (u && u !== '{{user}}') fallbackName = u;
    }
  } catch {}
  const info = { name: fallbackName, role: '特勤处干员', ctx: '暂无实时态势快照。' };
  try {
    if (typeof getChatMessages === 'function') {
      const lastId = typeof getLastMessageId === 'function' ? getLastMessageId() : 0;
      const msgs = getChatMessages(Math.max(0, lastId - 5) + '-' + lastId) || [];
      const re = /<status_ark>\s*\[\[ID=([^\s\|\]]+)[ \t]*([^\|]*?)\s*\|(?:[\s\S]*?CTX=|\s*)([\s\S]*?)\]\]/i;
      for (let i = msgs.length - 1; i >= 0; i--) {
        const m = (msgs[i]?.message || '').match(re);
        if (m) {
          info.name = (m[1] || fallbackName).trim();
          info.role = (m[2] || '特勤处干员').trim();
          info.ctx = (m[3] || '').trim() || info.ctx;
          break;
        }
      }
    }
  } catch {}
  return info;
}

function getMsgSwipeId(msgId) {
  if (msgId === null || msgId === undefined) return 0;
  try {
    const st = window.top?.SillyTavern || pWin.SillyTavern || window.SillyTavern;
    const m = st?.getContext?.()?.chat?.[msgId];
    if (m && typeof m.swipe_id === 'number') return m.swipe_id;
  } catch {}
  return 0;
}

const getRecMsgId = v => (v && typeof v === 'object') ? v.msgId : v;
const getRecSwipeId = v => (v && typeof v === 'object' && typeof v.swipeId === 'number') ? v.swipeId : 0;

function rollbackSeries(seriesObj, shouldDrop) {
  for (const s of Object.keys(seriesObj)) {
    const h = seriesObj[s];
    if (h && Array.isArray(h.history)) {
      h.history = h.history.filter(x => !shouldDrop(x, s));
      if (!h.history.length) delete seriesObj[s];
      else {
        const last = h.history[h.history.length - 1];
        h.step = last.step;
        h.msgId = last.msgId;
      }
    } else if (h && shouldDrop(h, s)) {
      delete seriesObj[s];
    }
  }
}

function pickWeighted(pool) {
  const total = pool.reduce((s, x) => s + x._w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) {
    r -= pool[i]._w;
    if (r <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

function countAiAddedFeed(msgId, rawFeed = null, drawnKeys = null) {
  if (msgId === null || msgId === undefined || msgId <= 0) return 0;
  try {
    if (typeof getChatMessages === 'function') {
      const arr = getChatMessages(msgId) || [];
      const raw = (Array.isArray(arr) ? arr[0]?.message : arr?.message) || '';
      const pm = raw.match(/<JSONPatch>([\s\S]*?)<\/JSONPatch>/i);
      if (pm) {
        const patch = JSON.parse(pm[1]);
        if (Array.isArray(patch)) {
          let n = 0;
          patch.forEach(c => {
            if (!c || typeof c !== 'object') return;
            if (c.op === 'add' && FEED_ADD_ITEM_RE.test(c.path || '') && c.value && c.value['标题']) {
              n += 1;
            } else if ((c.op === 'add' || c.op === 'replace') && c.path === '/资讯' && Array.isArray(c.value)) {
              n += c.value.filter(x => x && x['标题']).length;
            }
          });
          return n;
        }
      }
    }
  } catch {}

  // 兜底：无 <JSONPatch>（如额外模型解析模式）或解析失败时，对比上一条 AI 楼层变量差集
  if (Array.isArray(rawFeed) && rawFeed.length) {
    const prevKeys = getPrevAiFeedKeys(msgId);
    if (!prevKeys) return rawFeed.length;
    return rawFeed.filter(it => {
      const k = itemKey(it);
      return !prevKeys.has(k) && !(drawnKeys && drawnKeys.has(k));
    }).length;
  }
  return 0;
}

function calcStaticDrawCount(msgId, rawFeed, drawnKeys) {
  if (msgId === 0) return Math.min(3, Math.max(0, 5 - rawFeed.length));
  const aiAdded = countAiAddedFeed(msgId, rawFeed, drawnKeys);
  if (aiAdded >= 4) return 0;
  const r = Math.random();
  if (aiAdded === 0) return r < 0.30 ? 0 : (r < 0.75 ? 1 : 2);
  if (aiAdded === 1) return r < 0.35 ? 0 : (r < 0.85 ? 1 : 2);
  if (aiAdded === 2) return r < 0.50 ? 0 : (r < 0.90 ? 1 : 2);
  return r < 0.65 ? 0 : 1;
}

export function syncAndTrimFeed() {
  if (syncingFeed) return false;
  syncingFeed = true;
  try {
    const aiId = getLatestAiMessageId();
    if (aiId === null || aiId === undefined || typeof getVariables !== 'function') return false;
    const fullVars = getVariables({ type: 'message', message_id: aiId });
    // 最新 AI 楼层尚未落盘时直接跳过，绝不回退修改旧楼层
    if (!fullVars || !fullVars.stat_data || !('任务清单' in fullVars.stat_data)) return false;
    const latest = { stat: fullVars.stat_data, msgId: aiId, fullVars };

    const needInitFeed = !Array.isArray(latest.stat['资讯']);
    if (needInitFeed) latest.stat = { ...latest.stat, 资讯: [] };
    const needInitSchema = Boolean(
      latest.fullVars?.schema?.properties &&
      !latest.fullVars.schema.properties['资讯']
    );
    if (!cachedStaticFeed.length) {
      loadWorldbookData().then(() => { if (cachedStaticFeed.length) syncAndTrimFeed(); });
    }

    const curTime = String(latest.stat['时间'] || '');
    const curMonth = parseInt((curTime.match(/^\d{4}-(\d{1,2})/) || [])[1], 10) || 0;
    const curDist = extractDistrict(latest.stat['当前位置']);
    const curSwipeId = getMsgSwipeId(latest.msgId);
    const meta = readChatMeta();
    let dirty = false, mvuChanged = needInitFeed || needInitSchema;

    const seenRaw = new Set();
    const rawFeed = [];
    latest.stat['资讯'].forEach(x => {
      if (!x || typeof x !== 'object' || !x['标题']) return;
      const nc = normalizeChannel(x['渠道']);
      const it = nc !== x['渠道'] ? (mvuChanged = true, { ...x, 渠道: nc }) : x;
      const k = itemKey(it);
      if (seenRaw.has(k)) { mvuChanged = true; return; }
      seenRaw.add(k);
      rawFeed.push(it);
    });

    const rawKeys = new Set(rawFeed.map(itemKey));
    const archKeys = new Set(meta.archive.map(itemKey));
    const staticByKey = new Map(cachedStaticFeed.map(it => [itemKey(it), it]));

    if (latest.msgId !== null && meta.lastDrawMsgId > latest.msgId) {
      for (const k of Object.keys(meta.drawn)) {
        if (getRecMsgId(meta.drawn[k]) > latest.msgId) delete meta.drawn[k];
      }
      rollbackSeries(meta.series, x => x.msgId > latest.msgId);
      meta.archive = meta.archive.filter(x => typeof x.archivedAt !== 'number' || x.archivedAt <= latest.msgId);
      meta.swipeArchives = {};
      meta.lastDrawMsgId = latest.msgId;
      meta.lastDrawSwipeId = curSwipeId;
      meta.lastMsgSwipes = [curSwipeId];
      dirty = true;
    } else if (latest.msgId !== null && meta.lastDrawMsgId === latest.msgId) {
      if (meta.lastDrawSwipeId !== curSwipeId) {
        for (const k of Object.keys(meta.drawn)) {
          const v = meta.drawn[k];
          if (getRecMsgId(v) === latest.msgId && getRecSwipeId(v) !== curSwipeId) delete meta.drawn[k];
        }
        rollbackSeries(meta.series, x => x.msgId === latest.msgId && (x.swipeId ?? 0) !== curSwipeId);

        // 切离当前 swipe 前暂存其本楼层归档，切回时无损恢复
        const prevKey = String(meta.lastDrawSwipeId);
        const curKey = String(curSwipeId);
        const prevArch = meta.archive.filter(x =>
          typeof x.archivedAt === 'number' && x.archivedAt === latest.msgId && (x.archivedSwipe ?? 0) === meta.lastDrawSwipeId
        );
        if (prevArch.length) meta.swipeArchives[prevKey] = prevArch;
        else delete meta.swipeArchives[prevKey];

        meta.archive = meta.archive.filter(x =>
          !(typeof x.archivedAt === 'number' && x.archivedAt === latest.msgId)
        );

        const restored = Array.isArray(meta.swipeArchives[curKey]) ? meta.swipeArchives[curKey] : [];
        if (restored.length) {
          const existKeys = new Set([...rawKeys, ...meta.archive.map(itemKey)]);
          for (let i = restored.length - 1; i >= 0; i--) {
            const it = restored[i];
            if (!it || !it['标题']) continue;
            const k = itemKey(it);
            if (!existKeys.has(k)) {
              meta.archive.unshift(it);
              existKeys.add(k);
            }
          }
        }

        rawFeed.forEach(it => {
          const k = itemKey(it);
          const sItem = staticByKey.get(k);
          if (!sItem) return;
          if (!meta.drawn[k]) meta.drawn[k] = { msgId: latest.msgId, swipeId: curSwipeId };
          if (sItem.series) {
            const prev = meta.series[sItem.series]?.history || [];
            if (!prev.some(x => x.step === sItem.step)) {
              const nextHist = [...prev, { step: sItem.step, msgId: latest.msgId, swipeId: curSwipeId }]
                .sort((a, b) => a.step - b.step);
              const tail = nextHist[nextHist.length - 1];
              meta.series[sItem.series] = { step: tail.step, msgId: tail.msgId, history: nextHist };
            }
          }
        });
        meta.lastDrawSwipeId = curSwipeId;
        dirty = true;
      } else {
        // 清理已消失的幽灵记录，仅精准回滚对应消失条目的系列进度；不移除 lastMsgSwipes 中的 curSwipeId，防止重复抽取
        const vanishedKeys = Object.keys(meta.drawn).filter(k => {
          const v = meta.drawn[k];
          return getRecMsgId(v) === latest.msgId && getRecSwipeId(v) === curSwipeId && !rawKeys.has(k) && !archKeys.has(k);
        });
        if (vanishedKeys.length) {
          const dropTargets = new Set();
          vanishedKeys.forEach(k => {
            delete meta.drawn[k];
            const sItem = staticByKey.get(k);
            if (sItem?.series) dropTargets.add(`${sItem.series}::${sItem.step}`);
          });
          if (dropTargets.size) {
            rollbackSeries(
              meta.series,
              (x, s) => x.msgId === latest.msgId && (x.swipeId ?? 0) === curSwipeId && dropTargets.has(`${s}::${x.step}`)
            );
          }
          dirty = true;
        }
      }
    } else if (latest.msgId !== null && meta.lastDrawMsgId < latest.msgId) {
      meta.swipeArchives = {};
      meta.lastDrawMsgId = latest.msgId;
      meta.lastDrawSwipeId = curSwipeId;
      meta.lastMsgSwipes = [];
      dirty = true;
    }

    if (cachedStaticFeed.length && latest.msgId !== null && !meta.lastMsgSwipes.includes(curSwipeId)) {
      meta.lastDrawMsgId = latest.msgId;
      meta.lastDrawSwipeId = curSwipeId;
      meta.lastMsgSwipes.push(curSwipeId);
      dirty = true;

      const curDrawnKeys = new Set(
        Object.keys(meta.drawn).filter(k => getRecMsgId(meta.drawn[k]) === latest.msgId && getRecSwipeId(meta.drawn[k]) === curSwipeId)
      );
      const drawCount = calcStaticDrawCount(latest.msgId, rawFeed, curDrawnKeys);

      const usedKeys = new Set([
        ...rawFeed.map(itemKey),
        ...meta.archive.map(itemKey),
        ...Object.keys(meta.drawn)
      ]);
      const pickedSeriesThisTurn = new Set();

      for (let d = 0; d < drawCount; d++) {
        const candidates = cachedStaticFeed.filter(it => {
          const k = itemKey(it);
          if (usedKeys.has(k)) return false;
          if (!matchMonth(it['月份'], curMonth)) return false;
          if (it.series) {
            if (pickedSeriesThisTurn.has(it.series)) return false;
            const prog = meta.series[it.series];
            const curStep = prog ? prog.step : 0;
            const lastMsg = prog ? prog.msgId : -999;
            if (it.step !== curStep + 1) return false;
            if (curStep > 0 && (latest.msgId - lastMsg) < SERIES_GAP) return false;
          }
          return true;
        }).map(it => ({
          ...it,
          _w: (curDist && it['区块'].includes(curDist)) ? 4 : (it['区块'] === '全城' ? 2 : 1)
        }));

        if (!candidates.length) break;
        const chosen = pickWeighted(candidates);
        const ck = itemKey(chosen);
        usedKeys.add(ck);
        meta.drawn[ck] = { msgId: latest.msgId, swipeId: curSwipeId };
        if (chosen.series) {
          pickedSeriesThisTurn.add(chosen.series);
          const prev = meta.series[chosen.series]?.history || [];
          meta.series[chosen.series] = {
            step: chosen.step,
            msgId: latest.msgId,
            history: [...prev, { step: chosen.step, msgId: latest.msgId, swipeId: curSwipeId }]
          };
        }
        rawFeed.push({ 渠道: chosen['渠道'], 标题: chosen['标题'], 内容: chosen['内容'] });
        mvuChanged = true;
      }
    }

    // 已锁定条目不计入 FEED_MAX 上限，仅对未锁定条目按 FIFO 自动归档
    const kept = rawFeed.slice();
    if (latest.msgId !== null) {
      const pinSet = new Set(meta.pins);
      let unpinnedCount = kept.reduce((n, it) => n + (pinSet.has(itemKey(it)) ? 0 : 1), 0);
      const moved = [];
      while (unpinnedCount > FEED_MAX) {
        const dropIdx = kept.findIndex(it => !pinSet.has(itemKey(it)));
        if (dropIdx === -1) break;
        const removed = kept.splice(dropIdx, 1)[0];
        unpinnedCount -= 1;
        moved.push({
          渠道: normalizeChannel(removed['渠道']),
          标题: removed['标题'],
          内容: removed['内容'],
          archivedAt: latest.msgId,
          archivedSwipe: curSwipeId
        });
      }
      if (moved.length) {
        const exist = new Set(meta.archive.map(itemKey));
        moved.forEach(it => { if (!exist.has(itemKey(it))) { meta.archive.unshift(it); exist.add(itemKey(it)); } });
        dirty = true;
        mvuChanged = true;
      }
    }

    if (dirty) writeChatMeta(meta);
    if (mvuChanged && latest.msgId !== null && typeof replaceVariables === 'function') {
      try {
        const nextVars = {
          ...latest.fullVars,
          stat_data: { ...latest.stat, 资讯: kept }
        };
        if (needInitSchema) {
          nextVars.schema = {
            ...latest.fullVars.schema,
            properties: {
              ...latest.fullVars.schema.properties,
              资讯: FEED_SCHEMA
            }
          };
        }
        replaceVariables(nextVars, { type: 'message', message_id: latest.msgId });
      } catch (e) { console.warn('[特勤处终端] 资讯同步写入失败:', e); }
    }
    return true;
  } finally {
    syncingFeed = false;
  }
}

export function toggleFeedPin(item, activeItems) {
  const meta = readChatMeta();
  const k = itemKey(item);
  const idx = meta.pins.indexOf(k);
  if (idx !== -1) {
    meta.pins.splice(idx, 1);
    writeChatMeta(meta);
    return { ok: true, pinned: false };
  }
  if (countActivePins(activeItems, meta.pins) >= LOCK_MAX) {
    return { ok: false, pinned: false, reason: 'limit' };
  }
  meta.pins.push(k);
  writeChatMeta(meta);
  return { ok: true, pinned: true };
}

const getOrder = e => (typeof e?.position?.order === 'number' ? e.position.order : (e?.order ?? e?.insertion_order ?? -1));
const isEnabled = e => (e?.enabled !== undefined ? !!e.enabled : !e?.disable);

function cleanWbField(raw) {
  const s = String(raw || '').trim();
  if (!s || s === '无' || s.startsWith('（') || s.startsWith('(')) return '';
  return s;
}

function pickWbField(content, key) {
  const re = new RegExp(`^[ \\t]*${key}[ \\t]*[:：][ \\t]*([^\\r\\n]+)`, 'gm');
  let m;
  while ((m = re.exec(content)) !== null) {
    const val = cleanWbField(m[1]);
    if (val) return val;
  }
  return '';
}

export async function loadWorldbookData() {
  if (wbInFlight) return wbInFlight;
  wbInFlight = (async () => {
    const res = { roster: [], staticFeed: [], isUT: false };
    if (typeof getCharWorldbookNames !== 'function' || typeof getWorldbook !== 'function') return res;
    try {
      const namesObj = getCharWorldbookNames('current');
      const wbNames = typeof namesObj === 'string'
        ? [namesObj]
        : [namesObj?.primary, ...(Array.isArray(namesObj?.additional) ? namesObj.additional : [])].filter(Boolean);

      let entries = [];
      for (const n of wbNames) {
        const list = await getWorldbook(n);
        if (Array.isArray(list)) entries = entries.concat(list);
      }

      let startOrd = 90, endOrd = 110;
      entries.forEach(e => {
        const c = String(e.content || '');
        const nm = String(e.name || e.comment || '');
        if (c.includes('<bio:主要角色>')) startOrd = getOrder(e);
        if (c.includes('</bio:主要角色>')) endOrd = getOrder(e);
        if (isEnabled(e) && (c.includes('<role:i_am_ut>') || nm.includes('user的ut合理化'))) res.isUT = true;
      });

      entries.forEach(e => {
        const nm = String(e.name || e.comment || '');
        const content = String(e.content || '');
        const ord = getOrder(e);

        if (isEnabled(e) && ((ord > startOrd && ord < endOrd) || nm.startsWith('主要角色-'))) {
          const em = content.match(/<entry\s+name=["']([^"']+)["']>/i);
          const charName = em ? em[1].trim() : nm.replace(/^主要角色-/, '').trim();
          if (charName) {
            const badge = pickWbField(content, '警号');
            const teamRole = pickWbField(content, '队内定位');
            const socialRole = pickWbField(content, '社会身份') || pickWbField(content, '社会定位');
            const role = (badge ? (teamRole || socialRole) : (socialRole || teamRole)) || '未登记';
            res.roster.push({ name: charName, badge, role, order: ord });
          }
        }

        if (nm.includes('赤港资讯库')) {
          content.split(/^---+[ \t]*$/m).forEach(b => {
            const t = b.trim();
            if (!t) return;
            const rawCh = (t.match(/渠道\s*[:：]\s*([^\r\n]+)/) || [])[1]?.trim();
            const ch = normalizeChannel(rawCh);
            const sr = (t.match(/系列\s*[:：]\s*([^\r\n]+)/) || [])[1]?.trim() || '';
            let series = '', step = 1;
            if (sr) {
              const sm = sr.match(/^(.+?)[-#_/\s]+(\d+)$/);
              if (sm) { series = sm[1].trim(); step = parseInt(sm[2], 10) || 1; }
              else { series = sr; step = 1; }
            }
            const mo = (t.match(/月份\s*[:：]\s*([^\r\n]+)/) || [])[1];
            const di = (t.match(/区块\s*[:：]\s*([^\r\n]+)/) || [])[1];
            const ti = (t.match(/标题\s*[:：]\s*([^\r\n]+)/) || [])[1];
            const co = (t.match(/内容\s*[:：]\s*([\s\S]+)/) || [])[1];
            if (ch && ti && co) {
              res.staticFeed.push({
                渠道: ch, 月份: (mo || '全年').trim(), 区块: (di || '全城').trim(),
                标题: ti.trim(), 内容: co.trim(), series, step, isStatic: true
              });
            }
          });
        }
      });
      res.roster.sort((a, b) => a.order - b.order);
      cachedStaticFeed = res.staticFeed;
    } catch (e) { console.warn('[特勤处终端] 读取世界书失败:', e); }
    return res;
  })();

  try {
    return await wbInFlight;
  } finally {
    wbInFlight = null;
  }
}

export function matchMonth(rule, m) {
  if (!rule || rule === '全年' || !m) return true;
  if (rule.includes('-')) {
    const [a, b] = rule.split('-').map(x => parseInt(x, 10));
    if (!isNaN(a) && !isNaN(b)) return a <= b ? (m >= a && m <= b) : (m >= a || m <= b);
  }
  return rule.split(/[,，、\s]+/).map(x => parseInt(x, 10)).includes(m);
}

export function extractDistrict(loc) {
  const s = String(loc || '');
  if (s.includes('北立区') || s.includes('新区')) return '北立区';
  const m = s.match(/([A-E])区/i);
  return m ? (m[1].toUpperCase() + '区') : '';
}

export function auditMessage(msg) {
  const out = [];
  if (!msg) return out;
  const add = (level, title, path, reason, fix, promptHint) => out.push({ level, title, path, reason, fix, promptHint });

  const statusMatch = msg.match(/<status_ark>([\s\S]*?)<\/status_ark>/i);
  if (statusMatch) {
    const statusBody = statusMatch[1];
    if (/<OBJ>/i.test(statusBody)) {
      add('warn', '状态栏残留旧版 <OBJ>', '<status_ark>', '顶部多输出了旧版 <OBJ>，略微浪费 Token。',
        '一般不影响显示，可提醒 AI 顶部只需输出 [[ID=... | CTX=...]]。', '顶部 <status_ark> 只输出 [[ID=... | CTX=...]]，不要写 <OBJ>。');
    }
    const bracketMatch = statusBody.match(/\[\[([\s\S]*?)\]\]/);
    if (bracketMatch && /\|\s*(?:TIME|LOC|TEAM)\s*=/i.test(bracketMatch[1])) {
      add('warn', '状态栏残留冗余字段', '<status_ark>', '顶部 [[...]] 内多写了 TIME / LOC / TEAM，这些字段已由前端从 MVU 自动渲染。',
        '不影响显示（前端会跳过这些字段），可提醒 AI 顶部只保留 ID 与 CTX。', '顶部 <status_ark> 只保留 [[ID=... | CTX=...]]，不要写 TIME=、LOC= 或 TEAM=。');
    }
  }

  const pm = msg.match(/<JSONPatch>([\s\S]*?)<\/JSONPatch>/i);
  if (!pm) return out;
  let patch;
  try { patch = JSON.parse(pm[1]); if (!Array.isArray(patch)) throw 0; }
  catch {
    add('error', 'JSONPatch 解析失败', '<JSONPatch>', '语法错误（多尾逗号、漏引号或括号未闭合），本轮变量未更新。',
      '建议重 Roll，或编辑末尾 <JSONPatch> 修好语法后点“重新处理变量”。', '上一轮 <JSONPatch> JSON 语法有误，请按标准 JSON 数组重新输出。');
    return out;
  }

  let lastRank = 0, orderWarned = false;
  const rankMap = { add: 1, replace: 2, remove: 3 };
  patch.forEach((c, i) => {
    if (!c || typeof c !== 'object' || typeof c.op !== 'string' || typeof c.path !== 'string') {
      return add('error', '指令结构不合法', '#' + i, '缺少 op 或 path。', '修正该条目或重 Roll。', 'JSONPatch 每项必须包含 op 与 path。');
    }
    const { op, path, value: v } = c;
    const r = rankMap[op] || 2;
    if (r < lastRank && !orderWarned) {
      orderWarned = true;
      add('warn', 'Patch 顺序不规范', path, '未遵循先 add、后 replace、最后 remove 的顺序。',
        '若同数组同时增删可能删错索引，请核对任务项。', 'JSONPatch 请严格按先 add、后 replace、最后 remove 排序。');
    }
    lastRank = Math.max(lastRank, r);

    if (path === '/时间' && !TIME_RE.test(v || '')) {
      add('warn', '时间格式未补零', '/时间', `当前为 "${v}"，不符合 YYYY-MM-DD HH:mm。`,
        '建议手动改为补零格式（如 2087-06-14 01:18）。', '/时间 必须严格补零为 YYYY-MM-DD HH:mm。');
    }
    if (path === '/在场人员' && (!Array.isArray(v) || v.some(x => typeof x !== 'string'))) {
      add('warn', '在场人员格式错误', '/在场人员', '应为纯字符串数组。', '改为 ["姓名"]，独处写 []。', '/在场人员 必须为纯字符串数组。');
    }
    if (op === 'add' && path === '/任务清单/-' && (!v || typeof v.maj !== 'string' || !Array.isArray(v.task_list))) {
      add('error', '新增大任务结构不全', path, '缺少 maj 名称或 task_list 数组。', '补全 maj、task_list 与 物证与线索 结构或重 Roll。', '新增 /任务清单/- 必须含 maj、立案定性、task_list 与 物证与线索。');
    }
    if (op === 'add' && path.endsWith('/物证与线索/-') && (!v || typeof v['物证名'] !== 'string' || typeof v['发现地点'] !== 'string' || typeof v['状态'] !== 'string')) {
      add('error', '新增物证缺字段', path, '缺少 物证名、发现地点 或 状态。', '在末尾 JSONPatch 补全三字段或让 AI 补写。', '新增物证必须含 物证名、发现地点、状态 三字段。');
    }
    if (op === 'add' && path.endsWith('/task_list/-') && (!v || typeof v.task !== 'string' || !Array.isArray(v.items))) {
      add('error', '新增阶段结构不全', path, '缺少 task 名称或 items 数组。', '补全 task 与 items 结构或重 Roll。', '新增阶段必须含 task 和 items 数组。');
    }
    if (op === 'add' && path.endsWith('/items/-') && (!v || typeof v['目标地点'] !== 'string' || typeof v['行动内容'] !== 'string')) {
      add('error', '新增行动缺字段', path, '缺少 目标地点 或 行动内容。', '补全字段，否则折叠任务栏不显示。', '新增行动必须含 目标地点 与 行动内容。');
    }
    if (op === 'add' && (path === '/资讯' || FEED_ADD_ITEM_RE.test(path))) {
      const isArrInit = path === '/资讯' && Array.isArray(v);
      const items = isArrInit ? v : [v];
      items.forEach((it, idx) => {
        if (isArrInit && it === META_MARK) return;
        const itemPath = isArrInit ? `${path}/${idx}` : path;
        if (!it || typeof it !== 'object' || Array.isArray(it) || typeof it['渠道'] !== 'string' || typeof it['标题'] !== 'string' || typeof it['内容'] !== 'string') {
          add('error', '新增资讯缺字段', itemPath, '缺少 渠道、标题 或 内容。', '补全三字段，否则终端将忽略该条。', '新增 /资讯/- 必须含 渠道、标题、内容 三字段。');
        } else if (!CHANNELS.includes(normalizeChannel(it['渠道']))) {
          add('warn', '资讯渠道不在白名单', itemPath, `未知渠道 "${it['渠道']}"。`, `合法渠道：${CHANNELS.join(' / ')}。`, `/资讯 渠道仅限：${CHANNELS.join('、')}。`);
        }
      });
    }
    if (op === 'replace' && path === '/资讯') {
      add('warn', 'AI 覆盖了整个资讯数组', path, '禁止用 replace 覆盖 /资讯，这会冲掉现有及已锁定的资讯。', '若旧资讯被清空建议重 Roll，并提醒 AI 仅增量 add 至 /资讯/-。', '严禁使用 replace 覆盖整个 /资讯 数组，仅允许增量 add 至 /资讯/-。');
    }
    if (op === 'remove' && (path === '/资讯' || path.startsWith('/资讯/'))) {
      add('warn', 'AI 手动删除了旧资讯', path, '超限自动归档由前端接管，AI 不应 remove /资讯。', '可提醒 AI 勿删除 /资讯。', '严禁对 /资讯 使用 remove。');
    }
  });
  return out;
}
