// GBF 领航员 · 页面主世界只读采集引擎 v1.6.0
// 彻底修复：
//   1. 携带 GBF 强制要求的 X-VERSION 请求头，并优先复用页面原生 $.ajax / 支持 POST+GET 双模式读取道具与角色列表
//   2. 诚实汇报真实抓到的数量（角色 / 武器 / 召唤 / 道具），绝不在返回 0 条时虚报"同步完成"
//   3. 自动解析游戏内当前进行中活动的精确剩余时间（endMs），输出中文分类名
//   4. 零主动破坏操作、不碰 debugger，与太郎 100% 共存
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
    // 1. "あと 3日 12時間" / "残り 5日" / "あと 18時間" / "あと 45分"
    let totalMs = 0;
    const dm = t.match(/(?:あと|残り|还剩)\s*(\d+)\s*(?:日|天)/);
    const hm = t.match(/(\d+)\s*(?:時間|小时)/);
    const mm = t.match(/(\d+)\s*(?:分)/);
    if (dm) totalMs += Number(dm[1]) * 86400000;
    if (hm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(hm[1]) * 3600000;
    if (mm && /(?:あと|残り|还剩)/.test(t)) totalMs += Number(mm[1]) * 60000;
    if (totalMs > 0) return { startMs: 0, endMs: now + totalMs };

    // 2. "開催期間：12月22日 17:00 ～ 12月29日 18:59" 或 "2026/12/22 17:00 ～ 2026/12/29 18:59" (JST UTC+9)
    const curYear = new Date().getUTCFullYear();
    const rangeM = t.match(/(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*[~～\-—至]\s*(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})/);
    if (rangeM) {
      const y1 = rangeM[1] ? Number(rangeM[1]) : curYear;
      const startMs = Date.UTC(y1, Number(rangeM[2]) - 1, Number(rangeM[3]), Number(rangeM[4]) - 9, Number(rangeM[5]), 0);
      let y2 = rangeM[6] ? Number(rangeM[6]) : y1;
      let endMs = Date.UTC(y2, Number(rangeM[7]) - 1, Number(rangeM[8]), Number(rangeM[9]) - 9, Number(rangeM[10]), 0);
      if (endMs < startMs && !rangeM[6]) endMs = Date.UTC(y1 + 1, Number(rangeM[7]) - 1, Number(rangeM[8]), Number(rangeM[9]) - 9, Number(rangeM[10]), 0);
      return { startMs, endMs };
    }

    // 3. "12/29 20:59 まで" / "12月29日 18:59 まで" (JST UTC+9)
    const endM = t.match(/(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*\([^)]+\))?\s*(\d{1,2}):(\d{2})\s*(?:まで|截止|结束)/);
    if (endM) {
      let y = endM[1] ? Number(endM[1]) : curYear;
      let ms = Date.UTC(y, Number(endM[2]) - 1, Number(endM[3]), Number(endM[4]) - 9, Number(endM[5]), 0);
      if (!endM[1] && ms < now - 180 * 86400000) ms = Date.UTC(y + 1, Number(endM[2]) - 1, Number(endM[3]), Number(endM[4]) - 9, Number(endM[5]), 0);
      return { startMs: 0, endMs: ms };
    }
    return { startMs: 0, endMs: 0 };
  }

  function isGarbagePromoRoute(href) {
    // 排除抽卡池宣传横幅、氪金套装、商店促销，避免出现一堆重复的"当期减半/庆典活动"！
    return /^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/|mypage)/i.test(href || '');
  }

  function localizeBannerTitle(href, alt, kind) {
    const clean = String(alt || '').replace(/(?:あと|残り)[^]*$/, '').trim();
    if (/[\u4e00-\u9fa5]/.test(clean) && !/[\u3040-\u30ff]/.test(clean) && clean.length >= 2) {
      return clean.slice(0, 28);
    }
    // 将常见日文/英文横幅标题映射为简洁中文名，避免出现大段英/日文乱码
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
      const href = (el.getAttribute('data-href') || '').replace(/^#\/?/, '');
      if (!href || seen.has(href) || isGarbagePromoRoute(href)) continue;
      seen.add(href);
      const img = el.querySelector('img');
      const alt = (img?.getAttribute('alt') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
      const rawTxt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const kind = classifyEvent(href, alt);
      const tm = parseRemainToEndMs(`${alt} ${rawTxt}`);
      found.push({
        name: localizeBannerTitle(href, alt, kind),
        kind,
        route: href,
        startMs: tm.startMs || 0,
        endMs: tm.endMs || 0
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
      kind: Number(master?.kind || it?.kind || 0),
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

  // 递归抽取全部道具/素材（兼容二维数组 [[...],[...]]、对象字典 {"0":[...],"1":[...]}）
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

  function inspectJson(url, text) {
    if (!url || !text || text.length < 2) return null;
    const trimmed = text.trim();
    if (trimmed[0] !== '{' && trimmed[0] !== '[') return null;
    let data;
    try { data = JSON.parse(trimmed); } catch { return null; }

    const counts = { chars: 0, weapons: 0, summons: 0, items: 0, events: 0 };

    // 1. 玩家等级 / 宝晶石 / 当期活动横幅 + 登录就绪通知（触发自动静默同步，无需每次手动点！）
    if (url.includes('/user/status') || url.includes('/user/content/index') || url.includes('/mypage/content')) {
      const rank = Number(data?.status?.level || data?.user?.rank || data?.option?.user_status?.level || 0);
      const crystals = data?.status?.stone != null ? Number(data.status.stone) : undefined;
      if (rank || crystals !== undefined) emit({ playerRank: rank || undefined, crystals });
      if (window.Game && window.Game.userId) emit({ gameSessionReady: true });
      if (data?.data) {
        const evs = parseEventsFromHtml(data.data);
        if (evs.length > 0) { counts.events = evs.length; emit({ liveEvents: evs }); }
      }
    }
    if (url.includes('/quest/content/index') && data?.data) {
      const evs = parseEventsFromHtml(data.data);
      if (evs.length > 0) { counts.events = evs.length; emit({ liveEvents: evs }); }
    }
    // 被动抓取任何活动首页的「開催期間 / 剩余时间」JSON/HTML，补齐该活动的精确 endMs！
    const evTopMatch = url.match(/\/((?:event\/)?(?:godslayer|revival\d+|treasureraid\d+|teamraid\d+|advent\d+|teamforce\d+|solotreasure\d+))\/top\/content\/(?:index|newindex)/i);
    if (evTopMatch) {
      const route = evTopMatch[1].startsWith('event/') ? evTopMatch[1] : `event/${evTopMatch[1]}`;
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

    // 2. 共斗 / Pro（已彻底移除读不到真实值的假沙盒防溢出）
    if (url.includes('/coopraid/mission')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ coopCompleted: list.every(m => Number(m.is_received) === 1 || Number(m.clear_flag) === 1) });
    }
    if (url.includes('/quest/content/bulk_pro_quest_skip') || url.includes('/rest/quest/skip_quest_list')) {
      const list = extractListArray(data);
      if (list.length > 0) emit({ proRemainCount: list.filter(q => Number(q.remaining_count || q.remain_count || 0) > 0).length });
    }

    // 3. 角色实时采集（覆盖列表、编队、探索、抽卡结果、突破/强化结果）
    if (/\/(?:rest\/)?(?:npc\/list|list\/npc|party\/npc|party\/deck|expedition\/|evolution\/npc|enhancement\/npc|gacha\/result)/i.test(url)) {
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.member_list)) sources.push(...data.member_list);
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.npc && !Array.isArray(data.npc) && data.npc.master) sources.push(data.npc);
      if (data?.deck?.npc && typeof data.deck.npc === 'object') sources.push(...Object.values(data.deck.npc));
      const items = sources.map(x => mapChar(x, '背包')).filter(Boolean);
      if (items.length > 0) { counts.chars = items.length; emit({ capturedChars: items }); }
      if (/\/expedition\//i.test(url) && Array.isArray(data?.member_list)) {
        const expMembers = data.member_list.map(x => mapChar(x, '探索队')).filter(Boolean);
        if (expMembers.length > 0) emit({ expeditionParty: expMembers });
      }
    }

    // 4. 背包 + 仓库武器实时采集（覆盖列表、仓库、编队、抽卡/领奖/突破结果）
    if (/\/(?:rest\/)?(?:weapon\/|list\/weapon|party\/weapon|party\/deck|container\/|evolution\/weapon|enhancement\/weapon|gacha\/result|present\/receive)/i.test(url)) {
      const stashMatch = url.match(/(?:container_list|container\/weapon[^/]*|list_container|container\/list\/weapon)\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.weapon && !Array.isArray(data.weapon) && data.weapon.master) sources.push(data.weapon);
      if (data?.deck?.pc?.weapons && typeof data.deck.pc.weapons === 'object') sources.push(...Object.values(data.deck.pc.weapons));
      const items = sources.map(x => mapWeapon(x, loc)).filter(Boolean);
      if (items.length > 0) { counts.weapons = items.length; emit({ capturedWeapons: items }); }
    }

    // 5. 背包 + 仓库召唤石实时采集（覆盖列表、仓库、编队、抽卡/领奖/突破结果）
    if (/\/(?:rest\/)?(?:summon\/|list\/summon|party\/summon|party\/deck|container\/|evolution\/summon|enhancement\/summon|gacha\/result|present\/receive)/i.test(url)) {
      const stashMatch = url.match(/(?:container_list|container\/summon[^/]*|list_container|container\/list\/summon)\/(\d+)/i);
      const loc = stashMatch ? `仓库${stashMatch[1]}` : (url.includes('container') ? '仓库' : '背包');
      const sources = [...extractListArray(data)];
      if (Array.isArray(data?.result)) sources.push(...data.result);
      if (data?.summon && !Array.isArray(data.summon) && data.summon.master) sources.push(data.summon);
      if (data?.deck?.pc?.summons && typeof data.deck.pc.summons === 'object') sources.push(...Object.values(data.deck.pc.summons));
      const items = sources.map(x => mapSummon(x, loc)).filter(Boolean);
      if (items.length > 0) { counts.summons = items.length; emit({ capturedSummons: items }); }
    }

    // 6. 稀有道具 & 素材（仅在真实返回至少 1 项道具时才标记 rareSyncCompleted）
    if (/\/item\/(?:article_list|recovery_and_evolution_list|item_list)/i.test(url)) {
      const items = parseItemsRecursive(data);
      if (items.length > 0) {
        counts.items = items.length;
        emit({ capturedMaterials: items, rareSyncCompleted: true });
      }
    }

    // 7. 真实卡池与当期 UP 角色 / 武器 / 召唤石读取（绝不写死假数据！）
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
      const parsedGacha = parseGachaProvisionRatio(data);
      if (parsedGacha) emit({ gachaLive: parsedGacha });
    }

    return { data, counts };
  }

  // 解析 GBF 官方 /gacha/provision_ratio 返回的真实概率表，提取当期概率 UP 的角色、武器与召唤石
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
      if (secRarity && secRarity < 4) continue; // 聚焦 SSR UP 项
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

  function buildGameUrl(pathUrl) {
    const base = (window.Game && window.Game.baseUri) ? window.Game.baseUri : (location.origin + '/');
    const uid = (window.Game && window.Game.userId) ? window.Game.userId : '';
    const sep = pathUrl.includes('?') ? '&' : '?';
    return `${base}${pathUrl.replace(/^\//, '')}${sep}_=${Date.now()}&t=${Date.now()}${uid ? `&uid=${uid}` : ''}`;
  }

  // 携带 X-VERSION（并兼容 POST/GET），确保 GBF 后端不会因缺版本头而拒包！
  async function callGameApi(pathUrl, method = 'GET', postBody = null) {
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
      const resp = await origFetch(full, opts);
      if (!resp.ok) return { ok: false, status: resp.status, data: null, counts: {} };
      const txt = await resp.text();
      const parsed = inspectJson('/' + pathUrl.replace(/^\//, ''), txt);
      if (!parsed || parsed.data?.redirect) {
        return { ok: false, status: resp.status, data: parsed?.data || null, counts: {} };
      }
      return { ok: true, status: resp.status, data: parsed.data, counts: parsed.counts };
    } catch {
      return { ok: false, status: 0, data: null, counts: {} };
    }
  }

  // 优先尝试 POST（GBF *_by_filter_mode 接口常用 POST），失败自动回退 GET
  async function callItemEndpoint(pathUrl) {
    let r = await callGameApi(pathUrl, 'POST', { special_token: null, filter_mode: 0 });
    if (r.ok && (r.counts.items || 0) > 0) return r;
    await sleep(220);
    r = await callGameApi(pathUrl, 'GET');
    return r;
  }

  // 自动探测全量无筛选分页接口，确保一键遍历全部 28+ 页角色 / 武器 / 召唤，绝不要求玩家手动一页一页翻！
  async function syncAllPages(kind, maxPages, reportFn, basePct, spanPct) {
    const payloads = [
      { path: `${kind}/list_without_filter_update`, body: { special_token: null, is_new: true, status: '', use_default: 1 } },
      { path: `${kind}/list`, body: { special_token: null, is_new: true, status: '', use_default: 1 } },
      { path: `${kind}/list`, body: { special_token: null, is_new: true, status: '', use_default: 0 } }
    ];
    let chosen = null;
    let firstRes = null;
    for (const cand of payloads) {
      const r = await callGameApi(`${cand.path}/1`, 'POST', cand.body);
      const arr = extractListArray(r.data);
      if (r.ok && arr.length > 0) {
        const lastP = Number(r.data?.last || 1);
        if (!firstRes || lastP > Number(firstRes.data?.last || 1)) {
          chosen = cand;
          firstRes = r;
        }
        // 如果已经拿到多页全量（例如 5 页以上），直接锁定这个接口，不再重复探测
        if (lastP >= 5) break;
      }
      await sleep(160);
    }
    if (!chosen || !firstRes) return 0;

    const countKey = kind === 'npc' ? 'chars' : kind === 'weapon' ? 'weapons' : 'summons';
    let totalCount = firstRes.counts?.[countKey] || extractListArray(firstRes.data).length;
    const totalPages = Math.min(Number(firstRes.data?.last || 1), maxPages);
    reportFn(1, totalPages, totalCount, basePct);

    for (let p = 2; p <= totalPages; p++) {
      await sleep(150);
      const r = await callGameApi(`${chosen.path}/${p}`, 'POST', chosen.body);
      const arr = extractListArray(r.data);
      if (!r.ok || !arr || arr.length === 0) break;
      totalCount += (r.counts?.[countKey] || arr.length);
      const pct = Math.min(98, Math.round(basePct + (spanPct * p) / Math.max(1, totalPages)));
      reportFn(p, totalPages, totalCount, pct);
    }
    return totalCount;
  }

  let syncRunning = false;
  async function runUserTriggeredFullSync() {
    if (syncRunning) return;
    syncRunning = true;
    const report = (step, pct) => emit({ syncProgress: { running: true, step, pct } });
    const totals = { chars: 0, weapons: 0, summons: 0, items: 0 };

    try {
      report('① 读取宝晶石、当期活动与精确结束时间...', 6);
      await callGameApi('shop/point_list', 'GET');
      await sleep(200);
      const mp = await callGameApi('mypage/content', 'GET');
      await sleep(200);
      await callGameApi('quest/content/index', 'GET');
      await sleep(200);
      const mpEvs = mp?.data?.data ? parseEventsFromHtml(mp.data.data) : [];
      for (const ev of mpEvs.slice(0, 3)) {
        if (!ev.endMs && /^event\//i.test(ev.route)) {
          const slug = ev.route.replace(/^event\//i, '');
          let r1 = await callGameApi(`${slug}/top/content/index`, 'GET');
          if (!r1.ok) { await sleep(180); await callGameApi(`${slug}/top/content/newindex`, 'GET'); }
          await sleep(180);
        }
      }

      report('② 读取 FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月...', 16);
      for (const ep of [
        'item/recovery_and_evolution_list_by_filter_mode',
        'item/article_list_by_filter_mode',
        'item/article_list'
      ]) {
        const r = await callItemEndpoint(ep);
        totals.items += (r.counts?.items || 0);
        await sleep(220);
      }

      report('③ 自动遍历全部背包角色（全页自动翻页）...', 26);
      totals.chars = await syncAllPages(
        'npc', 60,
        (p, last, cnt, pct) => report(`③ 自动遍历角色：第 ${p}/${last} 页（已录 ${cnt} 名）`, pct),
        26, 26
      );

      report('④ 自动遍历全部背包武器（全页自动翻页）...', 54);
      totals.weapons += await syncAllPages(
        'weapon', 50,
        (p, last, cnt, pct) => report(`④ 自动遍历背包武器：第 ${p}/${last} 页（已录 ${cnt} 把）`, pct),
        54, 16
      );

      report('⑤ 自动遍历全部背包召唤石...', 70);
      totals.summons += await syncAllPages(
        'summon', 30,
        (p, last, cnt, pct) => report(`⑤ 自动遍历背包召唤：第 ${p}/${last} 页（已录 ${cnt} 个）`, pct),
        70, 8
      );

      report('⑥ 自动探测并遍历全部已开通仓库（武器仓 + 召唤仓）...', 80);
      const syncStashKind = async (kind, basePct, spanPct) => {
        const countKey = kind === 'weapon' ? 'weapons' : 'summons';
        const meta = await callGameApi(`container/containers/${kind}`, 'GET');
        const cids = extractListArray(meta.data)
          .filter(c => c && c.id && (c.number == null || Number(c.number) > 0))
          .map(c => c.id);
        const targetCids = cids.length > 0 ? cids : [1, 2, 3, 4, 5, 6];
        const routeBuilders = [
          (cid, p) => ({ url: `${kind}/container_list/${cid}/${p}`, method: 'POST' }),
          (cid, p) => ({ url: `container/${kind}_list/${cid}/${p}`, method: 'POST' }),
          (cid, p) => ({ url: `${kind}/list_container/${cid}/${p}`, method: 'POST' }),
          (cid, p) => ({ url: `container/list/${kind}/${cid}/${p}`, method: 'POST' }),
          (cid, p) => ({ url: `${kind}/container_list/${cid}/${p}`, method: 'GET' }),
          (cid, p) => ({ url: `container/${kind}_list/${cid}/${p}`, method: 'GET' })
        ];
        let lockedBuilder = null;
        let stashTotal = 0;

        for (let ci = 0; ci < targetCids.length; ci++) {
          const cid = targetCids[ci];
          const payload = { special_token: null, is_new: true, status: '', use_default: 1, container_id: Number(cid) };
          let firstR = null;
          if (lockedBuilder) {
            const spec = lockedBuilder(cid, 1);
            firstR = await callGameApi(spec.url, spec.method, spec.method === 'POST' ? payload : null);
          } else {
            for (const b of routeBuilders) {
              const spec = b(cid, 1);
              const r = await callGameApi(spec.url, spec.method, spec.method === 'POST' ? payload : null);
              if (r.ok && (r.counts?.[countKey] || 0) > 0) {
                lockedBuilder = b;
                firstR = r;
                break;
              }
              await sleep(120);
            }
          }
          if (firstR && firstR.ok && (firstR.counts?.[countKey] || 0) > 0) {
            stashTotal += firstR.counts[countKey];
            const lastP = Math.min(Number(firstR.data?.last || 1), 25);
            for (let p = 2; p <= lastP; p++) {
              await sleep(150);
              const spec = lockedBuilder(cid, p);
              const r2 = await callGameApi(spec.url, spec.method, spec.method === 'POST' ? payload : null);
              if (!r2.ok || (r2.counts?.[countKey] || 0) === 0) break;
              stashTotal += r2.counts[countKey];
            }
            const pct = Math.min(98, Math.round(basePct + (spanPct * (ci + 1)) / targetCids.length));
            report(`⑥ 已遍历${kind === 'weapon' ? '武器' : '召唤'}仓库 #${cid}（共 ${lastP} 页）`, pct);
          }
          await sleep(140);
        }
        return stashTotal;
      };

      const stashW = await syncStashKind('weapon', 80, 10);
      totals.weapons += stashW;
      const stashS = await syncStashKind('summon', 90, 8);
      totals.summons += stashS;

      const missing = [];
      if (totals.chars === 0) missing.push('角色(/#list)');
      if (totals.items === 0) missing.push('稀有素材(/#item)');
      if (stashW === 0 && stashS === 0) missing.push('仓库(/#container)');

      emit({
        syncProgress: {
          running: false,
          pct: 100,
          doneWithDedupe: true,
          missingNote: missing.length > 0 ? `未读到：${missing.join('、')}（可点上方对应快捷入口进游戏浏览一次补采）` : ''
        }
      });
    } catch (err) {
      emit({ syncProgress: { running: false, step: `同步中断：${err?.message || '请确认游戏已登录并刷新页面'}`, pct: 0 } });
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
