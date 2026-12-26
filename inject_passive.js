// GBF 领航员 · 页面主世界轻量只读监听器（v1.1 真实仓库全量被动采集）
// 安全红线：100% 只读旁路观察游戏自身已发出的 XHR/fetch 响应，绝不主动额外发包、绝不抢占 debugger！
(() => {
  if (window.__GBF_NAV_PASSIVE_INSTALLED__) return;
  window.__GBF_NAV_PASSIVE_INSTALLED__ = true;

  const EL_MAP = { 1: 'fire', 2: 'water', 3: 'earth', 4: 'wind', 5: 'light', 6: 'dark' };

  const emit = (payload) => {
    try {
      window.postMessage({ source: 'GBF_NAV_PASSIVE', payload }, '*');
    } catch {}
  };

  function extractListArray(data) {
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.list)) return data.list;
    if (Array.isArray(data?.data?.list)) return data.data.list;
    if (Array.isArray(data?.npc)) return data.npc;
    if (Array.isArray(data?.weapon)) return data.weapon;
    if (Array.isArray(data?.summon)) return data.summon;
    return [];
  }

  function inspectJson(url, text) {
    if (!url || !text || text.length < 2) return;
    const trimmed = text.trim();
    if (trimmed[0] !== '{' && trimmed[0] !== '[') return;
    let data;
    try {
      data = JSON.parse(trimmed);
    } catch {
      return;
    }

    // 1. 玩家等级 / 宝晶石 / 商店点数（shop/point_list 实测返回 amount & trangect_drop）
    if (url.includes('/user/status') || url.includes('/user/content/index') || url.includes('/mypage/content')) {
      const rank = Number(data?.status?.level || data?.user?.rank || data?.option?.user_status?.level || 0);
      const crystals = data?.status?.stone != null ? Number(data.status.stone) : undefined;
      if (rank || crystals !== undefined) {
        emit({ playerRank: rank || undefined, crystals });
      }
    }
    if (url.includes('/shop/point_list')) {
      const crystals = data?.amount != null ? Number(data.amount) : undefined;
      const drops = data?.trangect_drop != null ? Number(data.trangect_drop) : undefined;
      if (crystals !== undefined || drops !== undefined) {
        emit({ crystals, journeyDropPoints: drops });
      }
    }

    // 2. 水滴（雫）加成剩余时间
    if (url.includes('/shop_point/support') || url.includes('/user/journey_drop') || url.includes('/shop/exchange/trajectory')) {
      const actives = Array.isArray(data?.active_support) ? data.active_support : (Array.isArray(data?.support_list) ? data.support_list.filter(x => Number(x.remain_time) > 0) : []);
      if (actives.length > 0) {
        const maxRemain = Math.max(...actives.map(a => Number(a.remain_time || 0)));
        const names = actives.map(a => a.name || '水滴加成').slice(0, 3).join(' · ');
        if (maxRemain > 0) {
          emit({ waterDrop: { active: true, buffs: names, expiresAt: Date.now() + maxRemain * 1000 } });
        }
      }
    }

    // 3. 共斗每日任务 / Pro 扫荡状态 / 未确认副本数 / 沙盒 AAP
    if (url.includes('/coopraid/mission')) {
      const list = extractListArray(data);
      if (list.length > 0) {
        const allDone = list.every(m => Number(m.is_received) === 1 || Number(m.clear_flag) === 1);
        emit({ coopCompleted: allDone });
      }
    }
    if (url.includes('/quest/unclaimed_reward') || url.includes('/quest/assist_unclaimed') || url.includes('/quest/content/newassist') || url.includes('/rest/quest/assist_list')) {
      const explicitCount = data?.unclaimed_count ?? data?.unclaimed_reward_count ?? data?.unclaimed_num ?? data?.option?.unclaimed_count ?? data?.option?.unclaimed_num;
      const listLen = (url.includes('unclaimed') && Array.isArray(data?.list)) ? data.list.length : undefined;
      const count = explicitCount != null ? Number(explicitCount) : listLen;
      if (count != null && !Number.isNaN(count)) {
        emit({ unclaimedRaidCount: count });
      }
    }
    if (url.includes('/quest/content/bulk_pro_quest_skip') || url.includes('/rest/quest/skip_quest_list')) {
      const list = extractListArray(data);
      if (list.length > 0) {
        const remain = list.filter(q => Number(q.remaining_count || q.remain_count || 0) > 0).length;
        emit({ proRemainCount: remain });
      }
    }
    if ((url.includes('/replicard/') || url.includes('/arcarum')) && (data?.aap != null || data?.current_aap != null)) {
      emit({ sandboxAap: Number(data.aap ?? data.current_aap) });
    }

    // 4. 真实角色仓库采集（列表页 / 编成页 / 仓库页 / 自动探索页，同时记录 userNpcId 用于一键直达上限解放！）
    if (/\/(?:rest\/)?(?:npc|list\/npc|party\/npc|party\/deck|container\/npc|expedition\/)/i.test(url)) {
      const items = [];
      const arr = extractListArray(data);
      const sources = [...arr];
      if (Array.isArray(data?.member_list)) sources.push(...data.member_list);
      if (Array.isArray(data?.deck?.npc)) sources.push(...data.deck.npc);
      else if (data?.deck?.npc && typeof data.deck.npc === 'object') sources.push(...Object.values(data.deck.npc));

      const mapChar = (it) => {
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
          rarity,
          level,
          maxLevel,
          uncap,
          maxUncap
        };
      };

      for (const it of sources) {
        const mapped = mapChar(it);
        if (mapped) items.push(mapped);
      }
      if (items.length > 0) emit({ capturedChars: items });

      // 若是自动探索编成页接口，单独上报当前 4 人探索队快照
      if (/\/expedition\//i.test(url) && Array.isArray(data?.member_list)) {
        const expMembers = data.member_list.map(mapChar).filter(Boolean);
        if (expMembers.length > 0) emit({ expeditionParty: expMembers });
      }
    }

    // 5. 真实武器仓库采集（列表页 / 武器盘 / 仓库）
    if (/\/(?:rest\/)?(?:weapon|list\/weapon|party\/weapon|party\/deck|container\/weapon)/i.test(url)) {
      const items = [];
      const arr = extractListArray(data);
      const sources = [...arr];
      if (data?.deck?.pc?.weapons && typeof data.deck.pc.weapons === 'object') {
        sources.push(...Object.values(data.deck.pc.weapons));
      }
      for (const it of sources) {
        const master = it?.master || it;
        const param = it?.param || it;
        const masterId = String(master?.id || it?.weapon_id || '');
        if (!/^10\d{8}$/.test(masterId)) continue;
        items.push({
          id: masterId,
          name: master?.name || it?.name || masterId,
          el: EL_MAP[Number(master?.attribute || it?.attribute)] || '',
          rarity: Number(master?.rarity || it?.rarity || 4),
          level: Number(param?.level || it?.level || 1),
          skillLevel: Number(param?.skill_level || it?.skill_level || 1),
          uncap: Number(param?.evolution || it?.evolution || 0)
        });
      }
      if (items.length > 0) emit({ capturedWeapons: items });
    }

    // 6. 真实召唤石仓库采集
    if (/\/(?:rest\/)?(?:summon|list\/summon|party\/summon|party\/deck|container\/summon)/i.test(url)) {
      const items = [];
      const arr = extractListArray(data);
      const sources = [...arr];
      if (data?.deck?.pc?.summons && typeof data.deck.pc.summons === 'object') {
        sources.push(...Object.values(data.deck.pc.summons));
      }
      for (const it of sources) {
        const master = it?.master || it;
        const param = it?.param || it;
        const masterId = String(master?.id || it?.summon_id || '');
        if (!/^20\d{8}$/.test(masterId)) continue;
        items.push({
          id: masterId,
          name: master?.name || it?.name || masterId,
          el: EL_MAP[Number(master?.attribute || it?.attribute)] || '',
          rarity: Number(master?.rarity || it?.rarity || 4),
          level: Number(param?.level || it?.level || 1),
          uncap: Number(param?.evolution || it?.evolution || 0)
        });
      }
      if (items.length > 0) emit({ capturedSummons: items });
    }

    // 7. 真实材料 / 消耗品仓库采集（/item/article_list* /item/recovery_and_evolution_list*）
    if (/\/item\/(?:article_list|recovery_and_evolution_list|item_list)/i.test(url)) {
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
      if (items.length > 0) emit({ capturedMaterials: items });
    }

    // 8. 卡池信息
    if (url.includes('/gacha/list')) {
      const legend = data?.legend || {};
      const rateStr = String(legend?.caption || legend?.name || '');
      const isGala = /グランデ|レジェンドフェス|6%|Flash|Premium/i.test(rateStr);
      emit({
        gachaContext: {
          inGachaPage: true,
          isGala,
          rate: isGala ? '6% FES 卡池（建议评估）' : '3% 普通池（通常建议跳过）'
        }
      });
    }
  }

  // 旁路只读包装 XMLHttpRequest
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
          inspectJson(this.__gbfNavUrl, this.responseText);
        }
      } catch {}
    });
    return origSend.apply(this, arguments);
  };

  // 旁路只读包装 fetch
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
