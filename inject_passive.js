// GBF 领航员 · 页面主世界官方协议采集引擎 v2.3.0
// 100% 依据 Cygames 官方前端源码实锤协议实现（零盲猜 + 自校验防漏）：
//   1. 支持热替换升级（重载插件无需重启游戏页即可切换至 v2.3.0 引擎）+ cmdId 防重去重；
//   2. 背包 & 动态 1~12 仓采用「官方总数锚定 + 自校验是否受保存筛选影响 + 6属性分片 + 无属性兜底」：
//      - 优先用无副作用接口 {weapon|summon}/list_without_filter_update/{page} 与 container_list_without_filter_update/{page}/{cid}；
//      - 对 npc（官方无 without_filter_update 接口）或任何检测到 options.filter 残留筛选的空间，
//        自动启用「先读取保存原筛选 -> 显式全零遍历全量 -> finally 100% 还原原筛选」安全模式，确保 100% 读全且绝不改动玩家筛选！
//   3. 动态发现全部最多 12 个可变分配的武器仓 & 召唤仓（container/content/index + container/containers/{weapon|summon}）；
//   4. 彻底停止从 /party/deck 误写无 loc 武器/召唤幽灵副本，消灭重复计数；
//   5. 实时拦截抽卡/领箱/突破/强化/移仓/拆解/出售/转仓类型，防抖静默增量补拉第 1 页！
(() => {
  const ENGINE_VER = '2.4.0';
  const EL_MAP = { 1: 'fire', 2: 'water', 3: 'earth', 4: 'wind', 5: 'light', 6: 'dark' };
  const ATTR_SHARDS = [
    ['fire', '100000'],
    ['water', '010000'],
    ['earth', '001000'],
    ['wind', '000100'],
    ['light', '000010'],
    ['dark', '000001']
  ];
  const UNRESTRICTED_FILTER = {
    npc: { 5: '00000', 6: '000000', 7: '00000', 18: '000', 24: [], 29: '0000000000', 64: '0000000000' },
    weapon: { 5: '00000', 6: '000000', 8: '0000000000', 24: [] },
    summon: { 5: '00000', 6: '000000', 24: [] }
  };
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

  function inferRarityFromId(masterId) {
    const s = String(masterId || '');
    if (/^(?:304|104|204)/.test(s)) return 4;
    if (/^(?:303|103|203)/.test(s)) return 3;
    if (/^(?:302|102|202)/.test(s)) return 2;
    if (/^(?:301|101|201)/.test(s)) return 1;
    return 4;
  }

  // Cygames 官方武器 ID 第 4-5 位严格对应 10 种武器：00=剑(1)..09=刀(10)
  function inferWeaponKindFromId(masterId) {
    const m = String(masterId || '').match(/^10[1-4](0[0-9])\d{5}$/);
    return m ? (Number(m[1]) + 1) : 0;
  }

  // 严格复刻 Cygames view/container/abstract-view.js 的筛选激活判定
  function isServerFilterActive(filterObj) {
    if (!filterObj || typeof filterObj !== 'object') return false;
    for (const v of Object.values(filterObj)) {
      if (Array.isArray(v) && v.length > 0) return true;
      if (typeof v === 'string' && v.includes('1')) return true;
      if (v === 1 || v === '1') return true;
    }
    return false;
  }

  // 将服务器返回的任意 savedFilter 全部维度动态清零（无论玩家勾了多少个系列/技能/锁定/稀有度）
  function buildZeroedFilter(sampleFilter, kind) {
    const out = { ...(UNRESTRICTED_FILTER[kind] || { 5: '00000', 6: '000000', 24: [] }) };
    if (sampleFilter && typeof sampleFilter === 'object') {
      for (const [k, v] of Object.entries(sampleFilter)) {
        if (Array.isArray(v)) out[k] = [];
        else if (typeof v === 'string') out[k] = '0'.repeat(v.length);
        else if (typeof v === 'number') out[k] = 0;
      }
    }
    return out;
  }

  // 检查服务器返回的 options.filter 是否精确采纳了我们请求的全部维度且无残留玩家筛选
  function serverHonoredRequestedFilter(reqFilter, respFilter) {
    if (!reqFilter || typeof reqFilter !== 'object') return true;
    if (!respFilter || typeof respFilter !== 'object') return false;
    const reqKeys = new Set(Object.keys(reqFilter));
    for (const [k, reqVal] of Object.entries(reqFilter)) {
      const respVal = respFilter[k];
      if (Array.isArray(reqVal) && reqVal.length > 0) {
        if (!Array.isArray(respVal) || respVal.length !== reqVal.length) return false;
        const respSet = new Set(respVal.map(Number));
        if (!reqVal.every(v => respSet.has(Number(v)))) return false;
      } else if (typeof reqVal === 'string' && reqVal.includes('1')) {
        if (String(respVal || '') !== reqVal) return false;
      }
    }
    // 同时确认未请求的维度没有被玩家保存的旧筛选污染
    for (const [k, respVal] of Object.entries(respFilter)) {
      if (reqKeys.has(k)) continue;
      if (Array.isArray(respVal) && respVal.length > 0) return false;
      if (typeof respVal === 'string' && respVal.includes('1')) return false;
      if (respVal === 1 || respVal === '1') return false;
    }
    return true;
  }

  function normalizeEventRoute(href) {
    return String(href || '').replace(/^#\/?/, '').replace(/\/+$/, '').trim();
  }

  function eventDedupeKey(href) {
    const r = normalizeEventRoute(href).toLowerCase();
    const mEv = r.match(/^(event\/[^/]+)/i);
    if (mEv) return mEv[1];
    const mSky = r.match(/^(skyscope_campaign\/[^/]+)/i);
    if (mSky) return mSky[1];
    return r;
  }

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

  function parseRemainToEndMs(text) {
    const t = String(text || '');
    const now = Date.now();
    let totalMs = 0;
    const dm = t.match(/(?:あと|残り|还剩)\s*(\d+)\s*(?:日|天)/);
    const hm = t.match(/(\d+)\s*(?:時間|小时)/);
    const mm = t.match(/(\d+)\s*(?:分)/);
    if (dm) totalMs += Number(dm[1]) * 86400000;
    if (hm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(hm[1]) * 3600000;
    if (mm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(mm[1]) * 60000;
    if (totalMs > 0) return { startMs: 0, endMs: now + totalMs };

    const curYear = new Date().getUTCFullYear();
    const rangeM = t.match(/(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*[~～\-—至]\s*(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})/);
    if (rangeM) {
      const y1 = rangeM[1] ? Number(rangeM[1]) : curYear;
      const startMs = Date.UTC(y1, Number(rangeM[2]) - 1, Number(rangeM[3]), Number(rangeM[4]) - 9, Number(rangeM[5]), 0);
      const y2 = rangeM[6] ? Number(rangeM[6]) : y1;
      let endMs = Date.UTC(y2, Number(rangeM[7]) - 1, Number(rangeM[8]), Number(rangeM[9]) - 9, Number(rangeM[10]), 0);
      if (endMs < startMs && !rangeM[6]) endMs = Date.UTC(y1 + 1, Number(rangeM[7]) - 1, Number(rangeM[8]), Number(rangeM[9]) - 9, Number(rangeM[10]), 0);
      return { startMs, endMs };
    }

    const endM = t.match(/(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*(?:まで|截止|结束)/);
    if (endM) {
      const y = endM[1] ? Number(endM[1]) : curYear;
      let ms = Date.UTC(y, Number(endM[2]) - 1, Number(endM[3]), Number(endM[4]) - 9, Number(endM[5]), 0);
      if (!endM[1] && ms < now - 180 * 86400000) ms = Date.UTC(y + 1, Number(endM[2]) - 1, Number(endM[3]), Number(endM[4]) - 9, Number(endM[5]), 0);
      return { startMs: 0, endMs: ms };
    }
    return { startMs: 0, endMs: 0 };
  }

  function isGarbagePromoRoute(href) {
    return /^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/|mypage|archive\/|sidestory)/i.test(href || '');
  }

  function localizeBannerTitle(href, alt, kind) {
    const clean = String(alt || '').replace(/(?:あと|残り)[^]*$/, '').trim();
    if (/[\u4e00-\u9fa5]/.test(clean) && !/[\u3040-\u30ff]/.test(clean) && clean.length >= 2) {
      return clean.slice(0, 28);
    }
    const map = [
      [/godslayer|神滅/i, '神灭战（当期进行中）'],
      [/teamraid|古戦場/i, '决战！星之古战场'],
      [/advent|四象/i, '四象降临'],
      [/teamforce|ドレッド/i, '公会战（勇武讨伐）'],
      [/revival|復刻/i, '复刻剧情活动'],
      [/treasureraid/i, '当期剧情战货活动'],
      [/solotreasure|exo/i, '神灭/讨灭刷取活动'],
      [/mission|skyscope/i, '当期限定任务活动'],
      [/campaign|半額|ルーレット/i, '当期减半 / 庆典活动']
    ];
    const sig = `${href || ''} ${clean}`;
    for (const [rx, zh] of map) {
      if (rx.test(sig)) return zh;
    }
    return `${kind}（游戏内进行中）`;
  }

  function parseEventsFromHtml(rawHtml) {
    const html = decodeHtmlField(rawHtml || '');
    if (!html) return [];
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const found = [];
    const seen = new Set();
    const els = doc.querySelectorAll('[data-href*="event/"], [data-href*="campaign"], .btn-event-banner, .prt-campaign-banners [data-href], .btn-mission-banner');
    for (const el of els) {
      const fullHref = normalizeEventRoute(el.getAttribute('data-href') || '');
      const dedupeKey = eventDedupeKey(fullHref);
      if (!fullHref || seen.has(dedupeKey) || isGarbagePromoRoute(fullHref)) continue;
      seen.add(dedupeKey);
      const img = el.querySelector('img');
      const alt = (img?.getAttribute('alt') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
      const rawTxt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const kind = classifyEvent(fullHref, alt);
      const tm = parseRemainToEndMs(`${alt} ${rawTxt}`);
      found.push({
        name: localizeBannerTitle(fullHref, alt, kind),
        kind,
        route: fullHref,
        startMs: tm.startMs || 0,
        endMs: tm.endMs || 0
      });
    }
    return found;
  }

  function mapChar(it, locationTag, overrideEl = '') {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.master_id || it?.npc_id || '');
    if (!/^30\d{8}$/.test(masterId)) return null;
    const userNpcId = String(param?.id || (it?.id && String(it.id) !== masterId ? it.id : '') || '');
    const rarity = Number(master?.rarity || it?.rarity || 0) || inferRarityFromId(masterId);
    const level = Number(param?.level || it?.level || 1);
    const uncap = Number(param?.evolution || it?.evolution || 0);
    const phase = Number(param?.phase || it?.phase || 0);
    const maxUncap = Number(master?.release_max_evolution_level || master?.max_evolution_level || master?.evolution_max || param?.max_evolution || it?.max_evolution || (rarity === 4 ? 4 : rarity === 3 ? 3 : 2));
    const defaultCap = rarity === 4 ? (uncap >= 5 ? 100 : 40 + uncap * 10) : rarity === 3 ? (30 + uncap * 10) : (20 + uncap * 10);
    const maxLevel = Number(param?.max_level || it?.max_level || defaultCap);
    const rawName = (master?.name && String(master.name) !== masterId) ? String(master.name) : ((it?.name && String(it.name) !== masterId) ? String(it.name) : '');
    const el = overrideEl || EL_MAP[Number(master?.attribute || it?.attribute)] || '';
    return {
      id: masterId,
      userNpcId,
      name: rawName,
      el,
      rarity,
      level,
      maxLevel,
      uncap,
      phase,
      maxUncap,
      loc: locationTag || '背包'
    };
  }

  function mapWeapon(it, locationTag, overrideEl = '') {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.weapon_id || '');
    if (!/^10\d{8}$/.test(masterId)) return null;
    const uid = String(param?.id || (it?.id && String(it.id) !== masterId ? it.id : '') || '');
    if (!/^\d+$/.test(uid)) return null;
    const rawName = (master?.name && String(master.name) !== masterId) ? String(master.name) : ((it?.name && String(it.name) !== masterId) ? String(it.name) : '');
    const el = overrideEl || EL_MAP[Number(master?.attribute || it?.attribute)] || '';
    const rarity = Number(master?.rarity || it?.rarity || 0) || inferRarityFromId(masterId);
    const kind = Number(master?.kind || it?.kind || 0) || inferWeaponKindFromId(masterId);
    return {
      uid,
      id: masterId,
      name: rawName,
      el,
      kind,
      rarity,
      level: Number(param?.level || it?.level || 1),
      skillLevel: Number(param?.skill_level || it?.skill_level || 1),
      uncap: Number(param?.evolution || it?.evolution || 0),
      phase: Number(param?.phase || it?.phase || 0),
      loc: locationTag || '背包'
    };
  }

  function mapSummon(it, locationTag, overrideEl = '') {
    if (!it || typeof it !== 'object') return null;
    const master = it?.master || it;
    const param = it?.param || it;
    const masterId = String(master?.id || it?.summon_id || '');
    if (!/^20\d{8}$/.test(masterId)) return null;
    const uid = String(param?.id || (it?.id && String(it.id) !== masterId ? it.id : '') || '');
    if (!/^\d+$/.test(uid)) return null;
    const rawName = (master?.name && String(master.name) !== masterId) ? String(master.name) : ((it?.name && String(it.name) !== masterId) ? String(it.name) : '');
    const el = overrideEl || EL_MAP[Number(master?.attribute || it?.attribute)] || '';
    const rarity = Number(master?.rarity || it?.rarity || 0) || inferRarityFromId(masterId);
    return {
      uid,
      id: masterId,
      name: rawName,
      el,
      rarity,
      level: Number(param?.level || it?.level || 1),
      uncap: Number(param?.evolution || it?.evolution || 0),
      phase: Number(param?.phase || it?.phase || 0),
      loc: locationTag || '背包'
    };
  }

  function parseItemsRecursive(node, out = [], depth = 0) {
    if (!node || typeof node !== 'object' || depth > 5) return out;
    if (Array.isArray(node)) {
      for (const el of node) parseItemsRecursive(el, out, depth + 1);
      return out;
    }
    const itemId = node.item_id ?? node.master_id ?? node.id;
    const num = node.number ?? node.num ?? node.count;
    if (itemId != null && (node.name || /^\d+$/.test(String(itemId))) && num != null && !Number.isNaN(Number(num))) {
      out.push({ id: String(itemId), name: String(node.name || itemId), num: Number(num) });
      return out;
    }
    for (const val of Object.values(node)) {
      if (val && typeof val === 'object') parseItemsRecursive(val, out, depth + 1);
    }
    return out;
  }

  function extractLiveSeriesCatalog(rawHtml) {
    const html = decodeHtmlField(rawHtml || '');
    if (!html || !html.includes('series-check')) return null;
    try {
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const parseSection = (rootEl) => {
        if (!rootEl) return [];
        const items = [];
        const seen = new Set();
        const inputs = rootEl.querySelectorAll('input[name^="series-check"]');
        for (const inp of inputs) {
          const val = Number(inp.getAttribute('value'));
          if (!Number.isFinite(val) || seen.has(val)) continue;
          seen.add(val);
          const wrap = inp.closest('label, li, div');
          const lbl = (wrap?.textContent || inp.getAttribute('data-name') || '').replace(/\s+/g, ' ').trim();
          const catEl = inp.closest('[class*="sub-category"], [data-sub-category]');
          let catIdx = 0;
          if (catEl) {
            const m = String(catEl.className || '').match(/sub-category[-_]?(\d+)/) || [];
            catIdx = Number(catEl.getAttribute('data-sub-category') || m[1] || 0);
            if (!catIdx && catEl.parentElement) {
              const sibs = Array.from(catEl.parentElement.querySelectorAll(':scope > .prt-sub-category'));
              const pos = sibs.indexOf(catEl);
              if (pos >= 0) catIdx = pos + 1;
            }
          }
          items.push({ id: val, label: lbl || `系列#${val}`, cat: catIdx });
        }
        return items;
      };
      const catalog = { npc: [], weapon: [], summon: [] };
      const scripts = doc.querySelectorAll('script[type="text/template"]');
      for (const sc of scripts) {
        const sid = (sc.id || '').toLowerCase();
        const txt = sc.textContent || '';
        if (!txt.includes('series-check')) continue;
        const subDoc = new DOMParser().parseFromString(txt, 'text/html');
        const list = parseSection(subDoc);
        if (list.length === 0) continue;
        if (sid.includes('npc') || sid.includes('chara')) catalog.npc = list;
        else if (sid.includes('summon')) catalog.summon = list;
        else if (sid.includes('weapon')) catalog.weapon = list;
      }
      if (!catalog.npc.length && !catalog.weapon.length && !catalog.summon.length) {
        for (const [k, sels] of [
          ['npc', '[id*="npc"], [class*="npc"], [id*="chara"]'],
          ['weapon', '[id*="weapon"], [class*="weapon"]'],
          ['summon', '[id*="summon"], [class*="summon"]']
        ]) {
          const box = doc.querySelector(sels);
          if (box) {
            const list = parseSection(box);
            if (list.length) catalog[k] = list;
          }
        }
      }
      if (catalog.npc.length || catalog.weapon.length || catalog.summon.length) return catalog;
    } catch {}
    return null;
  }

  function parseGachaProvisionRatio(data) {
    if (!data || typeof data !== 'object') return null;
    let ssrRate = 0;
    const ratios = Array.isArray(data.ratio) ? data.ratio : [];
    for (const r of ratios) {
      if (Number(r?.rarity) === 4 || /SSR/i.test(String(r?.rarity_name || ''))) {
        const m = String(r?.ratio || r?.incidence || '').match(/(\d+(?:\.\d+)?)/);
        if (m) ssrRate = parseFloat(m[1]);
      }
    }
    const isGala = ssrRate >= 5.5;
    const appears = Array.isArray(data.appear) ? data.appear : [];
    const upItems = [];
    const seen = new Set();

    for (const sec of appears) {
      const secRarity = Number(sec?.rarity || 0);
      if (secRarity && secRarity < 4) continue;
      const items = Array.isArray(sec?.item) ? sec.item : [];
      if (items.length === 0) continue;

      const rates = items.map(x => parseFloat(String(x?.incidence || x?.ratio || '0').replace('%', '')) || 0).filter(v => v > 0);
      rates.sort((a, b) => a - b);
      const median = rates.length > 0 ? rates[Math.floor(rates.length / 2)] : 0;
      const isSummonSec = Number(sec?.category) === 2 || /召喚|summon/i.test(String(sec?.category_name || ''));

      for (const it of items) {
        const rateNum = parseFloat(String(it?.incidence || it?.ratio || '0').replace('%', '')) || 0;
        const flaggedUp = Boolean(Number(it?.drop_rate_up) === 1 || it?.is_up === true || it?.is_pickup === true || it?.pickup === 1);
        const statUp = median > 0 && rateNum >= median * 2.2 && rateNum >= 0.08;
        if (!flaggedUp && !statUp) continue;

        const charName = String(it?.character_name || it?.npc_name || '').trim();
        const itemName = String(it?.name || it?.weapon_name || it?.summon_name || '').trim();
        const rawId = String(it?.reward_id || it?.weapon_id || it?.summon_id || it?.id || '');
        const charId = String(it?.character_id || it?.npc_id || (/^30\d{8}$/.test(rawId) ? rawId : ''));
        const kind = isSummonSec || /^20\d{8}$/.test(rawId)
          ? 'summon'
          : (charName || /^30\d{8}$/.test(charId) ? 'char' : 'weapon');

        const key = `${kind}_${charId || rawId || itemName}`;
        if (seen.has(key)) continue;
        seen.add(key);

        upItems.push({
          kind,
          id: kind === 'char' ? (charId || rawId) : rawId,
          weaponId: kind === 'char' && /^10\d{8}$/.test(rawId) ? rawId : '',
          name: charName || itemName || rawId,
          weaponName: kind === 'char' ? itemName : '',
          el: EL_MAP[Number(it?.attribute)] || '',
          rate: rateNum ? `${rateNum.toFixed(3)}%` : '',
          rateNum
        });
      }
    }

    upItems.sort((a, b) => (b.rateNum || 0) - (a.rateNum || 0));
    if (upItems.length === 0 && !ssrRate) return null;
    return {
      captured: true,
      inGachaPage: true,
      capturedAt: Date.now(),
      ssrRate: ssrRate || (isGala ? 6 : 3),
      isGala,
      rateLabel: isGala ? `6% FES 池（实测 SSR ${ssrRate || 6}%）` : `3% 复刻/UP 池（实测 SSR ${ssrRate || 3}%）`,
      upItems: upItems.slice(0, 24)
    };
  }

  // ── 实时增量同步防抖调度器（抽卡 / 领箱 / 强化 / 移仓 / 拆解后轻量补拉第 1 页）──
  let incTimer = null;
  let lastIncAt = 0;
  const incPendingKinds = new Set();
  function scheduleIncrementalRefresh(kinds = []) {
    if (syncRunning) return;
    for (const k of kinds) incPendingKinds.add(k);
    if (incTimer) clearTimeout(incTimer);
    incTimer = setTimeout(async () => {
      incTimer = null;
      if (syncRunning) return;
      const now = Date.now();
      if (now - lastIncAt < 9000) return;
      lastIncAt = now;
      const todo = Array.from(incPendingKinds);
      incPendingKinds.clear();
      for (const k of todo) {
        if (k === 'weapon' || k === 'summon') {
          await callGameApi(`${k}/list_without_filter_update/1`, 'POST', { sort: {}, filter: UNRESTRICTED_FILTER[k], status: 2 }, { quiet: true });
          await sleep(180);
        } else if (k === 'npc') {
          await callGameApi('npc/list/1', 'POST', { is_new: true, status: 2, use_default: 0 }, { quiet: true });
          await sleep(180);
        } else if (k === 'item') {
          await callItemEndpoint('item/article_list_by_filter_mode');
          await sleep(180);
        }
      }
    }, 1500);
  }

  const stashNameById = new Map();
  const rawFetchRef = window.__GBF_NAV_ORIG_FETCH__ || (typeof window.fetch === 'function' ? window.fetch.bind(window) : null);
  if (rawFetchRef) window.__GBF_NAV_ORIG_FETCH__ = rawFetchRef;

  function inspectJson(url, text, opts = {}) {
    if (!url || !text || text.length < 2) return null;
    const trimmed = text.trim();
    if (trimmed[0] !== '{' && trimmed[0] !== '[') return null;
    let data;
    try { data = JSON.parse(trimmed); } catch { return null; }

    const counts = { chars: 0, weapons: 0, summons: 0, items: 0, events: 0 };
    const overrideEl = opts.overrideEl || '';
    const overrideLoc = opts.overrideLoc || '';
    const suppressEmit = Boolean(opts.suppressEmit);

    if (url.includes('/user/status') || url.includes('/user/content/index') || url.includes('/mypage/content')) {
      const rank = Number(data?.status?.level || data?.user?.rank || data?.option?.user_status?.level || 0);
      const crystals = data?.status?.stone != null ? Number(data.status.stone) : undefined;
      if (rank || crystals !== undefined) emit({ playerRank: rank || undefined, crystals });
      if (window.Game && window.Game.userId) emit({ gameSessionReady: true });
      if (data?.data) {
        const evs = parseEventsFromHtml(data.data);
        if (url.includes('/mypage/content')) {
          counts.events = evs.length;
          emit({ liveEvents: evs, replaceLiveEvents: true });
        } else if (evs.length > 0) {
          counts.events = evs.length;
          emit({ liveEvents: evs });
        }
      }
    }
    if (url.includes('/quest/content/index') && data?.data) {
      const evs = parseEventsFromHtml(data.data);
      if (evs.length > 0) { counts.events = evs.length; emit({ liveEvents: evs }); }
    }
    const evTopMatch = url.match(/\/((?:event\/)?(?:godslayer|revival\d+|treasureraid\d+|teamraid\d+|advent\d+|teamforce\d+|solotreasure\d+))\/top\/content\/(?:index|newindex)/i);
    if (evTopMatch) {
      const route = normalizeEventRoute(evTopMatch[1].startsWith('event/') ? evTopMatch[1] : `event/${evTopMatch[1]}`);
      const htmlText = decodeHtmlField(data?.data || '');
      const optJson = JSON.stringify(data?.option || {});
      const tm = parseRemainToEndMs(`${htmlText} ${optJson}`);
      if (tm.endMs > Date.now()) {
        const kind = classifyEvent(route, htmlText);
        emit({ liveEvents: [{ name: localizeBannerTitle(route, '', kind), kind, route, startMs: tm.startMs, endMs: tm.endMs }] });
      }
    }
    if (url.includes('/shop/point_list')) {
      const crystals = data?.amount != null ? Number(data.amount) : undefined;
      if (crystals !== undefined) emit({ crystals });
    }

    if (url.includes('/listall/content/index') && data?.data) {
      const sc = extractLiveSeriesCatalog(data.data);
      if (sc) emit({ liveSeriesCatalog: sc });
    }

    if (url.includes('/container/content/index') && data?.option?.container_info?.list) {
      const ci = data.option.container_info.list;
      for (const w of (ci.weapon || [])) if (w?.id) stashNameById.set(String(w.id), `武器仓${w.no || w.id}${w.name ? '·' + w.name : ''}`);
      for (const s of (ci.summon || [])) if (s?.id) stashNameById.set(String(s.id), `召唤仓${s.no || s.id}${s.name ? '·' + s.name : ''}`);
    }
    if (url.includes('/container/containers/')) {
      const isSum = url.includes('/summon');
      for (const c of extractListArray(data)) {
        if (c?.id) stashNameById.set(String(c.id), `${isSum ? '召唤仓' : '武器仓'}${c.no || c.id}${c.name ? '·' + c.name : ''}`);
      }
    }

    if (url.includes('/coopraid/mission')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ coopCompleted: list.every(m => Number(m.is_received) === 1 || Number(m.clear_flag) === 1) });
    }
    if (url.includes('/quest/content/bulk_pro_quest_skip') || url.includes('/rest/quest/skip_quest_list')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ proRemainCount: list.filter(q => Number(q.remaining_count || q.remain_count || 0) > 0).length });
    }

    // 角色实时采集
    if (/\/(?:rest\/)?(?:npc\/list|list\/npc|party\/npc|expedition\/|evolution\/npc|enhancement\/npc|gacha\/result)/i.test(url)) {
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.member_list)) sources.push(...data.member_list);
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.npc && !Array.isArray(data.npc) && data.npc.master) sources.push(data.npc);
      const items = sources.map(x => mapChar(x, overrideLoc || '背包', overrideEl)).filter(Boolean);
      counts.chars = items.length;
      if (items.length > 0 && !suppressEmit) emit({ capturedChars: items });
      if (/\/expedition\//i.test(url) && Array.isArray(data?.member_list)) {
        const expMembers = data.member_list.map(x => mapChar(x, '探索队')).filter(Boolean);
        if (expMembers.length > 0) emit({ expeditionParty: expMembers });
      }
    }

    // 武器实时采集（不再误采 /party/deck，彻底杜绝无 loc 重复副本！）
    if (/\/(?:rest\/)?(?:weapon\/list|weapon\/container_list|list\/weapon|evolution\/weapon|enhancement\/weapon|gacha\/result|present\/receive)/i.test(url)) {
      const cMatch = url.match(/weapon\/container_list(?:_without_filter_update|_sell|_move)?\/\d+\/(\d+)/i);
      const loc = overrideLoc || (cMatch ? (stashNameById.get(cMatch[1]) || `武器仓#${cMatch[1]}`) : '背包');
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.weapon && !Array.isArray(data.weapon) && data.weapon.master) sources.push(data.weapon);
      const items = sources.map(x => mapWeapon(x, loc, overrideEl)).filter(Boolean);
      counts.weapons = items.length;
      if (items.length > 0 && !suppressEmit) emit({ capturedWeapons: items });
    }

    // 召唤石实时采集（不再误采 /party/deck，彻底杜绝无 loc 重复副本！）
    if (/\/(?:rest\/)?(?:summon\/list|summon\/container_list|list\/summon|evolution\/summon|enhancement\/summon|gacha\/result|present\/receive)/i.test(url)) {
      const cMatch = url.match(/summon\/container_list(?:_without_filter_update|_sell|_move)?\/\d+\/(\d+)/i);
      const loc = overrideLoc || (cMatch ? (stashNameById.get(cMatch[1]) || `召唤仓#${cMatch[1]}`) : '背包');
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.summon && !Array.isArray(data.summon) && data.summon.master) sources.push(data.summon);
      const items = sources.map(x => mapSummon(x, loc, overrideEl)).filter(Boolean);
      counts.summons = items.length;
      if (items.length > 0 && !suppressEmit) emit({ capturedSummons: items });
    }

    if (/\/item\/(?:article_list|recovery_and_evolution_list|item_list)/i.test(url)) {
      const items = parseItemsRecursive(data);
      if (items.length > 0) {
        counts.items = items.length;
        emit({ capturedMaterials: items, rareSyncCompleted: true });
      }
    }

    if (url.includes('/gacha/list')) {
      const lineup = Array.isArray(data?.legend?.lineup) ? data.legend.lineup : [];
      const primary = lineup[0] || data?.legend || {};
      const bannerId = String(primary.id || data?.legend?.id || '');
      const bannerName = String(primary.name || data?.legend?.name || data?.legend?.caption || '当期卡池').replace(/<[^>]+>/g, '').trim();
      const endText = String(primary.service_end || data?.legend?.service_end || '').trim();
      const sig = `${bannerName} ${data?.legend?.caption || ''}`;
      const isGala = /グランデ|レジェンドフェス|6%|Flash|Premium|フェス/i.test(sig);
      const isRevival = /復刻|复刻|ピックアップ|属性|キャラ武器|召喚石|スタレ|スターレジェンド/i.test(sig);
      emit({
        gachaLive: {
          captured: true,
          inGachaPage: true,
          capturedAt: Date.now(),
          bannerId,
          bannerName,
          endText,
          isGala,
          isRevival,
          ssrRate: isGala ? 6 : 3,
          rateLabel: isGala ? '6% FES 池（百六）' : (isRevival ? '3% 复刻 / 属性 UP 池' : '3% 常规池')
        }
      });
      if (bannerId && window.__GBF_NAV_LAST_GACHA_RATIO_ID__ !== bannerId) {
        window.__GBF_NAV_LAST_GACHA_RATIO_ID__ = bannerId;
        setTimeout(() => { callGameApi(`gacha/provision_ratio/legend/${bannerId}/1`, 'GET'); }, 300);
      }
    }
    if (url.includes('/gacha/provision_ratio')) {
      const parsed = parseGachaProvisionRatio(data);
      if (parsed) emit({ gachaLive: parsed });
    }

    if (!opts.quiet) {
      if (/\/gacha\/result/i.test(url)) scheduleIncrementalRefresh(['npc', 'weapon', 'summon']);
      else if (/\/present\/receive/i.test(url)) scheduleIncrementalRefresh(['weapon', 'summon', 'item']);
      else if (/\/(?:list\/move|container\/move|rest\/container\/convert_type)/i.test(url)) scheduleIncrementalRefresh(['weapon', 'summon']);
      else if (/\/(?:decompose|sell|recycle)\//i.test(url)) scheduleIncrementalRefresh(['weapon', 'summon', 'item']);
      else if (/\/(?:evolution|enhancement)\/(?:npc|weapon|summon)\/(?:evolution|material|do|confirm)/i.test(url)) scheduleIncrementalRefresh(['npc', 'weapon', 'summon', 'item']);
    }

    return { data, counts };
  }

  function buildGameUrl(pathUrl) {
    const base = (window.Game && window.Game.baseUri) ? window.Game.baseUri : (location.origin + '/');
    const clean = pathUrl.replace(/^\//, '');
    const sep = clean.includes('?') ? '&' : '?';
    const uid = (window.Game && window.Game.userId) ? `&uid=${encodeURIComponent(window.Game.userId)}` : '';
    return `${base}${clean}${sep}_=${Date.now()}&t=${Date.now()}${uid}`;
  }

  async function callGameApi(pathUrl, method = 'GET', postBody = null, inspectOpts = {}) {
    const full = buildGameUrl(pathUrl);
    const version = (window.Game && window.Game.version) ? String(window.Game.version) : '';
    const headers = {
      'X-Requested-With': 'XMLHttpRequest',
      'Accept': 'application/json, text/javascript, */*; q=0.01'
    };
    if (version) headers['X-VERSION'] = version;
    const opts = { method, credentials: 'include', headers };
    if (method === 'POST') {
      headers['Content-Type'] = 'application/json';
      opts.body = JSON.stringify(postBody || { special_token: null });
    }
    try {
      const resp = await rawFetchRef(full, opts);
      if (!resp.ok) return { ok: false, status: resp.status, data: null, counts: {} };
      const txt = await resp.text();
      const parsed = inspectJson('/' + pathUrl.replace(/^\//, ''), txt, { quiet: true, ...inspectOpts });
      if (!parsed || parsed.data?.redirect) {
        return { ok: false, status: resp.status, data: parsed?.data || null, counts: {} };
      }
      return { ok: true, status: resp.status, data: parsed.data, counts: parsed.counts };
    } catch {
      return { ok: false, status: 0, data: null, counts: {} };
    }
  }

  async function callItemEndpoint(pathUrl) {
    let r = await callGameApi(pathUrl, 'POST', { special_token: null, filter_mode: 0 });
    if (r.ok && (r.counts.items || 0) > 0) return r;
    await sleep(180);
    return callGameApi(pathUrl, 'GET');
  }

  // ── 自校验 100% 精准全量空间采集器（背包 & 动态 1~12 仓通用）──
  // 1) 优先探测无副作用的 noUpdateBuilder (list_without_filter_update / container_list_without_filter_update)
  // 2) 自动检验：端点是否返回 200？服务器返回的 options.filter 是否仍残留玩家筛选？页数是否被截断？
  // 3) 若 npc（官方无 without_filter_update）或服务器残留了玩家筛选（如岛主系列），
  //    自动切入「读取原筛选 -> 全维度清零分片扫描 -> finally 100% 还原原筛选」安全模式！
  async function fetchSpaceAllItems(kind, noUpdateBuilder, normalBuilder, locLabel, expectedCountHint, progressCb) {
    const mapper = kind === 'npc' ? mapChar : kind === 'weapon' ? mapWeapon : mapSummon;
    const keyOf = (item) => (kind === 'npc' ? item.id : item.uid);
    const collected = new Map();

    let useSaveRestore = (kind === 'npc' || !noUpdateBuilder);
    let savedSort = {};
    let savedFilter = null;
    let activeBuilder = noUpdateBuilder || normalBuilder;
    let zeroedFilter = { ...(UNRESTRICTED_FILTER[kind] || { 5: '00000', 6: '000000', 24: [] }) };
    let officialTotal = Number(expectedCountHint || 0);
    let anchorItems = [];
    let anchorLast = 1;

    // Step 1: 尝试无副作用接口（仅 weapon / summon）
    if (!useSaveRestore && noUpdateBuilder) {
      const probe = await callGameApi(
        noUpdateBuilder(1),
        'POST',
        { sort: {}, filter: { ...zeroedFilter }, status: 2 },
        { suppressEmit: true }
      );
      if (probe.ok && probe.data && Array.isArray(probe.data.list)) {
        const probeNum = Number(probe.data?.options?.number ?? probe.data?.number ?? 0);
        const probeLast = Number(probe.data?.last || 1);
        const filterLeaked = isServerFilterActive(probe.data?.options?.filter);
        const targetCheck = Math.max(officialTotal, probeNum);
        const truncatedByFilter = targetCheck > 0 && probeLast * 20 < targetCheck && probe.data.list.length < targetCheck;
        if (!filterLeaked && !truncatedByFilter) {
          officialTotal = targetCheck;
          anchorLast = probeLast;
          anchorItems = extractListArray(probe.data).map(x => mapper(x, locLabel, '')).filter(Boolean);
        } else {
          useSaveRestore = true;
        }
      } else {
        useSaveRestore = true;
      }
    }

    // Step 2: 若需要安全保存-还原模式（npc 或 without_filter_update 残留了保存筛选）
    if (useSaveRestore) {
      activeBuilder = normalBuilder;
      const snap = await callGameApi(
        normalBuilder(1),
        'POST',
        { is_new: true, status: 2, use_default: 0 },
        { suppressEmit: true }
      );
      if (!snap.ok || !snap.data) {
        return { items: [], officialTotal: officialTotal || 0, mode: 'failed', status: snap.status };
      }
      savedSort = snap.data?.options?.sort || {};
      savedFilter = snap.data?.options?.filter || {};
      officialTotal = Math.max(officialTotal, Number(snap.data?.options?.number ?? snap.data?.number ?? 0));
      zeroedFilter = buildZeroedFilter(savedFilter, kind);
      if (officialTotal === 0 && extractListArray(snap.data).length === 0) {
        return { items: [], officialTotal: 0, mode: 'empty' };
      }
    }

    const maxPagesCap = Math.max(35, Math.ceil((officialTotal || 600) / 10) + 5);

    const makeBody = (flt) => useSaveRestore
      ? { sort: savedSort || {}, filter: flt, is_new: true, status: 2, use_default: 0 }
      : { sort: {}, filter: flt, status: 2 };

    try {
      // Step 3: 若为 save-restore 模式，先拿一次全零第 1 页用于兜底露莉亚/无属性狗粮
      if (useSaveRestore) {
        const z1 = await callGameApi(activeBuilder(1), 'POST', makeBody({ ...zeroedFilter }), { suppressEmit: true, overrideLoc: locLabel });
        if (z1.ok && z1.data) {
          officialTotal = Math.max(officialTotal, Number(z1.data?.options?.number ?? z1.data?.number ?? 0));
          anchorLast = Math.min(Number(z1.data?.last || 1), maxPagesCap);
          anchorItems = extractListArray(z1.data).map(x => mapper(x, locLabel, '')).filter(Boolean);
        }
      }

      if (officialTotal === 0 && anchorItems.length === 0) {
        return { items: [], officialTotal: 0, mode: useSaveRestore ? 'save-restore' : 'no-update' };
      }

      // Step 4: 6 属性互斥分片扫描（总页数≈无筛选总页数，同时 100% 精准打标真实属性 el！）
      let donePages = 0;
      for (const [elKey, mask] of ATTR_SHARDS) {
        const shardFilter = { ...zeroedFilter, 6: mask };
        const r1 = await callGameApi(activeBuilder(1), 'POST', makeBody(shardFilter), { suppressEmit: true, overrideEl: elKey, overrideLoc: locLabel });
        if (!r1.ok || !r1.data) continue;
        const arr1 = extractListArray(r1.data);
        for (const raw of arr1) {
          const it = mapper(raw, locLabel, elKey);
          if (it) collected.set(keyOf(it), it);
        }
        donePages++;
        const lastP = Math.min(Number(r1.data?.last || 1), maxPagesCap);
        if (progressCb) progressCb(donePages, collected.size, officialTotal, elKey);
        for (let p = 2; p <= lastP; p++) {
          await sleep(95);
          const rp = await callGameApi(activeBuilder(p), 'POST', makeBody(shardFilter), { suppressEmit: true, overrideEl: elKey, overrideLoc: locLabel });
          if (!rp.ok || !rp.data) break;
          const arrP = extractListArray(rp.data);
          if (arrP.length === 0) break;
          for (const raw of arrP) {
            const it = mapper(raw, locLabel, elKey);
            if (it) collected.set(keyOf(it), it);
          }
          donePages++;
          if (progressCb) progressCb(donePages, collected.size, officialTotal, elKey);
        }
        await sleep(75);
      }

      // Step 5: 无属性防漏兜底（捞回露莉亚、天使狗粮、无属性朽武等，确保 collected.size === officialTotal！）
      for (const it of anchorItems) {
        if (!collected.has(keyOf(it))) collected.set(keyOf(it), { ...it, el: it.el || 'none' });
      }
      if (officialTotal > 0 && collected.size < officialTotal) {
        const zAnchor = await callGameApi(activeBuilder(1), 'POST', makeBody({ ...zeroedFilter }), { suppressEmit: true, overrideLoc: locLabel });
        const zLast = Math.min(Number(zAnchor.data?.last || anchorLast || 1), maxPagesCap);
        if (zAnchor.ok && zAnchor.data) {
          for (const raw of extractListArray(zAnchor.data)) {
            const it = mapper(raw, locLabel, '');
            if (it && !collected.has(keyOf(it))) collected.set(keyOf(it), { ...it, el: it.el || 'none' });
          }
        }
        for (let p = 2; p <= zLast; p++) {
          if (collected.size >= officialTotal) break;
          await sleep(95);
          const rp = await callGameApi(activeBuilder(p), 'POST', makeBody({ ...zeroedFilter }), { suppressEmit: true, overrideLoc: locLabel });
          if (!rp.ok || !rp.data) break;
          const arrP = extractListArray(rp.data);
          if (arrP.length === 0) break;
          for (const raw of arrP) {
            const it = mapper(raw, locLabel, '');
            if (it && !collected.has(keyOf(it))) collected.set(keyOf(it), { ...it, el: it.el || 'none' });
          }
        }
      }

      return {
        items: Array.from(collected.values()),
        officialTotal: officialTotal || collected.size,
        mode: useSaveRestore ? 'save-restore' : 'no-update'
      };
    } finally {
      // 100% 还原玩家原本的游戏内筛选与排序，绝不留任何副作用！
      if (useSaveRestore && savedFilter !== null) {
        await sleep(60);
        await callGameApi(
          normalBuilder(1),
          'POST',
          { sort: savedSort || {}, filter: savedFilter, is_new: true, status: 2, use_default: 0 },
          { suppressEmit: true }
        );
      }
    }
  }

  // 动态发现全部最多 12 个可变分配的武器仓 & 召唤仓（绝不写死 6+6，并合并两个官方接口防止漏字段！）
  async function discoverAllDynamicStashes() {
    const merged = { weapon: new Map(), summon: new Map() };
    const ingest = (kind, arr) => {
      for (const c of (Array.isArray(arr) ? arr : [])) {
        if (!c || !c.id) continue;
        const id = String(c.id);
        const prev = merged[kind].get(id) || {};
        const numVal = c.number != null ? Number(c.number) : (c.count != null ? Number(c.count) : (c.current_number != null ? Number(c.current_number) : prev.number));
        merged[kind].set(id, {
          id,
          no: Number(c.no ?? prev.no ?? (merged[kind].size + 1)),
          name: String(c.name || prev.name || '').trim(),
          number: Number.isFinite(numVal) ? numVal : -1,
          max: Number(c.max ?? prev.max ?? 200)
        });
      }
    };

    const idxRes = await callGameApi('container/content/index', 'GET');
    const ciList = idxRes.data?.option?.container_info?.list;
    if (ciList) {
      ingest('weapon', ciList.weapon);
      ingest('summon', ciList.summon);
    }
    await sleep(100);
    const wRes = await callGameApi('container/containers/weapon', 'GET');
    ingest('weapon', extractListArray(wRes.data));
    await sleep(100);
    const sRes = await callGameApi('container/containers/summon', 'GET');
    ingest('summon', extractListArray(sRes.data));

    const finalize = (map, prefix) => Array.from(map.values())
      .sort((a, b) => a.no - b.no)
      .map((c, i) => {
        const no = c.no || (i + 1);
        const cname = c.name || `${prefix}${no}`;
        const label = `${prefix}${no}${cname && !cname.includes(String(no)) ? '·' + cname : ''}`;
        stashNameById.set(c.id, label);
        return { ...c, no, name: cname, label };
      });

    return {
      weapon: finalize(merged.weapon, '武器仓'),
      summon: finalize(merged.summon, '召唤仓')
    };
  }

  let syncRunning = false;
  async function runUserTriggeredFullSync() {
    if (syncRunning) return;
    syncRunning = true;
    const report = (step, pct) => emit({ syncProgress: { running: true, step, pct } });

    try {
      report(`① [v${ENGINE_VER}] 读取宝晶石、活动横幅与官方系列筛选表...`, 4);
      await callGameApi('shop/point_list', 'GET');
      await sleep(120);
      await callGameApi('listall/content/index', 'GET');
      await sleep(120);
      const mp = await callGameApi('mypage/content', 'GET');
      await sleep(120);
      await callGameApi('quest/content/index', 'GET');
      await sleep(120);
      const mpEvs = mp?.data?.data ? parseEventsFromHtml(mp.data.data) : [];
      for (const ev of mpEvs.slice(0, 4)) {
        if (!ev.endMs && /^event\//i.test(ev.route)) {
          const baseEv = ev.route.match(/^(event\/[^/]+)/i)?.[1] || ev.route;
          const slug = baseEv.replace(/^event\//i, '');
          const r0 = await callGameApi(`${baseEv}/top/content/index`, 'GET');
          if (!r0.ok) {
            await sleep(100);
            const r1 = await callGameApi(`${slug}/top/content/index`, 'GET');
            if (!r1.ok) { await sleep(100); await callGameApi(`${slug}/top/content/newindex`, 'GET'); }
          }
          await sleep(120);
        } else if (!ev.endMs && /^skyscope_campaign\//i.test(ev.route)) {
          const baseSky = ev.route.match(/^(skyscope_campaign\/[^/]+)/i)?.[1] || ev.route;
          await callGameApi(`${baseSky}/content/index`, 'GET');
          await sleep(120);
        }
      }

      report('② 读取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 流砂 / 全素材...', 10);
      let itemCnt = 0;
      for (const ep of [
        'item/recovery_and_evolution_list_by_filter_mode',
        'item/article_list_by_filter_mode',
        'item/article_list'
      ]) {
        const r = await callItemEndpoint(ep);
        itemCnt += (r.counts?.items || 0);
        await sleep(140);
      }

      // ③ 全部角色（安全保存/还原玩家筛选 + 6属打标 + 无属性露莉亚兜底）
      report('③ 同步全部角色（全6属精准打标 · 自动保护原筛选）...', 16);
      const npcRes = await fetchSpaceAllItems(
        'npc',
        null,
        (p) => `npc/list/${p}`,
        '背包',
        0,
        (dp, got, tot, el) => report(`③ 角色同步(${el})：已录 ${got}/${tot || '?'} 名`, Math.min(34, 16 + Math.round((got / Math.max(1, tot || 600)) * 18)))
      );
      if (npcRes.items.length > 0) {
        emit({ replaceSnapshot: { kind: 'npc', scope: 'bag', items: npcRes.items, officialTotal: npcRes.officialTotal } });
      }

      // ④ 全部背包武器（自校验无筛选全量 + 6属打标 + 无属性兜底）
      report('④ 同步背包全部武器（自校验绕过筛选 · 全6属打标）...', 36);
      const bagWRes = await fetchSpaceAllItems(
        'weapon',
        (p) => `weapon/list_without_filter_update/${p}`,
        (p) => `weapon/list/${p}`,
        '背包',
        0,
        (dp, got, tot, el) => report(`④ 背包武器(${el})：已录 ${got}/${tot || '?'} 把`, Math.min(52, 36 + Math.round((got / Math.max(1, tot || 500)) * 16)))
      );
      if (bagWRes.items.length > 0) {
        emit({ replaceSnapshot: { kind: 'weapon', scope: 'bag', items: bagWRes.items, officialTotal: bagWRes.officialTotal } });
      }

      // ⑤ 全部背包召唤石（自校验彻底突破 30 包筛选限制 + 全6属打标 + 清理幽灵副本！）
      report('⑤ 同步背包全部召唤石（自校验绕过筛选 · 全6属打标）...', 54);
      const bagSRes = await fetchSpaceAllItems(
        'summon',
        (p) => `summon/list_without_filter_update/${p}`,
        (p) => `summon/list/${p}`,
        '背包',
        0,
        (dp, got, tot, el) => report(`⑤ 背包召唤(${el})：已录 ${got}/${tot || '?'} 个`, Math.min(64, 54 + Math.round((got / Math.max(1, tot || 200)) * 10)))
      );
      if (bagSRes.items.length > 0) {
        emit({ replaceSnapshot: { kind: 'summon', scope: 'bag', items: bagSRes.items, officialTotal: bagSRes.officialTotal } });
      }

      // ⑥ 动态发现并遍历全部最多 12 个可变分配的武器仓 & 召唤仓！
      report('⑥ 动态探测全部已开通仓库（支持 1~12 仓任意武器/召唤分配）...', 66);
      const stashes = await discoverAllDynamicStashes();
      const nonEmptyW = stashes.weapon.filter(c => c.number !== 0);
      const nonEmptyS = stashes.summon.filter(c => c.number !== 0);

      const allStashWeapons = [];
      let weaponStashExpected = 0;
      for (let i = 0; i < nonEmptyW.length; i++) {
        const st = nonEmptyW[i];
        const basePct = 67 + Math.round((i / Math.max(1, nonEmptyW.length)) * 17);
        const r = await fetchSpaceAllItems(
          'weapon',
          (p) => `weapon/container_list_without_filter_update/${p}/${st.id}`,
          (p) => `weapon/container_list/${p}/${st.id}`,
          st.label,
          st.number > 0 ? st.number : 0,
          (dp, got, tot, el) => report(`⑥ 武器仓 ${i + 1}/${nonEmptyW.length}（${st.label}·${el}）：${got}/${tot || st.number || '?'} 把`, basePct)
        );
        weaponStashExpected += Math.max(st.number > 0 ? st.number : 0, r.officialTotal || r.items.length);
        allStashWeapons.push(...r.items);
        await sleep(90);
      }
      emit({
        replaceSnapshot: {
          kind: 'weapon',
          scope: 'stash',
          items: allStashWeapons,
          officialTotal: weaponStashExpected,
          stashMeta: { count: stashes.weapon.length, expected: weaponStashExpected, read: allStashWeapons.length, list: stashes.weapon }
        }
      });

      const allStashSummons = [];
      let summonStashExpected = 0;
      for (let i = 0; i < nonEmptyS.length; i++) {
        const st = nonEmptyS[i];
        const basePct = 85 + Math.round((i / Math.max(1, nonEmptyS.length)) * 13);
        const r = await fetchSpaceAllItems(
          'summon',
          (p) => `summon/container_list_without_filter_update/${p}/${st.id}`,
          (p) => `summon/container_list/${p}/${st.id}`,
          st.label,
          st.number > 0 ? st.number : 0,
          (dp, got, tot, el) => report(`⑥ 召唤仓 ${i + 1}/${nonEmptyS.length}（${st.label}·${el}）：${got}/${tot || st.number || '?'} 个`, basePct)
        );
        summonStashExpected += Math.max(st.number > 0 ? st.number : 0, r.officialTotal || r.items.length);
        allStashSummons.push(...r.items);
        await sleep(90);
      }
      emit({
        replaceSnapshot: {
          kind: 'summon',
          scope: 'stash',
          items: allStashSummons,
          officialTotal: summonStashExpected,
          stashMeta: { count: stashes.summon.length, expected: summonStashExpected, read: allStashSummons.length, list: stashes.summon }
        }
      });

      const missing = [];
      if (npcRes.items.length === 0) missing.push('角色(/#list)');
      if (itemCnt === 0) missing.push('素材(/#item)');
      if (bagWRes.officialTotal > 0 && bagWRes.items.length < bagWRes.officialTotal) {
        missing.push(`背包武器(${bagWRes.items.length}/${bagWRes.officialTotal})`);
      }
      if (bagSRes.officialTotal > 0 && bagSRes.items.length < bagSRes.officialTotal) {
        missing.push(`背包召唤(${bagSRes.items.length}/${bagSRes.officialTotal})`);
      }
      if (weaponStashExpected > 0 && allStashWeapons.length < weaponStashExpected) {
        missing.push(`武器仓(${allStashWeapons.length}/${weaponStashExpected})`);
      }
      if (summonStashExpected > 0 && allStashSummons.length < summonStashExpected) {
        missing.push(`召唤仓(${allStashSummons.length}/${summonStashExpected})`);
      }

      emit({
        syncProgress: {
          running: false,
          pct: 100,
          doneWithDedupe: true,
          syncSchemaVersion: 3,
          engineVer: ENGINE_VER,
          stashSummary: {
            weaponStashes: stashes.weapon.length,
            weaponExpected: weaponStashExpected,
            weaponRead: allStashWeapons.length,
            summonStashes: stashes.summon.length,
            summonExpected: summonStashExpected,
            summonRead: allStashSummons.length
          },
          syncReport: {
            ver: ENGINE_VER,
            npc: { read: npcRes.items.length, total: npcRes.officialTotal, mode: npcRes.mode },
            bagWeapon: { read: bagWRes.items.length, total: bagWRes.officialTotal, mode: bagWRes.mode },
            bagSummon: { read: bagSRes.items.length, total: bagSRes.officialTotal, mode: bagSRes.mode },
            stashWeapon: { stashes: stashes.weapon.length, read: allStashWeapons.length, total: weaponStashExpected },
            stashSummon: { stashes: stashes.summon.length, read: allStashSummons.length, total: summonStashExpected }
          },
          missingNote: missing.length > 0 ? `缺口：${missing.join('、')}` : ''
        }
      });
    } catch (err) {
      emit({ syncProgress: { running: false, step: `同步中断：${err?.message || '请确认游戏已登录并刷新页面'}`, pct: 0 } });
    } finally {
      syncRunning = false;
    }
  }

  // ── 1:1 游戏内官方 DATA_ID 服务端精准筛选执行器（自校验 + 绝不残留改动玩家筛选！）──
  async function runLiveServerFilter(req) {
    const { reqId, kind, filterObj, locFilter } = req || {};
    if (!reqId || !['npc', 'weapon', 'summon'].includes(kind)) return;
    const baseFilter = UNRESTRICTED_FILTER[kind] || { 5: '00000', 6: '000000', 24: [] };
    const effectiveFilter = { ...baseFilter, ...(filterObj || {}) };
    const matchedIds = new Set();
    const matchedUids = new Set();

    const collect = (arr) => {
      for (const it of arr) {
        const mid = String(it?.master?.id || it?.id || '');
        const uid = String(it?.param?.id || it?.id || '');
        if (mid) matchedIds.add(mid);
        if (uid) matchedUids.add(uid);
      }
    };

    const scanSpace = async (noUpdateBuilder, normalBuilder, maxP = 30) => {
      let needSaveRestore = (kind === 'npc' || !noUpdateBuilder);
      if (!needSaveRestore) {
        const r1 = await callGameApi(noUpdateBuilder(1), 'POST', { sort: {}, filter: effectiveFilter, status: 2 }, { suppressEmit: true });
        if (r1.ok && r1.data && serverHonoredRequestedFilter(filterObj, r1.data?.options?.filter)) {
          collect(extractListArray(r1.data));
          const lastP = Math.min(Number(r1.data?.last || 1), maxP);
          for (let p = 2; p <= lastP; p++) {
            await sleep(80);
            const rp = await callGameApi(noUpdateBuilder(p), 'POST', { sort: {}, filter: effectiveFilter, status: 2 }, { suppressEmit: true });
            if (!rp.ok || !rp.data) break;
            const arr = extractListArray(rp.data);
            if (arr.length === 0) break;
            collect(arr);
          }
          return;
        }
        needSaveRestore = true;
      }

      if (needSaveRestore) {
        const snap = await callGameApi(normalBuilder(1), 'POST', { is_new: true, status: 2, use_default: 0 }, { suppressEmit: true });
        if (!snap.ok || !snap.data) return;
        const savedSort = snap.data?.options?.sort || {};
        const savedFilter = snap.data?.options?.filter || {};
        const mergedFilter = { ...buildZeroedFilter(savedFilter, kind), ...(filterObj || {}) };
        try {
          const r1 = await callGameApi(normalBuilder(1), 'POST', { sort: savedSort, filter: mergedFilter, is_new: true, status: 2, use_default: 0 }, { suppressEmit: true });
          if (!r1.ok || !r1.data) return;
          collect(extractListArray(r1.data));
          const lastP = Math.min(Number(r1.data?.last || 1), maxP);
          for (let p = 2; p <= lastP; p++) {
            await sleep(80);
            const rp = await callGameApi(normalBuilder(p), 'POST', { sort: savedSort, filter: mergedFilter, is_new: true, status: 2, use_default: 0 }, { suppressEmit: true });
            if (!rp.ok || !rp.data) break;
            const arr = extractListArray(rp.data);
            if (arr.length === 0) break;
            collect(arr);
          }
        } finally {
          await sleep(50);
          await callGameApi(normalBuilder(1), 'POST', { sort: savedSort, filter: savedFilter, is_new: true, status: 2, use_default: 0 }, { suppressEmit: true });
        }
      }
    };

    try {
      if (kind === 'npc' || locFilter !== 'stash') {
        await scanSpace(
          kind === 'npc' ? null : (p) => `${kind}/list_without_filter_update/${p}`,
          (p) => `${kind}/list/${p}`,
          30
        );
      }
      if ((kind === 'weapon' || kind === 'summon') && locFilter !== 'bag') {
        const stashes = await discoverAllDynamicStashes();
        const targetList = (stashes[kind] || []).filter(c => c.number !== 0);
        for (const st of targetList) {
          await scanSpace(
            (p) => `${kind}/container_list_without_filter_update/${p}/${st.id}`,
            (p) => `${kind}/container_list/${p}/${st.id}`,
            25
          );
          await sleep(75);
        }
      }
      emit({
        liveFilterResult: {
          reqId,
          ok: true,
          kind,
          matchedIds: Array.from(matchedIds),
          matchedUids: Array.from(matchedUids)
        }
      });
    } catch (e) {
      emit({ liveFilterResult: { reqId, ok: false, kind, error: String(e?.message || e) } });
    }
  }

  // 支持多通道防重执行（storage + executeScript + tabs.sendMessage 同发不重复触发）
  const handledCmdIds = window.__GBF_NAV_HANDLED_CMDS__ || new Set();
  window.__GBF_NAV_HANDLED_CMDS__ = handledCmdIds;

  function handleCmd(data) {
    if (!data) return;
    const cid = data.cmdId ? String(data.cmdId) : '';
    if (cid) {
      if (handledCmdIds.has(cid)) return;
      handledCmdIds.add(cid);
      if (handledCmdIds.size > 80) {
        const first = handledCmdIds.values().next().value;
        handledCmdIds.delete(first);
      }
    }
    if (data.cmd === 'RUN_FULL_SYNC') runUserTriggeredFullSync();
    else if (data.cmd === 'RUN_LIVE_FILTER') runLiveServerFilter(data.req);
  }

  // 注册最新引擎处理器（热替换旧版本，无需重启游戏页！）
  window.__GBF_NAV_ENGINE__ = { ver: ENGINE_VER, handleCmd, inspectJson };

  if (!window.__GBF_NAV_HOOKS_INSTALLED__) {
    window.__GBF_NAV_HOOKS_INSTALLED__ = true;
    window.addEventListener('message', (ev) => {
      if (ev.source !== window || !ev.data || ev.data.source !== 'GBF_NAV_CMD') return;
      if (window.__GBF_NAV_ENGINE__?.handleCmd) window.__GBF_NAV_ENGINE__.handleCmd(ev.data);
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
          if (this.responseType === '' || this.responseType === 'text') {
            window.__GBF_NAV_ENGINE__?.inspectJson?.(this.__gbfNavUrl, this.responseText);
          }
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
              resp.clone().text().then(t => window.__GBF_NAV_ENGINE__?.inspectJson?.(url, t)).catch(() => {});
            }
          } catch {}
          return resp;
        });
      };
    }
  }
})();
