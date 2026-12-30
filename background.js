// GBF 领航员 · Background Service Worker (MV3 v2.4.0 — 单一数据源 SSOT + 双主题 + 账号阶段诊断)
// 1. 彻底删除假的 sandbox_aap / 写死默认卡池 UP / 冗余 ownedCharIds & materialInventory 副本
// 2. 所有稀有资源严格由唯一的 inventory.materials 实时派生（空库保持 null 显示 "--"，绝不误报 0）
// 3. 完整支持日(04:00) / 周(周一04:00) / 月(1日04:00) 自动重置，以及用户自定义增删待办任务
// 4. 接收游戏真实 /gacha/list + /gacha/provision_ratio 当期 UP 角色/武器/召唤石数据

const DEFAULT_SETTINGS = {
  panelVisible: false,
  miniMode: false,
  theme: 'dark',
  layoutMode: 'compact_drawer',
  stageOverride: 'auto',
  panelOpacity: 0.96,
  inGameGachaPopup: true,
  translationEnabled: true,
  autoLoadBlhxfy: true,
  autoSyncOnLogin: true,
  selectedElements: [],
  activeStageId: 'stage3',
  activeGoalId: 'evoker_water',
  activePhaseId: 'nwf5'
};

// 100% 实测核验自游戏真实服务端 JSON 的稀有道具 ID 表：
const RARE_RULES = [
  { key: 'ffj', ids: ['20004'], rx: /^ヒヒイロカネ$|绯绯金/ },
  { key: 'jgj', ids: ['20014'], rx: /^金剛晶$|金刚晶/ },
  { key: 'dama', ids: ['20005'], rx: /^ダマスカス鋼$|大马士革钢/ },
  { key: 'evolite', ids: ['25036'], rx: /^セフィラ玉髄$|玉髓/ },
  { key: 'lapis', ids: ['6511'], rx: /^碧麗の証$|青纸/ },
  { key: 'sand', ids: ['215'], rx: /^刻の流砂$|刻之流砂/ },
  { key: 'gold_moon', ids: ['30033'], rx: /^ゴールドムーン$|金月/ },
  { key: 'dama_crystal', ids: ['203'], rx: /^ダマスカス骸晶$|黑钢碎/ }
];

const DEFAULT_TASKS = {
  coop_daily: { done: false, period: 'daily', mode: 'auto_or_manual', label: '每日 · 共斗每日任务', reward: '+50 石', route: 'coopraid', builtin: true },
  event_daily: { done: false, period: 'daily', mode: 'manual', label: '每日 · 当期活动 5 次救援', reward: '+50 石', route: 'quest/assist', builtin: true },
  skyscope_weekly: { done: false, period: 'weekly', mode: 'manual', label: '每周 · Skyscope 周常 15 项', reward: '+100 石', route: 'mission', builtin: true },
  sandbox_monthly: { done: false, period: 'monthly', mode: 'manual', label: '每月 · 沙盒月替 + 月常任务', reward: '素材+石', route: 'replicard', builtin: true }
};

const DEFAULT_GACHA_LIVE = {
  captured: false,
  inGachaPage: false,
  capturedAt: 0,
  bannerId: '',
  bannerName: '',
  rateLabel: '',
  ssrRate: 0,
  isGala: false,
  isRevival: false,
  endText: '',
  upItems: []
};

const DEFAULT_LIVE_STATE = {
  lastResetDateJst: '',
  lastResetWeekJst: '',
  lastResetMonthJst: '',
  lastObservedAt: null,
  hasLiveGameData: false,
  playerRank: 0,
  crystals: 0,
  blhxfyDetected: false,
  blhxfyMode: 'none',
  contentInjectedUrl: '',
  lastTextTranslatedCount: 0,
  liveEvents: [],
  wikiEvents: [],
  wikiEventsMeta: { syncedAt: '', source: '', autoError: '' },
  rareStock: {
    synced: false,
    ffj: null,
    jgj: null,
    dama: null,
    evolite: null,
    lapis: null,
    sand: null,
    gold_moon: null,
    dama_crystal: null
  },
  syncProgress: { running: false, step: '', pct: 0 },
  tasks: structuredClone(DEFAULT_TASKS),
  dailyRaids: [
    { id: 'raid_pbhl', name: '大巴 / 超巴猎金自发', done: 0, target: 1, route: 'quest/assist' },
    { id: 'raid_sixdragons', name: '六龙自发', done: 0, target: 6, route: 'quest/multi/0' },
    { id: 'raid_pro', name: 'Pro 扫荡（星本 / 方阵）', done: 0, target: 1, route: 'quest/extra' }
  ],
  // 唯一权威实时仓库（SSOT：全页面所有角色/武器/召唤/材料/缺口/稀有资源均直接源自此处）
  inventory: {
    chars: {},
    weapons: {},
    summons: {},
    materials: {},
    expeditionParty: [],
    stashMeta: {
      weapon: { count: 0, expected: 0, list: [] },
      summon: { count: 0, expected: 0, list: [] }
    },
    liveSeriesCatalog: { npc: [], weapon: [], summon: [] },
    lastCharSyncAt: null,
    lastWeaponSyncAt: null,
    lastSummonSyncAt: null,
    lastMaterialSyncAt: null,
    lastFullAutoSyncAt: null
  },
  gachaLive: structuredClone(DEFAULT_GACHA_LIVE)
};

const GAME_TAB_URLS = [
  '*://*.granbluefantasy.jp/*',
  '*://gbf.game.mbga.jp/*',
  '*://steam.granbluefantasy.com/*',
  '*://localhost/*'
];

let panelWindowId = null;

// GBF 每日 05:00 JST (= 04:00 BJT = 20:00 UTC 前一日) 刷新周期计算
function getGbfCycleKeys(now = new Date()) {
  const shifted = new Date(now.getTime() + 4 * 3600 * 1000); // UTC+4 => 20:00 UTC 对齐到 00:00
  const dayKey = shifted.toISOString().slice(0, 10);
  const monthKey = dayKey.slice(0, 7);
  // 计算周一为一周起点的周键（YYYY-MM-DD of Monday）
  const dow = shifted.getUTCDay(); // 0=Sun..6=Sat
  const diffToMon = (dow + 6) % 7;
  const mon = new Date(shifted.getTime() - diffToMon * 86400000);
  const weekKey = mon.toISOString().slice(0, 10);
  return { dayKey, weekKey, monthKey };
}

