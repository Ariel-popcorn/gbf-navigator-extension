// GBF 领航员 · Background Service Worker (MV3 v2.0.0)
// 1. 所有稀有资源与材料 ID 均 100% 核验自真实 GBF 服务端数据（修复旧版黑钢/JGJ/青纸/玉髓/理念/辉光/四象玉 ID 错位！）
// 2. 启动自动从 inventory.materials 重算 rareStock & materialInventory，旧缓存瞬间自愈
// 3. 支持登录静默自动同步 + 实时增量捕获，持久化保存，绝不用每次登录手动重新注入

const DEFAULT_SETTINGS = {
  panelVisible: false,
  miniMode: false,
  panelOpacity: 0.96,
  inGameGachaPopup: true,
  translationEnabled: true,
  autoLoadBlhxfy: true,
  autoSyncOnLogin: true,
  selectedElements: [],
  activeGoalId: 'haaselia_flb',
  guideSiteUrl: 'https://ariel-popcorn.github.io/-gbf--guide-2026/'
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

// 100% 实测核验自游戏真实服务端 JSON 的养成材料 ID 表：
const MATERIAL_ID_MAP = {
  '25014': 'moon_idean',         // 月のイデア
  '25015': 'sun_idean',          // 太陽のイデア
  '25008': 'hanged_idean',       // 刑死者のイデア
  '25016': 'judgement_idean',    // 審判のイデア
  '25012': 'tower_idean',        // 塔のイデア
  '25009': 'death_idean',        // 死神のイデア
  '25070': 'flame_luster',       // イグニス・ブライト
  '25071': 'aquamarine_luster',  // アクア・ブライト
  '25072': 'earth_luster',       // テラ・ブライト
  '25073': 'wind_luster',        // ウェントス・ブライト
  '25074': 'veritas_page',       // ニューワールド・クォーツ（新世界四象玉）
  '5011': 'fire_quartz',         // 火晶のエレメント
  '5021': 'water_quartz',        // 水晶のエレメント
  '5031': 'earth_quartz',        // 土晶のエレメント
  '5041': 'wind_quartz',         // 風晶のエレメント
  '5051': 'light_quartz',        // 光晶のエレメント
  '5061': 'dark_quartz',         // 闇晶のエレメント
  '557': 'wilnas_scale',         // ウィルナスの竜珠
  '558': 'wamdus_scale',         // ワムデュスの竜珠
  '559': 'galleon_scale',        // ガレヲンの竜珠
  '560': 'ewiyar_scale',         // イーウィヤの竜珠
  '561': 'luwoh_scale',          // ル・オーの竜珠
  '562': 'fediel_scale',         // フェディエルの竜珠
  '20004': 'gold_brick',         // ヒヒイロカネ
  '25036': 'evolite',            // セフィラ玉髄
  '6511': 'lapis_merit'          // 碧麗の証
};

const DEFAULT_LIVE_STATE = {
  lastResetDateJst: '',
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
  sandboxAap: 0,
  sandboxAapMax: 100,
  tasks: {
    coop_daily: { done: false, period: 'daily', kind: 'todo', label: '每日 · 共斗每日任务', reward: '+50 石', route: 'coopraid' },
    event_daily: { done: false, period: 'daily', kind: 'todo', label: '每日 · 当期活动 5 次救援', reward: '+50 石', route: 'quest/assist' },
    skyscope_weekly: { done: false, period: 'weekly', kind: 'todo', label: '每周 · Skyscope 周常 15 项', reward: '+100 石', route: 'mission' },
    sandbox_monthly: { done: false, period: 'monthly', kind: 'todo', label: '每月 · 沙盒月替 + 月常任务', reward: '素材+石', route: 'replicard' },
    sandbox_aap: { done: false, period: 'daily', kind: 'todo', label: '沙盒防溢出 · AAP / 探险队', reward: '去查看', route: 'arcarum2' }
  },
  dailyRaids: [
    { id: 'raid_pbhl', name: '大巴 / 超巴猎金自发', done: 0, target: 1, route: 'quest/assist' },
    { id: 'raid_sixdragons', name: '六龙自发', done: 0, target: 6, route: 'quest/multi/0' },
    { id: 'raid_pro', name: 'Pro 扫荡（星本 / 方阵）', done: 0, target: 1, route: 'quest/extra' }
  ],
  inventory: {
    chars: {},
    weapons: {},
    summons: {},
    materials: {},
    expeditionParty: [],
    lastCharSyncAt: null,
    lastWeaponSyncAt: null,
    lastSummonSyncAt: null,
    lastMaterialSyncAt: null,
    lastFullAutoSyncAt: null
  },
  ownedCharIds: [],
  materialInventory: {},
  gachaContext: {
    inGachaPage: false,
    rate: '6% FLASH / 复刻池',
    isGala: true,
    upCharIds: ['3040425000', '3040518000']
  }
};

const GAME_TAB_URLS = [
  '*://*.granbluefantasy.jp/*',
  '*://gbf.game.mbga.jp/*',
  '*://steam.granbluefantasy.com/*',
  '*://localhost/*'
];

let panelWindowId = null;

function getJstDayKey(now = new Date()) {
  const shifted = new Date(now.getTime() + 4 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

function classifyZhEvent(title) {
  if (/神灭|神滅/i.test(title)) return '神灭战';
  if (/古战场|古戦場|团战/i.test(title)) return '古战场';
  if (/四象/i.test(title)) return '四象降临';
  if (/公会战|勇武|公会/i.test(title)) return '公会战';
  if (/复刻|復刻/i.test(title)) return '复刻活动';
  if (/击灭|撃滅|讨灭|討滅/i.test(title)) return '刷取活动';
  if (/转世|沙盒|外传|外伝/i.test(title)) return '转世沙盒';
  if (/任务|训练|特别训练|天空/i.test(title)) return '任务活动';
  if (/减半|半额|转盘|庆典|周年|免费|登录|迎新|年末|新年/i.test(title)) return '减半庆典';
  return '剧情活动';
}

function parseBjtTime(str, isEnd) {
  const m = String(str || '').trim().match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?/);
  if (!m) return 0;
  const hh = m[4] != null ? Number(m[4]) : (isEnd ? 23 : 0);
  const mi = m[5] != null ? Number(m[5]) : (isEnd ? 59 : 0);
  return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hh - 8, mi, 0);
}

function fmtBjt(ms) {
  const d = new Date(ms + 8 * 3600000);
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function cleanWikiVal(v) {
  return String(v || '').replace(/<!--[\s\S]*?-->/g, '').replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1').replace(/<[^>]+>/g, '').trim();
}

function parseHuijiActivityTemplates(wikitext) {
  const now = Date.now();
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
    const startMs = parseBjtTime(fields.start, false);
    const endMs = parseBjtTime(fields.end, true);
    if (!startMs || !endMs || now < startMs || now > endMs || (endMs - startMs) > 180 * 86400000) continue;
    const name = fields.title || fields.page || fields.ph_text || fields.name || '';
    if (!name || !/[\u4e00-\u9fa5]/.test(name)) continue;
    const key = `${name}_${endMs}`;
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
  }).sort((a, b) => a.endMs - b.endMs).slice(0, 8);
}

