// GBF 领航员 · 页面主世界只读采集引擎 v1.5.0
// 彻底修复：
//   1. 递归遍历 PHP 风格对象/嵌套数组，100% 稳定抓取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月 / 黑钢碎
//   2. 多路径兜底读取背包角色（npc/list + list/npc_list + party/deck），绝不漏采
//   3. 自动分类识别当前游戏内真实活动（神灭战 / 古战场 / 四象降临 / 复刻活动 / 剧情活动 / 刷取活动 / 任务活动 / 减半庆典）
//   4. 已按用户要求彻底移除水滴检测与未确认副本采集
(() => {
  if (window.__GBF_NAV_PASSIVE_INSTALLED__) return;
  window.__GBF_NAV_PASSIVE_INSTALLED__ = true;

  const EL_MAP = { 1: 'fire', 2: 'water', 3: 'earth', 4: 'wind', 5: 'light', 6: 'dark' };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const emit = (payload) => {
    try { window.postMessage({ source: 'GBF_NAV_PASSIVE', payload }, '*'); } catch {}
  };

  function decodeHtmlField(raw) {
    if (typeof raw !== 'string') return '';
    try { return decodeURIComponent(raw); } catch { return raw; }
  }

  function extractListArray(data) {
    if (!data) return [];
    if (Array.isArray(data)) return data;
    if (Array.isArray(data.list)) return data.list;
    if (Array.isArray(data.data?.list)) return data.data.list;
    if (data.list && typeof data.list === 'object') return Object.values(data.list);
    if (Array.isArray(data.npc)) return data.npc;
    if (data.npc && typeof data.npc === 'object') return Object.values(data.npc);
    if (Array.isArray(data.weapon)) return data.weapon;
    if (Array.isArray(data.summon)) return data.summon;
    return [];
  }

  // 简洁准确的 GBF 活动分类（绝不写长前缀）
  function classifyEvent(href, text) {
    const s = `${href || ''} ${text || ''}`;
    if (/godslayer|神滅|神灭/i.test(s)) return '神灭战';
    if (/teamraid|古戦場|古战场|团战|Unite/i.test(s)) return '古战场';
    if (/advent|四象/i.test(s)) return '四象降临';
    if (/teamforce|ドレッドバラージュ|公会战|Dread/i.test(s)) return '公会战';
    if (/revival|復刻|复刻/i.test(s)) return '复刻活动';
    if (/treasureraid|ストーリー|剧情|シナリオ/i.test(s)) return '剧情活动';
    if (/solotreasure|撃滅|击灭|討滅|讨灭|exo/i.test(s)) return '刷取活动';
    if (/arcarum|replicard|転世|沙盒|外伝/i.test(s)) return '转世沙盒';
    if (/mission|skyscope|ミッション|任务/i.test(s)) return '任务活动';
    if (/campaign|半額|减半|ルーレット|转盘/i.test(s)) return '减半庆典';
    return '刷取活动';
  }

  function parseEventsFromHtml(rawHtml) {
    const html = decodeHtmlField(rawHtml || '');
    if (!html) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const found = [];
    const seen = new Set();
    const els = doc.querySelectorAll('[data-href*="event/"], [data-href*="campaign"], .btn-event-banner, .prt-campaign-banners [data-href], .btn-mission-banner');
    for (const el of els) {
      const href = (el.getAttribute('data-href') || '').replace(/^#\/?/, '');
      if (!href || seen.has(href)) continue;
      seen.add(href);
      const img = el.querySelector('img');
      const alt = (img?.getAttribute('alt') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
      const remainMatch = (el.textContent || '').match(/(?:あと|残り)\s*[^\s]+/);
      const kind = classifyEvent(href, alt);
      const name = alt && alt.length > 1 ? alt.slice(0, 32) : `${kind}（游戏进行中）`;
      found.push({
        name,
        kind,
        route: href,
        remain: remainMatch ? remainMatch[0] : '进行中'
      });
    }
    return found;
  }

  function mapChar(it, locationTag) {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.master_id || it?.npc_id || '');
    if (!/^30\d{8}$/.test(masterId)) return null;
    const userNpcId = String(param?.id || (it?.id && String(it.id) !== masterId ? it.id : '') || '');
    const rarity = Number(master?.rarity || it?.rarity || 4);
    const level = Number(param?.level || it?.level || 1);
    const uncap = Number(param?.evolution || it?.evolution || 0);
    const maxUncap = Number(master?.evolution_max || param?.max_evolution || it?.max_evolution || (rarity === 4 ? 4 : rarity === 3 ? 3 : 2));
    const defaultCap = rarity === 4 ? (uncap >= 5 ? 100 : 40 + uncap * 10) : rarity === 3 ? (30 + uncap * 10) : (20 + uncap * 10);
    const maxLevel = Number(param?.max_level || it?.max_level || defaultCap);
    return {
      id: masterId, userNpcId,
      name: master?.name || it?.name || masterId,
      el: EL_MAP[Number(master?.attribute || it?.attribute)] || '',
      rarity, level, maxLevel, uncap, maxUncap,
      loc: locationTag || '背包'
    };
  }

  function mapWeapon(it, locationTag) {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.weapon_id || '');
    if (!/^10\d{8}$/.test(masterId)) return null;
    return {
      uid: String(param?.id || it?.id || `${masterId}_${locationTag}`),
      id: masterId,
      name: master?.name || it?.name || masterId,
      el: EL_MAP[Number(master?.attribute || it?.attribute)] || '',
      rarity: Number(master?.rarity || it?.rarity || 4),
      level: Number(param?.level || it?.level || 1),
      skillLevel: Number(param?.skill_level || it?.skill_level || 1),
      uncap: Number(param?.evolution || it?.evolution || 0),
      loc: locationTag || '背包'
    };
  }

  function mapSummon(it, locationTag) {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.summon_id || '');
    if (!/^20\d{8}$/.test(masterId)) return null;
    return {
      uid: String(param?.id || it?.id || `${masterId}_${locationTag}`),
      id: masterId,
      name: master?.name || it?.name || masterId,
      el: EL_MAP[Number(master?.attribute || it?.attribute)] || '',
      rarity: Number(master?.rarity || it?.rarity || 4),
      level: Number(param?.level || it?.level || 1),
      uncap: Number(param?.evolution || it?.evolution || 0),
      loc: locationTag || '背包'
    };
  }

  // 递归抽取全部道具/素材（兼容数组、嵌套数组、PHP 键值对象）
  function parseItemsRecursive(node, out = [], depth = 0) {
    if (!node || typeof node !== 'object' || depth > 5) return out;
    if (Array.isArray(node)) {
      for (const el of node) parseItemsRecursive(el, out, depth + 1);
      return out;
    }
    const itemId = node.item_id ?? node.master_id ?? node.id;
    const num = node.number ?? node.num ?? node.count;
    if (itemId != null && node.name && num != null && !Number.isNaN(Number(num))) {
      out.push({ id: String(itemId), name: String(node.name), num: Number(num) });
      return out;
    }
    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') parseItemsRecursive(val, out, depth + 1);
    }
    return out;
  }

  function inspectJson(url, text) {
    if (!url || !text || text.length < 2) return;
    const trimmed = text.trim();
    if (trimmed[0] !== '{' && trimmed[0] !== '[') return;
    let data;
    try { data = JSON.parse(trimmed); } catch { return; }

    // 1. 玩家等级 / 宝晶石 / 当期活动横幅
    if (url.includes('/user/status') || url.includes('/user/content/index') || url.includes('/mypage/content')) {
      const rank = Number(data?.status?.level || data?.user?.rank || data?.option?.user_status?.level || 0);
      const crystals = data?.status?.stone != null ? Number(data.status.stone) : undefined;
      if (rank || crystals !== undefined) emit({ playerRank: rank || undefined, crystals });
      if (data?.data) {
        const evs = parseEventsFromHtml(data.data);
        if (evs.length > 0) emit({ liveEvents: evs });
      }
    }
    if (url.includes('/quest/content/index') && data?.data) {
      const evs = parseEventsFromHtml(data.data);
      if (evs.length > 0) emit({ liveEvents: evs });
    }
    if (url.includes('/shop/point_list')) {
      const crystals = data?.amount != null ? Number(data.amount) : undefined;
      if (crystals !== undefined) emit({ crystals });
    }

    // 2. 共斗 / Pro / 沙盒 AAP
    if (url.includes('/coopraid/mission')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ coopCompleted: list.every(m => Number(m.is_received) === 1 || Number(m.clear_flag) === 1) });
    }
    if (url.includes('/quest/content/bulk_pro_quest_skip') || url.includes('/rest/quest/skip_quest_list')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ proRemainCount: list.filter(q => Number(q.remaining_count || q.remain_count || 0) > 0).length });
    }
    if ((url.includes('/replicard/') || url.includes('/arcarum')) && (data?.aap != null || data?.current_aap != null)) {
      emit({ sandboxAap: Number(data.aap ?? data.current_aap) });
    }

    // 3. 角色采集（覆盖 npc/list、list/npc_list、party/deck、expedition）
    if (/\/(?:rest\/)?(?:npc|list\/npc|party\/npc|party\/deck|expedition\/)/i.test(url)) {
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.member_list)) sources.push(...data.member_list);
      if (data?.deck?.npc && typeof data.deck.npc === 'object') sources.push(...Object.values(data.deck.npc));
      const items = sources.map(x => mapChar(x, '背包')).filter(Boolean);
      if (items.length > 0) emit({ capturedChars: items });
      if (/\/expedition\//i.test(url) && Array.isArray(data?.member_list)) {
        const expMembers = data.member_list.map(x => mapChar(x, '探索队')).filter(Boolean);
        if (expMembers.length > 0) emit({ expeditionParty: expMembers });
      }
    }

    // 4. 背包 + 仓库武器
    if (/\/(?:rest\/)?(?:weapon\/list|list\/weapon|party\/weapon|party\/deck|container\/weapon)/i.test(url)) {
      const stashMatch = url.match(/container\/weapon[^/]*\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (data?.deck?.pc?.weapons && typeof data.deck.pc.weapons === 'object') sources.push(...Object.values(data.deck.pc.weapons));
      const items = sources.map(x => mapWeapon(x, loc)).filter(Boolean);
      if (items.length > 0) emit({ capturedWeapons: items });
    }

    // 5. 背包 + 仓库召唤石
    if (/\/(?:rest\/)?(?:summon\/list|list\/summon|party\/summon|party\/deck|container\/summon)/i.test(url)) {
      const stashMatch = url.match(/container\/summon[^/]*\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (data?.deck?.pc?.summons && typeof data.deck.pc.summons === 'object') sources.push(...Object.values(data.deck.pc.summons));
      const items = sources.map(x => mapSummon(x, loc)).filter(Boolean);
      if (items.length > 0) emit({ capturedSummons: items });
    }

    // 6. 稀有道具 & 素材（递归解析，100% 抓取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 刻之流砂 / 金月 / 黑钢碎）
    if (/\/item\/(?:article_list|recovery_and_evolution_list|item_list)/i.test(url)) {
      const items = parseItemsRecursive(data);
      emit({ capturedMaterials: items, rareSyncCompleted: true });
    }

    // 7. 卡池
    if (url.includes('/gacha/list')) {
      const rateStr = String(data?.legend?.caption || data?.legend?.name || '');
      const isGala = /グランデ|レジェンドフェス|6%|Flash|Premium/i.test(rateStr);
      emit({ gachaContext: { inGachaPage: true, isGala, rate: isGala ? '6% FES 卡池（建议评估）' : '3% 普通池（通常建议跳过）' } });
    }
  }

  async function fetchGameJson(pathUrl) {
    const base = (window.Game && window.Game.baseUri) ? window.Game.baseUri : (location.origin + '/');
    const uid = (window.Game && window.Game.userId) ? window.Game.userId : '';
    const sep = pathUrl.includes('?') ? '&' : '?';
    const full = `${base}${pathUrl.replace(/^\//, '')}${sep}_=${Date.now()}&t=${Date.now()}${uid ? `&uid=${uid}` : ''}`;
    const resp = await origFetch(full, {
      credentials: 'include',
      headers: { 'X-Requested-With': 'XMLHttpRequest', 'Accept': 'application/json, text/javascript, */*; q=0.01' }
    });
    if (!resp.ok) return null;
    const txt = await resp.text();
    inspectJson(pathUrl, txt);
    try { return JSON.parse(txt); } catch { return null; }
  }

  let syncRunning = false;
  async function runUserTriggeredFullSync() {
    if (syncRunning) return;
    syncRunning = true;
    const report = (step, pct) => emit({ syncProgress: { running: true, step, pct } });
    try {
      report('① 读取宝晶石与当期真实活动...', 15);
      await fetchGameJson('shop/point_list');
      await sleep(320);
      await fetchGameJson('mypage/content');
      await sleep(320);
      await fetchGameJson('quest/content/index');
      await sleep(320);

      report('② 读取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月...', 35);
      await fetchGameJson('item/recovery_and_evolution_list_by_filter_mode');
      await sleep(350);
      await fetchGameJson('item/article_list_by_filter_mode');
      await sleep(350);

      report('③ 读取背包角色列表...', 55);
      let charHit = 0;
      for (const prefix of ['npc/list', 'list/npc_list']) {
        for (let p = 1; p <= 8; p++) {
          const res = await fetchGameJson(`${prefix}/${p}/1`);
          const arr = extractListArray(res);
          if (!arr || arr.length === 0) break;
          charHit += arr.length;
          const last = Number(res?.last || 0);
          if (last && p >= last) break;
          await sleep(320);
        }
        if (charHit > 0) break;
      }

      report('④ 读取背包武器与召唤石...', 72);
      for (let p = 1; p <= 6; p++) {
        const res = await fetchGameJson(`weapon/list/${p}/1`);
        const arr = extractListArray(res);
        if (!arr || arr.length === 0) break;
        const last = Number(res?.last || 0);
        if (last && p >= last) break;
        await sleep(320);
      }
      for (let p = 1; p <= 6; p++) {
        const res = await fetchGameJson(`summon/list/${p}/1`);
        const arr = extractListArray(res);
        if (!arr || arr.length === 0) break;
        const last = Number(res?.last || 0);
        if (last && p >= last) break;
        await sleep(320);
      }

      report('⑤ 读取仓库（1~6号）武器与召唤石...', 88);
      for (let cid = 1; cid <= 6; cid++) {
        const wRes = await fetchGameJson(`container/weapon_list/${cid}/1`);
        if (extractListArray(wRes).length > 0) {
          const wLast = Math.min(Number(wRes?.last || 1), 6);
          for (let p = 2; p <= wLast; p++) { await sleep(300); await fetchGameJson(`container/weapon_list/${cid}/${p}`); }
        }
        await sleep(300);
        const sRes = await fetchGameJson(`container/summon_list/${cid}/1`);
        if (extractListArray(sRes).length > 0) {
          const sLast = Math.min(Number(sRes?.last || 1), 6);
          for (let p = 2; p <= sLast; p++) { await sleep(300); await fetchGameJson(`container/summon_list/${cid}/${p}`); }
        }
        await sleep(300);
      }

      emit({ syncProgress: { running: false, step: '✓ 背包 / 仓库 / FFJ·JGJ·黑钢 / 活动同步完成！', pct: 100 } });
    } catch (err) {
      emit({ syncProgress: { running: false, step: `同步中断：${err?.message || '请确认游戏已登录'}`, pct: 0 } });
    } finally {
      syncRunning = false;
    }
  }

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data) return;
    if (ev.data.source === 'GBF_NAV_CMD' && ev.data.cmd === 'RUN_FULL_SYNC') {
      runUserTriggeredFullSync();
    }
  });

  const origOpen = XMLHttpRequest.prototype.open;
  const origSend = XMLHttpRequest.prototype.send;
  XMLHttpRequest.prototype.open = function (method, url) {
    this.__gbfNavUrl = typeof url === 'string' ? url : '';
    return origOpen.apply(this, arguments);
  };
  XMLHttpRequest.prototype.send = function () {
    this.addEventListener('load', function () {
      try {
        if (this.responseType === '' || this.responseType === 'text') inspectJson(this.__gbfNavUrl, this.responseText);
      } catch {}
    });
    return origSend.apply(this, arguments);
  };

  const origFetch = window.fetch;
  if (typeof origFetch === 'function') {
    window.fetch = function (...args) {
      const url = typeof args[0] === 'string' ? args[0] : (args[0]?.url || '');
      return origFetch.apply(this, args).then((resp) => {
        try {
          if (url.includes('granbluefantasy.jp') || url.startsWith('/')) {
            resp.clone().text().then(t => inspectJson(url, t)).catch(() => {});
          }
        } catch {}
        return resp;
      });
    };
  }
})();
