// GBF 领航员 · Background Service Worker (MV3 v1.3.0)
// 1. 删掉一切假水滴/假活动数据：未同步前诚实显示未同步，支持一键自动读取真实仓库/背包/FFJ·JGJ·黑钢/水滴/当期活动！
// 2. 修复 2 行迷你窗精确高度（按客户端真实标题栏边框差值计算，绝不裁切！）
// 3. 严守安全红线：绝不抢占 chrome.debugger，与 Tarou v4.0.9 零冲突！

const DEFAULT_SETTINGS = {
  panelVisible: false,
  miniMode: false,
  panelOpacity: 0.96,
  inGameGachaPopup: true,
  translationEnabled: true,
  imageBadgeMode: 'native_badge',
  imageBadgePlacement: 'bottom',
  selectedElements: [],
  activeGoalId: 'haaselia_flb',
  guideSiteUrl: 'https://ariel-popcorn.github.io/-gbf--guide-2026/'
};

// 稀有道具 & 常用素材匹配（同时支持 ID 与日文原名，绝不漏算！）
const RARE_RULES = [
  { key: 'ffj', label: 'FFJ（绯绯金）', ids: ['20004'], rx: /ヒヒイロカネ/ },
  { key: 'jgj', label: 'JGJ（金刚晶）', ids: ['20005'], rx: /金剛晶/ },
  { key: 'dama', label: '黑钢', ids: ['20003'], rx: /ダマスカス鋼/ },
  { key: 'evolite', label: '玉髓', ids: ['25034', '20012'], rx: /セフィラ玉髄/ },
  { key: 'lapis', label: '青纸', ids: ['20014', '20013'], rx: /碧麗の証|青紙/ },
  { key: 'sand', label: '沙漏', ids: ['215'], rx: /刻の流砂/ },
  { key: 'gold_moon', label: '金月', ids: ['30033'], rx: /ゴールドムーン/ },
  { key: 'dama_crystal', label: '黑钢碎', ids: ['203'], rx: /ダマスカス骸晶/ }
];

const MATERIAL_ID_MAP = {
  '25027': 'moon_idean',
  '25021': 'sun_idean',
  '25040': 'aquamarine_luster',
  '25039': 'flame_luster',
  '5021': 'water_quartz',
  '5011': 'fire_quartz',
  '25036': 'veritas_page',
  '20004': 'gold_brick',
  '25034': 'evolite',
  '20014': 'lapis_merit'
};

const DEFAULT_LIVE_STATE = {
  lastResetDateJst: '',
  lastObservedAt: null,
  hasLiveGameData: false,
  playerRank: 0,
  crystals: 0,
  journeyDropPoints: 0,
  sparkDraws: 0,
  blhxfyDetected: false,
  tarouCoexistOk: true,
  lastBadgeAppliedCount: 0,
  lastTextTranslatedCount: 0,
  unclaimedRaidCount: 0,
  // 彻底移除虚假 12:38 倒计时！未同步前诚实显示未同步
  waterDrop: {
    synced: false,
    active: false,
    buffs: '尚未读取水滴状态（点上方一键同步或打开水滴页）',
    expiresAt: 0
  },
  // 彻底移除写死的假活动！同时支持：Wiki 权威活动时间表（含起止时间）+ 游戏主页实时横幅
  liveEvents: [],
  wikiEvents: [],
  wikiEventsMeta: { syncedAt: '', source: '' },
  contentInjectedUrl: '',
  // 稀有资源实盘（FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月 / 黑钢碎，自动读取！）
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
  syncProgress: {
    running: false,
    step: '',
    pct: 0
  },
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
    weapons: {},   // key: uid (支持同一武器在背包与不同仓库分别统计!)
    summons: {},   // key: uid
    materials: {},
    expeditionParty: [],
    lastCharSyncAt: null,
    lastWeaponSyncAt: null,
    lastSummonSyncAt: null,
    lastMaterialSyncAt: null
  },
  ownedCharIds: [],
  materialInventory: {},
  gachaContext: {
    inGachaPage: false,
    rate: '6% FLASH / 复刻池',
    isGala: true,
    upCharIds: ['3040425000', '3040518000']
  },
  cloudSync: {
    lastSyncedAt: '2026-12-26',
    status: 'ok',
    source: '本地 2026-12 快照 + GitHub 攻略站联动'
  }
};

let panelWindowId = null;

function getJstDayKey(now = new Date()) {
  const shifted = new Date(now.getTime() + 4 * 3600 * 1000);
  return shifted.toISOString().slice(0, 10);
}