function sanitizeLiveEvents(list) {
  const now = Date.now();
  const seenName = new Set();
  return (Array.isArray(list) ? list : []).filter(ev => {
    if (!ev || !ev.name) return false;
    if (/^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/)/i.test(ev.route || '')) return false;
    if (ev.endMs && ev.endMs < now) return false;
    const k = `${ev.kind}_${ev.route || ev.name}`;
    if (seenName.has(k)) return false;
    seenName.add(k);
    return true;
  }).slice(0, 6);
}

// 从真实 inventory.materials 严格重算 rareStock 与 materialInventory（自动修正旧版 ID 错位！）
function recomputeMaterialDerivations(state) {
  const mats = Object.values(state.inventory?.materials || {});
  if (mats.length === 0) return;

  const nextRare = {
    synced: true,
    ffj: 0, jgj: 0, dama: 0, evolite: 0,
    lapis: 0, sand: 0, gold_moon: 0, dama_crystal: 0
  };
  const nextMatInv = {};

  for (const m of mats) {
    const idStr = String(m.id);
    const num = Number(m.num || 0);
    const mapped = MATERIAL_ID_MAP[idStr];
    if (mapped) nextMatInv[mapped] = num;
    for (const rule of RARE_RULES) {
      if (rule.ids.includes(idStr) || (m.name && rule.rx.test(String(m.name).trim()))) {
        nextRare[rule.key] = num;
      }
    }
  }
  state.rareStock = nextRare;
  state.materialInventory = nextMatInv;
}

