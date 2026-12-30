// GBF 领航员 · Content Script v2.0.0（精简纯净版）
// 已按用户要求彻底移除自定义图片角标，保留：
//   1. 页面主世界实时采集与登录静默自动同步（无需每次登录手动注入）
//   2. 2026 缺漏文本补翻（配合内置 BLHXFY v2.9.5）
//   3. 情境卡池弹窗（仅进 /#gacha 时弹出）
//   4. 自动探索突破助手（仅进 /#expedition/party 时弹出）
(() => {
  if (window.__GBF_NAV_CONTENT_LOADED__) return;
  window.__GBF_NAV_CONTENT_LOADED__ = true;

  const CAT = window.GBF_NAV_CATALOG || {};
  const I18N = window.GBF_I18N_ZH || { gap2026: [], baseUi: [] };
  let settings = {
    translationEnabled: true,
    autoSyncOnLogin: true,
    inGameGachaPopup: true,
    panelOpacity: 0.96
  };
  let liveState = {};
  let autoSyncTriggeredInSession = false;
  let gachaHost = null;
  let gachaDismissedForHash = '';
  let expHost = null;
  let expDismissedForHash = '';

  // 1. 注入主世界只读监听与实时采集器（带版本号支持热替换升级，重载插件无需重启游戏页！）
  function injectPassiveEngine() {
    try {
      const s = document.createElement('script');
      s.src = chrome.runtime.getURL('inject_passive.js') + '?v=2.4.0';
      s.onload = () => s.remove();
      (document.head || document.documentElement).appendChild(s);
    } catch {}
  }
  injectPassiveEngine();

  const seenStorageCmdIds = new Set();
  function dispatchPassiveCmd(cmd, req, cmdId) {
    const id = cmdId || `cs_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    if (seenStorageCmdIds.has(id)) return;
    seenStorageCmdIds.add(id);
    window.postMessage({ source: 'GBF_NAV_CMD', cmdId: id, cmd, req }, '*');
  }

  function maybeTriggerAutoSyncOnLogin() {
    if (autoSyncTriggeredInSession || settings.autoSyncOnLogin === false) return;
    const inv = liveState.inventory || {};
    const lastFull = Number(inv.lastFullAutoSyncAt || 0);
    const schemaVer = Number(inv.syncSchemaVersion || 0);
    const hasEmpty = Object.keys(inv.chars || {}).length === 0 || Object.keys(inv.weapons || {}).length === 0 || Object.keys(inv.summons || {}).length === 0;
    const stale = (Date.now() - lastFull) > 6 * 3600 * 1000;
    if (schemaVer < 3 || hasEmpty || stale) {
      autoSyncTriggeredInSession = true;
      setTimeout(() => {
        dispatchPassiveCmd('RUN_FULL_SYNC', {}, `auto_${Date.now()}`);
      }, 2200);
    }
  }

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.source !== 'GBF_NAV_PASSIVE') return;
    const p = ev.data.payload || {};
    if (p.gameSessionReady) {
      maybeTriggerAutoSyncOnLogin();
      return;
    }
    if (p.liveFilterResult) {
      chrome.runtime.sendMessage({ type: 'LIVE_FILTER_RESULT', result: p.liveFilterResult }).catch(() => {});
      return;
    }
    chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload: p }).catch(() => {});
  });

  // 2. 2025-2026 缺漏新词文本补翻（轻量非侵入，绝不破坏 BLHXFY）
  function applyTextTranslation(root = document.body) {
    if (!settings.translationEnabled || !root) return 0;
    const dict = I18N.gap2026 || [];
    if (!dict.length) return 0;

    let hitCount = 0;
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    let node;
    while ((node = walker.nextNode())) {
      const parent = node.parentElement;
      if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(parent.tagName)) continue;
      if (parent.closest('#gbf-nav-gacha-host, #gbf-nav-exp-host')) continue;
      const orig = node.nodeValue;
      if (!orig || orig.trim().length < 2) continue;
      if (!/[\u3040-\u30ff\u4e00-\u9faf]/.test(orig)) continue;
      let next = orig;
      for (const [jp, zh] of dict) {
        if (next.includes(jp)) next = next.split(jp).join(zh);
      }
      if (next !== orig) {
        node.nodeValue = next;
        hitCount++;
      }
    }
    return hitCount;
  }

  // 3. 情境卡池弹窗（仅进入 /#gacha 时滑出，100% 展示真实读取到的当期 UP 角色/武器/召唤石，绝无写死假数据！）
  function removeGachaPopup() {
    if (gachaHost) { gachaHost.remove(); gachaHost = null; }
  }

  function renderGachaContextPopup() {
    const hash = location.hash || '';
    const isGacha = /^#\/?gacha\b/i.test(hash);
    if (!isGacha || !settings.inGameGachaPopup || gachaDismissedForHash === hash) {
      removeGachaPopup();
      return;
    }

    if (!gachaHost) {
      gachaHost = document.createElement('div');
      gachaHost.id = 'gbf-nav-gacha-host';
      gachaHost.style.cssText = 'position:fixed;right:10px;bottom:14px;z-index:2147483640;width:316px;';
      gachaHost.attachShadow({ mode: 'open' });
      document.body.appendChild(gachaHost);
    }

    const shadow = gachaHost.shadowRoot;
    const gl = liveState.gachaLive || {};
    const ownedCharSet = new Set(Object.keys(liveState.inventory?.chars || {}));
    const ownedWeapIds = new Set(Object.values(liveState.inventory?.weapons || {}).map(w => String(w.id)));
    const ownedSummIds = new Set(Object.values(liveState.inventory?.summons || {}).map(s => String(s.id)));
    const upList = Array.isArray(gl.upItems) ? gl.upItems : [];

    const checkOwned = (it) => {
      if (it.kind === 'char') return (it.id && ownedCharSet.has(String(it.id))) || (it.weaponId && ownedWeapIds.has(String(it.weaponId)));
      if (it.kind === 'weapon') return it.id && ownedWeapIds.has(String(it.id));
      if (it.kind === 'summon') return it.id && ownedSummIds.has(String(it.id));
      return false;
    };

    const itemsHtml = upList.length > 0
      ? upList.slice(0, 4).map(it => {
          const has = checkOwned(it);
          const kindLbl = it.kind === 'char' ? '角色' : it.kind === 'summon' ? '召唤' : '武器';
          const tag = has ? '已持有·跳过' : gl.isGala ? '6%未持有' : '3%慎抽';
          const color = has ? '#9eb0c4' : gl.isGala ? '#7af0b3' : '#e5c372';
          return `
            <div class="card">
              <div style="flex:1;min-width:0;">
                <div class="title" style="color:${color}">[${tag}] [${kindLbl}] ${it.name}</div>
                <div class="meta">${it.weaponName ? `解放武：${it.weaponName} · ` : ''}${it.rate ? `当期概率 ${it.rate}` : '当期 UP'}</div>
              </div>
            </div>
          `;
        }).join('')
      : `<div class="meta" style="padding:4px 0;">${gl.captured ? '已读到当期卡池，正在拉取真实概率表（或点一下游戏内「出现概率」立即捕获）...' : '正在监听当期卡池 /gacha/list 真实 UP 角色/武器/召唤石...'}</div>`;

    const adviceLine = !gl.captured
      ? '等待读取真实卡池数据'
      : gl.isGala
        ? `● ${gl.rateLabel || '6% FES 池'} · ${gl.bannerName || ''}`
        : `● ${gl.rateLabel || '3% 复刻/普通池'} · 非百六池通常建议观望`;

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; border-radius: 0; }
        .wrap {
          background: rgba(14, 19, 29, ${Number(settings.panelOpacity ?? 0.96)});
          border: 1px solid #c8a252; box-shadow: 0 10px 28px rgba(0,0,0,0.85);
          color: #faf5f2; font-family: 'Google Sans Flex','Sarasa UI SC','Microsoft YaHei UI',sans-serif; font-size: 11px;
        }
        .head { display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:#1a2b42; border-bottom:1px solid #c8a252; color:#e5c372; font-weight:700; }
        .body { padding:8px 10px; display:flex; flex-direction:column; gap:6px; }
        .card { display:flex; gap:8px; align-items:center; padding:5px 7px; background:#131c29; border:1px solid #2b3d57; border-left:3px solid #c8a252; }
        .title { font-weight:700; font-size:11px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
        .meta { color:#9eb0c4; font-size:10px; margin-top:2px; }
        button { width:100%; padding:5px 8px; cursor:pointer; font-size:10.5px; font-weight:600; background:#233349; border:1px solid #c8a252; color:#e5c372; }
        button.ghost { width:auto; background:#131c29; border-color:#2b3d57; color:#9eb0c4; padding:1px 6px; }
      </style>
      <div class="wrap">
        <div class="head">
          <span>[实盘卡池] 当期真实 UP 评估（共 ${upList.length} 项）</span>
          <button id="closeBtn" class="ghost">×</button>
        </div>
        <div class="body">
          <div style="color:${gl.isGala ? '#7af0b3' : '#e5c372'};font-weight:600;">${adviceLine}</div>
          ${itemsHtml}
          <button id="openPanelBtn">展开全部 UP 详情 & Box 匹配建议</button>
        </div>
      </div>
    `;
    shadow.getElementById('closeBtn').addEventListener('click', () => { gachaDismissedForHash = hash; removeGachaPopup(); });
    shadow.getElementById('openPanelBtn').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'OPEN_PANEL' }).catch(() => {}); });
  }

  // 4. 自动探索部队编成助手（仅进 #expedition/party 时自动出现）
  function removeExpeditionOverlay() {
    if (expHost) { expHost.remove(); expHost = null; }
  }

  function isLikelyCapped(level, rarity, maxLevel) {
    if (maxLevel && level >= maxLevel) return true;
    const caps = rarity === 4 ? [40, 50, 60, 70, 80, 90] : rarity === 3 ? [30, 40, 50, 60] : [20, 30, 40, 50];
    return caps.includes(Number(level));
  }

  function readLiveExpeditionDom() {
    const cards = Array.from(document.querySelectorAll('#prt-npc .btn-npc'));
    const invByMaster = liveState.inventory?.chars || {};
    const expApi = Array.isArray(liveState.inventory?.expeditionParty) ? liveState.inventory.expeditionParty : [];
    const results = [];

    cards.forEach((card, idx) => {
      const txt = (card.textContent || '').trim();
      const lvMatch = txt.match(/Lv\.?\s*(\d+)/i);
      const img = card.querySelector('img[src]');
      const imgSrc = img ? (img.getAttribute('src') || '') : '';
      const idMatch = imgSrc.match(/(30\d{8})/);
      const masterId = idMatch ? idMatch[1] : (expApi[idx]?.id || '');
      const cached = (masterId && invByMaster[masterId]) || expApi[idx] || {};
      const level = lvMatch ? Number(lvMatch[1]) : Number(cached.level || 0);
      const rarity = masterId ? (masterId.startsWith('304') ? 4 : masterId.startsWith('303') ? 3 : 2) : Number(cached.rarity || 4);
      const maxLevel = Number(cached.maxLevel || 0);
      const uncap = Number(cached.uncap ?? 0);
      const maxUncap = Number(cached.maxUncap ?? (rarity === 4 ? 4 : rarity === 3 ? 3 : 2));
      const userNpcId = card.getAttribute('data-npc-id') || card.getAttribute('data-param-id') || cached.userNpcId || '';
      const maxedAll = maxLevel > 0 && level >= maxLevel && uncap >= maxUncap;
      const needUncap = !maxedAll && isLikelyCapped(level, rarity, maxLevel);
      results.push({
        slot: idx + 1, masterId, userNpcId,
        name: cached.name || (masterId ? `角色 ${masterId}` : `第 ${idx + 1} 位`),
        level, maxLevel, rarity, needUncap, maxedAll
      });
    });

    if (results.length === 0 && expApi.length > 0) {
      expApi.forEach((c, idx) => {
        const maxedAll = c.maxLevel > 0 && c.level >= c.maxLevel && c.uncap >= c.maxUncap;
        const needUncap = !maxedAll && isLikelyCapped(c.level, c.rarity, c.maxLevel);
        results.push({
          slot: idx + 1, masterId: c.id, userNpcId: c.userNpcId || '',
          name: c.name || c.id, level: c.level, maxLevel: c.maxLevel, rarity: c.rarity, needUncap, maxedAll
        });
      });
    }
    return results;
  }

  function renderExpeditionOverlay() {
    const hash = location.hash || '';
    const isExp = /^#\/?expedition\/party\b/i.test(hash);
    if (!isExp || expDismissedForHash === hash) {
      removeExpeditionOverlay();
      return;
    }

    const currentParty = readLiveExpeditionDom();
    const allOwned = Object.values(liveState.inventory?.chars || {});
    const recCandidates = allOwned
      .filter(c => Number(c.level || 1) < Number(c.maxLevel || (c.rarity === 4 ? 80 : 60)))
      .sort((a, b) => (b.rarity || 0) - (a.rarity || 0) || (a.level || 0) - (b.level || 0))
      .slice(0, 4);

    if (!expHost) {
      expHost = document.createElement('div');
      expHost.id = 'gbf-nav-exp-host';
      expHost.style.cssText = 'position:fixed;left:8px;right:8px;bottom:8px;z-index:2147483640;max-width:360px;margin:0 auto;';
      expHost.attachShadow({ mode: 'open' });
      document.body.appendChild(expHost);
    }

    const shadow = expHost.shadowRoot;
    const rarityLabel = (r) => r === 4 ? 'SSR' : r === 3 ? 'SR' : 'R';

    const partyRows = currentParty.length > 0
      ? currentParty.map(m => {
          const statusHtml = m.maxedAll
            ? '<span class="tag warn">已满级·浪费经验</span>'
            : m.needUncap
              ? '<span class="tag cap">卡上限·需突破</span>'
              : '<span class="tag ok">可吃经验 ✓</span>';
          const uncapRoute = m.userNpcId ? `evolution/npc/confirm/${m.userNpcId}` : 'evolution/npc/base';
          const btnText = m.userNpcId ? '直达突破↗' : '去突破列表↗';
          return `
            <div class="row">
              <div class="row-l">
                <span class="slot">#${m.slot}</span>
                <span class="name">${m.name}</span>
                <span class="lv">${rarityLabel(m.rarity)} Lv${m.level || '?'}</span>
                ${statusHtml}
              </div>
              ${(m.needUncap || m.maxedAll) ? `<button class="btn-go" data-jump="${uncapRoute}">${btnText}</button>` : ''}
            </div>
          `;
        }).join('')
      : '<div class="hint">正在读取当前探索队伍角色...</div>';

    const recRows = recCandidates.length > 0
      ? recCandidates.map(c => {
          const uncapRoute = c.userNpcId ? `evolution/npc/confirm/${c.userNpcId}` : 'evolution/npc/base';
          return `
            <div class="rec-chip">
              <span class="name">${c.name}</span>
              <span class="lv">${rarityLabel(c.rarity)} Lv${c.level}/${c.maxLevel || 80}</span>
              <button class="btn-mini" data-jump="${uncapRoute}">突破↗</button>
            </div>
          `;
        }).join('')
      : `<div class="hint">尚未录入角色仓库：打开一次 <button class="btn-mini" data-jump="list">/#list↗</button> 即可自动推荐！</div>`;

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; border-radius: 0; }
        .wrap { background: rgba(14, 19, 29, 0.96); border: 1px solid #c8a252; box-shadow: 0 8px 24px rgba(0,0,0,0.88); color: #faf5f2; font-family: 'Google Sans Flex','Sarasa UI SC','Microsoft YaHei UI',sans-serif; font-size: 11px; }
        .head { display:flex; justify-content:space-between; align-items:center; padding:6px 9px; background:#1a2b42; border-bottom:1px solid #c8a252; color:#e5c372; font-weight:700; }
        .body { padding:7px 9px; display:flex; flex-direction:column; gap:6px; max-height:240px; overflow-y:auto; }
        .sec { font-size:10px; color:#e5c372; border-bottom:1px dashed rgba(200,162,82,0.35); padding-bottom:2px; font-weight:600; }
        .row { display:flex; align-items:center; justify-content:space-between; gap:6px; padding:3px 0; border-bottom:1px solid rgba(43,61,87,0.45); }
        .row-l { display:flex; align-items:center; gap:5px; flex-wrap:wrap; }
        .slot { color:#9eb0c4; font-weight:700; }
        .name { color:#fff5db; font-weight:600; }
        .lv { color:#9eb0c4; font-size:10px; }
        .tag { padding:1px 4px; font-size:9.5px; border:1px solid; }
        .tag.cap { color:#ffd369; border-color:#c8a252; background:rgba(200,162,82,0.16); }
        .tag.warn { color:#ff9494; border-color:#e65252; background:rgba(230,82,82,0.18); }
        .tag.ok { color:#7af0b3; border-color:#38c780; background:rgba(56,199,128,0.14); }
        .rec-grid { display:grid; grid-template-columns:repeat(2,1fr); gap:5px; }
        .rec-chip { display:flex; align-items:center; justify-content:space-between; gap:4px; padding:4px 6px; background:#131c29; border:1px solid #2b3d57; border-left:2px solid #38c780; font-size:10.5px; }
        .btn-go, .btn-mini { cursor:pointer; background:#233349; border:1px solid #c8a252; color:#e5c372; font-size:10px; font-weight:600; padding:2px 6px; white-space:nowrap; }
        .btn-close { cursor:pointer; background:#131c29; border:1px solid #2b3d57; color:#9eb0c4; padding:1px 6px; font-size:10.5px; }
        .hint { font-size:10.5px; color:#9eb0c4; }
      </style>
      <div class="wrap">
        <div class="head">
          <span>[自动探索助手] 突破提醒 & 推荐练级角色</span>
          <button id="expCloseBtn" class="btn-close">×</button>
        </div>
        <div class="body">
          <div class="sec">① 当前探索 4 人体检（卡上限点右侧一键直达上限解放）</div>
          ${partyRows}
          <div class="sec">② 仓库优先推荐上场吃经验（未满级 SSR 优先）</div>
          <div class="rec-grid">${recRows}</div>
        </div>
      </div>
    `;

    shadow.getElementById('expCloseBtn').addEventListener('click', () => { expDismissedForHash = hash; removeExpeditionOverlay(); });
    shadow.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => { location.hash = '#' + btn.getAttribute('data-jump'); });
    });
  }

  let scanTimer = null;
  function classifyDomEvent(href, alt) {
    const s = `${href} ${alt}`;
    if (/godslayer|神滅|神灭/i.test(s)) return '神灭战';
    if (/teamraid|古戦場|古战场|团战/i.test(s)) return '古战场';
    if (/advent|四象/i.test(s)) return '四象降临';
    if (/teamforce|ドレッド/i.test(s)) return '公会战';
    if (/revival|復刻|复刻/i.test(s)) return '复刻活动';
    if (/treasureraid|ストーリー|剧情/i.test(s)) return '剧情活动';
    if (/mission|skyscope|任务/i.test(s)) return '任务活动';
    if (/campaign|半額|减半|转盘/i.test(s)) return '减半庆典';
    return '刷取活动';
  }

  function parseDomRemainToEndMs(text) {
    const t = String(text || '');
    const now = Date.now();
    let totalMs = 0;
    const dm = t.match(/(?:あと|残り|还剩)\s*(\d+)\s*(?:日|天)/);
    const hm = t.match(/(\d+)\s*(?:時間|小时)/);
    const mm = t.match(/(\d+)\s*(?:分)/);
    if (dm) totalMs += Number(dm[1]) * 86400000;
    if (hm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(hm[1]) * 3600000;
    if (mm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(mm[1]) * 60000;
    return totalMs > 0 ? (now + totalMs) : 0;
  }

  function localizeDomBannerTitle(href, alt, kind) {
    const clean = String(alt || '').replace(/(?:あと|残り)[^]*$/, '').trim();
    if (/[\u4e00-\u9fa5]/.test(clean) && !/[\u3040-\u30ff]/.test(clean) && clean.length >= 2) return clean.slice(0, 28);
    const map = [
      [/godslayer|神滅/i, '神灭战（当期进行中）'],
      [/teamraid|古戦場/i, '决战！星之古战场'],
      [/advent|四象/i, '四象降临'],
      [/teamforce|ドレッド/i, '公会战（勇武讨伐）'],
      [/revival|復刻/i, '复刻剧情活动'],
      [/treasureraid/i, '当期剧情战货活动'],
      [/solotreasure|exo/i, '神灭/讨灭刷取活动'],
      [/mission|skyscope/i, '当期限定任务活动']
    ];
    for (const [rx, zh] of map) if (rx.test(`${href} ${clean}`)) return zh;
    return `${kind}（游戏内进行中）`;
  }

  function detectDomEvents() {
    const hash = location.hash || '';
    if (!/^#\/?(mypage|quest|top|$)/i.test(hash)) return [];
    const found = [];
    const seen = new Set();
    document.querySelectorAll('[data-href*="event/"], .btn-event-banner, .btn-mission-banner').forEach(el => {
      const fullHref = (el.getAttribute('data-href') || '').replace(/^#\/?/, '').replace(/\/+$/, '').trim();
      const mEv = fullHref.match(/^(event\/[^/]+)/i);
      const mSky = fullHref.match(/^(skyscope_campaign\/[^/]+)/i);
      const dedupeKey = mEv ? mEv[1].toLowerCase() : (mSky ? mSky[1].toLowerCase() : fullHref.toLowerCase());
      if (!fullHref || seen.has(dedupeKey) || /^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/|mypage|archive\/|sidestory)/i.test(fullHref)) return;
      seen.add(dedupeKey);
      const img = el.querySelector('img');
      const alt = (img?.getAttribute('alt') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
      const rawTxt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const kind = classifyDomEvent(fullHref, alt);
      found.push({
        name: localizeDomBannerTitle(fullHref, alt, kind),
        kind,
        route: fullHref,
        endMs: parseDomRemainToEndMs(`${alt} ${rawTxt}`)
      });
    });
    return found;
  }

  function scheduleScan() {
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      const textTranslatedCount = applyTextTranslation(document.body);
      renderGachaContextPopup();
      renderExpeditionOverlay();
      const domEvents = detectDomEvents();
      const payload = { textTranslatedCount, contentUrl: location.href };
      if (domEvents.length > 0) payload.liveEvents = domEvents;
      chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload }).catch(() => {});
    }, 240);
  }

  function init() {
    chrome.runtime.sendMessage({ type: 'GET_ALL' }, (res) => {
      if (res && res.ok) {
        settings = { ...settings, ...(res.settings || {}) };
        liveState = res.state || {};
      }
      scheduleScan();
    });

    window.addEventListener('hashchange', () => {
      gachaDismissedForHash = '';
      expDismissedForHash = '';
      scheduleScan();
    });

    const obs = new MutationObserver(() => scheduleScan());
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.gbfNavSettings?.newValue) {
        settings = { ...settings, ...changes.gbfNavSettings.newValue };
        removeGachaPopup();
        scheduleScan();
      }
      if (changes.gbfNavState?.newValue) {
        liveState = changes.gbfNavState.newValue;
        if (/^#\/?gacha\b/i.test(location.hash || '')) renderGachaContextPopup();
        if (/^#\/?expedition\/party\b/i.test(location.hash || '')) renderExpeditionOverlay();
      }
      // Electron / GBF Accelerator Browser 100% 可靠命令总线（绕过 electron_shim 未实现 tabs.sendMessage 的限制！）
      if (changes.gbfNavCmd?.newValue) {
        const c = changes.gbfNavCmd.newValue;
        if (c && c.id && (Date.now() - Number(c.at || 0)) < 20000) {
          if (c.type === 'RUN_FULL_SYNC') dispatchPassiveCmd('RUN_FULL_SYNC', {}, c.id);
          else if (c.type === 'RUN_LIVE_FILTER') dispatchPassiveCmd('RUN_LIVE_FILTER', c.req, c.id);
          else if (c.type === 'FORCE_RESCAN') scheduleScan();
        }
      }
    });

    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg.type === 'PING') {
        sendResponse({ ok: true, url: location.href, ver: '2.4.0' });
        return true;
      }
      if (msg.type === 'SETTINGS_UPDATED' && msg.settings) {
        settings = { ...settings, ...msg.settings };
        removeGachaPopup();
        scheduleScan();
      }
      if (msg.type === 'FORCE_RESCAN') scheduleScan();
      if (msg.type === 'RUN_FULL_SYNC') {
        dispatchPassiveCmd('RUN_FULL_SYNC', {}, msg.cmdId);
      }
      if (msg.type === 'RUN_LIVE_FILTER') {
        dispatchPassiveCmd('RUN_LIVE_FILTER', msg.req, msg.cmdId);
      }
    });
  }

  init();
})();
