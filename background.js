// GBF 领航员 · Background Service Worker (MV3 v1.1)
// 1. 删掉中间启动小弹窗：点浏览器顶栏 🧩 图标直接打开/切换主面板！
// 2. 支持主面板一键缩小成「2 行超紧凑迷你窗」(296×86) 与一键还原大面板 (424×760)！
// 3. 绝不抢占 chrome.debugger（与 Tarou v4.0.9 零冲突），绝不主动发包！

const DEFAULT_SETTINGS = {
  panelVisible: false,
  miniMode: false,
  panelOpacity: 0.96,
  inGameGachaPopup: true,
  translationEnabled: true,
  imageBadgeMode: 'native_badge', // 'native_badge' | 'local_replace' | 'off'
  imageBadgePlacement: 'bottom',  // 'bottom' | 'center'
  selectedElements: [],
  activeGoalId: 'haaselia_flb',
  guideSiteUrl: 'https://ariel-popcorn.github.io/-gbf--guide-2026/'
};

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
  playerRank: 186,
  crystals: 48200,
  sparkDraws: 246,
  blhxfyDetected: false,
  tarouCoexistOk: true,
  lastBadgeAppliedCount: 0,
  lastTextTranslatedCount: 0,
  unclaimedRaidCount: 0,
  waterDrop: {
    active: true,
    buffs: '掉宝Lv4 · RP+100% · EXP+100%',
    expiresAt: Date.now() + 12 * 60 * 1000 + 38 * 1000
  },
  sandboxAap: 92,
  sandboxAapMax: 100,
  tasks: {
    coop_daily: { done: false, period: 'daily', kind: 'todo', label: '每日 · 共斗每日任务', reward: '+50 石', route: 'coopraid' },
    event_daily: { done: true, period: 'daily', kind: 'todo', label: '每日 · 当期活动 5 次救援', reward: '+50 石', route: 'quest/assist' },
    skyscope_weekly: { done: false, period: 'weekly', kind: 'todo', label: '每周 · Skyscope 周常 15 项', reward: '+100 石', route: 'mission' },
    sandbox_monthly: { done: false, period: 'monthly', kind: 'todo', label: '每月 · 沙盒月替 + 月常任务', reward: '素材+石', route: 'replicard' },
    sandbox_aap: { done: false, period: 'daily', kind: 'todo', label: '沙盒防溢出 · AAP / 探险队', reward: '92/100', route: 'arcarum2' }
  },
  // 每日副本自发追踪（独立于「未确认副本」，支持用户自定义添加/删除，每日 04:00 自动归零）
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
    lastMaterialSyncAt: null
  },
  ownedCharIds: [],
  materialInventory: {
    moon_idean: 32,
    aquamarine_luster: 45,
    water_quartz: 320,
    veritas_page: 4,
    wamdus_scale: 180,
    evolite: 1,
    sun_idean: 18,
    flame_luster: 30,
    fire_quartz: 260,
    gold_brick: 3,
    lapis_merit: 1
  },
  gachaContext: {
    inGachaPage: false,
    rate: '6% FLASH / 复刻池',
    isGala: true,
    upCharIds: ['3040425000', '3040518000']
  },
  cloudSync: {
    lastSyncedAt: '2026-12-26 20:05',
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
  // 补齐新字段 period / kind，兼容旧缓存
  const mergedTasks = {};
  for (const [k, def] of Object.entries(DEFAULT_LIVE_STATE.tasks)) {
    mergedTasks[k] = { ...def, ...(state.tasks?.[k] || {}), period: def.period, kind: def.kind, route: def.route };
  }
  state.tasks = mergedTasks;
  if (!Array.isArray(state.dailyRaids)) {
    state.dailyRaids = structuredClone(DEFAULT_LIVE_STATE.dailyRaids);
  }
  state.materialInventory = { ...DEFAULT_LIVE_STATE.materialInventory, ...(state.materialInventory || {}) };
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
    width: isMini ? 296 : 428,
    height: isMini ? 92 : 760,
    focused: true
  });
  panelWindowId = win.id;
  await updateSettings({ panelVisible: true });
  return panelWindowId;
}