function classifyZhEvent(title) {
  if (/神灭|神滅/i.test(title)) return '神灭战';
  if (/古战场|古戦場|团战/i.test(title)) return '古战场';
  if (/四象/i.test(title)) return '四象降临';
  if (/公会战|勇武|公会/i.test(title)) return '公会战';
  if (/复刻|復刻|供奉大祭|年年岁岁/i.test(title)) return '复刻活动';
  if (/击灭|撃滅|讨灭|討滅/i.test(title)) return '刷取活动';
  if (/转世|沙盒|外传|外伝/i.test(title)) return '转世沙盒';
  if (/任务|训练|特别训练|天空/i.test(title)) return '任务活动';
  if (/减半|半额|转盘|庆典|周年|免费|登录|迎新|年末|新年/i.test(title)) return '减半庆典';
  return '剧情活动';
}

function normalizeEventRoute(route) {
  return String(route || '').replace(/^#\/?/, '').replace(/\/+$/, '').trim();
}

function eventDedupeKey(route) {
  const r = normalizeEventRoute(route).toLowerCase();
  if (!r) return '';
  const mEv = r.match(/^(event\/[^/]+)/i);
  if (mEv) return mEv[1];
  const mSky = r.match(/^(skyscope_campaign\/[^/]+)/i);
  if (mSky) return mSky[1];
  return r;
}

function isExcludedEventRoute(route) {
  const r = normalizeEventRoute(route).toLowerCase();
  return /^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/|mypage|archive\/|sidestory)/i.test(r);
}

function parseBjtTime(str, isEnd, refYear = new Date().getFullYear()) {
  const s = String(str || '').trim();
  const mFull = s.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?/);
  if (mFull) {
    const hh = mFull[4] != null ? Number(mFull[4]) : (isEnd ? 23 : 0);
    const mi = mFull[5] != null ? Number(mFull[5]) : (isEnd ? 59 : 0);
    return Date.UTC(Number(mFull[1]), Number(mFull[2]) - 1, Number(mFull[3]), hh - 8, mi, 0);
  }
  const mShort = s.match(/^(\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?$/);
  if (mShort) {
    const hh = mShort[3] != null ? Number(mShort[3]) : (isEnd ? 23 : 0);
    const mi = mShort[4] != null ? Number(mShort[4]) : (isEnd ? 59 : 0);
    return Date.UTC(refYear, Number(mShort[1]) - 1, Number(mShort[2]), hh - 8, mi, 0);
  }
  return 0;
}

function parseCrossYearRangeBjt(startStr, endStr, nowMs = Date.now()) {
  const refYear = new Date(nowMs + 8 * 3600000).getUTCFullYear();
  let startMs = parseBjtTime(startStr, false, refYear);
  let endMs = parseBjtTime(endStr, true, refYear);
  if (!startMs || !endMs) return { startMs: 0, endMs: 0 };
  const hasStartYear = /\d{4}/.test(String(startStr || ''));
  const hasEndYear = /\d{4}/.test(String(endStr || ''));
  if (endMs < startMs) {
    if (!hasEndYear) {
      endMs = parseBjtTime(endStr, true, refYear + 1);
    } else if (!hasStartYear) {
      startMs = parseBjtTime(startStr, false, refYear - 1);
    }
  }
  // 跨年 1 月份回看去年 12 月开的活动（无年份时自动对齐）
  if (!hasStartYear && !hasEndYear && startMs > nowMs + 180 * 86400000) {
    const prevStart = parseBjtTime(startStr, false, refYear - 1);
    const prevEnd = endMs < startMs ? parseBjtTime(endStr, true, refYear) : parseBjtTime(endStr, true, refYear - 1);
    if (prevStart <= nowMs && nowMs < prevEnd) {
      startMs = prevStart;
      endMs = prevEnd;
    }
  }
  return { startMs, endMs };
}