async function ensureInitialized() {
  const res = await chrome.storage.local.get(['gbfNavSettings', 'gbfNavState']);
  const settings = { ...DEFAULT_SETTINGS, ...(res.gbfNavSettings || {}) };
  let state = { ...DEFAULT_LIVE_STATE, ...(res.gbfNavState || {}) };
  delete state.sparkDraws;
  delete state.lastBadgeAppliedCount;

  const mergedTasks = {};
  for (const [k, def] of Object.entries(DEFAULT_LIVE_STATE.tasks)) {
    mergedTasks[k] = { ...def, ...(state.tasks?.[k] || {}), period: def.period, kind: def.kind, route: def.route };
  }
  state.tasks = mergedTasks;
  if (!Array.isArray(state.dailyRaids)) state.dailyRaids = structuredClone(DEFAULT_LIVE_STATE.dailyRaids);

  state.wikiEvents = sanitizeWikiEvents(state.wikiEvents);
  state.liveEvents = sanitizeLiveEvents(state.liveEvents);
  state.wikiEventsMeta = { syncedAt: '', source: '', autoError: '', ...(state.wikiEventsMeta || {}) };
  if (state.wikiEvents.length === 0 && state.wikiEventsMeta.source && !state.wikiEventsMeta.source.includes('huijiwiki')) {
    state.wikiEventsMeta = { syncedAt: '', source: '', autoError: '' };
  }

  state.rareStock = { ...DEFAULT_LIVE_STATE.rareStock, ...(state.rareStock || {}) };
  state.inventory = {
    ...DEFAULT_LIVE_STATE.inventory,
    ...(state.inventory || {}),
    chars: { ...(state.inventory?.chars || {}) },
    weapons: { ...(state.inventory?.weapons || {}) },
    summons: { ...(state.inventory?.summons || {}) },
    materials: { ...(state.inventory?.materials || {}) }
  };

  // 每次启动自动从真实 materials 重算 rareStock & materialInventory，彻底消除任何旧缓存错位！
  recomputeMaterialDerivations(state);

  const todayKey = getJstDayKey();
  if (state.lastResetDateJst && state.lastResetDateJst !== todayKey) {
    for (const [k, t] of Object.entries(state.tasks)) {
      if (t.period === 'daily') state.tasks[k].done = false;
    }
    for (const r of state.dailyRaids) r.done = 0;
    state.lastResetDateJst = todayKey;
  } else if (!state.lastResetDateJst) {
    state.lastResetDateJst = todayKey;
  }

  await chrome.storage.local.set({ gbfNavSettings: settings, gbfNavState: state });
  return { settings, state };
}

async function ensureInjectedOnGameTabs() {
  const tabs = await chrome.tabs.query({ url: GAME_TAB_URLS });
  let injected = 0;
  for (const tab of tabs) {
    if (!tab.id) continue;
    try {
      await chrome.tabs.sendMessage(tab.id, { type: 'PING' });
      injected++;
    } catch {
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['data/i18n_zh.js', 'data/catalog.js', 'content_script.js']
        });
        injected++;
      } catch {}
    }
  }
  return { tabCount: tabs.length, injected };
}