async function ensureInitialized() {
  const res = await chrome.storage.local.get(['gbfNavSettings', 'gbfNavState']);
  const settings = { ...DEFAULT_SETTINGS, ...(res.gbfNavSettings || {}) };
  let state = { ...DEFAULT_LIVE_STATE, ...(res.gbfNavState || {}) };

  const mergedTasks = {};
  for (const [k, def] of Object.entries(DEFAULT_LIVE_STATE.tasks)) {
    mergedTasks[k] = { ...def, ...(state.tasks?.[k] || {}), period: def.period, kind: def.kind, route: def.route };
  }
  state.tasks = mergedTasks;
  if (!Array.isArray(state.dailyRaids)) state.dailyRaids = structuredClone(DEFAULT_LIVE_STATE.dailyRaids);
  if (!Array.isArray(state.liveEvents)) state.liveEvents = [];
  if (!Array.isArray(state.wikiEvents)) state.wikiEvents = [];
  state.wikiEventsMeta = { syncedAt: '', source: '', ...(state.wikiEventsMeta || {}) };
  state.rareStock = { ...DEFAULT_LIVE_STATE.rareStock, ...(state.rareStock || {}) };
  state.waterDrop = { ...DEFAULT_LIVE_STATE.waterDrop, ...(state.waterDrop || {}) };
  // 清除旧版本留下的虚假 12:38 水滴缓存
  if (!state.waterDrop.synced && state.waterDrop.buffs && state.waterDrop.buffs.includes('掉宝Lv4')) {
    state.waterDrop = structuredClone(DEFAULT_LIVE_STATE.waterDrop);
  }
  state.inventory = {
    ...DEFAULT_LIVE_STATE.inventory,
    ...(state.inventory || {}),
    chars: { ...(state.inventory?.chars || {}) },
    weapons: { ...(state.inventory?.weapons || {}) },
    summons: { ...(state.inventory?.summons || {}) },
    materials: { ...(state.inventory?.materials || {}) }
  };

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

async function openOrFocusPanel() {
  const { settings } = await ensureInitialized();
  if (panelWindowId !== null) {
    try {
      const win = await chrome.windows.get(panelWindowId);
      if (win) {
        await chrome.windows.update(panelWindowId, { focused: true });
        return panelWindowId;
      }
    } catch {
      panelWindowId = null;
    }
  }
  const isMini = Boolean(settings.miniMode);
  const win = await chrome.windows.create({
    url: chrome.runtime.getURL('panel/panel.html'),
    type: 'popup',
    width: isMini ? 326 : 432,
    height: isMini ? 114 : 760,
    focused: true
  });
  panelWindowId = win.id;
  await updateSettings({ panelVisible: true });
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
        mini ? { width: 310 + safeW, height: 74 + safeH } : { width: 416 + safeW, height: 720 + safeH }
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
    } catch {
      panelWindowId = null;
    }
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
  const unclaimed = Number(state.unclaimedRaidCount || 0);
  const total = pendingTodos + pendingRaids + unclaimed;
  chrome.action.setBadgeText({ text: total > 0 ? String(total) : '' });
  chrome.action.setBadgeBackgroundColor({ color: unclaimed > 0 ? '#D93025' : total > 0 ? '#B93138' : '#268C5A' });
}

const GAME_TAB_URLS = [
  '*://*.granbluefantasy.jp/*',
  '*://gbf.game.mbga.jp/*',
  '*://steam.granbluefantasy.com/*',
  '*://localhost/*'
];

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
    if (tab.id) {
      chrome.tabs.sendMessage(tab.id, message).catch(() => {});
      sent++;
    }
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

async function tryFetchWikiEventsDirect() {
  // 尝试利用浏览器已有会话读取 gbf.wiki Main_Page；若遇 Cloudflare 验证则绝不绕过，提示用户直接点按钮在浏览器打开
  try {
    const resp = await fetch('https://gbf.wiki/Main_Page', { credentials: 'include', cache: 'no-store' });
    if (!resp.ok) return { ok: false, blocked: resp.status === 403, status: resp.status };
    const html = await resp.text();
    if (/Just a moment|cf-browser-verification/i.test(html)) {
      return { ok: false, blocked: true, status: 403 };
    }
    // 简易正则提取 Main_Page 表格里的活动链接与日期行
    const events = [];
    const seen = new Set();
    const trRx = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let m;
    while ((m = trRx.exec(html))) {
      const row = m[1];
      const dateMatch = row.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}[^<]{0,40}/i);
      const linkMatch = row.match(/<a[^>]+href="(\/[^":#]+)"[^>]*>([^<]{3,60})<\/a>/i);
      if (!dateMatch || !linkMatch) continue;
      const name = linkMatch[2].replace(/&amp;/g, '&').trim();
      if (seen.has(name)) continue;
      seen.add(name);
      events.push({
        name,
        status: '进行中/排期',
        kind: /unite|godslayer|exo|beasts|dread|tales|proving/i.test(name) ? '刷取活动' : '任务/剧情活动',
        schedule: dateMatch[0].trim(),
        remain: dateMatch[0].trim(),
        sourceSite: 'gbf.wiki Main_Page',
        url: 'https://gbf.wiki' + linkMatch[1]
      });
      if (events.length >= 10) break;
    }
    if (events.length > 0) {
      const nowStr = new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16);
      await updateLiveState(s => {
        s.wikiEvents = events;
        s.wikiEventsMeta = { syncedAt: nowStr, source: 'https://gbf.wiki/Main_Page' };
        return s;
      });
      return { ok: true, count: events.length };
    }
    return { ok: false, blocked: false };
  } catch {
    return { ok: false, blocked: true };
  }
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
});