function fmtBjt(ms) {
  const d = new Date(ms + 8 * 3600000);
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function cleanWikiVal(v) {
  return String(v || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/'''+/g, '').replace(/''/g, '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
}

function parseHuijiActivityTemplates(wikitext, nowMs = Date.now()) {
  const now = nowMs;
  const out = [];
  const seen = new Set();
  const rx = /\{\{\s*活动列表[^\n|}]*([\s\S]*?)\}\}/g;
  let m;
  while ((m = rx.exec(wikitext || ''))) {
    const fields = {};
    for (const seg of m[1].split(/\|(?![^\[]*\]\])/)) {
      const eq = seg.indexOf('=');
      if (eq <= 0) continue;
      fields[seg.slice(0, eq).trim().toLowerCase()] = cleanWikiVal(seg.slice(eq + 1));
    }
    const { startMs, endMs } = parseCrossYearRangeBjt(fields.start, fields.end, now);
    if (!startMs || !endMs || now < startMs || now >= endMs || (endMs - startMs) > 180 * 86400000) continue;
    const name = fields.title || fields.page || fields.ph_text || fields.name || '';
    if (!name || !/[\u4e00-\u9fa5]/.test(name)) continue;
    const key = `${name.replace(/\s+/g, '')}_${Math.round(endMs / 60000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const comment = fields.comment || '';
    const pageTarget = fields.link || fields.page || fields.title || name;
    out.push({
      name: name.slice(0, 32),
      comment: comment.slice(0, 28),
      kind: classifyZhEvent(`${name} ${comment}`),
      startMs,
      endMs,
      totalDays: Math.max(1, Math.round((endMs - startMs) / 86400000)),
      schedule: `${fmtBjt(startMs)} ~ ${fmtBjt(endMs)}`,
      sourceSite: '灰机中文 Wiki',
      url: `https://gbf.huijiwiki.com/wiki/${encodeURIComponent(pageTarget.replace(/\s+/g, '_'))}`
    });
  }
  // 兼容首页新闻 / 活动时间范围行（如 12.28 17:00 ~ 01.07 20:59 [[活动名]]）
  const lineRx = /(\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?|\d{1,2}[./月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?)\s*[~～\-—至]\s*(\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?|\d{1,2}[./月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?)[^\n]{0,80}?\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g;
  while ((m = lineRx.exec(wikitext || ''))) {
    const { startMs, endMs } = parseCrossYearRangeBjt(m[1], m[2], now);
    if (!startMs || !endMs || now < startMs || now >= endMs || (endMs - startMs) > 180 * 86400000) continue;
    const target = cleanWikiVal(m[3]);
    const name = cleanWikiVal(m[4] || m[3]);
    if (!name || !/[\u4e00-\u9fa5]/.test(name)) continue;
    const key = `${name.replace(/\s+/g, '')}_${Math.round(endMs / 60000)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({
      name: name.slice(0, 32),
      comment: '',
      kind: classifyZhEvent(name),
      startMs,
      endMs,
      totalDays: Math.max(1, Math.round((endMs - startMs) / 86400000)),
      schedule: `${fmtBjt(startMs)} ~ ${fmtBjt(endMs)}`,
      sourceSite: '灰机中文 Wiki',
      url: `https://gbf.huijiwiki.com/wiki/${encodeURIComponent(target.replace(/\s+/g, '_'))}`
    });
  }
  out.sort((a, b) => a.endMs - b.endMs);
  return out.slice(0, 8);
}

function sanitizeWikiEvents(list) {
  const now = Date.now();
  return (Array.isArray(list) ? list : []).filter(ev => {
    if (!ev || ev.sourceSite !== '灰机中文 Wiki') return false;
    if (!/[\u4e00-\u9fa5]/.test(ev.name || '')) return false;
    if (!ev.endMs || ev.endMs < now) return false;
    if (ev.startMs && ev.startMs > now) return false;
    return true;
  }).map(ev => ({
    ...ev,
    name: cleanWikiVal(ev.name),
    comment: cleanWikiVal(ev.comment) === cleanWikiVal(ev.name) ? '' : cleanWikiVal(ev.comment),
    kind: classifyZhEvent(`${ev.name} ${ev.comment || ''}`)
  })).sort((a, b) => a.endMs - b.endMs).slice(0, 8);
}

function sanitizeLiveEvents(list) {
  const now = Date.now();
  const byKey = new Map();
  for (const ev of (Array.isArray(list) ? list : [])) {
    if (!ev || !ev.name) continue;
    const cleanRoute = normalizeEventRoute(ev.route);
    if (isExcludedEventRoute(cleanRoute)) continue;
    if (ev.endMs && ev.endMs <= now) continue;
    const key = eventDedupeKey(cleanRoute) || `${ev.kind}_${ev.name}`;
    const prev = byKey.get(key);
    if (!prev || (!prev.endMs && ev.endMs) || (cleanRoute.length > (prev.route || '').length)) {
      byKey.set(key, {
        ...prev,
        ...ev,
        route: cleanRoute || prev?.route || ev.route,
        startMs: ev.startMs || prev?.startMs || 0,
        endMs: ev.endMs || prev?.endMs || 0
      });
    }
  }
  return Array.from(byKey.values()).slice(0, 6);
}

// 单一数据源派生：仅由 inventory.materials 计算 rareStock（空库保持 null 显示 "--"，绝不伪造 0）
function recomputeRareStock(state) {
  const mats = Object.values(state.inventory?.materials || {});
  if (mats.length === 0) {
    state.rareStock = { ...DEFAULT_LIVE_STATE.rareStock };
    return;
  }
  const nextRare = {
    synced: true,
    ffj: 0, jgj: 0, dama: 0, evolite: 0,
    lapis: 0, sand: 0, gold_moon: 0, dama_crystal: 0
  };
  for (const m of mats) {
    const idStr = String(m.id);
    const num = Number(m.num || 0);
    for (const rule of RARE_RULES) {
      if (rule.ids.includes(idStr) || (m.name && rule.rx.test(String(m.name).trim()))) {
        nextRare[rule.key] = num;
      }
    }
  }
  state.rareStock = nextRare;
}

function migrateAndSanitizeState(rawSettings, rawState, now = new Date()) {
  const settings = { ...DEFAULT_SETTINGS, ...(rawSettings || {}) };
  // 迁移旧 goalId 到新 5 阶段 goalId
  const oldGoalMap = {
    haaselia_flb: 'evoker_water',
    alanaan_flb: 'evoker_fire',
    caim_flb: 'evoker_earth',
    katzelia_flb: 'evoker_wind',
    fif_light: 'eternal_fif',
    seox_150: 'eternal_seox'
  };
  if (oldGoalMap[settings.activeGoalId]) settings.activeGoalId = oldGoalMap[settings.activeGoalId];
  delete settings.guideSiteUrl;
  delete settings.imageBadgeMode;
  delete settings.badgePlacement;

  let state = { ...DEFAULT_LIVE_STATE, ...(rawState || {}) };
  // 清理全部已废弃/假数据/冗余副本字段
  delete state.sparkDraws;
  delete state.lastBadgeAppliedCount;
  delete state.sandboxAap;
  delete state.sandboxAapMax;
  delete state.ownedCharIds;
  delete state.materialInventory;
  delete state.gachaContext;

  // 清理旧版 /party/deck 遗留的无 loc / 非纯数字 uid 幽灵武器与召唤石（彻底消除 2 倍重复计数！）
  for (const mapKey of ['weapons', 'summons']) {
    const rawMap = state.inventory?.[mapKey] || {};
    const cleaned = {};
    for (const [k, rec] of Object.entries(rawMap)) {
      if (!rec || typeof rec !== 'object') continue;
      const uid = String(rec.uid || '');
      if (!/^\d+$/.test(uid)) continue;
      if (!rec.loc || !String(rec.loc).trim()) continue;
      cleaned[uid] = { ...rec, uid };
    }
    if (state.inventory) state.inventory[mapKey] = cleaned;
  }

  // 合并任务：强制删除已废弃的假任务 sandbox_aap，保留用户自定义任务
  const mergedTasks = {};
  for (const [k, def] of Object.entries(DEFAULT_TASKS)) {
    const prev = state.tasks?.[k];
    mergedTasks[k] = {
      ...def,
      done: Boolean(prev?.done),
      autoSynced: Boolean(prev?.autoSynced)
    };
  }
  for (const [k, t] of Object.entries(state.tasks || {})) {
    if (k === 'sandbox_aap' || mergedTasks[k]) continue;
    if (t && t.custom && t.label) {
      mergedTasks[k] = {
        done: Boolean(t.done),
        period: ['daily', 'weekly', 'monthly'].includes(t.period) ? t.period : 'daily',
        mode: 'manual',
        label: String(t.label).slice(0, 40),
        reward: String(t.reward || '自定义').slice(0, 14),
        route: String(t.route || '').replace(/^#\/?/, ''),
        custom: true
      };
    }
  }
  state.tasks = mergedTasks;

  if (!Array.isArray(state.dailyRaids)) state.dailyRaids = structuredClone(DEFAULT_LIVE_STATE.dailyRaids);

  state.wikiEvents = sanitizeWikiEvents(state.wikiEvents);
  state.liveEvents = sanitizeLiveEvents(state.liveEvents);
  state.wikiEventsMeta = { syncedAt: '', source: '', autoError: '', ...(state.wikiEventsMeta || {}) };
  if (state.wikiEvents.length === 0 && state.wikiEventsMeta.source && !state.wikiEventsMeta.source.includes('huijiwiki')) {
    state.wikiEventsMeta = { syncedAt: '', source: '', autoError: '' };
  }

  state.inventory = {
    ...DEFAULT_LIVE_STATE.inventory,
    ...(state.inventory || {}),
    chars: { ...(state.inventory?.chars || {}) },
    weapons: { ...(state.inventory?.weapons || {}) },
    summons: { ...(state.inventory?.summons || {}) },
    materials: { ...(state.inventory?.materials || {}) },
    stashMeta: {
      weapon: { count: 0, expected: 0, list: [], ...(state.inventory?.stashMeta?.weapon || {}) },
      summon: { count: 0, expected: 0, list: [], ...(state.inventory?.stashMeta?.summon || {}) }
    },
    liveSeriesCatalog: {
      npc: Array.isArray(state.inventory?.liveSeriesCatalog?.npc) ? state.inventory.liveSeriesCatalog.npc : [],
      weapon: Array.isArray(state.inventory?.liveSeriesCatalog?.weapon) ? state.inventory.liveSeriesCatalog.weapon : [],
      summon: Array.isArray(state.inventory?.liveSeriesCatalog?.summon) ? state.inventory.liveSeriesCatalog.summon : []
    }
  };

  state.gachaLive = {
    ...DEFAULT_GACHA_LIVE,
    ...(state.gachaLive || {}),
    upItems: Array.isArray(state.gachaLive?.upItems) ? state.gachaLive.upItems : []
  };

  // SSOT 严格重算稀有资源
  recomputeRareStock(state);

  // 日 / 周 / 月自动周期重置（对齐 GBF 05:00 JST / 04:00 BJT）
  const { dayKey, weekKey, monthKey } = getGbfCycleKeys(now);
  if (state.lastResetDateJst && state.lastResetDateJst !== dayKey) {
    for (const t of Object.values(state.tasks)) {
      if (t.period === 'daily') { t.done = false; t.autoSynced = false; }
    }
    for (const r of state.dailyRaids) r.done = 0;
  }
  state.lastResetDateJst = dayKey;

  if (state.lastResetWeekJst && state.lastResetWeekJst !== weekKey) {
    for (const t of Object.values(state.tasks)) {
      if (t.period === 'weekly') { t.done = false; t.autoSynced = false; }
    }
  }
  state.lastResetWeekJst = weekKey;

  if (state.lastResetMonthJst && state.lastResetMonthJst !== monthKey) {
    for (const t of Object.values(state.tasks)) {
      if (t.period === 'monthly') { t.done = false; t.autoSynced = false; }
    }
  }
  state.lastResetMonthJst = monthKey;

  return { settings, state };
}

async function ensureInitialized() {
  const res = await chrome.storage.local.get(['gbfNavSettings', 'gbfNavState']);
  const { settings, state } = migrateAndSanitizeState(res.gbfNavSettings, res.gbfNavState);
  await chrome.storage.local.set({ gbfNavSettings: settings, gbfNavState: state });
  return { settings, state };
}

async function ensureInjectedOnGameTabs() {
  const tabs = await chrome.tabs.query({ url: GAME_TAB_URLS });
  let injected = 0;
  for (const tab of tabs) {
    if (!tab.id) continue;
    let alive = false;
    try {
      const pong = await chrome.tabs.sendMessage(tab.id, { type: 'PING' });
      if (pong && pong.ver === '2.4.0') alive = true;
    } catch {}
    if (!alive) {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['data/i18n_zh.js', 'data/catalog.js', 'content_script.js']
        });
      } catch {}
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          world: 'MAIN',
          files: ['inject_passive.js']
        });
      } catch {}
    }
    injected++;
  }
  return { tabCount: tabs.length, injected };
}

// 三通道冗余命令投递：1) chrome.storage.local 命令总线（Electron 100% 原生必达！）
// 2) chrome.scripting.executeScript(world:'MAIN') 直投（electron_shim RPC 支持！）
// 3) chrome.tabs.sendMessage（标准 Chrome 兜底），由 inject_passive.js 按 cmdId 去重只执行一次！
async function broadcastToGameTabs(message) {
  const cmdId = message.cmdId || `cmd_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const msgWithId = { ...message, cmdId };

  // 通道 A：原生 storage.onChanged 命令总线（在 GBF Accelerator Browser Electron 中 100% 必达！）
  try {
    await chrome.storage.local.set({
      gbfNavCmd: { id: cmdId, type: message.type, req: message.req || null, at: Date.now() }
    });
  } catch {}

  const tabs = await chrome.tabs.query({ url: GAME_TAB_URLS });
  let sent = 0;
  for (const tab of tabs) {
    if (!tab.id) continue;
    // 通道 B：直注 MAIN 世界触发（即使 content_script 未响应 tabs.sendMessage 也能热启动 v2.3.0 引擎！）
    if (message.type === 'RUN_FULL_SYNC' || message.type === 'RUN_LIVE_FILTER') {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          world: 'MAIN',
          files: ['inject_passive.js']
        });
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          world: 'MAIN',
          func: (cid, cmdType, reqData) => {
            window.postMessage({ source: 'GBF_NAV_CMD', cmdId: cid, cmd: cmdType, req: reqData }, '*');
          },
          args: [cmdId, message.type, message.req || null]
        });
      } catch {}
    }
    // 通道 C：标准 Chrome tabs.sendMessage
    try { chrome.tabs.sendMessage(tab.id, msgWithId).catch(() => {}); } catch {}
    sent++;
  }
  return sent;
}

async function navigateGameTab(hashRoute) {
  const tabs = await chrome.tabs.query({ url: GAME_TAB_URLS });
  if (tabs.length > 0 && tabs[0].id) {
    const base = tabs[0].url.split('#')[0];
    await chrome.tabs.update(tabs[0].id, { url: `${base}#${hashRoute.replace(/^#\/?/, '')}`, active: true });
    return { ok: true, navigated: true };
  }
  return { ok: false, reason: '未检测到打开的 GBF 游戏窗口' };
}

async function autoSyncChineseWikiEvents() {
  const year = new Date().getFullYear();
  const titles = ['首页', 'Template:首页新闻', 'Template:首页/活动', `活动/${year}`, `活动/${year + 1}`].join('|');
  try {
    const apiUrl = `https://gbf.huijiwiki.com/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2`;
    const resp = await fetch(apiUrl, { credentials: 'include', cache: 'no-store' });
    if (!resp.ok) {
      await updateLiveState(s => {
        s.wikiEventsMeta.autoError = '灰机 Wiki 需过一次浏览器校验：点右上角「灰机首页」打开一次即自动抓取精确剩余天数';
        return s;
      });
      return { ok: false, blocked: true };
    }
    const text = await resp.text();
    if (!text.trim().startsWith('{')) {
      await updateLiveState(s => {
        s.wikiEventsMeta.autoError = '灰机 Wiki 需过一次浏览器校验：点右上角「灰机首页」打开一次即自动抓取精确剩余天数';
        return s;
      });
      return { ok: false, blocked: true };
    }
    const json = JSON.parse(text);
    const wt = (json?.query?.pages || []).map(p => p?.revisions?.[0]?.slots?.main?.content || p?.revisions?.[0]?.content || '').join('\n');
    const events = parseHuijiActivityTemplates(wt);
    if (events.length > 0) {
      const nowStr = new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16);
      await updateLiveState(s => {
        s.wikiEvents = events;
        s.wikiEventsMeta = { syncedAt: nowStr, source: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5', autoError: '' };
        return s;
      });
      return { ok: true, count: events.length };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
}

function getLayoutWindowSize(layoutMode, chromeW = 16, chromeH = 38) {
  const safeW = Math.max(8, Math.min(40, Number(chromeW) || 16));
  const safeH = Math.max(24, Math.min(70, Number(chromeH) || 38));
  if (layoutMode === 'ultra_tabs') {
    return { width: 340 + safeW, height: 560 + safeH };
  }
  return { width: 368 + safeW, height: 600 + safeH };
}

async function openOrFocusPanel() {
  const { settings } = await ensureInitialized();
  if (panelWindowId !== null) {
    try {
      const win = await chrome.windows.get(panelWindowId);
      if (win) { await chrome.windows.update(panelWindowId, { focused: true }); return panelWindowId; }
    } catch { panelWindowId = null; }
  }
  const isMini = Boolean(settings.miniMode);
  const fullSize = getLayoutWindowSize(settings.layoutMode);
  const win = await chrome.windows.create({
    url: chrome.runtime.getURL('panel/panel.html'),
    type: 'popup',
    width: isMini ? 326 : fullSize.width,
    height: isMini ? 114 : fullSize.height,
    focused: true
  });
  panelWindowId = win.id;
  await updateSettings({ panelVisible: true });
  autoSyncChineseWikiEvents();
  return panelWindowId;
}

async function setMiniMode(mini, targetWindowId, chromeW = 16, chromeH = 38) {
  const winId = targetWindowId || panelWindowId;
  const settings = await updateSettings({ miniMode: Boolean(mini) });
  if (winId) {
    const safeW = Math.max(8, Math.min(40, Number(chromeW) || 16));
    const safeH = Math.max(24, Math.min(70, Number(chromeH) || 38));
    const fullSize = getLayoutWindowSize(settings.layoutMode, safeW, safeH);
    try {
      await chrome.windows.update(
        winId,
        mini ? { width: 310 + safeW, height: 74 + safeH } : fullSize
      );
    } catch {}
  }
  return settings;
}

async function closePanel() {
  if (panelWindowId !== null) {
    try { await chrome.windows.remove(panelWindowId); } catch {}
    panelWindowId = null;
  }
  await updateSettings({ panelVisible: false });
}

async function togglePanel() {
  if (panelWindowId !== null) {
    try {
      await chrome.windows.get(panelWindowId);
      await closePanel();
      return { panelVisible: false };
    } catch { panelWindowId = null; }
  }
  await openOrFocusPanel();
  return { panelVisible: true };
}

async function updateSettings(patch) {
  const { settings } = await ensureInitialized();
  const next = { ...settings, ...patch };
  await chrome.storage.local.set({ gbfNavSettings: next });
  broadcastToGameTabs({ type: 'SETTINGS_UPDATED', settings: next });
  return next;
}

async function updateLiveState(patchFn) {
  const { state } = await ensureInitialized();
  const next = patchFn(structuredClone(state));
  next.lastObservedAt = Date.now();
  await chrome.storage.local.set({ gbfNavState: next });
  updateBadgeCount(next);
  return next;
}

function updateBadgeCount(state) {
  const pendingTodos = Object.values(state.tasks || {}).filter(t => !t.done).length;
  const pendingRaids = (state.dailyRaids || []).filter(r => (r.done || 0) < (r.target || 1)).length;
  const total = pendingTodos + pendingRaids;
  chrome.action.setBadgeText({ text: total > 0 ? String(total) : '' });
  chrome.action.setBadgeBackgroundColor({ color: total > 0 ? '#B93138' : '#268C5A' });
}

// 纯函数：合并被动采集负载到单一数据源 state（便于自动化回归测试）
function applyPassiveObserve(s, p) {
  if (typeof p.blhxfyDetected === 'boolean') s.blhxfyDetected = p.blhxfyDetected;
  if (typeof p.blhxfyMode === 'string' && p.blhxfyMode) s.blhxfyMode = p.blhxfyMode;
  if (typeof p.contentUrl === 'string' && p.contentUrl) s.contentInjectedUrl = p.contentUrl;
  if (typeof p.textTranslatedCount === 'number' && p.textTranslatedCount > 0) s.lastTextTranslatedCount = p.textTranslatedCount;
  if (p.syncProgress) {
    if (p.syncProgress.doneWithDedupe) {
      const cCnt = Object.keys(s.inventory.chars || {}).length;
      const allW = Object.values(s.inventory.weapons || {});
      const bagW = allW.filter(w => !w.loc || w.loc === '背包').length;
      const stashW = allW.length - bagW;
      const allS = Object.values(s.inventory.summons || {});
      const bagS = allS.filter(sm => !sm.loc || sm.loc === '背包').length;
      const stashS = allS.length - bagS;
      const mCnt = Object.keys(s.inventory.materials || {}).length;
      const note = p.syncProgress.missingNote ? `（${p.syncProgress.missingNote}）` : '';
      s.inventory.lastFullAutoSyncAt = Date.now();
      s.inventory.lastFullSyncAt = new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16);
      if (p.syncProgress.syncSchemaVersion) s.inventory.syncSchemaVersion = Number(p.syncProgress.syncSchemaVersion);
      if (p.syncProgress.syncReport) s.inventory.syncReport = p.syncProgress.syncReport;
      const ss = p.syncProgress.stashSummary;
      const wStashTag = ss && ss.weaponStashes > 0 ? `(${ss.weaponStashes}仓)` : '';
      const sStashTag = ss && ss.summonStashes > 0 ? `(${ss.summonStashes}仓)` : '';
      const verTag = p.syncProgress.engineVer ? `[v${p.syncProgress.engineVer}] ` : '';
      s.syncProgress = {
        running: false,
        pct: 100,
        step: `${verTag}实时库已同步：角色 ${cCnt} ｜ 武器 ${bagW}包+${stashW}仓${wStashTag} ｜ 召唤 ${bagS}包+${stashS}仓${sStashTag} ｜ 素材 ${mCnt}${note}`
      };
    } else {
      s.syncProgress = p.syncProgress;
    }
  }
  if (typeof p.playerRank === 'number' && p.playerRank > 0) { s.playerRank = p.playerRank; s.hasLiveGameData = true; }
  if (typeof p.crystals === 'number') { s.crystals = p.crystals; s.hasLiveGameData = true; }
  if (typeof p.proRemainCount === 'number') {
    s.hasLiveGameData = true;
    const pro = (s.dailyRaids || []).find(r => r.id === 'raid_pro');
    if (pro) pro.done = p.proRemainCount === 0 ? pro.target : 0;
  }
  if (Array.isArray(p.liveEvents)) {
    if (p.replaceLiveEvents === true) {
      s.hasLiveGameData = true;
      const prevByKey = new Map((s.liveEvents || []).map(e => [eventDedupeKey(e.route), e]));
      const nextList = p.liveEvents.map(ev => {
        const prev = prevByKey.get(eventDedupeKey(ev.route));
        return {
          ...ev,
          startMs: ev.startMs || prev?.startMs || 0,
          endMs: ev.endMs || prev?.endMs || 0
        };
      });
      s.liveEvents = sanitizeLiveEvents(nextList);
    } else if (p.liveEvents.length > 0) {
      s.hasLiveGameData = true;
      const byKey = new Map((s.liveEvents || []).map(e => [eventDedupeKey(e.route), e]));
      for (const ev of p.liveEvents) {
        const k = eventDedupeKey(ev.route);
        const prev = byKey.get(k) || {};
        byKey.set(k, {
          ...prev,
          ...ev,
          startMs: ev.startMs || prev.startMs || 0,
          endMs: ev.endMs || prev.endMs || 0
        });
      }
      s.liveEvents = sanitizeLiveEvents(Array.from(byKey.values()));
    }
  }
  if (p.coopCompleted === true && s.tasks.coop_daily) {
    s.tasks.coop_daily.done = true;
    s.tasks.coop_daily.autoSynced = true;
    s.hasLiveGameData = true;
  }
  if (p.gachaLive) {
    s.hasLiveGameData = true;
    s.gachaLive = {
      ...DEFAULT_GACHA_LIVE,
      ...(s.gachaLive || {}),
      ...p.gachaLive,
      upItems: Array.isArray(p.gachaLive.upItems) ? p.gachaLive.upItems : (s.gachaLive?.upItems || [])
    };
  }
  if (p.liveSeriesCatalog) {
    const prev = s.inventory.liveSeriesCatalog || { npc: [], weapon: [], summon: [] };
    s.inventory.liveSeriesCatalog = {
      npc: p.liveSeriesCatalog.npc?.length ? p.liveSeriesCatalog.npc : prev.npc,
      weapon: p.liveSeriesCatalog.weapon?.length ? p.liveSeriesCatalog.weapon : prev.weapon,
      summon: p.liveSeriesCatalog.summon?.length ? p.liveSeriesCatalog.summon : prev.summon
    };
  }
  if (p.replaceSnapshot && Array.isArray(p.replaceSnapshot.items)) {
    const { kind, scope, items, stashMeta } = p.replaceSnapshot;
    s.hasLiveGameData = true;
    const isBagLoc = (loc) => !loc || loc === '背包';
    if (kind === 'npc') {
      const prevChars = s.inventory.chars || {};
      const nextChars = {};
      // 保留手动标记的角色，替换所有实盘角色快照（彻底清理幽灵记录）
      for (const [cid, rec] of Object.entries(prevChars)) {
        if (rec?.manual) nextChars[cid] = rec;
      }
      for (const c of items) {
        const prev = prevChars[c.id] || {};
        const prevGoodName = prev.name && prev.name !== c.id ? prev.name : '';
        nextChars[c.id] = {
          ...prev,
          ...c,
          name: c.name || prevGoodName || '',
          el: c.el || prev.el || '',
          userNpcId: c.userNpcId || prev.userNpcId || '',
          live: true,
          manual: false
        };
      }
      s.inventory.chars = nextChars;
      s.inventory.lastCharSyncAt = Date.now();
    } else if (kind === 'weapon' || kind === 'summon') {
      const mapKey = kind === 'weapon' ? 'weapons' : 'summons';
      const prevMap = s.inventory[mapKey] || {};
      const nextMap = {};
      // 仅保留另一区域（如更新 bag 时保留 stash，更新 stash 时保留 bag），当前区域以全量快照替换彻底清幽灵项！
      for (const [uid, rec] of Object.entries(prevMap)) {
        if (!rec || !rec.uid) continue; // 同步清除旧 v1.5 遗留的无 uid 幽灵键
        const inBag = isBagLoc(rec.loc);
        if ((scope === 'bag' && !inBag) || (scope === 'stash' && inBag)) {
          nextMap[uid] = rec;
        }
      }
      for (const it of items) {
        const key = it.uid || `${it.id}_${it.loc || '背包'}`;
        const prev = prevMap[key] || {};
        const prevGoodName = prev.name && prev.name !== it.id ? prev.name : '';
        nextMap[key] = {
          ...prev,
          ...it,
          uid: key,
          name: it.name || prevGoodName || '',
          el: it.el || prev.el || '',
          ...(kind === 'weapon' ? { kind: it.kind || prev.kind || 0 } : {}),
          live: true
        };
      }
      s.inventory[mapKey] = nextMap;
      if (stashMeta && scope === 'stash') {
        s.inventory.stashMeta = s.inventory.stashMeta || { weapon: { count: 0, expected: 0, list: [] }, summon: { count: 0, expected: 0, list: [] } };
        s.inventory.stashMeta[kind] = stashMeta;
      }
      if (kind === 'weapon') s.inventory.lastWeaponSyncAt = Date.now();
      else s.inventory.lastSummonSyncAt = Date.now();
    }
  }
  if (Array.isArray(p.capturedChars) && p.capturedChars.length > 0) {
    s.hasLiveGameData = true;
    for (const c of p.capturedChars) {
      const prev = s.inventory.chars[c.id] || {};
      const prevGoodName = prev.name && prev.name !== c.id ? prev.name : '';
      s.inventory.chars[c.id] = { ...prev, ...c, name: c.name || prevGoodName || '', el: c.el || prev.el || '', userNpcId: c.userNpcId || prev.userNpcId || '', live: true };
    }
    s.inventory.lastCharSyncAt = Date.now();
  }
  if (Array.isArray(p.expeditionParty)) {
    s.hasLiveGameData = true;
    s.inventory.expeditionParty = p.expeditionParty;
  }
  if (Array.isArray(p.capturedWeapons) && p.capturedWeapons.length > 0) {
    s.hasLiveGameData = true;
    for (const w of p.capturedWeapons) {
      const key = w.uid || `${w.id}_${w.loc || '背包'}`;
      const prev = s.inventory.weapons[key] || {};
      const prevGoodName = prev.name && prev.name !== w.id ? prev.name : '';
      s.inventory.weapons[key] = { ...prev, ...w, uid: key, name: w.name || prevGoodName || '', el: w.el || prev.el || '', kind: w.kind || prev.kind || 0, live: true };
    }
    s.inventory.lastWeaponSyncAt = Date.now();
  }
  if (Array.isArray(p.capturedSummons) && p.capturedSummons.length > 0) {
    s.hasLiveGameData = true;
    for (const sm of p.capturedSummons) {
      const key = sm.uid || `${sm.id}_${sm.loc || '背包'}`;
      const prev = s.inventory.summons[key] || {};
      const prevGoodName = prev.name && prev.name !== sm.id ? prev.name : '';
      s.inventory.summons[key] = { ...prev, ...sm, uid: key, name: sm.name || prevGoodName || '', el: sm.el || prev.el || '', live: true };
    }
    s.inventory.lastSummonSyncAt = Date.now();
  }
  if (Array.isArray(p.capturedMaterials) && p.capturedMaterials.length > 0) {
    s.hasLiveGameData = true;
    for (const m of p.capturedMaterials) {
      s.inventory.materials[String(m.id)] = { ...m, id: String(m.id), num: Number(m.num || 0), live: true };
    }
    recomputeRareStock(s);
    s.inventory.lastMaterialSyncAt = Date.now();
  }
  return s;
}

const pendingLiveFilterReqs = new Map();

if (typeof chrome !== 'undefined' && chrome.action) {
  chrome.action.onClicked.addListener(() => { togglePanel(); });

  chrome.windows.onRemoved.addListener((winId) => {
    if (winId === panelWindowId) {
      panelWindowId = null;
      updateSettings({ panelVisible: false });
    }
  });

  chrome.runtime.onInstalled.addListener(async () => {
    const { state } = await ensureInitialized();
    updateBadgeCount(state);
    chrome.alarms.create('gbf_daily_reset_check', { periodInMinutes: 15 });
    chrome.alarms.create('gbf_wiki_auto_sync', { periodInMinutes: 180 });
    autoSyncChineseWikiEvents();
  });

  chrome.runtime.onStartup.addListener(async () => {
    const { state } = await ensureInitialized();
    updateBadgeCount(state);
    autoSyncChineseWikiEvents();
  });

  chrome.alarms.onAlarm.addListener(async (alarm) => {
    if (alarm.name === 'gbf_daily_reset_check') {
      const { state } = await ensureInitialized();
      updateBadgeCount(state);
    }
    if (alarm.name === 'gbf_wiki_auto_sync') {
      autoSyncChineseWikiEvents();
    }
  });

  chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
    (async () => {
      if (msg.type === 'GET_ALL') {
        const data = await ensureInitialized();
        updateBadgeCount(data.state);
        sendResponse({ ok: true, ...data, panelOpen: panelWindowId !== null });
        return;
      }
      if (msg.type === 'UPDATE_SETTINGS') {
        const settings = await updateSettings(msg.patch || {});
        if (msg.patch && typeof msg.patch.layoutMode === 'string' && !settings.miniMode) {
          const winId = sender?.tab?.windowId || panelWindowId;
          if (winId) {
            try {
              const sz = getLayoutWindowSize(settings.layoutMode, msg.chromeW, msg.chromeH);
              await chrome.windows.update(winId, sz);
            } catch {}
          }
        }
        sendResponse({ ok: true, settings });
        return;
      }
      if (msg.type === 'SET_MINI_MODE') {
        const settings = await setMiniMode(msg.mini, sender?.tab?.windowId, msg.chromeW, msg.chromeH);
        sendResponse({ ok: true, settings });
        return;
      }
      if (msg.type === 'TOGGLE_PANEL') {
        const res = await togglePanel();
        sendResponse({ ok: true, ...res });
        return;
      }
      if (msg.type === 'OPEN_PANEL') {
        await openOrFocusPanel();
        sendResponse({ ok: true, panelVisible: true });
        return;
      }
      if (msg.type === 'RUN_FULL_SYNC') {
        await updateLiveState(s => {
          s.syncProgress = { running: true, pct: 2, step: '[v2.4.0] 正在唤醒游戏页面采集引擎（三通道直连）...' };
          return s;
        });
        const count = await broadcastToGameTabs({ type: 'RUN_FULL_SYNC' });
        autoSyncChineseWikiEvents();
        if (count === 0) {
          await updateLiveState(s => {
            s.syncProgress = { running: false, pct: 0, step: '未检测到打开的 GBF 游戏页面，请先打开游戏并刷新一次' };
            return s;
          });
        }
        sendResponse({ ok: count > 0, reason: count > 0 ? '' : '未检测到打开的 GBF 游戏页面' });
        return;
      }
      if (msg.type === 'FORCE_INJECT_GAME') {
        const res = await ensureInjectedOnGameTabs();
        await broadcastToGameTabs({ type: 'FORCE_RESCAN' });
        sendResponse({ ok: res.injected > 0, ...res });
        return;
      }
      if (msg.type === 'SAVE_WIKI_EVENTS') {
        const clean = sanitizeWikiEvents(msg.events);
        const state = await updateLiveState(s => {
          // 严禁空数组覆盖已保存的有效活动！
          if (clean.length > 0) {
            s.wikiEvents = clean;
            s.wikiEventsMeta = { syncedAt: msg.syncedAt || '', source: msg.source || '灰机中文 Wiki', autoError: '' };
          }
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'TOGGLE_TASK') {
        const state = await updateLiveState(s => {
          if (s.tasks[msg.taskId]) s.tasks[msg.taskId].done = !s.tasks[msg.taskId].done;
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'ADD_TASK') {
        const state = await updateLiveState(s => {
          const label = String(msg.label || '').trim().slice(0, 40);
          const period = ['daily', 'weekly', 'monthly'].includes(msg.period) ? msg.period : 'daily';
          const reward = String(msg.reward || '自定义').trim().slice(0, 14);
          const route = String(msg.route || '').trim().replace(/^#\/?/, '');
          if (label) {
            s.tasks['custom_' + Date.now()] = { done: false, period, mode: 'manual', label, reward, route, custom: true };
          }
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'DELETE_TASK') {
        const state = await updateLiveState(s => {
          if (s.tasks[msg.taskId]?.custom) delete s.tasks[msg.taskId];
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'UPDATE_DAILY_RAID') {
        const state = await updateLiveState(s => {
          const item = (s.dailyRaids || []).find(r => r.id === msg.raidId);
          if (item) item.done = Math.max(0, Math.min(item.target, (item.done || 0) + Number(msg.delta || 0)));
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'ADD_DAILY_RAID') {
        const state = await updateLiveState(s => {
          const name = String(msg.name || '').trim();
          const target = Math.max(1, Math.min(99, Number(msg.target || 1)));
          const route = String(msg.route || 'quest/assist').trim().replace(/^#\/?/, '') || 'quest/assist';
          if (name) s.dailyRaids = [...(s.dailyRaids || []), { id: 'raid_' + Date.now(), name, done: 0, target, route }];
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'DELETE_DAILY_RAID') {
        const state = await updateLiveState(s => {
          s.dailyRaids = (s.dailyRaids || []).filter(r => r.id !== msg.raidId);
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'TOGGLE_MANUAL_CHAR') {
        const state = await updateLiveState(s => {
          const id = String(msg.charId || '');
          if (!id) return s;
          if (s.inventory.chars[id]) delete s.inventory.chars[id];
          else s.inventory.chars[id] = { id, name: msg.name || id, el: msg.el || '', rarity: 4, level: 80, maxLevel: 80, uncap: 4, manual: true, loc: '手动标记' };
          return s;
        });
        sendResponse({ ok: true, state });
        return;
      }
      if (msg.type === 'NAVIGATE_GAME_ROUTE') {
        const res = await navigateGameTab(msg.route);
        sendResponse(res);
        return;
      }
      if (msg.type === 'GM_XHR_PROXY') {
        const req = msg.req || {};
        try {
          const resp = await fetch(req.url, {
            method: req.method || 'GET',
            headers: req.headers || {},
            body: req.data != null ? req.data : undefined
          });
          const text = await resp.text();
          sendResponse({ ok: resp.ok, status: resp.status, text });
        } catch (e) {
          sendResponse({ ok: false, status: 0, error: String(e?.message || e) });
        }
        return;
      }
      if (msg.type === 'RUN_LIVE_FILTER') {
        const req = msg.req || {};
        const reqId = req.reqId || `flt_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
        const count = await broadcastToGameTabs({ type: 'RUN_LIVE_FILTER', req: { ...req, reqId } });
        if (count === 0) {
          sendResponse({ ok: false, offline: true, reason: '未检测到打开的 GBF 游戏标签页' });
          return;
        }
        const timer = setTimeout(() => {
          const cb = pendingLiveFilterReqs.get(reqId);
          if (cb) {
            pendingLiveFilterReqs.delete(reqId);
            cb({ ok: false, timeout: true, reason: '筛选查询超时，请确认游戏已登录' });
          }
        }, 18000);
        pendingLiveFilterReqs.set(reqId, (res) => { clearTimeout(timer); sendResponse(res); });
        return;
      }
      if (msg.type === 'LIVE_FILTER_RESULT') {
        const r = msg.result || {};
        const cb = pendingLiveFilterReqs.get(r.reqId);
        if (cb) {
          pendingLiveFilterReqs.delete(r.reqId);
          cb(r);
        }
        sendResponse({ ok: true });
        return;
      }
      if (msg.type === 'PASSIVE_OBSERVE') {
        const state = await updateLiveState(s => applyPassiveObserve(s, msg.payload || {}));
        sendResponse({ ok: true, state });
        return;
      }
      sendResponse({ ok: false, error: 'UNKNOWN_MESSAGE' });
    })();
    return true;
  });
}
