// GBF 领航员 · 主面板交互引擎 v2.4.0
// 1. 双主题 Liquid Glass × Linear 精工界面 + 3 种布局预设（紧凑抽屉 / 极简分页 / 全折叠）
// 2. 顶部 4 主页签（今日 / 养成 / 仓库 / 设置）+ 账号阶段实盘诊断 Hero 卡
// 3. 官方 Cygames 突破星标精灵（evolution_star.png）+ 花纹鎏金等级（Lv / SLv / Rank / Stage）
// 4. 零 Emoji 纯净信息层级 + 单一数据源 SSOT 实时同步与 1:1 游戏内官方多维筛选

(() => {
  const CAT = window.GBF_NAV_CATALOG;
  const IDX = window.GBF_TEAMS_INDEX || { bosses: [], charDict: {}, weaponDict: {}, summonDict: {}, bossCount: 0, setupCount: 0 };

  const JP_TO_ZH_COMMON = {
    'ザ・サン': '太阳(转世召)',
    'ザ・デビル': '恶魔(转世召)',
    'ザ・ハングドマン': '倒吊人(转世召)',
    'ザ・スター': '星星(转世召)',
    'ザ・ムーン': '月亮(转世召)',
    'ザ・タワー': '塔(转世召)',
    'ジャッジメント': '审判(转世召)',
    'テンペランス': '节制(转世召)',
    'ジャスティス': '正义(转世召)',
    'デス': '死神(转世召)',
    'コロッサス・マグナ': '科洛萨斯·方阵(火方)',
    'ユグドラシル・マグナ': '世界树·方阵(土方)',
    'リヴァイアサン・マグナ': '利维坦·方阵(水方)',
    'ティアマト・マグナ': '提亚马特·方阵(风方)',
    'シュヴァリエ・マグナ': '修伐利耶·方阵(光方)',
    'セレスト・マグナ': '塞莱斯特·方阵(暗方)',
    'ヴェルサシア': '维尔萨西亚(破坏)',
    '至高無上の金剛覇者': '至高无上金刚霸者'
  };

  function resolveZhName(kind, id, fallbackName) {
    if (kind === 'char' && id && IDX.charDict?.[id]?.zh) return IDX.charDict[id].zh;
    if (kind === 'weapon' && id && IDX.weaponDict?.[id]) return IDX.weaponDict[id];
    if (kind === 'summon' && id && IDX.summonDict?.[id]) return IDX.summonDict[id];
    if (fallbackName && JP_TO_ZH_COMMON[fallbackName]) return JP_TO_ZH_COMMON[fallbackName];
    if (fallbackName && String(fallbackName) !== String(id)) return fallbackName;
    if (id) {
      const pfx = kind === 'char' ? '角色' : kind === 'weapon' ? '武器' : kind === 'summon' ? '召唤' : '道具';
      return `${pfx} #${id}`;
    }
    return '';
  }

  function formatEventRemain(endMs) {
    if (!endMs) return { text: '进行中', urgent: false };
    const diff = endMs - Date.now();
    if (diff <= 0) return { text: '已结束', urgent: true, expired: true };
    const totalMin = Math.floor(diff / 60000);
    const days = Math.floor(totalMin / 1440);
    const hours = Math.floor((totalMin % 1440) / 60);
    const mins = totalMin % 60;
    if (days > 0) return { text: `还剩 ${days}天 ${hours}小时`, urgent: days < 1 };
    if (hours > 0) return { text: `还剩 ${hours}小时 ${mins}分`, urgent: true };
    return { text: `还剩 ${Math.max(1, mins)}分钟`, urgent: true };
  }

  let settings = {};
  let state = {};
  let activeTab = 'today'; // 'today' | 'nurture' | 'inventory' | 'settings'
  let nurtureSubTab = 'elements'; // 'elements' | 'materials' (used in ultra_tabs)
  const cardCollapseOverrides = {}; // { [cardId]: boolean (true = collapsed) }
  let showElementPicker = false;
  let showAddRaidForm = false;
  let showAddTaskForm = false;
  let invSubTab = 'chars'; // 'chars' | 'weapons' | 'summons' | 'materials' | 'teams'
  let invLocFilter = 'all'; // 'all' | 'bag' | 'stash'
  let invQuery = '';
  let invElement = 'all';
  let invRarity = 'all'; // 'all' | '4' | '3' | '2'
  let invWeaponKind = 0; // 0 = 全部, 1..10 = 剑短枪斧杖铳拳弓琴刀
  let invUncap = 'all'; // 'all' | '5plus' | '4' | '3' | 'low' | 'unmax'
  let invSort = 'default'; // 'default' | 'count' | 'uncap' | 'level' | 'gw'
  let invOnlyOwned = true;
  let teamsFreshOnly = true; // 默认严格只看近 2 年（当前年份-1 ~ 当前年份，即 2025-2026）时效核验攻略！

  // ── 1:1 游戏内完整多页签筛选状态（严格对照 12 张截图 + Cygames 官方 DATA_ID 协议）──
  const makeEmptyIgf = () => ({
    rarities: new Set(),    // 1..4 (N/R/SR/SSR)
    elements: new Set(),    // 'fire'..'dark'
    weaponKinds: new Set(), // 1..10 (weapon)
    specialties: new Set(), // 0..9 (npc DATA_ID=29)
    series: new Set(),      // numeric series_id (DATA_ID=24)
    styles: new Set(),      // 0..4 (npc DATA_ID=7)
    races: new Set(),       // 0..9 (npc DATA_ID=64)
    genders: new Set(),     // 0..2 (npc DATA_ID=18)
    uncap: 'all'            // 'all'|'unmax'|'5plus'|'4'|'3'|'low'
  });
  const igfState = { npc: makeEmptyIgf(), weapon: makeEmptyIgf(), summon: makeEmptyIgf() };
  const igfServerResult = { npc: null, weapon: null, summon: null }; // { key, loading, offline, matchedIds: Set, matchedUids: Set }
  const igfCache = new Map();
  let igfDrawerTab = 'basic'; // 'basic' | 'series' | 'other'
  let igfWeaponCat = 1;       // 1 | 2 | 3

  function subTabToKind(sub) {
    return sub === 'chars' ? 'npc' : sub === 'weapons' ? 'weapon' : sub === 'summons' ? 'summon' : '';
  }

  function countActiveIgf(kind) {
    const f = igfState[kind];
    if (!f) return 0;
    return f.rarities.size + f.elements.size + f.weaponKinds.size + f.specialties.size + f.series.size + f.styles.size + f.races.size + f.genders.size + (f.uncap !== 'all' ? 1 : 0);
  }

  function hasServerOnlyIgf(kind) {
    const f = igfState[kind];
    if (!f) return false;
    return f.series.size > 0 || f.specialties.size > 0 || f.styles.size > 0 || f.races.size > 0 || f.genders.size > 0;
  }

  function buildOfficialDataIdFilter(kind, f) {
    const out = {};
    const cfg = CAT.inGameFilters || {};
    if (f.rarities.size > 0) {
      const bits = [0, 0, 0, 0, 0];
      for (const r of (cfg.rarities?.[kind] || [])) if (f.rarities.has(r.val)) bits[r.idx] = 1;
      out[5] = bits.join('');
    }
    if (f.elements.size > 0) {
      const bits = [0, 0, 0, 0, 0, 0];
      for (const e of (cfg.elements || [])) if (f.elements.has(e.key)) bits[e.idx] = 1;
      out[6] = bits.join('');
    }
    if (kind === 'weapon' && f.weaponKinds.size > 0) {
      const bits = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const k of f.weaponKinds) if (k >= 1 && k <= 10) bits[k - 1] = 1;
      out[8] = bits.join('');
    }
    if (kind === 'npc' && f.specialties.size > 0) {
      const bits = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const idx of f.specialties) if (idx >= 0 && idx <= 9) bits[idx] = 1;
      out[29] = bits.join('');
    }
    if (kind === 'npc' && f.styles.size > 0) {
      const bits = [0, 0, 0, 0, 0];
      for (const idx of f.styles) if (idx >= 0 && idx <= 4) bits[idx] = 1;
      out[7] = bits.join('');
    }
    if (kind === 'npc' && f.races.size > 0) {
      const bits = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (const idx of f.races) if (idx >= 0 && idx <= 9) bits[idx] = 1;
      out[64] = bits.join('');
    }
    if (kind === 'npc' && f.genders.size > 0) {
      const bits = [0, 0, 0];
      for (const idx of f.genders) if (idx >= 0 && idx <= 2) bits[idx] = 1;
      out[18] = bits.join('');
    }
    if (f.series.size > 0) {
      out[24] = Array.from(f.series).sort((a, b) => a - b);
    }
    return out;
  }

  async function applyServerFilterIfNeeded(kind) {
    const f = igfState[kind];
    if (!f || !hasServerOnlyIgf(kind)) {
      igfServerResult[kind] = null;
      return;
    }
    const filterObj = buildOfficialDataIdFilter(kind, f);
    const cacheKey = `${kind}_${invLocFilter}_${JSON.stringify(filterObj)}`;
    const cached = igfCache.get(cacheKey);
    if (cached && (Date.now() - cached.at) < 10 * 60 * 1000) {
      igfServerResult[kind] = cached.val;
      return;
    }
    igfServerResult[kind] = { key: cacheKey, loading: true, offline: false, matchedIds: null, matchedUids: null };
    render();
    const res = await sendMsg({ type: 'RUN_LIVE_FILTER', req: { kind, filterObj, locFilter: invLocFilter } });
    if (res && res.ok) {
      const val = {
        key: cacheKey,
        loading: false,
        offline: false,
        matchedIds: new Set(res.matchedIds || []),
        matchedUids: new Set(res.matchedUids || [])
      };
      igfCache.set(cacheKey, { at: Date.now(), val });
      igfServerResult[kind] = val;
    } else {
      igfServerResult[kind] = { key: cacheKey, loading: false, offline: true, reason: res?.reason || '未连接游戏页，仅启用本地基础筛选', matchedIds: null, matchedUids: null };
    }
    render();
  }

  const CUR_YEAR = new Date().getFullYear();
  const MIN_FRESH_YEAR = CUR_YEAR - 1;

  const $ = (sel) => document.querySelector(sel);
  const esc = (s) => String(s || '').replace(/[&<>"']/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));

  function assetUrl(rel) {
    if (!rel) return '';
    if (/^https?:\/\//i.test(rel)) return rel;
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getURL) {
      return chrome.runtime.getURL(rel);
    }
    return '../' + rel;
  }

  function gbfCdnIcon(kind, id) {
    if (!id) return assetUrl('assets/icon-48.png');
    if (kind === 'char') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/npc/s/${id}_01.jpg`;
    if (kind === 'weapon_ls') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/weapon/ls/${id}.jpg`;
    if (kind === 'weapon_m') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/weapon/m/${id}.jpg`;
    if (kind === 'weapon') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/weapon/m/${id}.jpg`;
    if (kind === 'summon') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/summon/m/${id}.jpg`;
    if (kind === 'item') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/item/article/s/${id}.jpg`;
    return assetUrl('assets/icon-48.png');
  }

  function sendMsg(msg) {
    return new Promise((resolve) => {
      if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.sendMessage) {
        chrome.runtime.sendMessage(msg, (res) => resolve(res || { ok: false }));
      } else {
        resolve({ ok: false });
      }
    });
  }

  function entitySpan(entityKey, label) {
    const ent = CAT.entities[entityKey];
    const text = label || (ent ? ent.name : entityKey);
    if (!ent) return `<span class="gbf-art">${esc(text)}</span>`;
    return `<span class="entity-ref" data-entity="${esc(entityKey)}">${esc(text)}</span>`;
  }

  function dynamicHoverSpan({ kind, id, name, sub, desc, icon }) {
    return `<span class="entity-ref" data-dyn-name="${esc(name)}" data-dyn-sub="${esc(sub || '')}" data-dyn-desc="${esc(desc || '')}" data-dyn-icon="${esc(icon || gbfCdnIcon(kind, id))}" data-dyn-kind="${esc(kind || '图鉴')}">${esc(name)}</span>`;
  }

  function isCardCollapsed(cardId, defaultCollapsedInNormal = false) {
    if (Object.prototype.hasOwnProperty.call(cardCollapseOverrides, cardId)) {
      return Boolean(cardCollapseOverrides[cardId]);
    }
    if ((settings.layoutMode || 'compact_drawer') === 'all_collapsed') return true;
    return defaultCollapsedInNormal;
  }

  function renderGbfStarsHtml(uncap, maxUncap, phase = 0, size = 'sm') {
    const u = Math.max(0, Number(uncap || 0));
    const p = Math.max(0, Math.min(5, Number(phase || 0)));
    const cap = Math.max(u, Number(maxUncap || (u >= 5 ? 5 : u >= 4 ? 4 : 3)), 3);
    const totalStars = Math.min(5, cap);
    const spans = [];
    for (let i = 1; i <= totalStars; i++) {
      if (i <= 3) {
        spans.push(`<span class="gbf-star ${i <= u ? 's-on' : 's-off'}"></span>`);
      } else {
        spans.push(`<span class="gbf-star ${i <= u ? 's-ult-on' : 's-ult-off'}"></span>`);
      }
    }
    if (p >= 1) {
      spans.push(`<span class="gbf-star s-p${p}"></span>`);
    }
    return `<span class="gbf-star-row ${size === 'md' ? 'size-md' : ''}" title="${u}突${p > 0 ? ` 超越${p}阶` : ''}">${spans.join('')}</span>`;
  }

  function shouldUseGoldLevel(level, kind = 'generic') {
    const lv = Number(level || 0);
    if (lv > 200) return true;
    if (kind === 'char' && lv >= 150) return true;
    if (kind === 'weapon' && lv >= 150) return true;
    return false;
  }

  function renderGbfLvHtml(level, maxLevel, skillLevel, kind = 'generic') {
    const lv = Number(level || 0);
    const maxLv = Number(maxLevel || 0);
    const slv = Number(skillLevel || 0);
    const lvCls = shouldUseGoldLevel(lv, kind) ? 'gbf-lv-gold' : 'gbf-lv-plain';
    const lvPart = lv > 0 ? `<span class="${lvCls}">Lv${lv}${maxLv > 0 ? `/${maxLv}` : ''}</span>` : '';
    const slvPart = slv > 0 ? `<span class="gbf-lv-plain" style="margin-left:5px;">SLv${slv}</span>` : '';
    return `${lvPart}${slvPart}`;
  }

  function provenanceHtml(src) {
    if (!src) return '';
    return `<div class="provenance">
      <span>溯源：${esc(src.site)}${src.date ? ` (${esc(src.date)})` : ''}</span>
      <a href="${esc(src.url)}" target="_blank" rel="noopener">核验原出处</a>
    </div>`;
  }

  function getStats() {
    const tasks = Object.values(state.tasks || {});
    const pendingTasks = tasks.filter(t => !t.done);
    const raids = Array.isArray(state.dailyRaids) ? state.dailyRaids : [];
    const pendingDailyRaids = raids.filter(r => (r.done || 0) < (r.target || 1)).length;

    const daily = pendingTasks.filter(t => t.period === 'daily').length;
    const weekly = pendingTasks.filter(t => t.period === 'weekly').length;
    const monthly = pendingTasks.filter(t => t.period === 'monthly').length;
    return {
      total: pendingTasks.length + pendingDailyRaids,
      daily,
      weekly,
      monthly,
      pendingDailyRaids
    };
  }

  function formatCountdown(ms) {
    if (ms <= 0) return '已到期！请立即续水滴';
    const totalSec = Math.floor(ms / 1000);
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function timeToJstReset() {
    const now = new Date();
    const next = new Date(now);
    next.setUTCHours(20, 0, 0, 0);
    if (next <= now) next.setUTCDate(next.getUTCDate() + 1);
    return formatCountdown(next - now);
  }

  function applyChromeAndMode() {
    const op = Number(settings.panelOpacity ?? 0.96);
    document.body.style.opacity = String(Math.max(0.45, Math.min(1, op)));
    document.body.classList.toggle('is-mini', Boolean(settings.miniMode));

    const theme = settings.theme === 'light' ? 'light' : 'dark';
    const layoutMode = ['compact_drawer', 'ultra_tabs', 'all_collapsed'].includes(settings.layoutMode)
      ? settings.layoutMode
      : 'compact_drawer';
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.layout = layoutMode;

    const st = getStats();
    $('#miniTodoText').textContent = `日 ${st.daily} ｜ 周 ${st.weekly} ｜ 月 ${st.monthly}`;
    const miniRaidEl = $('#miniRaidText');
    miniRaidEl.textContent = st.pendingDailyRaids > 0 ? `剩 ${st.pendingDailyRaids} 个未刷` : '全部刷完';
    miniRaidEl.className = st.pendingDailyRaids > 0 ? 'text-shortage' : 'text-done';

    const rankEl = $('#rankLabel');
    const playerRank = Number(state.playerRank || 0);
    rankEl.textContent = playerRank > 0 ? `R${playerRank}` : '未同步';
    rankEl.classList.toggle('is-gold', playerRank > 200);
    $('#tabPendingNum').textContent = String(st.total);
    const pill = $('#pendingPill');
    pill.textContent = st.total > 0 ? `待确认 ${st.total}` : '今日全清';
    pill.classList.toggle('all-clear', st.total === 0);

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
  }

  // ── 账号实盘阶段自动诊断（S1~S5 全局 + 六属单属等级，支持手动覆盖）──
  const STAGE_DEFS = {
    stage1: { id: 'stage1', short: 'S1', name: 'M3 构建起步', next: '优先补齐主攻属性方阵 3.0 满突武器并开启法武 4 突' },
    stage2: { id: 'stage2', short: 'S2', name: '终末与 U 武成型', next: '补齐六属法武 Lv200 与极巴 5 突终极武器（U武）' },
    stage3: { id: 'stage3', short: 'S3', name: '贤者终突与高难入场', next: '推进沙盒十贤者 5 突终突与新世界础武，备战天元/法桑Zero' },
    stage4: { id: 'stage4', short: 'S4', name: '高难突破（天元/Zero）', next: '冲刺法武 Lv230/250 限界超越、龙武强化与古战场极星器' },
    stage5: { id: 'stage5', short: 'S5', name: '终局冲刺（全属精进）', next: '推进十天众 Lv130~150 超越、全属法武 250 与高难竞速盘' }
  };

  function computeElementStageShort(s, hasSynced) {
    if (!hasSynced) return '--';
    if (s.opusMaxLv >= 250 && s.m3Full >= 3 && s.dracCount >= 1) return 'S5';
    if (s.opusMaxLv >= 230 || (s.opusMaxLv >= 200 && s.m3Full >= 3 && s.dracCount >= 1)) return 'S4';
    if (s.opusMaxLv >= 200 && s.m3Full >= 2) return 'S3';
    if (s.m3Full >= 2 || s.opusMaxLv >= 150) return 'S2';
    return 'S1';
  }

  function computeAccountStage(realArg) {
    const real = realArg || computeRealElementStats();
    const rd = computeStageReadiness(real);
    const rank = Number(state.playerRank || 0);

    let autoId = 'stage1';
    if (real.hasSynced) {
      if (rd.opus230Els >= 3 && rd.eternalUlbs >= 2) autoId = 'stage5';
      else if ((rd.evokerFlbCnt >= 2 && rd.opus230Els >= 1) || (real.coreSummary.drac.length >= 2 && rd.opus200Els >= 4)) autoId = 'stage4';
      else if (rd.m3ReadyEls >= 3 && rd.opus200Els >= 2) autoId = 'stage3';
      else if (rd.m3ReadyEls >= 1 || rd.opus200Els >= 1 || rank >= 150) autoId = 'stage2';
      else autoId = 'stage1';
    } else if (rank >= 250) {
      autoId = 'stage4';
    } else if (rank >= 200) {
      autoId = 'stage3';
    } else if (rank >= 150) {
      autoId = 'stage2';
    }

    const override = settings.stageOverride && STAGE_DEFS[settings.stageOverride] ? settings.stageOverride : 'auto';
    const effectiveId = override === 'auto' ? autoId : override;
    const def = STAGE_DEFS[effectiveId] || STAGE_DEFS.stage1;

    // 进度条百分比：基于已读仓库关键里程碑透明计算
    let pct = 12;
    if (real.hasSynced) {
      if (effectiveId === 'stage1') pct = Math.min(99, Math.round((rd.m3ReadyEls / 4) * 65 + (rd.opus200Els / 3) * 35));
      else if (effectiveId === 'stage2') pct = Math.min(99, Math.round((rd.opus200Els / 6) * 50 + Math.min(1, rd.ultima200 / 2) * 35 + Math.min(1, rd.celestialCnt) * 15));
      else if (effectiveId === 'stage3') pct = Math.min(99, Math.round(Math.min(1, rd.evokerFlbCnt / 3) * 55 + Math.min(1, rd.opus230Els / 2) * 45));
      else if (effectiveId === 'stage4') pct = Math.min(99, Math.round(Math.min(1, rd.opus230Els / 4) * 50 + Math.min(1, real.coreSummary.drac.length / 4) * 25 + Math.min(1, rd.eternalUlbs / 2) * 25));
      else pct = Math.min(100, Math.round(50 + Math.min(1, rd.opus230Els / 6) * 25 + Math.min(1, rd.eternalUlbs / 5) * 25));
    } else if (rank > 0) {
      pct = Math.min(95, Math.round((rank / 375) * 100));
    }

    const perEl = {};
    for (const el of CAT.elements) {
      perEl[el.key] = computeElementStageShort(real.byEl[el.key], real.hasSynced);
    }

    const summary = real.hasSynced
      ? `M3 ${rd.m3ReadyEls}/6属 · 法武200+ ${rd.opus200Els} · U武 ${rd.ultima200} · 贤者终突 ${rd.evokerFlbCnt}`
      : (rank > 0 ? `Rank ${rank} · 前往「仓库」同步后开启实盘诊断` : '尚未同步仓库 · 前往「仓库」一键同步开启诊断');

    return {
      effectiveId,
      autoId,
      isManual: override !== 'auto',
      short: def.short,
      name: def.name,
      next: def.next,
      pct: Math.max(4, pct),
      summary,
      perEl,
      readiness: rd
    };
  }

  function renderCollapsibleHeader(cardId, title, summaryText, collapsed) {
    return `
      <div class="card-toggle-head" data-toggle-card="${esc(cardId)}">
        <span class="card-toggle-title">${esc(title)}</span>
        <div style="display:flex;align-items:center;gap:6px;">
          ${summaryText ? `<span class="text-muted tabular" style="font-size:10.5px;">${summaryText}</span>` : ''}
          <span class="card-toggle-state">${collapsed ? '展开' : '收起'}</span>
        </div>
      </div>
    `;
  }

  // ── Tab 1: 今日看板（账号阶段 Hero + 4栏KPI + 可折叠稀有资源/当期活动/每日自发/宝晶石待办）──
  function renderToday() {
    const st = getStats();
    const real = computeRealElementStats();
    const stage = computeAccountStage(real);

    const stageHeroHtml = `
      <div class="stage-hero">
        <div class="stage-hero-top">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;">
            <span class="stage-pill-box"><span class="stage-badge-text">${esc(stage.short)}</span></span>
            <strong style="font-size:12.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(stage.name)}</strong>
            <span class="text-muted" style="font-size:10px;">${stage.isManual ? '手动锁定' : '实盘诊断'}</span>
          </div>
          <select id="stageOverrideSel" class="stage-select" title="手动切换或恢复自动阶段诊断">
            <option value="auto" ${!stage.isManual ? 'selected' : ''}>自动(${esc(STAGE_DEFS[stage.autoId].short)})</option>
            ${Object.values(STAGE_DEFS).map(sd =>
              `<option value="${sd.id}" ${settings.stageOverride === sd.id ? 'selected' : ''}>${sd.short} ${esc(sd.name.slice(0, 4))}</option>`
            ).join('')}
          </select>
        </div>
        <div class="vbar"><div class="vbar-fill" style="width:${stage.pct}%;"></div></div>
        <div class="stage-meta-row">
          <span style="flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;" title="${esc(stage.summary)}">${esc(stage.summary)}</span>
          <strong class="tabular text-shortage" style="font-size:11px;">${stage.pct}%</strong>
        </div>
        <div style="margin-top:4px;font-size:10.5px;color:var(--text-muted);">
          下一步：${esc(stage.next)}
        </div>
        <div class="stage-el-strip">
          ${CAT.elements.map(el => {
            const elShort = el.name.replace(/属性$/, '');
            return `
            <div class="stage-el-chip" data-jump-el-detail="${el.key}" title="点击查看 ${el.name} 养成详情">
              <div class="stage-el-name">${esc(elShort)}</div>
              <div class="stage-el-lv"><span class="stage-badge-text">${esc(stage.perEl[el.key])}</span></div>
            </div>
          `;
          }).join('')}
        </div>
      </div>
    `;

    // 稀有素材实盘
    const rs = state.rareStock || {};
    const rareItems = [
      ['FFJ 绯绯金', rs.ffj],
      ['JGJ 金刚晶', rs.jgj],
      ['黑钢', rs.dama],
      ['玉髓', rs.evolite],
      ['青纸', rs.lapis],
      ['刻之流砂', rs.sand],
      ['金月', rs.gold_moon],
      ['黑钢碎', rs.dama_crystal]
    ];
    const rareCollapsed = isCardCollapsed('today_rare', false);
    const rareCardHtml = `
      <div class="box">
        ${renderCollapsibleHeader('today_rare', '稀有核心资源', rs.synced ? `金 ${rs.ffj ?? 0} · 晶 ${rs.jgj ?? 0} · 砂 ${rs.sand ?? 0}` : '待同步', rareCollapsed)}
        ${rareCollapsed ? '' : `
          <div class="rare-grid" style="margin-top:8px;">
            ${rareItems.map(([lbl, v]) => `
              <div class="rare-cell">
                <div class="rare-val ${v === 0 ? 'is-short' : ''}">${v == null ? '--' : v}</div>
                <div class="rare-lbl">${lbl}</div>
              </div>
            `).join('')}
          </div>
        `}
      </div>
    `;

    // 当期进行中活动：优先灰机首页/活动表，纯全局增益不误挂无关副本直达路由
    const now = Date.now();
    const wikiEvs = (Array.isArray(state.wikiEvents) ? state.wikiEvents : []).filter(ev =>
      ev && ev.sourceSite === '灰机中文 Wiki' && /[\u4e00-\u9fa5]/.test(ev.name || '') &&
      ev.endMs && ev.endMs > now && (!ev.startMs || ev.startMs <= now)
    );
    const liveEvs = (Array.isArray(state.liveEvents) ? state.liveEvents : []).filter(ev =>
      ev && ev.name && !/^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/|archive\/|sidestory)/i.test(ev.route || '') && (!ev.endMs || ev.endMs > now)
    );

    const matchedLiveRoutes = new Set();
    const isCompatibleEvKind = (wk, lk, route, evName) => {
      // 纯全局增益类（减半、掉落UP、新年减半等）无独立活动页，禁止误匹配其他活动路由
      if (wk === '减半庆典' || /掉落UP|减半|半额|转盘|免费/i.test(evName || '')) {
        return /^skyscope_campaign\//i.test(route || '');
      }
      if (wk === lk) return true;
      const storyPair = new Set(['剧情活动', '复刻活动', '刷取活动']);
      if (storyPair.has(wk) && storyPair.has(lk)) return true;
      if (wk === '神灭战' && /godslayer|exo/i.test(route || '')) return true;
      return false;
    };
    const wikiEvHtml = wikiEvs.map(ev => {
      const rem = formatEventRemain(ev.endMs);
      const matchLive = liveEvs.find(le => !matchedLiveRoutes.has(le.route) && isCompatibleEvKind(ev.kind, le.kind, le.route, ev.name));
      if (matchLive) matchedLiveRoutes.add(matchLive.route);
      const durDays = ev.totalDays || (ev.startMs ? Math.max(1, Math.round((ev.endMs - ev.startMs) / 86400000)) : 0);
      const cleanComment = String(ev.comment || '').replace(/'''+/g, '').replace(/''/g, '').trim();
      const showComment = cleanComment && cleanComment !== ev.name;
      return `
        <div class="task-row">
          <div style="min-width:0;flex:1;">
            <div style="font-size:11.5px;">
              <strong>[${esc(ev.kind)}]</strong>
              <a href="${esc(ev.url)}" target="_blank" rel="noopener">${esc(ev.name)}</a>
            </div>
            <div class="text-muted tabular" style="font-size:10px;margin-top:2px;">
              ${esc(ev.schedule)}${durDays ? `（${durDays}天）` : ''}${showComment ? ` · ${esc(cleanComment)}` : ''}
            </div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;white-space:nowrap;">
            <span class="ev-remain-pill ${rem.urgent ? 'urgent' : ''}">${esc(rem.text)}</span>
            ${matchLive ? `<button class="btn btn-sm btn-gold" data-nav-route="${esc(matchLive.route)}">直达</button>` : ''}
          </div>
        </div>
      `;
    }).join('');

    const unmatchedLive = liveEvs.filter(ev => !matchedLiveRoutes.has(ev.route));
    const gameEvHtml = unmatchedLive.map(ev => {
      const rem = formatEventRemain(ev.endMs);
      const durDays = (ev.startMs && ev.endMs) ? Math.max(1, Math.round((ev.endMs - ev.startMs) / 86400000)) : 0;
      const fmtT = (ms) => {
        const d = new Date(ms + 8 * 3600000);
        return `${String(d.getUTCMonth() + 1).padStart(2, '0')}/${String(d.getUTCDate()).padStart(2, '0')} ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
      };
      const timeLine = ev.endMs
        ? `${ev.startMs ? `${fmtT(ev.startMs)} ~ ` : '截至 '}${fmtT(ev.endMs)}${durDays ? `（${durDays}天）` : ''}`
        : '游戏内当期进行中';
      return `
        <div class="task-row">
          <div style="min-width:0;flex:1;">
            <div style="font-size:11.5px;">
              <strong>[${esc(ev.kind)}]</strong>
              <span>${esc(ev.name)}</span>
            </div>
            <div class="text-muted tabular" style="font-size:10px;margin-top:2px;">${esc(timeLine)}</div>
          </div>
          <div style="display:flex;align-items:center;gap:4px;white-space:nowrap;">
            <span class="ev-remain-pill ${rem.urgent ? 'urgent' : ''}">${ev.endMs ? esc(rem.text) : '进行中'}</span>
            <button class="btn btn-sm btn-gold" data-nav-route="${esc(ev.route)}">直达</button>
          </div>
        </div>
      `;
    }).join('');

    const totalEvCount = wikiEvs.length + unmatchedLive.length;
    const evCollapsed = isCardCollapsed('today_events', false);
    const eventsCardHtml = `
      <div class="box accent-cyan">
        ${renderCollapsibleHeader('today_events', '当期进行中活动', `${totalEvCount} 项进行中`, evCollapsed)}
        ${evCollapsed ? '' : `
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin:8px 0 6px;">
            <span class="text-muted" style="font-size:10px;">
              灰机首页实时同步${state.wikiEventsMeta?.syncedAt ? ` (${esc(state.wikiEventsMeta.syncedAt)})` : ''}
            </span>
            <a class="btn btn-sm btn-gold" href="https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5" target="_blank" rel="noopener">灰机首页</a>
          </div>
          ${wikiEvHtml || gameEvHtml || `<div class="text-muted" style="font-size:11px;">${esc(state.wikiEventsMeta?.autoError || '点击「灰机首页」打开一次即可自动解析当前全部进行中活动与精确剩余时长。')}</div>`}
          ${wikiEvHtml && gameEvHtml ? gameEvHtml : ''}
        `}
      </div>
    `;

    // 每日副本自发追踪
    const dailyRaids = Array.isArray(state.dailyRaids) ? state.dailyRaids : [];
    const dailyRaidsHtml = dailyRaids.map(r => {
      const done = Number(r.done || 0);
      const target = Math.max(1, Number(r.target || 1));
      const finished = done >= target;
      return `
        <div class="task-row ${finished ? 'done' : ''}">
          <div class="task-left" data-raid-delta="${esc(r.id)}" data-delta="${finished ? -done : 1}">
            <span class="task-check"></span>
            <span class="task-text">${esc(r.name)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span class="tabular ${finished ? 'text-done' : 'text-shortage'}" style="font-size:11px;">${done}/${target}</span>
            <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="-1">-</button>
            <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="1">+1</button>
            <button class="btn btn-sm btn-gold" data-nav-route="${esc(r.route || 'quest/assist')}">直达</button>
            <button class="btn btn-sm" data-raid-del="${esc(r.id)}">删</button>
          </div>
        </div>
      `;
    }).join('') || `<div class="text-muted" style="font-size:11px;padding:4px 0;">暂无每日自发副本，点下方添加。</div>`;

    const addRaidFormHtml = showAddRaidForm ? `
      <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-hair);display:flex;flex-direction:column;gap:6px;">
        <input id="newRaidName" class="search-input" type="text" placeholder="副本名称（如：火M3自发 / 极巴 / 天元）" />
        <div style="display:flex;gap:6px;">
          <input id="newRaidTarget" class="search-input" type="number" min="1" max="99" value="1" style="width:74px;" placeholder="次数" />
          <input id="newRaidRoute" class="search-input" type="text" value="quest/assist" placeholder="路由" />
          <button id="saveNewRaidBtn" class="btn btn-sm btn-gold">保存</button>
        </div>
      </div>
    ` : '';

    const raidsCollapsed = isCardCollapsed('today_raids', false);
    const raidsCardHtml = `
      <div class="box accent-gold">
        ${renderCollapsibleHeader('today_raids', '每日副本自发追踪', st.pendingDailyRaids > 0 ? `<span class="text-shortage">剩 ${st.pendingDailyRaids} 未完</span>` : '<span class="text-done">已全部完成</span>', raidsCollapsed)}
        ${raidsCollapsed ? '' : `
          <div style="margin-top:8px;">${dailyRaidsHtml}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <span class="text-muted" style="font-size:10.5px;">04:00 自动重置</span>
            <button id="toggleAddRaidBtn" class="btn btn-sm btn-gold">${showAddRaidForm ? '收起' : '添加副本'}</button>
          </div>
          ${addRaidFormHtml}
        `}
      </div>
    `;

    // 日 / 周 / 月宝晶石待办
    const taskEntries = Object.entries(state.tasks || {});
    const tasksHtml = taskEntries.map(([id, t]) => `
      <div class="task-row ${t.done ? 'done' : ''}">
        <div class="task-left" data-toggle-task="${esc(id)}">
          <span class="task-check"></span>
          <span class="task-text">${esc(t.label)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:4px;">
          <span style="font-size:9.5px;" class="${t.autoSynced ? 'text-done' : 'text-muted'}">${t.autoSynced ? '自动' : '手动'}</span>
          <span class="task-reward">${esc(t.reward)}</span>
          ${t.route ? `<button class="btn btn-sm btn-gold" data-nav-route="${esc(t.route)}">直达</button>` : ''}
          ${t.custom ? `<button class="btn btn-sm" data-task-del="${esc(id)}">删</button>` : ''}
        </div>
      </div>
    `).join('');

    const addTaskFormHtml = showAddTaskForm ? `
      <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-hair);display:flex;flex-direction:column;gap:6px;">
        <input id="newTaskLabel" class="search-input" type="text" placeholder="任务名称（如：每周荣誉上限 / 每月勋章兑换）" />
        <div style="display:flex;gap:6px;">
          <select id="newTaskPeriod" class="search-input" style="width:78px;">
            <option value="daily">每日</option>
            <option value="weekly">每周</option>
            <option value="monthly">每月</option>
          </select>
          <input id="newTaskRoute" class="search-input" type="text" value="mypage" placeholder="直达路由" />
          <button id="saveNewTaskBtn" class="btn btn-sm btn-gold">保存</button>
        </div>
      </div>
    ` : '';

    const pendingTaskCount = st.daily + st.weekly + st.monthly;
    const tasksCollapsed = isCardCollapsed('today_tasks', false);
    const tasksCardHtml = `
      <div class="box">
        ${renderCollapsibleHeader('today_tasks', '日 / 周 / 月宝晶石待办', `距重置 <span id="resetClock">${timeToJstReset()}</span> · ${pendingTaskCount > 0 ? `<span class="text-shortage">剩 ${pendingTaskCount}</span>` : '<span class="text-done">已清</span>'}`, tasksCollapsed)}
        ${tasksCollapsed ? '' : `
          <div style="margin-top:8px;">${tasksHtml}</div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px;">
            <span class="text-muted" style="font-size:10px;">共斗进游戏自动核销</span>
            <button id="toggleAddTaskBtn" class="btn btn-sm btn-gold">${showAddTaskForm ? '收起' : '自定义待办'}</button>
          </div>
          ${addTaskFormHtml}
        `}
      </div>
    `;

    return `
      ${stageHeroHtml}

      <div class="kpi-strip">
        <div class="kpi-cell"><div class="kpi-num ${st.daily > 0 ? 'warn' : 'ok'}">${st.daily}</div><div class="kpi-lbl">每日待办</div></div>
        <div class="kpi-cell"><div class="kpi-num ${st.weekly > 0 ? 'warn' : 'ok'}">${st.weekly}</div><div class="kpi-lbl">每周待办</div></div>
        <div class="kpi-cell"><div class="kpi-num ${st.monthly > 0 ? 'warn' : 'ok'}">${st.monthly}</div><div class="kpi-lbl">每月待办</div></div>
        <div class="kpi-cell"><div class="kpi-num ${st.pendingDailyRaids > 0 ? 'warn' : 'ok'}">${st.pendingDailyRaids}</div><div class="kpi-lbl">自发未完</div></div>
      </div>

      ${rareCardHtml}
      ${eventsCardHtml}
      ${raidsCardHtml}
      ${tasksCardHtml}

      <div class="box dashed-gold" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="font-size:11px;">
          连接状态：<strong class="${state.hasLiveGameData ? 'text-done' : 'text-shortage'}">${state.hasLiveGameData ? '已接入游戏' : '待仓库同步'}</strong>
        </div>
        <a class="btn btn-sm btn-gold" href="https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5" target="_blank" rel="noopener">灰机中文 Wiki</a>
      </div>
    `;
  }

  // ── 真实武器盘实盘识别表（18把方阵3.0 M3 + 12把终末法武 + 巴武/U武/龙武/极星器，绝不用假数据！）──
  const M3_IDS_BY_EL = {
    fire: new Set(['1040317400', '1040026100', '1040423100']),
    water: new Set(['1040916500', '1040318100', '1040119700']),
    earth: new Set(['1040619000', '1040026300', '1040816500']),
    wind: new Set(['1040713400', '1040516800', '1040119200']),
    light: new Set(['1040516900', '1040219100', '1040916200']),
    dark: new Set(['1040119500', '1040618800', '1040916300'])
  };
  const M3_NAME_RX = /イラ|マーレ|アルボス|アウラ|クレド|アーテル|伊拉|马雷|阿尔博斯|奥拉|克雷多|阿特尔|\b(?:Ira|Mare|Arbos|Aura|Credo|Ater)\b/i;
  const OPUS_IDS = new Set(['1040809500','1040809400','1040911100','1040911000','1040310700','1040310600','1040212600','1040212500','1040415100','1040415000','1040017100','1040017000']);
  const OPUS_RX = /永遠拒絶|絶対否定|终末|永远拒绝|绝对否定|拒斥|Repudiation|Renunciation/i;
  const DRAC_RX = /ドラゴニック|龙之|龙武|Draconic/i;
  const ULTIMA_RX = /オメガ|终极|欧米茄|Ultima/i;
  const BAHA_RX = /バハムート|巴哈姆特|Bahamut/i;
  const CELESTIAL_RX = /極星|极星|Celestial/i;

  function computeRealElementStats() {
    const inv = state.inventory || { chars: {}, weapons: {}, summons: {} };
    const allWeaps = Object.values(inv.weapons || {});
    const allSumms = Object.values(inv.summons || {});
    const allChars = Object.values(inv.chars || {});
    const hasSynced = allWeaps.length > 0;

    const byEl = {};
    for (const el of CAT.elements) {
      const k = el.key;
      const elW = allWeaps.filter(w => w.el === k);
      const elS = allSumms.filter(s => s.el === k);
      const elC = allChars.filter(c => c.el === k);

      const m3Set = M3_IDS_BY_EL[k] || new Set();
      const m3Weaps = elW.filter(w => m3Set.has(String(w.id)) || M3_NAME_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`));
      const m3Full = m3Weaps.filter(w => Number(w.uncap || 0) >= 4 || Number(w.level || 0) >= 150).length;

      const opusWeaps = elW.filter(w => OPUS_IDS.has(String(w.id)) || OPUS_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`));
      const opusMaxLv = opusWeaps.reduce((mx, w) => Math.max(mx, Number(w.level || 0)), 0);

      const dracWeaps = elW.filter(w => DRAC_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`));

      // 基于真实仓库数据透明计算进度分（M3 占 40 分 + 法武等级占 35 分 + 武器/召唤/角色存量占 25 分）
      let score = 0;
      if (hasSynced) {
        const m3Score = Math.min(40, m3Full * 10 + Math.max(0, m3Weaps.length - m3Full) * 4);
        const opusScore = opusMaxLv >= 250 ? 35 : opusMaxLv >= 230 ? 30 : opusMaxLv >= 200 ? 25 : opusMaxLv >= 150 ? 15 : opusWeaps.length > 0 ? 8 : 0;
        const depthScore = Math.min(25, Math.min(12, Math.floor(elW.length / 2)) + Math.min(7, elS.length) + Math.min(6, Math.floor(elC.length / 3)));
        score = Math.min(100, m3Score + opusScore + depthScore);
      }

      byEl[k] = {
        weapCount: elW.length,
        summCount: elS.length,
        charCount: elC.length,
        m3Count: m3Weaps.length,
        m3Full,
        opusCount: opusWeaps.length,
        opusMaxLv,
        dracCount: dracWeaps.length,
        score
      };
    }

    const coreSummary = {
      baha: allWeaps.filter(w => BAHA_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`)),
      ultima: allWeaps.filter(w => ULTIMA_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`)),
      opus: allWeaps.filter(w => OPUS_IDS.has(String(w.id)) || OPUS_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`)),
      drac: allWeaps.filter(w => DRAC_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`)),
      celestial: allWeaps.filter(w => CELESTIAL_RX.test(`${w.name || ''} ${resolveZhName('weapon', w.id, '')}`))
    };
    const bagW = allWeaps.filter(w => !w.loc || w.loc === '背包').length;
    const stashW = allWeaps.length - bagW;
    return { hasSynced, totalWeaps: allWeaps.length, bagW, stashW, byEl, coreSummary };
  }

  // ── 养成合并视图：六属实盘体检 + 五阶段缺口阶梯（支持紧凑抽屉 / 极简分页 / 全折叠）──
  function renderElementsSection(real) {
    const selected = Array.isArray(settings.selectedElements) ? settings.selectedElements : [];
    const selectedEls = CAT.elements.filter(e => selected.includes(e.key));

    let optionalBarHtml = '';
    if (selected.length === 0) {
      optionalBarHtml = `
        <div class="box dashed-gold" style="text-align:center;">
          <button id="toggleElPickerBtn" class="btn btn-gold btn-block">设定主攻强化属性（选做）</button>
          ${showElementPicker ? renderElementPickerChips(selected) : ''}
        </div>
      `;
    } else {
      const ownedChars = state.inventory?.chars || {};
      const evalMilestone = (elKey, ms) => {
        const s = real.byEl[elKey];
        if (!real.hasSynced) return { tag: '待同步', cls: 'text-muted' };
        const ck = ms.check || {};
        if (ck.type === 'm3') {
          if (s.m3Full >= (ck.minFull || 4)) return { tag: `已达成 (${s.m3Full}满突)`, cls: 'text-done' };
          if (s.m3Count > 0) return { tag: `进行中 (${s.m3Full}/${ck.minFull || 4}满突)`, cls: 'text-muted' };
          return { tag: '待刷取', cls: 'text-shortage' };
        }
        if (ck.type === 'char') {
          const hit = (ck.ids || []).filter(id => ownedChars[id]);
          if (hit.length > 0) {
            const flb = hit.filter(id => Number(ownedChars[id]?.uncap || 0) >= 5).length;
            return flb > 0
              ? { tag: `已终突 (${hit.length}/${ck.ids.length})`, cls: 'text-done' }
              : { tag: `已加入待终突 (${hit.length}/${ck.ids.length})`, cls: 'text-muted' };
          }
          return { tag: '未加入', cls: 'text-shortage' };
        }
        if (ck.type === 'opus') {
          if (s.opusMaxLv >= 230) return { tag: `已超越 Lv${s.opusMaxLv}`, cls: 'text-done' };
          if (s.opusMaxLv >= (ck.minLv || 200)) return { tag: `已 Lv${s.opusMaxLv}`, cls: 'text-done' };
          return { tag: s.opusCount > 0 ? `Lv${s.opusMaxLv} 待终突` : '待制作', cls: 'text-shortage' };
        }
        if (ck.type === 'drac') {
          return s.dracCount >= (ck.minCount || 1)
            ? { tag: `已持有 ${s.dracCount} 把`, cls: 'text-done' }
            : { tag: '待补龙武', cls: 'text-shortage' };
        }
        return { tag: '参考', cls: 'text-muted' };
      };

      const roadmapsHtml = selectedEls.map(el => `
        <div class="box">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span class="gbf-art" style="font-size:12.5px;">[${el.name}] ${esc(el.plan.priority)}</span>
            <button class="btn btn-sm btn-gold" data-track-el="${el.key}">追踪缺口</button>
          </div>
          <div style="margin-top:6px;display:flex;flex-direction:column;gap:4px;font-size:11px;">
            ${(el.plan.milestones || []).map(ms => {
              const st = evalMilestone(el.key, ms);
              return `
                <div class="task-row" style="padding:5px 8px;">
                  <div style="flex:1;min-width:0;">
                    <strong>${esc(ms.stage)}：</strong>
                    <span>${entitySpan(ms.entityKey, ms.text)}</span>
                  </div>
                  <span class="${st.cls}" style="white-space:nowrap;font-size:10px;">[${esc(st.tag)}]</span>
                </div>
              `;
            }).join('')}
          </div>
          ${provenanceHtml(el.plan.source)}
        </div>
      `).join('');

      optionalBarHtml = `
        <div class="box accent-gold">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span>当前主攻：<strong>${selectedEls.map(e => e.name).join(' + ')}</strong></span>
            <div style="display:flex;gap:5px;">
              <button id="toggleElPickerBtn" class="btn btn-sm">增减</button>
              <button id="clearElPlanBtn" class="btn btn-sm">清除</button>
            </div>
          </div>
          ${showElementPicker ? renderElementPickerChips(selected) : ''}
        </div>
        ${roadmapsHtml}
      `;
    }

    const syncHintBanner = !real.hasSynced
      ? `<div class="box warn-red" style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:11px;">
           <span>尚未读取武器仓库，以下为待同步状态</span>
           <button id="goInvFromElBtn" class="btn btn-sm btn-gold">去仓库同步</button>
         </div>`
      : `<div class="box dashed-gold" style="font-size:10.5px;display:flex;justify-content:space-between;align-items:center;gap:6px;">
           <span class="tabular">已读背包 <strong>${real.bagW}</strong> 把 + 仓库 <strong>${real.stashW}</strong> 把（共 ${real.totalWeaps} 把）</span>
           <button id="goInvFromElBtn" class="btn btn-sm">重扫仓库</button>
         </div>`;

    const matrixHtml = CAT.elements.map(el => {
      const s = real.byEl[el.key];
      const elStage = computeElementStageShort(s, real.hasSynced);
      const m3Text = !real.hasSynced
        ? 'M3 3.0：待同步'
        : `M3：${s.m3Count} 把（满突 ${s.m3Full}）`;
      const opusText = !real.hasSynced
        ? '法武：待同步'
        : s.opusCount > 0
          ? `法武：${s.opusCount} 把（${renderGbfLvHtml(s.opusMaxLv, 0, 0, 'weapon')}）`
          : '法武：0 把';
      return `
        <div class="el-tile" data-open-el-detail="${el.key}" title="点击展开 ${el.name} 路线与里程碑详情">
          <div class="el-head">
            <span style="font-weight:700;">${el.name}</span>
            <span class="stage-badge-text" style="font-size:11.5px;">${esc(elStage)}</span>
          </div>
          <div class="vbar"><div class="vbar-fill" style="width:${real.hasSynced ? s.score : 0}%;"></div></div>
          <div class="el-sub ${s.m3Full >= 3 ? 'text-done' : ''}">${m3Text}</div>
          <div class="el-sub ${s.opusMaxLv >= 200 ? 'text-done' : ''}">${opusText}</div>
          <div class="el-sub tabular" style="font-size:10px;">武 ${s.weapCount} ｜ 召 ${s.summCount} ｜ 角 ${s.charCount}</div>
        </div>
      `;
    }).join('');

    const fmtCoreRow = (entityKey, label, arr) => {
      const maxLv = arr.reduce((mx, w) => Math.max(mx, Number(w.level || 0)), 0);
      const status = !real.hasSynced
        ? '<span class="text-muted">待同步仓库</span>'
        : arr.length > 0
          ? `<span class="text-done">已持有 ${arr.length} 把</span> ${renderGbfLvHtml(maxLv, 0, 0, 'weapon')}`
          : '<span class="text-shortage">0 把</span>';
      return `
        <div class="task-row" style="padding:6px 8px;">
          <span>${entityKey ? entitySpan(entityKey, label) : esc(label)}</span>
          <span class="tabular" style="font-size:11px;">${status}</span>
        </div>
      `;
    };

    const matrixCollapsed = isCardCollapsed('nurture_matrix', false);
    const coreCollapsed = isCardCollapsed('nurture_core_weaps', (settings.layoutMode || 'compact_drawer') === 'compact_drawer');

    return `
      ${optionalBarHtml}
      ${syncHintBanner}
      <div class="box">
        ${renderCollapsibleHeader('nurture_matrix', '六属实盘矩阵（点击展开单属详情）', real.hasSynced ? `共 ${real.totalWeaps} 武` : '待同步', matrixCollapsed)}
        ${matrixCollapsed ? '' : `<div class="el-grid" style="margin-top:8px;">${matrixHtml}</div>`}
      </div>
      <div class="box">
        ${renderCollapsibleHeader('nurture_core_weaps', '巴武 / U武 / 法武 / 龙武 / 极星器', real.hasSynced ? `法武 ${real.coreSummary.opus.length} · U武 ${real.coreSummary.ultima.length}` : '待同步', coreCollapsed)}
        ${coreCollapsed ? '' : `
          <div style="margin-top:8px;">
            ${fmtCoreRow('bahamut_dagger', '巴哈姆特武器（巴武）', real.coreSummary.baha)}
            ${fmtCoreRow('ultima_weapon', '终极武器（U武 / 欧米茄）', real.coreSummary.ultima)}
            ${fmtCoreRow('dark_opus', '终末神器（法武）', real.coreSummary.opus)}
            ${fmtCoreRow('draconic_weapon', '龙之武器（龙武）', real.coreSummary.drac)}
            ${fmtCoreRow('celestial_weapon', '极星器（团战极星）', real.coreSummary.celestial)}
          </div>
        `}
      </div>
    `;
  }

  function renderElementPickerChips(selected) {
    return `<div class="el-chip-row">${CAT.elements.map(el => `
      <button class="el-chip ${selected.includes(el.key) ? 'selected' : ''}" data-pick-el="${el.key}">${el.name}</button>
    `).join('')}</div>`;
  }

  function computeStageReadiness(realArg) {
    const real = realArg || computeRealElementStats();
    const chars = state.inventory?.chars || {};
    const m3ReadyEls = Object.values(real.byEl).filter(x => x.m3Full >= 3).length;
    const opus200Els = Object.values(real.byEl).filter(x => x.opusMaxLv >= 200).length;
    const opus230Els = Object.values(real.byEl).filter(x => x.opusMaxLv >= 230).length;
    const ultima200 = real.coreSummary.ultima.filter(w => Number(w.level || 0) >= 200).length;
    const celestialCnt = real.coreSummary.celestial.length;
    const evokerIds = ['3040168000', '3040167000', '3040164000', '3040166000', '3040162000', '3040169000'];
    const evokerFlbCnt = evokerIds.filter(id => Number(chars[id]?.uncap || 0) >= 5).length;
    const eternalIds = ['3040035000', '3040034000', '3040037000', '3040036000', '3040039000'];
    const eternalUlbs = eternalIds.filter(id => Number(chars[id]?.level || 0) >= 130).length;

    const status = {
      stage1: !real.hasSynced ? 'pending' : (m3ReadyEls >= 4 && opus200Els >= 3 ? 'done' : 'active'),
      stage2: !real.hasSynced ? 'pending' : (ultima200 >= 2 && celestialCnt >= 1 ? 'done' : 'active'),
      stage3: !real.hasSynced ? 'pending' : (evokerFlbCnt >= 2 ? 'done' : 'active'),
      stage4: !real.hasSynced ? 'pending' : (real.coreSummary.drac.length >= 2 && opus230Els >= 1 ? 'done' : 'active'),
      stage5: !real.hasSynced ? 'pending' : (eternalUlbs >= 2 ? 'done' : 'active')
    };
    const recommendedStage = ['stage1', 'stage2', 'stage3', 'stage4', 'stage5'].find(k => status[k] !== 'done') || 'stage5';
    return { hasSynced: real.hasSynced, status, recommendedStage, m3ReadyEls, opus200Els, opus230Els, ultima200, celestialCnt, evokerFlbCnt, eternalUlbs };
  }

  function renderMaterialsSection(real) {
    const stages = CAT.progressionStages || [];
    const readiness = computeStageReadiness(real);
    const allGoals = Object.values(CAT.goals || {});

    const curGoalObj = CAT.goals?.[settings.activeGoalId] || allGoals[0];
    const activeStageId = settings.activeStageId || curGoalObj?.stage || readiness.recommendedStage || 'stage3';
    const stageGoals = allGoals.filter(g => g.stage === activeStageId);
    const pool = stageGoals.length > 0 ? stageGoals : allGoals;
    const goal = pool.find(g => g.id === settings.activeGoalId) || pool[0];
    const phases = Array.isArray(goal.phases) ? goal.phases : [];
    const phase = phases.find(p => p.id === settings.activePhaseId) || phases[0] || { id: 'default', label: '标准', prereqs: [], materials: [] };

    const rawMats = state.inventory?.materials || {};
    const matSynced = Object.keys(rawMats).length > 0;

    const stageTabsHtml = stages.map(st => {
      const isCur = st.id === activeStageId;
      const isDone = readiness.status[st.id] === 'done';
      const isRec = readiness.hasSynced && st.id === readiness.recommendedStage;
      const tag = isDone ? '[已毕]' : isRec ? '[推荐]' : '';
      return `
        <button class="el-chip ${isCur ? 'selected' : ''}" data-stage-id="${st.id}" style="padding:3px 6px;font-size:10px;">
          ${esc(st.short)}${tag ? ` ${tag}` : ''}
        </button>
      `;
    }).join('');

    const switchBtns = pool.map(g => `
      <button class="btn btn-sm ${g.id === goal.id ? 'btn-gold' : ''}" data-goal-id="${g.id}" data-goal-stage="${g.stage}">${esc(g.title.split('（')[0].replace(/.*·\s*/, ''))}</button>
    `).join('');

    const phaseBtns = phases.length > 1
      ? `<div class="seg-group" style="margin-top:6px;display:flex;flex-wrap:wrap;">${phases.map(p =>
          `<button class="seg-btn ${p.id === phase.id ? 'active' : ''}" data-phase-id="${esc(p.id)}">${esc(p.label)}</button>`
        ).join('')}</div>`
      : '';

    const matRows = (phase.materials || []).map((m, idx) => {
      const rec = rawMats[String(m.itemId)];
      const have = matSynced ? Number(rec?.num ?? 0) : null;
      const gap = have == null ? null : Math.max(0, m.need - have);
      return `
        <div class="mat-row" data-longpress-mat="${esc(m.guideKey || '_default')}" data-mat-item-id="${esc(m.itemId)}" title="长按 0.5 秒查看最值刷点与克属速刷配队">
          <div class="mat-hold-fill"></div>
          <div style="position:relative;z-index:1;min-width:0;flex:1;">
            <span class="text-muted tabular" style="margin-right:4px;">${idx + 1}.</span>
            ${entitySpan(m.entityKey, m.name)}
          </div>
          <div style="position:relative;z-index:1;display:flex;align-items:center;gap:6px;white-space:nowrap;">
            <span class="text-muted tabular" style="font-size:11px;">${have == null ? '--' : have} / ${m.need}</span>
            <span class="mat-gap ${gap === 0 ? 'ok' : ''}">${gap == null ? '待同步' : gap === 0 ? '已齐' : `缺 ${gap}`}</span>
          </div>
        </div>
      `;
    }).join('');

    const prereqsHtml = (phase.prereqs && phase.prereqs.length > 0)
      ? `<div class="box" style="font-size:10.5px;">
           <div style="font-weight:700;margin-bottom:3px;">前置条件与说明</div>
           ${phase.prereqs.map(pr => `<div class="text-muted">${esc(pr)}</div>`).join('')}
         </div>`
      : '';

    const gapsCollapsed = isCardCollapsed('nurture_gaps', false);
    const totalShortCount = (phase.materials || []).filter(m => {
      const have = matSynced ? Number(rawMats[String(m.itemId)]?.num ?? 0) : null;
      return have != null && have < m.need;
    }).length;

    return `
      <div class="box accent-cyan">
        ${renderCollapsibleHeader('nurture_gaps', '五阶段核心缺口阶梯（长按查刷点）', matSynced ? (totalShortCount > 0 ? `<span class="text-shortage">缺 ${totalShortCount} 项</span>` : '<span class="text-done">全部已齐</span>') : '待同步', gapsCollapsed)}
        ${gapsCollapsed ? '' : `
          <div class="el-chip-row" style="margin-top:8px;gap:4px;">${stageTabsHtml}</div>
          <div style="display:flex;gap:10px;align-items:center;margin-top:8px;">
            <img src="${assetUrl(goal.icon)}" style="width:48px;height:48px;border-radius:6px;border:1px solid var(--border-strong);object-fit:cover;flex-shrink:0;" alt="" />
            <div style="flex:1;min-width:0;">
              <div style="font-size:12px;">${entitySpan(goal.entityKey, goal.title)}</div>
              <div style="display:flex;gap:4px;flex-wrap:wrap;margin-top:5px;">${switchBtns}</div>
            </div>
          </div>
          ${phaseBtns}
          <div style="margin-top:8px;">${matRows}</div>
          ${provenanceHtml(goal.source)}
        `}
      </div>
      ${gapsCollapsed ? '' : prereqsHtml}
    `;
  }

  function renderNurture() {
    const real = computeRealElementStats();
    const layoutMode = settings.layoutMode || 'compact_drawer';
    if (layoutMode === 'ultra_tabs') {
      return `
        <div class="seg-group full-width">
          <button class="seg-btn ${nurtureSubTab === 'elements' ? 'active' : ''}" data-nurture-sub="elements">六属路线</button>
          <button class="seg-btn ${nurtureSubTab === 'materials' ? 'active' : ''}" data-nurture-sub="materials">缺口追踪</button>
        </div>
        ${nurtureSubTab === 'elements' ? renderElementsSection(real) : renderMaterialsSection(real)}
      `;
    }
    return `
      ${renderElementsSection(real)}
      ${renderMaterialsSection(real)}
    `;
  }

  function openElementDetailDrawer(elKey) {
    const el = CAT.elements.find(e => e.key === elKey);
    if (!el) return;
    const real = computeRealElementStats();
    const s = real.byEl[elKey] || {};
    const elStage = computeElementStageShort(s, real.hasSynced);
    const ownedChars = state.inventory?.chars || {};
    const msHtml = (el.plan?.milestones || []).map(ms => {
      const ck = ms.check || {};
      let statusHtml = '<span class="text-muted">待同步</span>';
      if (real.hasSynced) {
        if (ck.type === 'm3') statusHtml = s.m3Full >= (ck.minFull || 4) ? `<span class="text-done">已达成 (${s.m3Full}满突)</span>` : `<span class="text-shortage">进行中 (${s.m3Full}/${ck.minFull || 4}满突)</span>`;
        else if (ck.type === 'char') {
          const hit = (ck.ids || []).filter(id => ownedChars[id]);
          statusHtml = hit.length > 0 ? `<span class="text-done">已持有 ${hit.length}/${ck.ids.length}</span>` : '<span class="text-shortage">未加入</span>';
        } else if (ck.type === 'opus') {
          statusHtml = s.opusMaxLv >= (ck.minLv || 200) ? `<span class="text-done">已达 ${renderGbfLvHtml(s.opusMaxLv, 0, 0, 'weapon')}</span>` : `<span class="text-shortage">${s.opusCount > 0 ? `Lv${s.opusMaxLv} 待终突` : '待制作'}</span>`;
        } else if (ck.type === 'drac') {
          statusHtml = s.dracCount >= (ck.minCount || 1) ? `<span class="text-done">已持有 ${s.dracCount} 把</span>` : '<span class="text-shortage">待补龙武</span>';
        }
      }
      return `
        <div class="task-row">
          <div style="flex:1;min-width:0;">
            <strong>${esc(ms.stage)}：</strong>
            <span>${entitySpan(ms.entityKey, ms.text)}</span>
          </div>
          <span style="white-space:nowrap;font-size:10.5px;">${statusHtml}</span>
        </div>
      `;
    }).join('');

    openDrawer(`${el.name}养成详情 · ${elStage}`, `
      <div class="box accent-gold">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <strong>${esc(el.plan?.priority || `${el.name}核心路线`)}</strong>
          <span class="stage-pill-box"><span class="stage-badge-text">${esc(elStage)}</span></span>
        </div>
        <div class="vbar"><div class="vbar-fill" style="width:${real.hasSynced ? s.score : 0}%;"></div></div>
        <div class="text-muted tabular" style="font-size:10.5px;margin-top:6px;">
          实盘进度：M3 满突 ${s.m3Full || 0} 把 · 法武最高 ${s.opusMaxLv ? `Lv${s.opusMaxLv}` : '未持有'} · 武器 ${s.weapCount || 0} · 召唤 ${s.summCount || 0} · 角色 ${s.charCount || 0}
        </div>
      </div>
      <div class="box">
        <div style="font-weight:700;margin-bottom:6px;">阶段里程碑核验</div>
        ${msHtml}
        ${provenanceHtml(el.plan?.source)}
      </div>
      <div style="display:flex;gap:6px;">
        <button class="btn btn-gold" style="flex:1;" data-track-el="${el.key}">追踪本属核心缺口</button>
        <button class="btn" style="flex:1;" data-jump-el-inv="${el.key}">查看本属武器库</button>
      </div>
    `);
  }

  // ── Tab 4: 真实仓库检索 + 68 Boss / 225 套配队真实 Box 匹配！──
  function renderInventory() {
    const inv = state.inventory || { chars: {}, weapons: {}, summons: {}, materials: {} };
    const charCnt = Object.keys(inv.chars || {}).length;
    const weapCnt = Object.keys(inv.weapons || {}).length;
    const summCnt = Object.keys(inv.summons || {}).length;
    const matCnt = Object.keys(inv.materials || {}).length;
    const ownedSet = new Set(Object.keys(inv.chars || {}));
    const q = invQuery.trim().toLowerCase();

    let listHtml = '';

    const isStashLoc = (loc) => Boolean(loc && loc !== '背包');
    if (invSubTab === 'chars') {
      const f = igfState.npc;
      const srv = igfServerResult.npc;
      const merged = new Map();
      for (const [id, c] of Object.entries(IDX.charDict || {})) {
        const defaultRar = id.startsWith('304') ? 4 : id.startsWith('303') ? 3 : 2;
        merged.set(id, {
          id, name: c.zh || c.en, en: c.en, el: '', rarity: defaultRar,
          gw: c.gw || '', owned: ownedSet.has(id), live: Boolean(inv.chars[id]?.live),
          level: Number(inv.chars[id]?.level || 0),
          maxLevel: Number(inv.chars[id]?.maxLevel || 0),
          uncap: Number(inv.chars[id]?.uncap || 0)
        });
      }
      for (const [id, c] of Object.entries(inv.chars || {})) {
        const prev = merged.get(id);
        merged.set(id, {
          id,
          name: prev?.name || resolveZhName('char', id, c.name),
          en: prev?.en || (c.name && c.name !== id ? c.name : ''),
          el: c.el || prev?.el || '',
          rarity: Number(c.rarity || prev?.rarity || (id.startsWith('304') ? 4 : id.startsWith('303') ? 3 : 2)),
          gw: prev?.gw || '',
          owned: true,
          live: Boolean(c.live),
          level: Number(c.level || 0),
          maxLevel: Number(c.maxLevel || (c.rarity === 4 ? 80 : c.rarity === 3 ? 60 : 50)),
          uncap: Number(c.uncap || 0)
        });
      }
      let rows = Array.from(merged.values());
      if (invOnlyOwned) rows = rows.filter(r => r.owned);
      if (f.elements.size > 0) rows = rows.filter(r => f.elements.has(r.el));
      else if (invElement !== 'all') rows = rows.filter(r => r.el === invElement);
      if (f.rarities.size > 0) rows = rows.filter(r => f.rarities.has(r.rarity));
      else if (invRarity !== 'all') rows = rows.filter(r => String(r.rarity) === invRarity);
      const effUncap = f.uncap !== 'all' ? f.uncap : invUncap;
      if (effUncap === 'unmax') rows = rows.filter(r => r.owned && r.maxLevel > 0 && r.level < r.maxLevel);
      else if (effUncap === '5plus') rows = rows.filter(r => r.uncap >= 5);
      else if (effUncap === '4') rows = rows.filter(r => r.uncap === 4);
      else if (effUncap === 'low') rows = rows.filter(r => r.uncap <= 3);
      if (srv && srv.matchedIds && !srv.loading) rows = rows.filter(r => srv.matchedIds.has(String(r.id)));
      if (q) rows = rows.filter(r => `${r.name} ${r.en} ${r.id}`.toLowerCase().includes(q));

      if (invSort === 'level') rows.sort((a, b) => b.level - a.level || b.uncap - a.uncap);
      else if (invSort === 'uncap') rows.sort((a, b) => b.uncap - a.uncap || b.level - a.level);
      else rows.sort((a, b) => Number(b.owned) - Number(a.owned) || (parseFloat(b.gw || 0) - parseFloat(a.gw || 0)) || b.rarity - a.rarity || b.level - a.level);

      const rarTag = (r) => r === 4 ? 'SSR' : r === 3 ? 'SR' : 'R';
      const srvNote = srv?.loading
        ? `<div class="box accent-cyan" style="padding:6px 8px;font-size:10.5px;">正在向游戏查询官方系列/得意武器/种族筛选结果...</div>`
        : srv?.offline
          ? `<div class="box dashed-gold" style="padding:6px 8px;font-size:10px;">${esc(srv.reason)}</div>`
          : (srv?.matchedIds ? `<div class="text-done" style="font-size:10px;padding:0 2px 3px;">已按游戏官方协议精准筛选（命中 ${rows.length} 名）</div>` : '');

      listHtml = srvNote + (rows.length > 0 ? `<div class="text-muted tabular" style="font-size:10px;padding:0 2px 4px;">筛选命中 ${rows.length} 名角色（展示前 80 名）</div>` : '') +
        (rows.slice(0, 80).map(r => {
          const icon = gbfCdnIcon('char', r.id);
          const liveRec = inv.chars[r.id] || {};
          const uncapRoute = liveRec.userNpcId ? `evolution/npc/confirm/${liveRec.userNpcId}` : 'evolution/npc/base';
          const starsHtml = renderGbfStarsHtml(r.uncap, liveRec.maxUncap || (r.rarity === 4 ? 5 : 4), liveRec.phase || 0, 'sm');
          const lvHtml = renderGbfLvHtml(r.level, 0, 0, 'char');
          return `
            <div class="inv-row">
              <img class="inv-thumb" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
              <div style="flex:1;min-width:0;">
                <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${dynamicHoverSpan({ kind: '角色', id: r.id, name: r.name, sub: `${rarTag(r.rarity)} · ${r.uncap}突${r.level ? ' · Lv' + r.level : ''}${r.gw ? ' · GW ' + r.gw : ''}`, desc: r.en, icon })}</div>
                <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;font-size:10px;">
                  <span class="text-muted">${rarTag(r.rarity)}</span>
                  ${starsHtml}
                  ${lvHtml}
                  ${r.gw ? `<span class="text-muted tabular">GW ${esc(r.gw)}</span>` : ''}
                  ${r.live ? '<span class="text-done">实盘</span>' : ''}
                </div>
              </div>
              <div style="display:flex;gap:4px;">
                ${r.owned ? `<button class="btn btn-sm" data-nav-route="${esc(uncapRoute)}" title="直达该角色的上限解放页面">突破</button>` : ''}
                <button class="btn btn-sm ${r.owned ? 'btn-gold' : ''}" data-manual-char="${esc(r.id)}" data-char-name="${esc(r.name)}">${r.owned ? '已持有' : '标记'}</button>
              </div>
            </div>
          `;
        }).join('') || `<div class="box text-muted" style="text-align:center;">当前筛选条件下无匹配角色（点击「筛选」可调整或重置）</div>`);
    } else if (invSubTab === 'weapons') {
      const f = igfState.weapon;
      const srv = igfServerResult.weapon;
      let rows = Object.values(inv.weapons || {});
      if (invLocFilter === 'bag') rows = rows.filter(r => !isStashLoc(r.loc));
      else if (invLocFilter === 'stash') rows = rows.filter(r => isStashLoc(r.loc));
      if (f.elements.size > 0) rows = rows.filter(r => f.elements.has(r.el));
      else if (invElement !== 'all') rows = rows.filter(r => r.el === invElement);
      if (f.rarities.size > 0) rows = rows.filter(r => f.rarities.has(Number(r.rarity || 4)));
      else if (invRarity !== 'all') rows = rows.filter(r => String(r.rarity || 4) === invRarity);
      if (f.weaponKinds.size > 0) rows = rows.filter(r => f.weaponKinds.has(Number(r.kind || 0)));
      else if (invWeaponKind > 0) rows = rows.filter(r => Number(r.kind || 0) === invWeaponKind);
      const effUncap = f.uncap !== 'all' ? f.uncap : invUncap;
      if (effUncap === '5plus') rows = rows.filter(r => Number(r.uncap || 0) >= 5);
      else if (effUncap === '4') rows = rows.filter(r => Number(r.uncap || 0) === 4);
      else if (effUncap === '3') rows = rows.filter(r => Number(r.uncap || 0) === 3);
      else if (effUncap === 'low') rows = rows.filter(r => Number(r.uncap || 0) <= 2);
      if (srv && srv.matchedIds && !srv.loading) {
        rows = rows.filter(r => srv.matchedUids.has(String(r.uid)) || srv.matchedIds.has(String(r.id)));
      }
      if (q) rows = rows.filter(r => `${resolveZhName('weapon', r.id, r.name)} ${r.name} ${r.id} ${r.loc || ''}`.toLowerCase().includes(q));

      const grouped = new Map();
      for (const w of rows) {
        if (!grouped.has(w.id)) {
          grouped.set(w.id, {
            id: w.id, zhName: resolveZhName('weapon', w.id, w.name), origName: w.name, el: w.el,
            kind: Number(w.kind || 0), items: [], bagCnt: 0, stashCnt: 0, maxUncap: 0, maxPhase: 0, maxLv: 0
          });
        }
        const g = grouped.get(w.id);
        g.items.push(w);
        if (!isStashLoc(w.loc)) g.bagCnt++; else g.stashCnt++;
        g.maxUncap = Math.max(g.maxUncap, Number(w.uncap || 0));
        g.maxPhase = Math.max(g.maxPhase, Number(w.phase || 0));
        g.maxLv = Math.max(g.maxLv, Number(w.level || 0));
      }
      const species = Array.from(grouped.values());
      if (invSort === 'uncap') species.sort((a, b) => b.maxUncap - a.maxUncap || b.maxLv - a.maxLv || b.items.length - a.items.length);
      else if (invSort === 'level') species.sort((a, b) => b.maxLv - a.maxLv || b.maxUncap - a.maxUncap);
      else species.sort((a, b) => b.items.length - a.items.length || b.maxUncap - a.maxUncap || b.maxLv - a.maxLv);

      const kindNameOf = (k) => (CAT.weaponKinds || []).find(x => x.id === k)?.label || '';
      const srvNote = srv?.loading
        ? `<div class="box accent-cyan" style="padding:6px 8px;font-size:10.5px;">正在向游戏查询官方武器系列筛选结果（含全部仓库）...</div>`
        : srv?.offline
          ? `<div class="box dashed-gold" style="padding:6px 8px;font-size:10px;">${esc(srv.reason)}</div>`
          : (srv?.matchedIds ? `<div class="text-done" style="font-size:10px;padding:0 2px 3px;">已按游戏官方武器系列精准筛选</div>` : '');

      listHtml = srvNote + (species.length > 0
        ? `<div class="text-muted tabular" style="font-size:10px;padding:2px 2px 4px;">共 ${species.length} 种 / ${rows.length} 把 · 点击任意武器查看突破与位置明细</div>` +
          species.slice(0, 100).map(g => {
            const icon = gbfCdnIcon('weapon_m', g.id);
            const locText = g.stashCnt > 0 ? `包${g.bagCnt}·仓${g.stashCnt}` : `包${g.bagCnt}`;
            const kLbl = g.kind ? `[${kindNameOf(g.kind)}] ` : '';
            const starsHtml = renderGbfStarsHtml(g.maxUncap, Math.max(4, g.maxUncap), g.maxPhase, 'sm');
            const lvHtml = renderGbfLvHtml(g.maxLv, 0, 0, 'weapon');
            return `
              <div class="inv-row is-clickable" data-species-kind="weapon" data-species-id="${esc(g.id)}" title="点击查看各突破等级与位置明细">
                <img class="inv-thumb-wide" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                <div style="flex:1;min-width:0;">
                  <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${dynamicHoverSpan({ kind: '武器', id: g.id, name: g.zhName, sub: `${kLbl}共 ${g.items.length} 把 · ${locText} · 最高 ${g.maxUncap}突 Lv${g.maxLv}`, desc: g.origName && g.origName !== g.zhName ? g.origName : `武器ID: ${g.id}`, icon })}</div>
                  <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;font-size:10px;">
                    <span class="text-muted">${kLbl}${locText}</span>
                    ${starsHtml}
                    ${lvHtml}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:4px;">
                  <span class="inv-count-pill tabular">${g.items.length}把</span>
                  <span class="text-muted" style="font-size:10px;">明细</span>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             当前筛选条件下无匹配武器（点击「筛选」重置条件，或点击上方「一键同步」读取全背包与仓库）。
           </div>`);
    } else if (invSubTab === 'summons') {
      const f = igfState.summon;
      const srv = igfServerResult.summon;
      let rows = Object.values(inv.summons || {});
      if (invLocFilter === 'bag') rows = rows.filter(r => !isStashLoc(r.loc));
      else if (invLocFilter === 'stash') rows = rows.filter(r => isStashLoc(r.loc));
      if (f.elements.size > 0) rows = rows.filter(r => f.elements.has(r.el));
      else if (invElement !== 'all') rows = rows.filter(r => r.el === invElement);
      if (f.rarities.size > 0) rows = rows.filter(r => f.rarities.has(Number(r.rarity || 4)));
      else if (invRarity !== 'all') rows = rows.filter(r => String(r.rarity || 4) === invRarity);
      const effUncap = f.uncap !== 'all' ? f.uncap : invUncap;
      if (effUncap === '5plus') rows = rows.filter(r => Number(r.uncap || 0) >= 5);
      else if (effUncap === '4') rows = rows.filter(r => Number(r.uncap || 0) === 4);
      else if (effUncap === '3') rows = rows.filter(r => Number(r.uncap || 0) === 3);
      else if (effUncap === 'low') rows = rows.filter(r => Number(r.uncap || 0) <= 2);
      if (srv && srv.matchedIds && !srv.loading) {
        rows = rows.filter(r => srv.matchedUids.has(String(r.uid)) || srv.matchedIds.has(String(r.id)));
      }
      if (q) rows = rows.filter(r => `${resolveZhName('summon', r.id, r.name)} ${r.name} ${r.id} ${r.loc || ''}`.toLowerCase().includes(q));

      const grouped = new Map();
      for (const sm of rows) {
        if (!grouped.has(sm.id)) {
          grouped.set(sm.id, {
            id: sm.id, zhName: resolveZhName('summon', sm.id, sm.name), origName: sm.name, el: sm.el,
            items: [], bagCnt: 0, stashCnt: 0, maxUncap: 0, maxPhase: 0, maxLv: 0
          });
        }
        const g = grouped.get(sm.id);
        g.items.push(sm);
        if (!isStashLoc(sm.loc)) g.bagCnt++; else g.stashCnt++;
        g.maxUncap = Math.max(g.maxUncap, Number(sm.uncap || 0));
        g.maxPhase = Math.max(g.maxPhase, Number(sm.phase || 0));
        g.maxLv = Math.max(g.maxLv, Number(sm.level || 0));
      }
      const species = Array.from(grouped.values());
      if (invSort === 'uncap') species.sort((a, b) => b.maxUncap - a.maxUncap || b.maxLv - a.maxLv || b.items.length - a.items.length);
      else if (invSort === 'level') species.sort((a, b) => b.maxLv - a.maxLv || b.maxUncap - a.maxUncap);
      else species.sort((a, b) => b.items.length - a.items.length || b.maxUncap - a.maxUncap || b.maxLv - a.maxLv);

      const srvNote = srv?.loading
        ? `<div class="box accent-cyan" style="padding:6px 8px;font-size:10.5px;">正在向游戏查询官方召唤石系列筛选结果（含全部仓库）...</div>`
        : srv?.offline
          ? `<div class="box dashed-gold" style="padding:6px 8px;font-size:10px;">${esc(srv.reason)}</div>`
          : (srv?.matchedIds ? `<div class="text-done" style="font-size:10px;padding:0 2px 3px;">已按游戏官方召唤系列精准筛选</div>` : '');

      listHtml = srvNote + (species.length > 0
        ? `<div class="text-muted tabular" style="font-size:10px;padding:2px 2px 4px;">共 ${species.length} 种 / ${rows.length} 个 · 点击任意召唤查看突破与位置明细</div>` +
          species.slice(0, 100).map(g => {
            const icon = gbfCdnIcon('summon', g.id);
            const locText = g.stashCnt > 0 ? `包${g.bagCnt}·仓${g.stashCnt}` : `包${g.bagCnt}`;
            const starsHtml = renderGbfStarsHtml(g.maxUncap, Math.max(4, g.maxUncap), g.maxPhase, 'sm');
            const lvHtml = renderGbfLvHtml(g.maxLv, 0, 0, 'summon');
            return `
              <div class="inv-row is-clickable" data-species-kind="summon" data-species-id="${esc(g.id)}" title="点击查看各突破等级与位置明细">
                <img class="inv-thumb-wide" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                <div style="flex:1;min-width:0;">
                  <div style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${dynamicHoverSpan({ kind: '召唤石', id: g.id, name: g.zhName, sub: `共 ${g.items.length} 个 · ${locText} · 最高 ${g.maxUncap}突 Lv${g.maxLv}`, desc: g.origName && g.origName !== g.zhName ? g.origName : `召唤ID: ${g.id}`, icon })}</div>
                  <div style="display:flex;align-items:center;gap:5px;flex-wrap:wrap;margin-top:2px;font-size:10px;">
                    <span class="text-muted">${locText}</span>
                    ${starsHtml}
                    ${lvHtml}
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:4px;">
                  <span class="inv-count-pill tabular">${g.items.length}个</span>
                  <span class="text-muted" style="font-size:10px;">明细</span>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             当前筛选条件下无匹配召唤石（点击「筛选」重置条件，或点击上方「一键同步」）。
           </div>`);
    } else if (invSubTab === 'materials') {
      let rows = Object.values(inv.materials || {});
      if (q) rows = rows.filter(r => `${r.name} ${r.id}`.toLowerCase().includes(q));
      rows.sort((a, b) => b.num - a.num);
      listHtml = rows.length > 0
        ? rows.slice(0, 80).map(m => {
            const icon = gbfCdnIcon('item', m.id);
            return `
              <div class="inv-row">
                <img class="inv-thumb" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                <div style="flex:1;">${dynamicHoverSpan({ kind: '材料', id: m.id, name: m.name, sub: `当前持有 ${m.num}`, desc: `道具ID: ${m.id}`, icon })}</div>
                <strong class="tabular">${m.num}</strong>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             尚未采集到材料库存。点击上方「一键同步」或进入游戏道具页即可自动捕获。
           </div>`;
    } else if (invSubTab === 'teams') {
      // 副本配队：完全参照攻略站格式（主角真实职业立绘 + 中文职业名 + 主角技能 + 等高角色卡 + 主手+3×3武器盘 + 主/好/副召唤盘）
      const flatSetups = [];
      for (const b of IDX.bosses || []) {
        for (const s of b.setups || []) {
          const isFresh = s.year >= MIN_FRESH_YEAR && s.year <= CUR_YEAR;
          if (teamsFreshOnly && !isFresh) continue;
          if (invElement !== 'all' && s.el && s.el !== invElement) continue;
          const hay = `${b.zh} ${b.en} ${b.group} ${s.title} ${s.jobZh || ''} ${s.chars.map(c => c.name + ' ' + c.orig).join(' ')}`.toLowerCase();
          if (q && !hay.includes(q)) continue;
          const trackable = s.chars.filter(c => c.id);
          const hit = trackable.filter(c => ownedSet.has(c.id)).length;
          const total = trackable.length || s.chars.length;
          flatSetups.push({ boss: b, setup: s, hit, total, isFresh, ratio: total ? hit / total : 0 });
        }
      }
      flatSetups.sort((a, b) => Number(b.isFresh) - Number(a.isFresh) || b.ratio - a.ratio || b.hit - a.hit);

      const filterNotice = `
        <div class="box dashed-gold" style="padding:6px 8px;display:flex;justify-content:space-between;align-items:center;gap:6px;font-size:10.5px;">
          <span>
            时效门控：<strong>${teamsFreshOnly ? `严格仅看 ${MIN_FRESH_YEAR}–${CUR_YEAR} 现环境（${flatSetups.length} 套）` : `全部存档含旧攻略（${flatSetups.length} 套）`}</strong>
          </span>
          <button id="toggleFreshOnlyBtn" class="btn btn-sm ${teamsFreshOnly ? 'btn-gold' : ''}">
            ${teamsFreshOnly ? `${MIN_FRESH_YEAR}-${CUR_YEAR} 严格` : '切回近2年'}
          </button>
        </div>
      `;

      listHtml = filterNotice + (flatSetups.slice(0, 20).map(({ boss, setup, hit, total, isFresh }) => {
        const full = total > 0 && hit === total;
        const bossIcon = boss.iconFile ? assetUrl(`assets/icons/${boss.iconFile}`) : assetUrl('assets/icon-48.png');
        const jobZh = setup.jobZh || '主角';
        const jobImgUrl = assetUrl(setup.jobImg || 'assets/mc/djeeta.png');

        // 1. 等高 6 格阵容条：第 1 格主角真实职业立绘 + 中文职业名，后 5 格等高角色卡（灰机中文名）
        const heroCard = `
          <div class="unit-card is-hero" title="主角职业：${esc(jobZh)}">
            <span class="unit-hero-tag">主角</span>
            <img src="${jobImgUrl}" onerror="this.src='${assetUrl('assets/mc/djeeta.png')}'" alt="${esc(jobZh)}" />
            <div class="unit-name">${dynamicHoverSpan({ kind: '主角职业', id: '', name: jobZh, sub: (setup.jobSkills || []).join(' / ') || '主角职业', desc: '姬塔官方职业立绘 · 中文名源自灰机Wiki', icon: jobImgUrl })}</div>
          </div>
        `;
        const charCards = [];
        for (let i = 0; i < 5; i++) {
          const c = setup.chars[i];
          if (!c) {
            charCards.push('<div class="unit-card is-empty">灵活位</div>');
            continue;
          }
          const has = Boolean(c.id && ownedSet.has(c.id));
          const cIcon = c.id ? gbfCdnIcon('char', c.id) : assetUrl('assets/icon-48.png');
          charCards.push(`
            <div class="unit-card ${c.core ? 'is-core' : ''} ${has ? 'is-owned' : ''}" title="${esc(c.name)} (${esc(c.orig)})">
              ${c.core ? '<span class="unit-core-tag">核心</span>' : ''}
              ${has ? '<span class="unit-own-tag">有</span>' : ''}
              <img src="${cIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="${esc(c.name)}" />
              <div class="unit-name">${dynamicHoverSpan({ kind: '角色', id: c.id, name: c.name, sub: `${c.core ? '核心位' : '灵活位'} · ${has ? '仓库已有' : '未持有'}`, desc: c.orig, icon: cIcon })}</div>
            </div>
          `);
        }

        // 2. 主角技能栏（中文 / 汉字原名）
        const mcSkillsHtml = (setup.jobSkills && setup.jobSkills.length > 0) ? `
          <div class="mc-skills-bar">
            <span class="mc-skills-lbl">主角技能(${esc(jobZh)})：</span>
            ${setup.jobSkills.map(sk => `<span class="mc-skill-chip">${esc(sk)}</span>`).join('')}
          </div>
        ` : '';

        // 3. 攻略站同款武器盘：左主手竖版完整立绘大卡 + 右 3×3 九宫格副手（7:4 原比例无裁剪！）
        let weapHtml = `<div style="margin-top:5px;font-size:10px;color:var(--text-muted);">※ 原攻略未提供逐格武器盘（请点下方原出处查看）</div>`;
        if (setup.weapons && setup.weapons.length > 0) {
          const mhIdx = Math.max(0, setup.weapons.findIndex(w => w.isMh));
          const mh = setup.weapons[mhIdx] || setup.weapons[0];
          const mhLsIcon = mh.id ? gbfCdnIcon('weapon_ls', mh.id) : assetUrl('assets/icon-48.png');
          const mhFallback = mh.id ? gbfCdnIcon('weapon_m', mh.id) : assetUrl('assets/icon-48.png');
          const subSlots = [];
          setup.weapons.forEach((w, idx) => {
            if (idx === mhIdx) return;
            const n = Math.max(1, Math.min(w.count || 1, 9));
            for (let k = 0; k < n && subSlots.length < 9; k++) subSlots.push(w);
          });
          while (subSlots.length < 9) subSlots.push(null);

          weapHtml = `
            <div class="grid-strip-label">
              <span>武器盘（主手 + 3×3 副手 · 完整无裁剪）</span>
              <span style="color:var(--text-muted);font-weight:400;">共 ${setup.weapons.length} 种</span>
            </div>
            <div class="weapon-layout">
              <div class="mainhand-card ${mh.core ? 'is-core' : ''}">
                <div class="mh-tag">主手武器</div>
                <img src="${mhLsIcon}" onerror="if(!this.dataset.fb){this.dataset.fb=1;this.src='${mhFallback}';}else{this.src='${assetUrl('assets/icon-48.png')}';}" alt="${esc(mh.name)}" />
                <div class="unit-name" style="margin-top:3px;">${dynamicHoverSpan({ kind: '主手武器', id: mh.id, name: mh.name, sub: mh.role || '主手', desc: mh.orig, icon: mhFallback })}</div>
              </div>
              <div class="wg-grid">
                ${subSlots.map(w => {
                  if (!w) return '<div class="weapon-card is-empty">空</div>';
                  const wIcon = w.id ? gbfCdnIcon('weapon_m', w.id) : assetUrl('assets/icon-48.png');
                  return `
                    <div class="weapon-card ${w.core ? 'is-core' : ''}">
                      <img src="${wIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="${esc(w.name)}" />
                      <div class="unit-name">${dynamicHoverSpan({ kind: '副手武器', id: w.id, name: w.name, sub: `${w.count > 1 ? `盘中需 ${w.count} 把` : '1 把'}${w.role ? ' · ' + w.role : ''}`, desc: w.orig, icon: wIcon })}</div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }

        // 4. 攻略站同款召唤石盘：上排 主召 + 好友，下排 副召 1~4（7:4 原比例完整无裁剪！）
        let summHtml = '';
        if (setup.summons && setup.summons.length > 0) {
          const mains = setup.summons.filter(x => x.pos === 'main');
          const friends = setup.summons.filter(x => x.pos === 'friend');
          const subs = setup.summons.filter(x => x.pos === 'sub');
          const supports = setup.summons.filter(x => x.pos === 'support');
          const renderSumCell = (lbl, item, isMain) => {
            if (!item) {
              return `<div class="summon-card is-empty"><div class="sum-slot-lbl">${lbl}</div><div class="sum-empty-ph">空</div><div class="unit-name" style="color:var(--text-muted);">-</div></div>`;
            }
            const sIcon = item.id ? gbfCdnIcon('summon', item.id) : assetUrl('assets/icon-48.png');
            return `
              <div class="summon-card ${isMain ? 'is-main' : ''}">
                <div class="sum-slot-lbl">${lbl}</div>
                <img src="${sIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="${esc(item.name)}" />
                <div class="unit-name">${dynamicHoverSpan({ kind: '召唤石', id: item.id, name: item.name, sub: lbl, desc: item.orig, icon: sIcon })}</div>
              </div>
            `;
          };
          const extraLine = supports.length > 0
            ? `<div class="sum-extra-line">副召加护位：${supports.map(x => esc(x.name)).join('、')}</div>`
            : '';

          summHtml = `
            <div class="grid-strip-label">
              <span>召唤石盘（主召 · 好友 · 副召 4 格）</span>
            </div>
            <div class="sum-top-row">
              ${renderSumCell('主召', mains[0] || null, true)}
              ${renderSumCell('好友召唤', friends[0] || null, true)}
            </div>
            <div class="sum-sub-row">
              ${renderSumCell('副召1', subs[0] || null, false)}
              ${renderSumCell('副召2', subs[1] || null, false)}
              ${renderSumCell('副召3', subs[2] || null, false)}
              ${renderSumCell('副召4', subs[3] || null, false)}
            </div>
            ${extraLine}
          `;
        }

        return `
          <div class="box ${full ? 'accent-green' : 'accent-cyan'}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div class="${full ? 'text-done' : ''}" style="font-size:11.5px;font-weight:700;">
                [${hit}/${total} ${full ? '齐活' : `缺${total - hit}`}] ${dynamicHoverSpan({ kind: 'Boss', id: boss.id, name: boss.zh, sub: boss.group, desc: boss.en, icon: bossIcon })}
              </div>
              <span class="${isFresh ? 'fresh-badge' : 'stale-badge'}">${isFresh ? `${setup.year} 现环境` : '旧版存档'}</span>
            </div>
            <div class="text-muted" style="font-size:10.5px;margin-top:2px;">${esc(setup.title)}</div>
            <div class="party-strip">${heroCard}${charCards.join('')}</div>
            ${mcSkillsHtml}
            ${weapHtml}
            ${summHtml}
            ${provenanceHtml(setup.source)}
          </div>
        `;
      }).join('') || `<div class="box" style="color:var(--text-muted);text-align:center;">未找到 ${MIN_FRESH_YEAR}-${CUR_YEAR} 匹配配队，换个 Boss 关键词试试（如：火M3 / 天元 / 六龙 / 极巴）</div>`);
    }

    const bagW = Object.values(inv.weapons || {}).filter(w => !isStashLoc(w.loc)).length;
    const stashW = weapCnt - bagW;
    const bagS = Object.values(inv.summons || {}).filter(sm => !isStashLoc(sm.loc)).length;
    const stashS = summCnt - bagS;
    const smMeta = inv.stashMeta || { weapon: {}, summon: {} };
    const wStashInfo = smMeta.weapon?.count ? `(${smMeta.weapon.count}仓)` : '';
    const sStashInfo = smMeta.summon?.count ? `(${smMeta.summon.count}仓)` : '';
    const sp = state.syncProgress || { running: false, step: '', pct: 0 };
    const curKind = subTabToKind(invSubTab);
    const activeIgfCnt = curKind ? countActiveIgf(curKind) : 0;

    return `
      <div class="box accent-gold" style="padding:8px 10px;">
        <div class="tabular" style="font-size:11px;">
          角色 <strong>${charCnt}</strong> ｜ 武器 <strong>${bagW}</strong>包+<strong>${stashW}</strong>仓${wStashInfo} ｜ 召唤 <strong>${bagS}</strong>包+<strong>${stashS}</strong>仓${sStashInfo} ｜ 素材 <strong>${matCnt}</strong>
        </div>
        <div style="display:flex;gap:5px;margin-top:6px;">
          <button id="runFullSyncBtn" class="btn btn-sm btn-sync-primary" style="flex:1;" ${sp.running ? 'disabled' : ''}>
            ${sp.running ? `自动读取中 ${sp.pct}%...` : '一键同步：全背包 + 全仓库 + 全素材'}
          </button>
        </div>
        <div style="display:flex;gap:5px;margin-top:5px;">
          <button class="btn btn-sm" style="flex:1;" data-nav-route="list">角色背包</button>
          <button class="btn btn-sm" style="flex:1;" data-nav-route="container">仓库</button>
          <button class="btn btn-sm" style="flex:1;" data-nav-route="item">道具</button>
        </div>
        ${sp.step ? `<div class="text-muted" style="margin-top:5px;font-size:10px;">${esc(sp.step)}</div>` : ''}
      </div>

      <div class="seg-group" style="display:grid;grid-template-columns:repeat(5,1fr);">
        <button class="seg-btn ${invSubTab === 'chars' ? 'active' : ''}" data-inv-tab="chars">角色</button>
        <button class="seg-btn ${invSubTab === 'weapons' ? 'active' : ''}" data-inv-tab="weapons">武器</button>
        <button class="seg-btn ${invSubTab === 'summons' ? 'active' : ''}" data-inv-tab="summons">召唤</button>
        <button class="seg-btn ${invSubTab === 'materials' ? 'active' : ''}" data-inv-tab="materials">材料</button>
        <button class="seg-btn ${invSubTab === 'teams' ? 'active' : ''}" data-inv-tab="teams">配队</button>
      </div>

      <div style="display:flex;gap:5px;align-items:center;">
        <input id="invSearchInput" class="search-input" type="text" value="${esc(invQuery)}" placeholder="${invSubTab === 'teams' ? '搜 Boss / 配队 / 角色（如：天元、火M3、极巴）...' : '搜中文/日文/英文名、仓名或 ID...'}" />
        ${curKind ? `<button id="openIgfBtn" class="btn btn-sm ${activeIgfCnt > 0 ? 'btn-gold' : ''}">筛选${activeIgfCnt > 0 ? `(${activeIgfCnt})` : ''}</button>` : ''}
        ${curKind && activeIgfCnt > 0 ? `<button id="quickResetIgfBtn" class="btn btn-sm" title="清空筛选">重置</button>` : ''}
      </div>

      ${curKind ? `
        <div class="filter-bar">
          ${invSubTab === 'chars'
            ? `<button id="invOwnedFilterBtn" class="btn btn-sm ${invOnlyOwned ? 'btn-gold' : ''}">${invOnlyOwned ? '仅已持有' : '全部角色'}</button>`
            : `<div class="seg-group">
                 <button class="seg-btn ${invLocFilter === 'all' ? 'active' : ''}" data-inv-loc="all">全部</button>
                 <button class="seg-btn ${invLocFilter === 'bag' ? 'active' : ''}" data-inv-loc="bag">背包</button>
                 <button class="seg-btn ${invLocFilter === 'stash' ? 'active' : ''}" data-inv-loc="stash">仓库</button>
               </div>`
          }
          <div class="seg-group">
            ${(invSubTab === 'chars'
              ? [['default', '评分'], ['level', '等级'], ['uncap', '星级']]
              : [['default', '数量'], ['uncap', '星级'], ['level', '等级']]
            ).map(([k, l]) =>
              `<button class="seg-btn ${invSort === k ? 'active' : ''}" data-inv-sort="${k}" style="padding:3px 6px;">${l}</button>`
            ).join('')}
          </div>
        </div>
      ` : ''}

      ${invSubTab === 'teams' ? `
      <div class="el-chip-row" style="margin-top:0;">
        ${[['all', '全属'], ['fire', '火'], ['water', '水'], ['earth', '土'], ['wind', '风'], ['light', '光'], ['dark', '暗']].map(([k, l]) =>
          `<button class="el-chip ${invElement === k ? 'selected' : ''}" data-inv-el="${k}" style="padding:2px 7px;">${l}</button>`
        ).join('')}
      </div>` : ''}

      <div class="inv-grid">${listHtml}</div>
    `;
  }

  // ── Tab 4: 统一设置中心（双主题 + 3 布局预设 + BLHXFY v2.9.5 + 实时同步）──
  function renderSettings() {
    const blh = state.blhxfyDetected;
    const blhMode = state.blhxfyMode || 'none';
    const autoBlh = settings.autoLoadBlhxfy !== false;
    const autoSync = settings.autoSyncOnLogin !== false;
    const theme = settings.theme === 'light' ? 'light' : 'dark';
    const layoutMode = settings.layoutMode || 'compact_drawer';

    const blhStatusHtml = blhMode === 'external'
      ? '<span class="text-done">已检测到外部 BLHXFY（自动礼让，不重复加载）</span>'
      : (blhMode === 'bundled' || blh)
        ? '<span class="text-done">已启用内置官方 BLHXFY v2.9.5 完整汉化</span>'
        : '<span class="text-muted">刷新一次游戏页即自动启动内置 BLHXFY v2.9.5</span>';

    return `
      <div class="ribbon">外观主题与窗口布局</div>
      <div class="box accent-gold">
        <div class="setting-row">
          <span>主题色彩</span>
          <div class="seg-group">
            <button class="seg-btn ${theme === 'dark' ? 'active' : ''}" data-set-theme="dark">深空藏青</button>
            <button class="seg-btn ${theme === 'light' ? 'active' : ''}" data-set-theme="light">碧蓝冰青</button>
          </div>
        </div>
        <div class="setting-row">
          <span>布局预设</span>
          <div class="seg-group">
            <button class="seg-btn ${layoutMode === 'compact_drawer' ? 'active' : ''}" data-set-layout="compact_drawer">紧凑抽屉</button>
            <button class="seg-btn ${layoutMode === 'ultra_tabs' ? 'active' : ''}" data-set-layout="ultra_tabs">极简分页</button>
            <button class="seg-btn ${layoutMode === 'all_collapsed' ? 'active' : ''}" data-set-layout="all_collapsed">全折叠</button>
          </div>
        </div>
        <div class="setting-row">
          <span>面板不透明度</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <input id="opacitySlider" type="range" min="55" max="100" value="${Math.round((settings.panelOpacity ?? 0.96) * 100)}" />
            <span id="opacityVal" class="tabular" style="width:34px;text-align:right;">${Math.round((settings.panelOpacity ?? 0.96) * 100)}%</span>
          </div>
        </div>
      </div>

      <div class="ribbon">BLHXFY 完整汉化（自动检测）</div>
      <div class="box accent-green">
        <div style="font-size:11px;margin-bottom:4px;">
          <strong>连接状态：</strong>${state.contentInjectedUrl ? '<span class="text-done">已自动接入游戏页</span>' : '<span class="text-shortage">尚未检测到打开的游戏页</span>'}
        </div>
        <div style="font-size:11px;margin-bottom:6px;">
          <strong>汉化引擎：</strong>${blhStatusHtml}
        </div>
        <div class="setting-row">
          <span>未装外部时自动启用内置汉化</span>
          <div class="seg-group">
            <button class="seg-btn ${autoBlh ? 'active' : ''}" data-set-autoblh="on">开启</button>
            <button class="seg-btn ${!autoBlh ? 'active' : ''}" data-set-autoblh="off">关闭</button>
          </div>
        </div>
        <div class="setting-row">
          <span>2026 缺漏新词文本补翻</span>
          <div class="seg-group">
            <button class="seg-btn ${settings.translationEnabled ? 'active' : ''}" data-set-trans="on">开启</button>
            <button class="seg-btn ${!settings.translationEnabled ? 'active' : ''}" data-set-trans="off">关闭</button>
          </div>
        </div>
      </div>

      <div class="ribbon">同步与情境卡池</div>
      <div class="box accent-cyan">
        <div class="setting-row">
          <span>登录自动静默校验仓库（超 6 小时）</span>
          <div class="seg-group">
            <button class="seg-btn ${autoSync ? 'active' : ''}" data-set-autosync="on">开启</button>
            <button class="seg-btn ${!autoSync ? 'active' : ''}" data-set-autosync="off">手动</button>
          </div>
        </div>
        <div class="setting-row">
          <span>进 /#gacha 卡池页弹出实盘评估</span>
          <div class="seg-group">
            <button class="seg-btn ${settings.inGameGachaPopup ? 'active' : ''}" data-gacha-pop="on">开启</button>
            <button class="seg-btn ${!settings.inGameGachaPopup ? 'active' : ''}" data-gacha-pop="off">关闭</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;margin-top:8px;">
          <button id="settingsMiniBtn" class="btn" style="flex:1;">切换迷你窗口</button>
          <button id="previewGachaBtn" class="btn btn-gold" style="flex:1;">查看当期卡池评估</button>
        </div>
      </div>
    `;
  }

  // ── 可点击的右上角红色「待确认明细抽屉」──
  function openPendingDrawer() {
    const st = getStats();
    const unconfirmedTasks = Object.entries(state.tasks || {}).filter(([, t]) => !t.done);
    const unconfirmedRaids = (state.dailyRaids || []).filter(r => (r.done || 0) < (r.target || 1));

    const html = `
      ${unconfirmedRaids.length > 0 ? `
        <div class="ribbon">未刷完的每日自发副本（${unconfirmedRaids.length} 个）</div>
        <div class="box">
          ${unconfirmedRaids.map(r => `
            <div class="task-row">
              <span>${esc(r.name)}（${r.done}/${r.target}）</span>
              <div style="display:flex;gap:4px;">
                <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="1">+1</button>
                <button class="btn btn-sm btn-gold" data-nav-route="${esc(r.route || 'quest/assist')}">直达</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${unconfirmedTasks.length > 0 ? `
        <div class="ribbon">未完成的日 / 周 / 月待办（${unconfirmedTasks.length} 项）</div>
        <div class="box">
          ${unconfirmedTasks.map(([id, t]) => `
            <div class="task-row">
              <div class="task-left" data-toggle-task="${esc(id)}">
                <span class="task-check"></span>
                <span>${esc(t.label)}</span>
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="task-reward">${esc(t.reward)}</span>
                <button class="btn btn-sm btn-gold" data-nav-route="${esc(t.route || 'mypage')}">直达</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${st.total === 0 ? `<div class="box accent-green text-done" style="text-align:center;">全部待办与每日自发副本已清空</div>` : ''}
    `;
    openDrawer(`待办明细（共 ${st.total} 项）`, html);
  }

  // ── 长按材料浮层 —— 最值刷点 & 严格克属/实盘匹配 2025-2026 副本配队 ──
  function openLongPressMaterialDrawer(matId) {
    const guideKey = CAT.farmingGuides[matId]
      ? matId
      : (/_quartz$/i.test(matId) ? '_quartz_common' : '_default');
    const guide = CAT.farmingGuides[guideKey] || CAT.farmingGuides._default;
    const owned = new Set(Object.keys(state.inventory?.chars || {}));

    const spotsHtml = (guide.spots || []).map(sp => `
      <div class="box accent-${sp.accent}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:var(--text-gold);">[${esc(sp.tag)}]</strong>
          <span style="font-size:11px;">${entitySpan(sp.entityKey, sp.quest)}</span>
        </div>
        <div style="margin-top:5px;font-size:11px;color:#dce6f2;">${esc(sp.detail)}</div>
        ${provenanceHtml(sp.source)}
      </div>
    `).join('');

    // 优先合并：1) 该材料专属克属沙盒队 + 2) 直接从 teams_index 读取该材料对应 Boss 的真实 2025-2026 核验配队！
    const linkedSetups = [];
    if (guide.linkedBossKeyword) {
      const kw = guide.linkedBossKeyword.toLowerCase();
      for (const b of IDX.bosses || []) {
        if (!`${b.zh} ${b.en}`.toLowerCase().includes(kw)) continue;
        for (const s of b.setups || []) {
          if (s.year < MIN_FRESH_YEAR || s.year > CUR_YEAR) continue;
          const trackable = (s.chars || []).filter(c => c.id);
          const hit = trackable.filter(c => owned.has(c.id)).length;
          const total = trackable.length || (s.chars || []).length;
          linkedSetups.push({
            title: `${b.zh} · ${s.title}`,
            bossIcon: b.iconFile ? assetUrl(`assets/icons/${b.iconFile}`) : assetUrl('assets/icon-48.png'),
            job: s.jobZh || '主角',
            time: `${s.year} 攻略站实测`,
            chars: (s.chars || []).slice(0, 5),
            hit, total, ratio: total ? hit / total : 0,
            altNote: (s.weapons && s.weapons.length) ? `主手/核心武：${s.weapons.slice(0, 4).map(w => w.name).join('、')}` : '点下方溯源查看完整盘子说明',
            source: s.source
          });
        }
      }
      linkedSetups.sort((a, b) => b.ratio - a.ratio || b.hit - a.hit);
    }

    const staticTeams = (guide.teams || []).map(t => {
      const hit = (t.requiredCharIds || []).filter(id => owned.has(id)).length;
      const total = (t.requiredCharIds || []).length;
      const bossEnt = CAT.entities[t.bossEntity];
      return {
        title: t.title,
        bossIcon: bossEnt ? assetUrl(bossEnt.icon) : assetUrl('assets/icon-48.png'),
        job: t.job,
        time: t.time,
        chars: t.chars || [],
        hit, total, ratio: total ? hit / total : 1,
        altNote: t.altNote,
        source: t.source
      };
    }).sort((a, b) => b.ratio - a.ratio);

    const allTeams = [...staticTeams, ...linkedSetups.slice(0, 3)];
    const teamsHtml = allTeams.length > 0
      ? allTeams.map(t => {
          const full = t.total > 0 && t.hit === t.total;
          return `
            <div class="box ${full ? 'accent-green' : 'accent-cyan'}">
              <div style="display:flex;gap:10px;align-items:flex-start;">
                <img src="${t.bossIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" style="width:44px;height:44px;border:1px solid var(--border-gold);object-fit:cover;" alt="" />
                <div style="flex:1;min-width:0;">
                  <div style="font-weight:700;color:${full ? '#7af0b3' : '#8ed0ff'};">[${t.hit}/${t.total} ${full ? '齐活' : `缺 ${t.total - t.hit}`}] ${esc(t.title)}</div>
                  <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">主角：${esc(t.job)} ｜ ${esc(t.time)}</div>
                  <div style="margin-top:5px;display:flex;flex-wrap:wrap;gap:6px;">
                    ${t.chars.map(c => `<span>${c.entityKey ? entitySpan(c.entityKey, c.name) : esc(c.name)}${c.id ? (owned.has(c.id) ? '<span class="text-done">(有)</span>' : '<span class="text-shortage">(缺)</span>') : ''}</span>`).join(' ')}
                  </div>
                  <div class="text-muted" style="margin-top:5px;font-size:11px;">${esc(t.altNote)}</div>
                </div>
              </div>
              ${provenanceHtml(t.source)}
            </div>
          `;
        }).join('')
      : `<div class="box dashed-gold text-muted" style="font-size:11px;">该材料主要通过古战场勋章/月替/活动兑换获取，非单人副本掉落，按上方最值来源规划即可。</div>`;

    const jumpBossBtn = guide.linkedBossKeyword && linkedSetups.length > 0
      ? `<div class="box dashed-gold" style="text-align:center;">
           <button class="btn btn-gold btn-block" data-jump-team-kw="${esc(guide.linkedBossKeyword)}">在「配队」中展开「${esc(guide.linkedBossKeyword)}」完整武器与召唤盘</button>
         </div>`
      : '';

    openDrawer(`长按触发 · ${guide.materialName} 最值刷点 & 克属配队`, `
      <div class="ribbon">最值刷点排行（全链路可溯源）</div>
      ${spotsHtml}
      <div class="ribbon">按你真实仓库 Box 匹配的 2025–2026 速刷配队</div>
      ${teamsHtml}
      ${jumpBossBtn}
    `);
  }

  function openGachaEvalDrawer() {
    const gl = state.gachaLive || {};
    const ownedChars = new Set(Object.keys(state.inventory?.chars || {}));
    const ownedWeaps = new Set(Object.values(state.inventory?.weapons || {}).map(w => String(w.id)));
    const ownedSumms = new Set(Object.values(state.inventory?.summons || {}).map(s => String(s.id)));
    const selectedEls = settings.selectedElements || [];
    const upItems = Array.isArray(gl.upItems) ? gl.upItems : [];

    if (!gl.captured || upItems.length === 0) {
      openDrawer('[实盘卡池] 当期 UP 角色 / 武器 / 召唤石评估', `
        <div class="box accent-gold">
          <div style="font-weight:700;color:var(--text-gold);">
            ${gl.captured ? `已识别卡池：${esc(gl.bannerName || gl.rateLabel)}，等待读取概率表` : '尚未读取到当期卡池（绝不展示写死的假 UP）'}
          </div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:5px;">
            点下方按钮进入游戏 <strong>/#gacha</strong> 页面（或点一下游戏内「出现概率」），插件会自动被动采集当期全部 UP 角色、武器与召唤石，并对照你真实仓库与 GameWith 评分给出抽取建议！
          </div>
          <div style="margin-top:8px;">
            <button class="btn btn-gold btn-block" data-nav-route="gacha">直达游戏抽卡页 /#gacha</button>
          </div>
        </div>
      `);
      return;
    }

    const cardsHtml = upItems.map(it => {
      const kind = it.kind || 'weapon';
      const zhName = resolveZhName(kind, it.id, it.name);
      const gwStr = kind === 'char' ? (IDX.charDict?.[it.id]?.gw || '') : '';
      const gwNum = parseFloat(gwStr || '0');
      const has = kind === 'char'
        ? (ownedChars.has(String(it.id)) || (it.weaponId && ownedWeaps.has(String(it.weaponId))))
        : kind === 'summon'
          ? ownedSumms.has(String(it.id))
          : ownedWeaps.has(String(it.id));
      const matchEl = it.el && selectedEls.includes(it.el);
      let verdict = '';
      let accent = 'gold';
      if (has) {
        verdict = '已持有 · 可跳过';
        accent = 'purple';
      } else if (gl.isGala && (gwNum >= 9.6 || matchEl)) {
        verdict = `6% 百六强推${matchEl ? '·契合主攻属' : ''}`;
        accent = 'green';
      } else if (!gl.isGala) {
        verdict = `3% 复刻/UP 池 · 建议等百六${gwNum >= 9.7 ? '（虽强但3%慎井）' : ''}`;
        accent = 'gold';
      } else {
        verdict = '6% 未持有 · 按需评估';
        accent = 'cyan';
      }
      const icon = kind === 'char'
        ? gbfCdnIcon('char', it.id)
        : kind === 'summon'
          ? gbfCdnIcon('summon', it.id)
          : gbfCdnIcon('weapon_m', it.id);
      const kindLbl = kind === 'char' ? '角色' : kind === 'summon' ? '召唤石' : '武器';

      return `
        <div class="box accent-${accent}" style="display:flex;gap:10px;align-items:flex-start;">
          <img src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" style="width:${kind === 'char' ? '48px' : '64px'};height:48px;border-radius:4px;border:1px solid var(--border-strong);object-fit:contain;background:#070b12;" alt="" />
          <div style="flex:1;min-width:0;">
            <div class="${accent === 'green' ? 'text-done' : ''}" style="font-weight:700;">[${esc(verdict)}] [${kindLbl}] ${esc(zhName)}</div>
            <div class="text-muted" style="font-size:10.5px;margin-top:3px;">
              ${it.weaponName ? `解放武：${esc(it.weaponName)} ｜ ` : ''}概率 ${esc(it.rate || 'UP')}${gwStr ? ` ｜ GW ${esc(gwStr)}` : ''} ｜ 仓库：${has ? '已持有' : '未持有'}
            </div>
          </div>
        </div>
      `;
    }).join('');

    openDrawer(`[实盘卡池] ${gl.bannerName || '当期卡池'}（实测 UP ${upItems.length} 项）`, `
      <div class="box accent-${gl.isGala ? 'green' : 'gold'}" style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
        <span class="${gl.isGala ? 'text-done' : ''}" style="font-weight:700;">${esc(gl.rateLabel || '已读取真实卡池')}</span>
        ${gl.endText ? `<span class="text-muted" style="font-size:10px;">截止 ${esc(gl.endText)}</span>` : ''}
      </div>
      ${cardsHtml}
      <div class="box dashed-gold">
        <button id="copyBoxPromptBtn" class="btn btn-gold btn-block">一键复制「当期真实 UP + 仓库 Box」咨询 Prompt</button>
      </div>
    `);

    const copyBtn = $('#copyBoxPromptBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const upText = upItems.slice(0, 12).map(it => `${resolveZhName(it.kind, it.id, it.name)}(${it.rate || 'UP'})`).join('、');
        const ownedList = Object.values(state.inventory?.chars || {}).map(c => resolveZhName('char', c.id, c.name)).slice(0, 60).join('、');
        const prompt = `【GBF 2026 实盘抽卡决策咨询】\n- 当期卡池：${gl.bannerName}（${gl.rateLabel}）\n- 实测 UP 列表：${upText}\n- 我的主攻属性：${(settings.selectedElements || []).join('+') || '未锁单属'}\n- 已持有角色：${ownedList || '暂未录入'}\n请直接给出「是否下井 / 井谁 / 理由」三点结论。`;
        await navigator.clipboard.writeText(prompt);
        copyBtn.textContent = '已复制，可直接粘贴到 AI 工具';
      });
    }
  }

  // ── 点击任意一种武器或召唤石 → 弹出「各突破等级与仓库/背包数量明细」抽屉（官方突破星标 + 花纹鎏金 Lv）──
  function openSpeciesBreakdownDrawer(kind, masterId) {
    const inv = state.inventory || { weapons: {}, summons: {} };
    const pool = Object.values(kind === 'weapon' ? (inv.weapons || {}) : (inv.summons || {}))
      .filter(x => String(x.id) === String(masterId));
    if (pool.length === 0) return;

    const unit = kind === 'weapon' ? '把' : '个';
    const zhName = resolveZhName(kind, masterId, pool[0].name);
    const origName = pool[0].name || '';
    const icon = kind === 'weapon' ? gbfCdnIcon('weapon_m', masterId) : gbfCdnIcon('summon', masterId);

    const uncapLabels = {
      6: '限界超越 / 极突',
      5: '5 突（终突二阶）',
      4: '4 突（终突 / 满突）',
      3: '3 突',
      2: '2 突',
      1: '1 突',
      0: '0 突（未突破）'
    };
    const byUncap = new Map();
    const byLoc = new Map();
    for (const it of pool) {
      const u = Number(it.uncap || 0);
      byUncap.set(u, (byUncap.get(u) || 0) + 1);
      const loc = it.loc || '背包';
      byLoc.set(loc, (byLoc.get(loc) || 0) + 1);
    }
    const uncapEntries = Array.from(byUncap.entries()).sort((a, b) => b[0] - a[0]);
    const locEntries = Array.from(byLoc.entries()).sort((a, b) => (a[0] === '背包' ? -1 : b[0] === '背包' ? 1 : a[0].localeCompare(b[0])));

    const uncapRowsHtml = uncapEntries.map(([u, cnt]) => {
      const pct = Math.round((cnt / pool.length) * 100);
      const starsHtml = renderGbfStarsHtml(u, Math.max(4, u), u >= 6 ? 1 : 0, 'sm');
      return `
        <div class="uncap-bar-row">
          <div style="flex:1;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <span style="display:inline-flex;align-items:center;gap:6px;font-weight:700;">${starsHtml} <span class="${u >= 4 ? 'text-done' : ''}">${uncapLabels[u] || `${u}突`}</span></span>
              <strong class="tabular">${cnt} ${unit}</strong>
            </div>
            <div class="vbar"><div class="vbar-fill" style="width:${pct}%;"></div></div>
          </div>
        </div>
      `;
    }).join('');

    const locChipsHtml = locEntries.map(([loc, cnt]) =>
      `<span class="inv-count-pill tabular">${esc(loc)}：${cnt} ${unit}</span>`
    ).join('');

    const sortedCopies = [...pool].sort((a, b) => Number(b.uncap || 0) - Number(a.uncap || 0) || Number(b.phase || 0) - Number(a.phase || 0) || Number(b.level || 0) - Number(a.level || 0));
    const copyRowsHtml = sortedCopies.map((it, idx) => `
      <div class="task-row" style="font-size:11px;">
        <span class="tabular">#${idx + 1} · <strong>[${esc(it.loc || '背包')}]</strong></span>
        <span style="display:inline-flex;align-items:center;gap:6px;">
          ${renderGbfStarsHtml(it.uncap || 0, Math.max(4, Number(it.uncap || 0)), it.phase || 0, 'sm')}
          ${renderGbfLvHtml(it.level || 1, 0, kind === 'weapon' ? (it.skillLevel || 1) : 0, kind)}
        </span>
      </div>
    `).join('');

    openDrawer(`${zhName} · 突破等级明细（共 ${pool.length} ${unit}）`, `
      <div class="box accent-gold" style="display:flex;gap:10px;align-items:center;">
        <img src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" style="width:88px;aspect-ratio:7/4;border-radius:4px;object-fit:contain;border:1px solid var(--border-strong);background:#070b12;" alt="" />
        <div style="flex:1;min-width:0;">
          <div class="gbf-art" style="font-size:13px;">${esc(zhName)}</div>
          ${origName && origName !== zhName && origName !== String(masterId) ? `<div class="text-muted" style="font-size:10.5px;">${esc(origName)}</div>` : ''}
          <div class="text-done tabular" style="font-size:11px;margin-top:3px;">总持有：${pool.length} ${unit}（ID: ${esc(masterId)}）</div>
        </div>
      </div>

      <div class="ribbon">按突破等级统计</div>
      <div style="display:flex;flex-direction:column;gap:5px;">${uncapRowsHtml}</div>

      <div class="ribbon">存放位置分布（背包 / 仓库）</div>
      <div class="box" style="display:flex;flex-wrap:wrap;gap:6px;">${locChipsHtml}</div>

      <div class="ribbon">逐件详细列表（共 ${pool.length} ${unit}）</div>
      <div class="box">${copyRowsHtml}</div>
    `);
  }

  // ── 1:1 复刻游戏内完整多页签多选筛选抽屉（严格对照 12 张截图 + 官方 DATA_ID 协议）──
  function openInGameFilterDrawer(kind) {
    const cfg = CAT.inGameFilters || {};
    const f = igfState[kind];
    if (!f) return;
    if (kind !== 'npc' && igfDrawerTab === 'other') igfDrawerTab = 'basic';

    const titleMap = { npc: '角色筛选（游戏内同款）', weapon: '武器筛选（游戏内同款）', summon: '召唤石筛选（游戏内同款）' };
    const liveSeries = state.inventory?.liveSeriesCatalog?.[kind];
    const seriesList = (Array.isArray(liveSeries) && liveSeries.length > 0)
      ? liveSeries
      : (cfg.fallbackSeries?.[kind] || []);
    const isLiveSeries = Array.isArray(liveSeries) && liveSeries.length > 0;

    const topTabsHtml = kind === 'npc'
      ? `<div class="igf-tabs">
           <button class="seg-btn ${igfDrawerTab === 'basic' ? 'active' : ''}" data-igf-tab="basic">基本设定</button>
           <button class="seg-btn ${igfDrawerTab === 'series' ? 'active' : ''}" data-igf-tab="series">系列${f.series.size ? `(${f.series.size})` : ''}</button>
           <button class="seg-btn ${igfDrawerTab === 'other' ? 'active' : ''}" data-igf-tab="other">其他${(f.styles.size + f.races.size + f.genders.size) ? `(${f.styles.size + f.races.size + f.genders.size})` : ''}</button>
         </div>`
      : `<div class="igf-tabs cols-2">
           <button class="seg-btn ${igfDrawerTab === 'basic' ? 'active' : ''}" data-igf-tab="basic">基本设定</button>
           <button class="seg-btn ${igfDrawerTab === 'series' ? 'active' : ''}" data-igf-tab="series">系列${f.series.size ? `(${f.series.size})` : ''}</button>
         </div>`;

    let bodySection = '';
    if (igfDrawerTab === 'basic') {
      const rarList = cfg.rarities?.[kind] || [];
      const rarHtml = `
        <div class="igf-sec-title">稀有度（可多选）</div>
        <div class="igf-grid cols-${rarList.length}">
          ${rarList.map(r => `<button class="igf-opt ${f.rarities.has(r.val) ? 'active' : ''}" data-igf-toggle="rarities" data-igf-val="${r.val}">${esc(r.label)}</button>`).join('')}
        </div>
      `;
      const elHtml = `
        <div class="igf-sec-title">属性（可多选）</div>
        <div class="igf-grid cols-6">
          ${(cfg.elements || []).map(e => `<button class="igf-opt ${f.elements.has(e.key) ? 'active' : ''}" style="border-bottom:2px solid ${e.color};" data-igf-toggle="elements" data-igf-val="${e.key}">${esc(e.label)}</button>`).join('')}
        </div>
      `;
      let wkHtml = '';
      if (kind === 'npc') {
        wkHtml = `
          <div class="igf-sec-title">得意武器（对接官方 DATA_ID=29）</div>
          <div class="igf-grid cols-5">
            ${(CAT.weaponKinds || []).filter(w => w.id > 0).map(w => `<button class="igf-opt ${f.specialties.has(w.id - 1) ? 'active' : ''}" data-igf-toggle="specialties" data-igf-val="${w.id - 1}">${esc(w.label)}</button>`).join('')}
          </div>
        `;
      } else if (kind === 'weapon') {
        wkHtml = `
          <div class="igf-sec-title">武器的种类（10 种 · 可多选）</div>
          <div class="igf-grid cols-5">
            ${(CAT.weaponKinds || []).filter(w => w.id > 0).map(w => `<button class="igf-opt ${f.weaponKinds.has(w.id) ? 'active' : ''}" data-igf-toggle="weaponKinds" data-igf-val="${w.id}">${esc(w.label)}</button>`).join('')}
          </div>
        `;
      }
      const uncapOpts = kind === 'npc'
        ? [['all', '不限'], ['unmax', '仅未满级'], ['5plus', '5突+'], ['4', '4突'], ['low', '0~3突']]
        : [['all', '不限'], ['5plus', '5突+'], ['4', '4突'], ['3', '3突'], ['low', '0~2突']];
      const uncapHtml = `
        <div class="igf-sec-title">突破 / 练度</div>
        <div class="igf-grid cols-5">
          ${uncapOpts.map(([k, l]) => `<button class="igf-opt ${f.uncap === k ? 'active' : ''}" data-igf-uncap="${k}">${l}</button>`).join('')}
        </div>
      `;
      bodySection = rarHtml + elHtml + wkHtml + uncapHtml;
    } else if (igfDrawerTab === 'series') {
      const catTabs = kind === 'weapon'
        ? `<div class="igf-tabs" style="margin-bottom:6px;">
             <button class="seg-btn ${igfWeaponCat === 1 ? 'active' : ''}" data-igf-wcat="1">分类1</button>
             <button class="seg-btn ${igfWeaponCat === 2 ? 'active' : ''}" data-igf-wcat="2">分类2</button>
             <button class="seg-btn ${igfWeaponCat === 3 ? 'active' : ''}" data-igf-wcat="3">分类3</button>
           </div>`
        : '';
      const filteredSeries = kind === 'weapon' && seriesList.some(x => x.cat > 0)
        ? seriesList.filter(x => x.cat === igfWeaponCat)
        : seriesList;
      bodySection = `
        ${catTabs}
        <div class="${isLiveSeries ? 'text-done' : 'text-muted'}" style="font-size:10px;margin-bottom:5px;">
          ${isLiveSeries ? `已同步游戏官方真实系列表（共 ${seriesList.length} 项）` : `内置标准系列目录（共 ${seriesList.length} 项 · 同步一次后自动对齐）`}
        </div>
        <div class="igf-grid">
          ${filteredSeries.map(s => `<button class="igf-opt ${f.series.has(s.id) ? 'active' : ''}" data-igf-toggle="series" data-igf-val="${s.id}">${esc(s.label)}</button>`).join('')}
        </div>
      `;
    } else if (igfDrawerTab === 'other' && kind === 'npc') {
      bodySection = `
        <div class="igf-sec-title">类型（DATA_ID=7 · 可多选）</div>
        <div class="igf-grid cols-5">
          ${(cfg.battleStyles || []).map(x => `<button class="igf-opt ${f.styles.has(x.idx) ? 'active' : ''}" data-igf-toggle="styles" data-igf-val="${x.idx}">${esc(x.label)}</button>`).join('')}
        </div>
        <div class="igf-sec-title">种族（DATA_ID=64 · 可多选）</div>
        <div class="igf-grid cols-5">
          ${(cfg.races || []).map(x => `<button class="igf-opt ${f.races.has(x.idx) ? 'active' : ''}" data-igf-toggle="races" data-igf-val="${x.idx}">${esc(x.label)}</button>`).join('')}
        </div>
        <div class="igf-sec-title">性别（DATA_ID=18 · 可多选）</div>
        <div class="igf-grid cols-3">
          ${(cfg.genders || []).map(x => `<button class="igf-opt ${f.genders.has(x.idx) ? 'active' : ''}" data-igf-toggle="genders" data-igf-val="${x.idx}">${esc(x.label)}</button>`).join('')}
        </div>
      `;
    }

    openDrawer(titleMap[kind] || '筛选', `
      ${topTabsHtml}
      <div style="max-height:460px;overflow-y:auto;padding-right:2px;">${bodySection}</div>
      <div class="igf-footer">
        <button id="igfResetBtn" class="igf-reset-btn" data-igf-kind="${kind}">全部重置</button>
        <button id="igfApplyBtn" class="igf-apply-btn" data-igf-kind="${kind}">选择完成（已选 ${countActiveIgf(kind)} 项）</button>
      </div>
    `);
  }

  function openDrawer(title, bodyHtml) {
    $('#drawerTitle').textContent = title;
    $('#drawerBody').innerHTML = bodyHtml;
    $('#drawerOverlay').classList.add('open');
    bindDynamicEvents($('#drawerBody'));
  }

  function closeDrawer() {
    $('#drawerOverlay').classList.remove('open');
  }

  // ── 鼠标悬浮实图预览卡片（支持静态图鉴实体 + 仓库动态全部角色/武器/召唤/材料！）──
  function initHoverPreviewEngine() {
    const card = $('#hoverCard');
    const iconEl = $('#hoverIcon');
    const tagEl = $('#hoverTag');
    const nameEl = $('#hoverName');
    const enEl = $('#hoverEn');
    const descEl = $('#hoverDesc');
    const srcEl = $('#hoverSrc');

    function positionCard(e) {
      const pad = 10;
      const cw = 288;
      const ch = card.offsetHeight || 150;
      let left = e.clientX + 12;
      let top = e.clientY + 14;
      if (left + cw > window.innerWidth - pad) left = Math.max(pad, window.innerWidth - cw - pad);
      if (top + ch > window.innerHeight - pad) top = Math.max(pad, e.clientY - ch - 12);
      card.style.left = `${left}px`;
      card.style.top = `${top}px`;
    }

    document.addEventListener('mouseover', (e) => {
      const ref = e.target.closest('.entity-ref');
      if (!ref) return;
      if (ref.dataset.entity && CAT.entities[ref.dataset.entity]) {
        const ent = CAT.entities[ref.dataset.entity];
        iconEl.src = assetUrl(ent.icon);
        tagEl.textContent = `${ent.type} · ${ent.element} · ${ent.rating}`;
        nameEl.textContent = ent.name;
        enEl.textContent = ent.en || '';
        descEl.textContent = ent.summary || '';
        srcEl.textContent = ent.source ? `溯源：${ent.source.site} (${ent.source.date})` : '';
      } else if (ref.dataset.dynName) {
        iconEl.src = ref.dataset.dynIcon || assetUrl('assets/icon-48.png');
        tagEl.textContent = `${ref.dataset.dynKind || '图鉴'} · ${ref.dataset.dynSub || ''}`;
        nameEl.textContent = ref.dataset.dynName;
        enEl.textContent = '';
        descEl.textContent = ref.dataset.dynDesc || '';
        srcEl.textContent = '';
      } else {
        return;
      }
      card.classList.add('visible');
      positionCard(e);
    });

    document.addEventListener('mousemove', (e) => {
      if (card.classList.contains('visible')) positionCard(e);
    });

    document.addEventListener('mouseout', (e) => {
      const ref = e.target.closest('.entity-ref');
      if (!ref) return;
      if (!ref.contains(e.relatedTarget)) card.classList.remove('visible');
    });
  }

  function bindDynamicEvents(root) {
    const stageOverrideSel = root.querySelector('#stageOverrideSel');
    if (stageOverrideSel) {
      stageOverrideSel.addEventListener('change', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { stageOverride: stageOverrideSel.value } });
        if (res.ok) { settings = res.settings; render(); }
      });
    }

    root.querySelectorAll('[data-toggle-card]').forEach(head => {
      head.addEventListener('click', () => {
        const id = head.dataset.toggleCard;
        const cur = isCardCollapsed(id, id === 'nurture_core_weaps' && (settings.layoutMode || 'compact_drawer') === 'compact_drawer');
        cardCollapseOverrides[id] = !cur;
        render();
      });
    });

    root.querySelectorAll('[data-jump-el-detail]').forEach(chip => {
      chip.addEventListener('click', () => {
        const elKey = chip.dataset.jumpElDetail;
        activeTab = 'nurture';
        nurtureSubTab = 'elements';
        render();
        openElementDetailDrawer(elKey);
      });
    });

    root.querySelectorAll('[data-open-el-detail]').forEach(tile => {
      tile.addEventListener('click', () => {
        openElementDetailDrawer(tile.dataset.openElDetail);
      });
    });

    root.querySelectorAll('[data-jump-el-inv]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        activeTab = 'inventory';
        invSubTab = 'weapons';
        invElement = btn.dataset.jumpElInv || 'all';
        render();
      });
    });

    root.querySelectorAll('[data-nurture-sub]').forEach(btn => {
      btn.addEventListener('click', () => {
        nurtureSubTab = btn.dataset.nurtureSub;
        render();
      });
    });

    const fullSyncBtn = root.querySelector('#runFullSyncBtn');
    if (fullSyncBtn) {
      fullSyncBtn.addEventListener('click', async () => {
        fullSyncBtn.disabled = true;
        fullSyncBtn.textContent = '唤醒同步中...';
        const res = await sendMsg({ type: 'RUN_FULL_SYNC' });
        if (!res.ok) {
          fullSyncBtn.disabled = false;
          fullSyncBtn.textContent = res.reason || '请先打开并刷新游戏页';
        } else {
          setTimeout(() => {
            const btnNow = document.querySelector('#runFullSyncBtn');
            if (btnNow && btnNow.disabled && !state.syncProgress?.running) {
              btnNow.disabled = false;
              btnNow.textContent = '一键同步';
            }
          }, 6000);
        }
      });
    }

    root.querySelectorAll('[data-inv-loc]').forEach(btn => {
      btn.addEventListener('click', () => {
        invLocFilter = btn.dataset.invLoc;
        const k = subTabToKind(invSubTab);
        if (k && hasServerOnlyIgf(k)) applyServerFilterIfNeeded(k);
        else render();
      });
    });

    const openIgfBtn = root.querySelector('#openIgfBtn');
    if (openIgfBtn) {
      openIgfBtn.addEventListener('click', () => {
        const k = subTabToKind(invSubTab);
        if (k) openInGameFilterDrawer(k);
      });
    }
    const quickResetIgfBtn = root.querySelector('#quickResetIgfBtn');
    if (quickResetIgfBtn) {
      quickResetIgfBtn.addEventListener('click', () => {
        const k = subTabToKind(invSubTab);
        if (k) {
          igfState[k] = makeEmptyIgf();
          igfServerResult[k] = null;
          invElement = 'all';
          invRarity = 'all';
          invWeaponKind = 0;
          invUncap = 'all';
          render();
        }
      });
    }
    root.querySelectorAll('[data-igf-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        igfDrawerTab = btn.dataset.igfTab;
        const k = subTabToKind(invSubTab) || 'npc';
        openInGameFilterDrawer(k);
      });
    });
    root.querySelectorAll('[data-igf-wcat]').forEach(btn => {
      btn.addEventListener('click', () => {
        igfWeaponCat = Number(btn.dataset.igfWcat || 1);
        openInGameFilterDrawer('weapon');
      });
    });
    root.querySelectorAll('[data-igf-toggle]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = subTabToKind(invSubTab) || 'npc';
        const field = btn.dataset.igfToggle;
        const rawVal = btn.dataset.igfVal;
        const val = field === 'elements' ? rawVal : Number(rawVal);
        const set = igfState[k]?.[field];
        if (set) {
          if (set.has(val)) set.delete(val); else set.add(val);
        }
        openInGameFilterDrawer(k);
      });
    });
    root.querySelectorAll('[data-igf-uncap]').forEach(btn => {
      btn.addEventListener('click', () => {
        const k = subTabToKind(invSubTab) || 'npc';
        if (igfState[k]) igfState[k].uncap = btn.dataset.igfUncap;
        openInGameFilterDrawer(k);
      });
    });
    const igfResetBtn = root.querySelector('#igfResetBtn');
    if (igfResetBtn) {
      igfResetBtn.addEventListener('click', () => {
        const k = igfResetBtn.dataset.igfKind || subTabToKind(invSubTab) || 'npc';
        igfState[k] = makeEmptyIgf();
        igfServerResult[k] = null;
        openInGameFilterDrawer(k);
      });
    }
    const igfApplyBtn = root.querySelector('#igfApplyBtn');
    if (igfApplyBtn) {
      igfApplyBtn.addEventListener('click', () => {
        const k = igfApplyBtn.dataset.igfKind || subTabToKind(invSubTab) || 'npc';
        closeDrawer();
        if (hasServerOnlyIgf(k)) applyServerFilterIfNeeded(k);
        else { igfServerResult[k] = null; render(); }
      });
    }

    root.querySelectorAll('[data-toggle-task]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'TOGGLE_TASK', taskId: el.dataset.toggleTask });
        if (res.ok && res.state) {
          state = res.state;
          render();
          if ($('#drawerOverlay').classList.contains('open')) openPendingDrawer();
        }
      });
    });

    // 每日自定义自发副本追踪（+1 / -1 / 添加 / 删除）
    root.querySelectorAll('[data-raid-delta]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_DAILY_RAID', raidId: el.dataset.raidDelta, delta: Number(el.dataset.delta || 1) });
        if (res.ok && res.state) {
          state = res.state;
          render();
          if ($('#drawerOverlay').classList.contains('open')) openPendingDrawer();
        }
      });
    });
    root.querySelectorAll('[data-raid-del]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'DELETE_DAILY_RAID', raidId: el.dataset.raidDel });
        if (res.ok && res.state) { state = res.state; render(); }
      });
    });
    const toggleAddRaid = root.querySelector('#toggleAddRaidBtn');
    if (toggleAddRaid) {
      toggleAddRaid.addEventListener('click', () => { showAddRaidForm = !showAddRaidForm; render(); });
    }
    const saveNewRaidBtn = root.querySelector('#saveNewRaidBtn');
    if (saveNewRaidBtn) {
      saveNewRaidBtn.addEventListener('click', async () => {
        const name = ($('#newRaidName')?.value || '').trim();
        const target = Number($('#newRaidTarget')?.value || 1);
        const route = ($('#newRaidRoute')?.value || 'quest/assist').trim();
        if (!name) return;
        const res = await sendMsg({ type: 'ADD_DAILY_RAID', name, target, route });
        if (res.ok && res.state) {
          state = res.state;
          showAddRaidForm = false;
          render();
        }
      });
    }

    root.querySelectorAll('[data-nav-route]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'NAVIGATE_GAME_ROUTE', route: el.dataset.navRoute });
        if (!res.ok) {
          const old = el.textContent;
          el.textContent = '请先开游戏';
          setTimeout(() => { el.textContent = old; }, 1200);
        }
      });
    });

    const pickerBtn = root.querySelector('#toggleElPickerBtn');
    if (pickerBtn) pickerBtn.addEventListener('click', () => { showElementPicker = !showElementPicker; render(); });
    const clearBtn = root.querySelector('#clearElPlanBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', async () => {
        showElementPicker = false;
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { selectedElements: [] } });
        if (res.ok) { settings = res.settings; render(); }
      });
    }
    root.querySelectorAll('[data-pick-el]').forEach(el => {
      el.addEventListener('click', async () => {
        const cur = new Set(settings.selectedElements || []);
        if (cur.has(el.dataset.pickEl)) cur.delete(el.dataset.pickEl); else cur.add(el.dataset.pickEl);
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { selectedElements: Array.from(cur) } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-task-del]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'DELETE_TASK', taskId: el.dataset.taskDel });
        if (res.ok && res.state) { state = res.state; render(); }
      });
    });
    const toggleAddTask = root.querySelector('#toggleAddTaskBtn');
    if (toggleAddTask) {
      toggleAddTask.addEventListener('click', () => { showAddTaskForm = !showAddTaskForm; render(); });
    }
    const saveNewTaskBtn = root.querySelector('#saveNewTaskBtn');
    if (saveNewTaskBtn) {
      saveNewTaskBtn.addEventListener('click', async () => {
        const label = ($('#newTaskLabel')?.value || '').trim();
        const period = ($('#newTaskPeriod')?.value || 'daily');
        const route = ($('#newTaskRoute')?.value || '').trim();
        if (!label) return;
        const res = await sendMsg({ type: 'ADD_TASK', label, period, route });
        if (res.ok && res.state) {
          state = res.state;
          showAddTaskForm = false;
          render();
        }
      });
    }

    root.querySelectorAll('[data-track-el]').forEach(el => {
      el.addEventListener('click', async () => {
        closeDrawer();
        const elCfg = CAT.elements.find(x => x.key === el.dataset.trackEl);
        const targetGoalId = elCfg?.defaultGoalId || 'evoker_water';
        const targetGoal = CAT.goals?.[targetGoalId];
        const res = await sendMsg({
          type: 'UPDATE_SETTINGS',
          patch: {
            activeStageId: targetGoal?.stage || 'stage3',
            activeGoalId: targetGoalId,
            activePhaseId: targetGoal?.phases?.[0]?.id || ''
          }
        });
        if (res.ok) settings = res.settings;
        activeTab = 'nurture';
        nurtureSubTab = 'materials';
        cardCollapseOverrides.nurture_gaps = false;
        render();
      });
    });

    root.querySelectorAll('[data-stage-id]').forEach(el => {
      el.addEventListener('click', async () => {
        const sid = el.dataset.stageId;
        const firstGoal = Object.values(CAT.goals || {}).find(g => g.stage === sid);
        const res = await sendMsg({
          type: 'UPDATE_SETTINGS',
          patch: {
            activeStageId: sid,
            activeGoalId: firstGoal?.id || settings.activeGoalId,
            activePhaseId: firstGoal?.phases?.[0]?.id || ''
          }
        });
        if (res.ok) { settings = res.settings; render(); }
      });
    });

    root.querySelectorAll('[data-goal-id]').forEach(el => {
      el.addEventListener('click', async () => {
        const g = CAT.goals?.[el.dataset.goalId];
        const res = await sendMsg({
          type: 'UPDATE_SETTINGS',
          patch: {
            activeStageId: g?.stage || settings.activeStageId,
            activeGoalId: el.dataset.goalId,
            activePhaseId: g?.phases?.[0]?.id || ''
          }
        });
        if (res.ok) { settings = res.settings; render(); }
      });
    });

    root.querySelectorAll('[data-phase-id]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { activePhaseId: el.dataset.phaseId } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });

    root.querySelectorAll('[data-longpress-mat]').forEach(row => {
      let timer = null;
      const startHold = () => {
        row.classList.add('holding');
        timer = setTimeout(() => { row.classList.remove('holding'); openLongPressMaterialDrawer(row.dataset.longpressMat); }, 500);
      };
      const cancelHold = () => {
        row.classList.remove('holding');
        if (timer) { clearTimeout(timer); timer = null; }
      };
      row.addEventListener('pointerdown', startHold);
      row.addEventListener('pointerup', cancelHold);
      row.addEventListener('pointerleave', cancelHold);
      row.addEventListener('pointercancel', cancelHold);
    });

    // 仓库多维筛选交互（属性 / 稀有度 / 武器种 / 突破星级 / 排序）
    root.querySelectorAll('[data-inv-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        invSubTab = btn.dataset.invTab;
        invQuery = '';
        invUncap = 'all';
        invSort = 'default';
        render();
      });
    });
    root.querySelectorAll('[data-inv-el]').forEach(btn => {
      btn.addEventListener('click', () => { invElement = btn.dataset.invEl; render(); });
    });
    root.querySelectorAll('[data-inv-rar]').forEach(btn => {
      btn.addEventListener('click', () => { invRarity = btn.dataset.invRar; render(); });
    });
    root.querySelectorAll('[data-inv-uncap]').forEach(btn => {
      btn.addEventListener('click', () => { invUncap = btn.dataset.invUncap; render(); });
    });
    root.querySelectorAll('[data-inv-sort]').forEach(btn => {
      btn.addEventListener('click', () => { invSort = btn.dataset.invSort; render(); });
    });
    root.querySelectorAll('[data-inv-wkind]').forEach(btn => {
      btn.addEventListener('click', () => { invWeaponKind = Number(btn.dataset.invWkind || 0); render(); });
    });
    const invInput = root.querySelector('#invSearchInput');
    if (invInput) {
      invInput.addEventListener('input', (e) => {
        invQuery = e.target.value;
        const pos = invInput.selectionStart;
        render();
        const fresh = $('#invSearchInput');
        if (fresh) { fresh.focus(); fresh.setSelectionRange(pos, pos); }
      });
    }
    const ownedBtn = root.querySelector('#invOwnedFilterBtn');
    if (ownedBtn) ownedBtn.addEventListener('click', () => { invOnlyOwned = !invOnlyOwned; render(); });

    root.querySelectorAll('[data-jump-team-kw]').forEach(btn => {
      btn.addEventListener('click', () => {
        closeDrawer();
        activeTab = 'inventory';
        invSubTab = 'teams';
        invElement = 'all';
        invQuery = btn.dataset.jumpTeamKw || '';
        render();
      });
    });

    root.querySelectorAll('[data-species-id]').forEach(row => {
      row.addEventListener('click', () => {
        openSpeciesBreakdownDrawer(row.dataset.speciesKind, row.dataset.speciesId);
      });
    });

    root.querySelectorAll('[data-manual-char]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'TOGGLE_MANUAL_CHAR', charId: btn.dataset.manualChar, name: btn.dataset.charName });
        if (res.ok && res.state) { state = res.state; render(); }
      });
    });

    const goInvElBtn = root.querySelector('#goInvFromElBtn');
    if (goInvElBtn) {
      goInvElBtn.addEventListener('click', () => { activeTab = 'inventory'; invSubTab = 'weapons'; render(); });
    }

    // 设置页交互（双主题 / 3布局预设 / BLHXFY / 同步 / 卡池）
    root.querySelectorAll('[data-set-theme]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { theme: btn.dataset.setTheme } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-set-layout]').forEach(btn => {
      btn.addEventListener('click', async () => {
        for (const k of Object.keys(cardCollapseOverrides)) delete cardCollapseOverrides[k];
        const { chromeW, chromeH } = getWindowChromeDelta();
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { layoutMode: btn.dataset.setLayout }, chromeW, chromeH });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-set-autoblh]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { autoLoadBlhxfy: btn.dataset.setAutoblh === 'on' } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-set-autosync]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { autoSyncOnLogin: btn.dataset.setAutosync === 'on' } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-set-trans]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { translationEnabled: btn.dataset.setTrans === 'on' } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-gacha-pop]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { inGameGachaPopup: btn.dataset.gachaPop === 'on' } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });

    const slider = root.querySelector('#opacitySlider');
    if (slider) {
      slider.addEventListener('input', async () => {
        const val = Number(slider.value) / 100;
        $('#opacityVal').textContent = `${slider.value}%`;
        settings.panelOpacity = val;
        applyChromeAndMode();
        await sendMsg({ type: 'UPDATE_SETTINGS', patch: { panelOpacity: val } });
      });
    }

    const freshBtn = root.querySelector('#toggleFreshOnlyBtn');
    if (freshBtn) {
      freshBtn.addEventListener('click', () => { teamsFreshOnly = !teamsFreshOnly; render(); });
    }

    const settingsMiniBtn = root.querySelector('#settingsMiniBtn');
    if (settingsMiniBtn) settingsMiniBtn.addEventListener('click', () => switchMini(true));
    const previewGachaBtn = root.querySelector('#previewGachaBtn');
    if (previewGachaBtn) previewGachaBtn.addEventListener('click', openGachaEvalDrawer);
  }

  function render() {
    applyChromeAndMode();
    if (settings.miniMode) return;
    const body = $('#panelBody');
    if (activeTab === 'today') body.innerHTML = renderToday();
    else if (activeTab === 'nurture') body.innerHTML = renderNurture();
    else if (activeTab === 'inventory') body.innerHTML = renderInventory();
    else body.innerHTML = renderSettings();
    bindDynamicEvents(body);
  }

  async function loadAll() {
    const res = await sendMsg({ type: 'GET_ALL' });
    if (res.ok) {
      settings = res.settings || {};
      state = res.state || {};
    }
    render();
  }

  // 顶部栏与 2 行迷你窗按钮绑定
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => { activeTab = btn.dataset.tab; render(); });
  });
  $('#pendingPill').addEventListener('click', openPendingDrawer);
  $('#drawerClose').addEventListener('click', closeDrawer);
  function getWindowChromeDelta() {
    const chromeW = Math.max(8, (window.outerWidth || 0) - (window.innerWidth || 0));
    const chromeH = Math.max(24, (window.outerHeight || 0) - (window.innerHeight || 0));
    return { chromeW, chromeH };
  }

  async function switchMini(mini) {
    const { chromeW, chromeH } = getWindowChromeDelta();
    const res = await sendMsg({ type: 'SET_MINI_MODE', mini, chromeW, chromeH });
    if (res.ok) { settings = res.settings; render(); }
  }

  $('#shrinkMiniBtn').addEventListener('click', () => switchMini(true));
  $('#expandMiniBtn').addEventListener('click', () => switchMini(false));
  $('#miniTodoLine').addEventListener('click', () => { activeTab = 'today'; switchMini(false); });
  $('#miniRaidLine').addEventListener('click', () => { activeTab = 'today'; switchMini(false); });

  initHoverPreviewEngine();

  if (typeof chrome !== 'undefined' && chrome.storage) {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.gbfNavSettings?.newValue) settings = changes.gbfNavSettings.newValue;
      if (changes.gbfNavState?.newValue) state = changes.gbfNavState.newValue;
      // 输入框聚焦时不打断打字
      if (document.activeElement && document.activeElement.id === 'invSearchInput') {
        applyChromeAndMode();
        return;
      }
      render();
    });
  }

  let tickSec = 0;
  setInterval(() => {
    tickSec++;
    const rc = $('#resetClock');
    if (rc) rc.textContent = timeToJstReset();
    if (tickSec % 60 === 0 && activeTab === 'today' && !settings.miniMode && !$('#drawerOverlay').classList.contains('open')) {
      render();
    }
  }, 1000);

  loadAll();
})();