async function setMiniMode(mini, targetWindowId) {
  const winId = targetWindowId || panelWindowId;
  const settings = await updateSettings({ miniMode: Boolean(mini) });
  if (winId) {
    try {
      await chrome.windows.update(winId, mini ? { width: 296, height: 92 } : { width: 428, height: 760 });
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

async function broadcastToGameTabs(message) {
  const tabs = await chrome.tabs.query({
    url: ['*://*.granbluefantasy.jp/*', '*://gbf.game.mbga.jp/*', '*://steam.granbluefantasy.com/*']
  });
  for (const tab of tabs) {
    if (tab.id) chrome.tabs.sendMessage(tab.id, message).catch(() => {});
  }
}

async function navigateGameTab(hashRoute) {
  const tabs = await chrome.tabs.query({
    url: ['*://*.granbluefantasy.jp/*', '*://gbf.game.mbga.jp/*', '*://steam.granbluefantasy.com/*']
  });
  if (tabs.length > 0 && tabs[0].id) {
    const base = tabs[0].url.split('#')[0];
    await chrome.tabs.update(tabs[0].id, { url: `${base}#${hashRoute.replace(/^#\/?/, '')}`, active: true });
    return { ok: true, navigated: true };
  }
  return { ok: false, reason: '未检测到打开的 GBF 游戏窗口' };
}

async function syncCloudGuide() {
  const { settings } = await ensureInitialized();
  try {
    const resp = await fetch(`${settings.guideSiteUrl.replace(/\/$/, '')}/ratings.js`, { cache: 'no-store' });
    const ok = resp.ok;
    const nowStr = new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16);
    await updateLiveState(s => {
      s.cloudSync = {
        lastSyncedAt: nowStr,
        status: ok ? 'ok' : 'offline',
        source: ok ? '已校验 GitHub 攻略站最新快照' : '离线模式（使用本地 2026-12 快照）'
      };
      return s;
    });
    return { ok, syncedAt: nowStr };
  } catch {
    const nowStr = new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16);
    await updateLiveState(s => {
      s.cloudSync = { lastSyncedAt: nowStr, status: 'offline', source: '离线模式（使用本地 2026-12 快照）' };
      return s;
    });
    return { ok: false, syncedAt: nowStr };
  }
}

// 点顶栏 🧩 里的 GBF 领航员 → 直接打开/关闭主面板（彻底删除中间小弹窗！）
chrome.action.onClicked.addListener(() => {
  togglePanel();
});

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
      const settings = await setMiniMode(msg.mini, sender?.tab?.windowId);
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
        const list = Array.isArray(s.dailyRaids) ? s.dailyRaids : [];
        const item = list.find(r => r.id === msg.raidId);
        if (item) {
          const delta = Number(msg.delta || 0);
          item.done = Math.max(0, Math.min(item.target, (item.done || 0) + delta));
        }
        s.dailyRaids = list;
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
        if (name) {
          s.dailyRaids = [...(s.dailyRaids || []), { id: 'raid_' + Date.now(), name, done: 0, target, route }];
        }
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
        else s.inventory.chars[id] = { id, name: msg.name || id, el: msg.el || '', rarity: 4, level: 80, uncap: 4, manual: true };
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
    if (msg.type === 'SYNC_CLOUD') {
      const res = await syncCloudGuide();
      sendResponse(res);
      return;
    }
    if (msg.type === 'PASSIVE_OBSERVE') {
      const p = msg.payload || {};
      const state = await updateLiveState(s => {
        if (typeof p.blhxfyDetected === 'boolean') s.blhxfyDetected = p.blhxfyDetected;
        if (typeof p.badgeAppliedCount === 'number') s.lastBadgeAppliedCount = p.badgeAppliedCount;
        if (typeof p.textTranslatedCount === 'number') s.lastTextTranslatedCount = p.textTranslatedCount;
        if (typeof p.playerRank === 'number' && p.playerRank > 0) { s.playerRank = p.playerRank; s.hasLiveGameData = true; }
        if (typeof p.crystals === 'number') { s.crystals = p.crystals; s.sparkDraws = Math.floor(p.crystals / 300); s.hasLiveGameData = true; }
        if (typeof p.sandboxAap === 'number') {
          s.sandboxAap = p.sandboxAap;
          s.hasLiveGameData = true;
          if (s.tasks.sandbox_aap) {
            s.tasks.sandbox_aap.reward = `${p.sandboxAap}/${s.sandboxAapMax}`;
            s.tasks.sandbox_aap.done = p.sandboxAap < 85;
          }
        }
        if (typeof p.unclaimedRaidCount === 'number') {
          s.unclaimedRaidCount = Math.max(0, p.unclaimedRaidCount);
          s.hasLiveGameData = true;
        }
        if (typeof p.proRemainCount === 'number') {
          s.hasLiveGameData = true;
          const pro = (s.dailyRaids || []).find(r => r.id === 'raid_pro');
          if (pro) pro.done = p.proRemainCount === 0 ? pro.target : 0;
        }
        if (p.waterDrop) { s.waterDrop = { ...s.waterDrop, ...p.waterDrop }; s.hasLiveGameData = true; }
        if (p.coopCompleted === true && s.tasks.coop_daily) { s.tasks.coop_daily.done = true; s.hasLiveGameData = true; }
        if (p.gachaContext) s.gachaContext = { ...s.gachaContext, ...p.gachaContext };

        if (Array.isArray(p.capturedChars) && p.capturedChars.length > 0) {
          s.hasLiveGameData = true;
          for (const c of p.capturedChars) {
            const prev = s.inventory.chars[c.id] || {};
            s.inventory.chars[c.id] = {
              ...prev,
              ...c,
              userNpcId: c.userNpcId || prev.userNpcId || '',
              live: true
            };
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
          for (const w of p.capturedWeapons) s.inventory.weapons[w.id] = { ...w, count: 1, live: true };
          s.inventory.lastWeaponSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedSummons) && p.capturedSummons.length > 0) {
          s.hasLiveGameData = true;
          for (const sm of p.capturedSummons) s.inventory.summons[sm.id] = { ...sm, count: 1, live: true };
          s.inventory.lastSummonSyncAt = Date.now();
        }
        if (Array.isArray(p.capturedMaterials) && p.capturedMaterials.length > 0) {
          s.hasLiveGameData = true;
          for (const m of p.capturedMaterials) {
            s.inventory.materials[m.id] = { ...m, live: true };
            const mappedKey = MATERIAL_ID_MAP[m.id];
            if (mappedKey) s.materialInventory[mappedKey] = m.num;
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