async function broadcastToGameTabs(message) {
  await ensureInjectedOnGameTabs();
  const tabs = await chrome.tabs.query({ url: GAME_TAB_URLS });
  let sent = 0;
  for (const tab of tabs) {
    if (tab.id) { chrome.tabs.sendMessage(tab.id, message).catch(() => {}); sent++; }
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
  const titles = [`活动/${year}`, '首页', `活动/${year + 1}`].join('|');
  try {
    const apiUrl = `https://gbf.huijiwiki.com/api.php?action=query&titles=${encodeURIComponent(titles)}&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2`;
    const resp = await fetch(apiUrl, { credentials: 'include', cache: 'no-store' });
    if (!resp.ok) {
      await updateLiveState(s => {
        s.wikiEventsMeta.autoError = '灰机 Wiki 需过一次浏览器校验：点右上角「灰机活动表↗」打开一次即自动抓取精确剩余天数';
        return s;
      });
      return { ok: false, blocked: true };
    }
    const text = await resp.text();
    if (!text.trim().startsWith('{')) {
      await updateLiveState(s => {
        s.wikiEventsMeta.autoError = '灰机 Wiki 需过一次浏览器校验：点右上角「灰机活动表↗」打开一次即自动抓取精确剩余天数';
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
        s.wikiEventsMeta = { syncedAt: nowStr, source: `https://gbf.huijiwiki.com/wiki/%E6%B4%BB%E5%8A%A8/${year}`, autoError: '' };
        return s;
      });
      return { ok: true, count: events.length };
    }
    return { ok: false };
  } catch {
    return { ok: false };
  }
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
  const win = await chrome.windows.create({
    url: chrome.runtime.getURL('panel/panel.html'),
    type: 'popup',
    width: isMini ? 326 : 444,
    height: isMini ? 114 : 760,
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
    try {
      await chrome.windows.update(
        winId,
        mini ? { width: 310 + safeW, height: 74 + safeH } : { width: 428 + safeW, height: 720 + safeH }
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
  const pendingRaids = (state.dailyRaids || []).filter(r => r.done < r.target).length;
  const total = pendingTodos + pendingRaids;
  chrome.action.setBadgeText({ text: total > 0 ? String(total) : '' });
  chrome.action.setBadgeBackgroundColor({ color: total > 0 ? '#B93138' : '#268C5A' });
}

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
      const count = await broadcastToGameTabs({ type: 'RUN_FULL_SYNC' });
      autoSyncChineseWikiEvents();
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
      const state = await updateLiveState(s => {
        s.wikiEvents = sanitizeWikiEvents(msg.events);
        s.wikiEventsMeta = { syncedAt: msg.syncedAt || '', source: msg.source || '灰机中文 Wiki', autoError: '' };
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
        else s.inventory.chars[id] = { id, name: msg.name || id, el: msg.el || '', rarity: 4, level: 80, uncap: 4, manual: true, loc: '手动标记' };
        s.ownedCharIds = Object.keys(s.inventory.chars);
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
    if (msg.type === 'PASSIVE_OBSERVE') {
      const p = msg.payload || {};
      const state = await updateLiveState(s => {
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
            s.syncProgress = {
              running: false,
              pct: 100,
              step: `✓ 实时库已同步：角色 ${cCnt}｜武器 ${bagW}包+${stashW}仓｜召唤 ${bagS}包+${stashS}仓｜素材 ${mCnt}${note}`
            };
          } else {
            s.syncProgress = p.syncProgress;
          }
        }
        if (typeof p.playerRank === 'number' && p.playerRank > 0) { s.playerRank = p.playerRank; s.hasLiveGameData = true; }
        if (typeof p.crystals === 'number') { s.crystals = p.crystals; s.hasLiveGameData = true; }
        if (typeof p.sandboxAap === 'number') {
          s.sandboxAap = p.sandboxAap;
          s.hasLiveGameData = true;
          if (s.tasks.sandbox_aap) {
            s.tasks.sandbox_aap.reward = `${p.sandboxAap}/${s.sandboxAapMax}`;
            s.tasks.sandbox_aap.done = p.sandboxAap < 85;
          }
        }
        if (typeof p.proRemainCount === 'number') {
          s.hasLiveGameData = true;
          const pro = (s.dailyRaids || []).find(r => r.id === 'raid_pro');
          if (pro) pro.done = p.proRemainCount === 0 ? pro.target : 0;
        }
        if (Array.isArray(p.liveEvents) && p.liveEvents.length > 0) {
          s.hasLiveGameData = true;
          const byRoute = new Map((s.liveEvents || []).map(e => [e.route, e]));
          for (const ev of p.liveEvents) {
            const prev = byRoute.get(ev.route) || {};
            byRoute.set(ev.route, {
              ...prev,
              ...ev,
              startMs: ev.startMs || prev.startMs || 0,
              endMs: ev.endMs || prev.endMs || 0
            });
          }
          s.liveEvents = sanitizeLiveEvents(Array.from(byRoute.values()));
        }
        if (p.coopCompleted === true && s.tasks.coop_daily) { s.tasks.coop_daily.done = true; s.hasLiveGameData = true; }
        if (p.gachaContext) s.gachaContext = { ...s.gachaContext, ...p.gachaContext };

        if (Array.isArray(p.capturedChars) && p.capturedChars.length > 0) {
          s.hasLiveGameData = true;
          for (const c of p.capturedChars) {
            const prev = s.inventory.chars[c.id] || {};
            s.inventory.chars[c.id] = { ...prev, ...c, userNpcId: c.userNpcId || prev.userNpcId || '', live: true };
          }
          s.ownedCharIds = Object.keys(s.inventory.chars);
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
            s.inventory.weapons[key] = { ...prev, ...w, kind: w.kind || prev.kind || 0, live: true };
          }
          s.inventory.lastWeaponSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedSummons) && p.capturedSummons.length > 0) {
          s.hasLiveGameData = true;
          for (const sm of p.capturedSummons) {
            const key = sm.uid || `${sm.id}_${sm.loc || '背包'}`;
            const prev = s.inventory.summons[key] || {};
            s.inventory.summons[key] = { ...prev, ...sm, live: true };
          }
          s.inventory.lastSummonSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedMaterials) && p.capturedMaterials.length > 0) {
          s.hasLiveGameData = true;
          for (const m of p.capturedMaterials) {
            s.inventory.materials[m.id] = { ...m, live: true };
          }
          recomputeMaterialDerivations(s);
          s.inventory.lastMaterialSyncAt = Date.now();
        }
        return s;
      });
      sendResponse({ ok: true, state });
      return;
    }
    sendResponse({ ok: false, error: 'UNKNOWN_MESSAGE' });
  })();
  return true;
});