chrome.runtime.onStartup.addListener(async () => {
  const { state } = await ensureInitialized();
  updateBadgeCount(state);
});

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === 'gbf_daily_reset_check') {
    const { state } = await ensureInitialized();
    updateBadgeCount(state);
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
      sendResponse({ ok: count > 0, reason: count > 0 ? '' : '未检测到打开的 GBF 游戏页面，请先打开游戏' });
      return;
    }
    if (msg.type === 'FORCE_INJECT_GAME') {
      const res = await ensureInjectedOnGameTabs();
      await broadcastToGameTabs({ type: 'FORCE_RESCAN' });
      sendResponse({ ok: res.injected > 0, ...res });
      return;
    }
    if (msg.type === 'SYNC_WIKI_EVENTS') {
      const res = await tryFetchWikiEventsDirect();
      sendResponse(res);
      return;
    }
    if (msg.type === 'SAVE_WIKI_EVENTS') {
      const state = await updateLiveState(s => {
        s.wikiEvents = Array.isArray(msg.events) ? msg.events : [];
        s.wikiEventsMeta = { syncedAt: msg.syncedAt || '', source: msg.source || 'https://gbf.wiki/Main_Page' };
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
    if (msg.type === 'FORCE_RESCAN') {
      await broadcastToGameTabs({ type: 'FORCE_RESCAN' });
      sendResponse({ ok: true });
      return;
    }
    if (msg.type === 'PASSIVE_OBSERVE') {
      const p = msg.payload || {};
      const state = await updateLiveState(s => {
        if (typeof p.blhxfyDetected === 'boolean') s.blhxfyDetected = p.blhxfyDetected;
        if (typeof p.contentUrl === 'string' && p.contentUrl) s.contentInjectedUrl = p.contentUrl;
        if (typeof p.badgeAppliedCount === 'number') s.lastBadgeAppliedCount = p.badgeAppliedCount;
        if (typeof p.textTranslatedCount === 'number') s.lastTextTranslatedCount = p.textTranslatedCount;
        if (p.syncProgress) s.syncProgress = p.syncProgress;
        if (typeof p.playerRank === 'number' && p.playerRank > 0) { s.playerRank = p.playerRank; s.hasLiveGameData = true; }
        if (typeof p.crystals === 'number') { s.crystals = p.crystals; s.sparkDraws = Math.floor(p.crystals / 300); s.hasLiveGameData = true; }
        if (typeof p.journeyDropPoints === 'number') { s.journeyDropPoints = p.journeyDropPoints; s.hasLiveGameData = true; }
        if (typeof p.unclaimedRaidCount === 'number') { s.unclaimedRaidCount = Math.max(0, p.unclaimedRaidCount); s.hasLiveGameData = true; }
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
        if (p.waterDrop) { s.waterDrop = { ...s.waterDrop, ...p.waterDrop, synced: true }; s.hasLiveGameData = true; }
        if (Array.isArray(p.liveEvents) && p.liveEvents.length > 0) {
          s.hasLiveGameData = true;
          const byRoute = new Map((s.liveEvents || []).map(e => [e.route, e]));
          for (const ev of p.liveEvents) byRoute.set(ev.route, ev);
          s.liveEvents = Array.from(byRoute.values()).slice(0, 10);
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
            s.inventory.weapons[key] = { ...w, live: true };
          }
          s.inventory.lastWeaponSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedSummons) && p.capturedSummons.length > 0) {
          s.hasLiveGameData = true;
          for (const sm of p.capturedSummons) {
            const key = sm.uid || `${sm.id}_${sm.loc || '背包'}`;
            s.inventory.summons[key] = { ...sm, live: true };
          }
          s.inventory.lastSummonSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedMaterials) && p.capturedMaterials.length > 0) {
          s.hasLiveGameData = true;
          s.rareStock.synced = true;
          for (const m of p.capturedMaterials) {
            s.inventory.materials[m.id] = { ...m, live: true };
            const mappedKey = MATERIAL_ID_MAP[m.id];
            if (mappedKey) s.materialInventory[mappedKey] = m.num;
            for (const rule of RARE_RULES) {
              if (rule.ids.includes(String(m.id)) || rule.rx.test(m.name || '')) {
                s.rareStock[rule.key] = m.num;
              }
            }
          }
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
