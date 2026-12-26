// GBF 领航员 · 页面主世界只读采集引擎 v1.3.0
// 支持两种模式：
//   1. 被动监听：日常游玩时自动捕捉游戏自身返回的全部真实数据（0 额外请求）
//   2. 用户主动触发「一键同步」：仅在用户手动点击按钮后，以拟人化 380ms 间隔只读拉取一次
//      水滴真实剩余时间 / 当期真实活动 / 未确认副本 / FFJ·JGJ·黑钢等稀有材料 / 背包+仓库全量角色武器召唤
(() => {
  if (window.__GBF_NAV_PASSIVE_INSTALLED__) return;
  window.__GBF_NAV_PASSIVE_INSTALLED__ = true;

  const EL_MAP = { 1: 'fire', 2: 'water', 3: 'earth', 4: 'wind', 5: 'light', 6: 'dark' };
  const sleep = (ms) => new Promise(r => setTimeout(r, ms));

  const emit = (payload) => {
    try {
      window.postMessage({ source: 'GBF_NAV_PASSIVE', payload }, '*');
    } catch {}
  };

  function decodeHtmlField(raw) {
    if (typeof raw !== 'string') return '';
    try { return decodeURIComponent(raw); } catch { return raw; }
  }

  function extractListArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.list)) return data.list;
    if (Array.isArray(data?.data?.list)) return data.data.list;
    if (Array.isArray(data?.npc)) return data.npc;
    if (Array.isArray(data?.weapon)) return data.weapon;
    if (Array.isArray(data?.summon)) return data.summon;
    return [];
  }

  // 解析真实水滴（轨迹之雫）剩余时间（支持 JSON 字段与 trajectory HTML 渲染文本）
  function parseWaterDropFromPayload(data) {
    const actives = Array.isArray(data?.active_support)
      ? data.active_support
      : (Array.isArray(data?.support_list) ? data.support_list.filter(x => Number(x.remain_time) > 0) : []);
    if (actives.length > 0) {
      const maxRemain = Math.max(...actives.map(a => Number(a.remain_time || 0)));
      const names = actives.map(a => a.name || '水滴加成').slice(0, 3).join(' · ');
      return {
        synced: true,
        active: maxRemain > 0,
        buffs: maxRemain > 0 ? names : '当前未开启水滴加成',
        expiresAt: maxRemain > 0 ? Date.now() + maxRemain * 1000 : 0
      };
    }
    // trajectory 页面把 HTML 放在 data.data 里（URL 编码）
    const html = decodeHtmlField(data?.data || '');
    if (html && /lis-active-effect|prt-active-effect|雫/i.test(html)) {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const effects = Array.from(doc.querySelectorAll('.lis-active-effect'));
      if (effects.length === 0) {
        return { synced: true, active: false, buffs: '当前未开启水滴加成', expiresAt: 0 };
      }
      const names = [];
      let maxSec = 0;
      for (const el of effects) {
        const txt = (el.textContent || '').replace(/\s+/g, ' ').trim();
        const nameEl = el.querySelector('.txt-effect-name, .prt-effect-name, .txt-name');
        if (nameEl) names.push(nameEl.textContent.trim());
        const hm = txt.match(/(\d+)\s*(?:時間|小时|h)\s*(\d+)?\s*(?:分|m)?/i);
        const mm = !hm ? txt.match(/(?:残り|あと|剩)\s*(\d+)\s*(?:分|m)/i) : null;
        let sec = 0;
        if (hm) sec = Number(hm[1]) * 3600 + Number(hm[2] || 0) * 60;
        else if (mm) sec = Number(mm[1]) * 60;
        if (sec > maxSec) maxSec = sec;
      }
      return {
        synced: true,
        active: maxSec > 0 || names.length > 0,
        buffs: names.slice(0, 3).join(' · ') || '水滴加成生效中',
        expiresAt: maxSec > 0 ? Date.now() + maxSec * 1000 : 0
      };
    }
    return null;
  }

  // 解析当期真实进行中的活动（刷取活动 / 任务活动 / 减半加成）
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
      let kind = '活动';
      if (/godslayer|teamraid|treasureraid|defeat|advent|solotreasure|terra/i.test(href)) kind = '刷取活动';
      else if (/mission|skyscope|campaign|revival|biography|interlude|alchemist/i.test(href)) kind = '任务/剧情活动';
      const label = alt && alt.length > 1 ? alt.slice(0, 36) : hrefToEventName(href);
      found.push({
        name: label,
        kind,
        route: href,
        remain: remainMatch ? remainMatch[0] : '进行中',
        imgSrc: img?.getAttribute('src') || ''
      });
    }
    return found;
  }

  function hrefToEventName(href) {
    if (/godslayer/i.test(href)) return '神灭战（刷取活动）';
    if (/teamraid/i.test(href)) return '古战场（团战）';
    if (/revival/i.test(href)) return '复刻剧情活动（含任务）';
    if (/treasureraid/i.test(href)) return '剧情战货活动';
    if (/advent/i.test(href)) return '四象降临（刷取活动）';
    if (/solotreasure/i.test(href)) return '讨灭/EX 刷取活动';
    if (/mission|skyscope/i.test(href)) return '限定任务活动';
    if (/campaign/i.test(href)) return '当期减半 / 庆典加成';
    return `活动 (${href.slice(0, 24)})`;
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
      id: masterId,
      userNpcId,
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

  function parseItemsFlat(data) {
    const items = [];
    const arr = Array.isArray(data) ? data : (Array.isArray(data?.list) ? data.list : []);
    const flat = [];
    for (const entry of arr) {
      if (Array.isArray(entry)) flat.push(...entry);
      else if (entry && typeof entry === 'object') flat.push(entry);
    }
    for (const it of flat) {
      const itemId = String(it?.item_id || it?.id || '');
      const num = Number(it?.number ?? it?.num ?? it?.count ?? 0);
      if (!itemId || !it?.name) continue;
      items.push({ id: itemId, name: String(it.name), num });
    }
    return items;
  }

  function inspectJson(url, text) {
    if (!url || !text || text.length < 2) return;
    const trimmed = text.trim();
    if (trimmed[0] !== '{' && trimmed[0] !== '[') return;
    let data;
    try { data = JSON.parse(trimmed); } catch { return; }

    // 1. 玩家等级 / 宝晶石 / 轨迹之雫点数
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
      const drops = data?.trangect_drop != null ? Number(data.trangect_drop) : undefined;
      if (crystals !== undefined || drops !== undefined) emit({ crystals, journeyDropPoints: drops });
    }

    // 2. 真实水滴时间
    if (url.includes('/shop_exchange/content/trajectory') || url.includes('/shop_point/support') || url.includes('/user/journey_drop')) {
      const wd = parseWaterDropFromPayload(data);
      if (wd) emit({ waterDrop: wd });
    }

    // 3. 共斗 / 未确认副本 / Pro / 沙盒 AAP
    if (url.includes('/coopraid/mission')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ coopCompleted: list.every(m => Number(m.is_received) === 1 || Number(m.clear_flag) === 1) });
    }
    if (url.includes('/quest/unclaimed_reward') || url.includes('/quest/assist_unclaimed') || url.includes('/quest/content/newassist') || url.includes('/rest/quest/assist_list')) {
      const explicitCount = data?.unclaimed_count ?? data?.unclaimed_reward_count ?? data?.unclaimed_num ?? data?.option?.unclaimed_count ?? data?.option?.unclaimed_num;
      const listLen = (url.includes('unclaimed') && Array.isArray(data?.list)) ? data.list.length : undefined;
      const count = explicitCount != null ? Number(explicitCount) : listLen;
      if (count != null && !Number.isNaN(count)) emit({ unclaimedRaidCount: count });
    }
    if (url.includes('/quest/content/bulk_pro_quest_skip') || url.includes('/rest/quest/skip_quest_list')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ proRemainCount: list.filter(q => Number(q.remaining_count || q.remain_count || 0) > 0).length });
    }
    if ((url.includes('/replicard/') || url.includes('/arcarum')) && (data?.aap != null || data?.current_aap != null)) {
      emit({ sandboxAap: Number(data.aap ?? data.current_aap) });
    }

    // 4. 背包/探索 角色
    if (/\/(?:rest\/)?(?:npc\/list|list\/npc|party\/npc|party\/deck|expedition\/)/i.test(url)) {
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

    // 5. 背包 + 仓库（Stash）武器
    if (/\/(?:rest\/)?(?:weapon\/list|list\/weapon|party\/weapon|party\/deck|container\/weapon)/i.test(url)) {
      const stashMatch = url.match(/container\/weapon[^/]*\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (data?.deck?.pc?.weapons && typeof data.deck.pc.weapons === 'object') sources.push(...Object.values(data.deck.pc.weapons));
      const items = sources.map(x => mapWeapon(x, loc)).filter(Boolean);
      if (items.length > 0) emit({ capturedWeapons: items });
    }

    // 6. 背包 + 仓库（Stash）召唤石
    if (/\/(?:rest\/)?(?:summon\/list|list\/summon|party\/summon|party\/deck|container\/summon)/i.test(url)) {
      const stashMatch = url.match(/container\/summon[^/]*\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (data?.deck?.pc?.summons && typeof data.deck.pc.summons === 'object') sources.push(...Object.values(data.deck.pc.summons));
      const items = sources.map(x => mapSummon(x, loc)).filter(Boolean);
      if (items.length > 0) emit({ capturedSummons: items });
    }

    // 7. 道具/稀有素材（FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月 / 理念）
    if (/\/item\/(?:article_list|recovery_and_evolution_list|item_list)/i.test(url)) {
      const items = parseItemsFlat(data);
      if (items.length > 0) emit({ capturedMaterials: items });
    }

    // 8. 卡池
    if (url.includes('/gacha/list')) {
      const rateStr = String(data?.legend?.caption || data?.legend?.name || '');
      const isGala = /グランデ|レジェンドフェス|6%|Flash|Premium/i.test(rateStr);
      emit({ gachaContext: { inGachaPage: true, isGala, rate: isGala ? '6% FES 卡池（建议评估）' : '3% 普通池（通常建议跳过）' } });
    }
  }

  // 用户显式点击「一键自动同步真实仓库与稀有素材」时的温和节流只读读取器（绝不在后台自动乱跑）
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
      report('① 读取宝晶石与水滴真实剩余时间...', 12);
      await fetchGameJson('shop/point_list');
      await sleep(360);
      await fetchGameJson('shop_exchange/content/trajectory');
      await sleep(360);

      report('② 读取当期真实活动与未确认副本数...', 26);
      await fetchGameJson('mypage/content');
      await sleep(360);
      await fetchGameJson('quest/content/index');
      await sleep(360);
      await fetchGameJson('quest/unclaimed_reward');
      await sleep(360);

      report('③ 读取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月...', 42);
      await fetchGameJson('item/recovery_and_evolution_list_by_filter_mode');
      await sleep(380);
      await fetchGameJson('item/article_list_by_filter_mode');
      await sleep(380);

      report('④ 读取背包角色列表...', 56);
      for (let p = 1; p <= 8; p++) {
        const res = await fetchGameJson(`npc/list/${p}/1`);
        const arr = extractListArray(res);
        if (!arr || arr.length === 0) break;
        const last = Number(res?.last || 0);
        if (last && p >= last) break;
        await sleep(360);
      }

      report('⑤ 读取背包武器与召唤石...', 72);
      for (let p = 1; p <= 6; p++) {
        const res = await fetchGameJson(`weapon/list/${p}/1`);
        const arr = extractListArray(res);
        if (!arr || arr.length === 0) break;
        const last = Number(res?.last || 0);
        if (last && p >= last) break;
        await sleep(360);
      }
      for (let p = 1; p <= 6; p++) {
        const res = await fetchGameJson(`summon/list/${p}/1`);
        const arr = extractListArray(res);
        if (!arr || arr.length === 0) break;
        const last = Number(res?.last || 0);
        if (last && p >= last) break;
        await sleep(360);
      }

      report('⑥ 读取仓库（Stash）武器与召唤石...', 88);
      for (let cid = 1; cid <= 6; cid++) {
        const wRes = await fetchGameJson(`container/weapon_list/${cid}/1`);
        const wArr = extractListArray(wRes);
        if (wArr && wArr.length > 0) {
          const wLast = Math.min(Number(wRes?.last || 1), 8);
          for (let p = 2; p <= wLast; p++) {
            await sleep(340);
            await fetchGameJson(`container/weapon_list/${cid}/${p}`);
          }
        }
        await sleep(340);
        const sRes = await fetchGameJson(`container/summon_list/${cid}/1`);
        const sArr = extractListArray(sRes);
        if (sArr && sArr.length > 0) {
          const sLast = Math.min(Number(sRes?.last || 1), 8);
          for (let p = 2; p <= sLast; p++) {
            await sleep(340);
            await fetchGameJson(`container/summon_list/${cid}/${p}`);
          }
        }
        await sleep(340);
      }

      emit({ syncProgress: { running: false, step: '✓ 真实仓库 / 稀有素材 / 水滴 / 当期活动同步完成！', pct: 100 } });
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

  // 旁路只读包装 XMLHttpRequest & fetch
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
