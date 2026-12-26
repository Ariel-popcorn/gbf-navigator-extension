// GBF 领航员 · 主面板交互引擎 v1.1
// 1. 顶部 [─ 迷你] 一键缩小为 2 行超紧凑迷你窗（剩余待办 日/周/月 + 剩余未确认副本）
// 2. 右上角红色 [待确认 N] 可直接点击展开明细清单
// 3. 日课/宝晶石每行按钮直接 [直达 ↗] 跳转至 GBF 对应真实页面
// 4. 完整「仓库」标签：实时被动采集角色/武器/召唤/材料 + 搜索筛选 + 真实仓库匹配 68 Boss × 225 套配队

(() => {
  const CAT = window.GBF_NAV_CATALOG;
  const IDX = window.GBF_TEAMS_INDEX || { bosses: [], charDict: {}, bossCount: 0, setupCount: 0 };

  let settings = {};
  let state = {};
  let activeTab = 'today';
  let showElementPicker = false;
  let showAddRaidForm = false;
  let invSubTab = 'chars'; // 'chars' | 'weapons' | 'summons' | 'materials' | 'teams'
  let invLocFilter = 'all'; // 'all' | 'bag' | 'stash'
  let invQuery = '';
  let invElement = 'all';
  let invOnlyOwned = false;
  let teamsFreshOnly = true; // 默认严格只看近 2 年（当前年份-1 ~ 当前年份，即 2025-2026）时效核验攻略！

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
    if (kind === 'weapon') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/weapon/s/${id}.jpg`;
    if (kind === 'summon') return `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/summon/s/${id}.jpg`;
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

  function provenanceHtml(src) {
    if (!src) return '';
    return `<div class="provenance">
      <span>溯源：${esc(src.site)}${src.date ? ` (${esc(src.date)})` : ''}</span>
      <a href="${esc(src.url)}" target="_blank" rel="noopener">核验原出处 ↗</a>
    </div>`;
  }

  function getStats() {
    const tasks = Object.values(state.tasks || {});
    const pendingTasks = tasks.filter(t => !t.done);
    const raids = Array.isArray(state.dailyRaids) ? state.dailyRaids : [];
    const pendingDailyRaids = raids.filter(r => (r.done || 0) < (r.target || 1)).length;

    const daily = pendingTasks.filter(t => t.period === 'daily').length + pendingDailyRaids;
    const weekly = pendingTasks.filter(t => t.period === 'weekly').length;
    const monthly = pendingTasks.filter(t => t.period === 'monthly').length;
    const unclaimedLive = Math.max(0, Number(state.unclaimedRaidCount || 0));
    return {
      total: pendingTasks.length + pendingDailyRaids + unclaimedLive,
      daily,
      weekly,
      monthly,
      pendingDailyRaids,
      unclaimedLive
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

    const st = getStats();
    // 2 行迷你窗文案更新：第 1 行严格为日/周/月待办；第 2 行严格为游戏内真实「未确认副本（#quest/assist/unclaimed）」场次！
    $('#miniTodoText').textContent = `日 ${st.daily} ｜ 周 ${st.weekly} ｜ 月 ${st.monthly}`;
    const miniRaidEl = $('#miniRaidText');
    miniRaidEl.textContent = `${st.unclaimedLive} 场`;
    miniRaidEl.style.color = st.unclaimedLive > 0 ? '#ff8a8a' : '#7af0b3';

    // 完整面板顶栏更新
    $('#rankLabel').textContent = state.playerRank ? `R${state.playerRank}` : '未同步';
    $('#tabPendingNum').textContent = String(st.total);
    const pill = $('#pendingPill');
    pill.textContent = st.total > 0 ? `待确认 ${st.total} ▾` : '今日全清 ✓';
    pill.classList.toggle('all-clear', st.total === 0);

    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === activeTab);
    });
  }

  // ── Tab 1: 今日看板（真实水滴 / 真实当期活动 / 稀有素材 FFJ·JGJ·黑钢 / 每日自发副本 / 直达↗）──
  function renderToday() {
    const st = getStats();
    const wd = state.waterDrop || { synced: false, active: false, buffs: '尚未读取水滴状态', expiresAt: 0 };
    const remainMs = wd.synced && wd.active ? Math.max(0, (wd.expiresAt || 0) - Date.now()) : 0;
    const pct = wd.synced && wd.active ? Math.min(100, Math.round((remainMs / (2 * 3600 * 1000)) * 100)) : 0;
    const wdUrgent = wd.synced && (!wd.active || remainMs < 15 * 60 * 1000);
    const sp = state.syncProgress || { running: false, step: '', pct: 0 };

    const syncBarHtml = `
      <div class="box accent-gold" style="padding:7px 10px;">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span style="font-size:11px;color:${state.hasLiveGameData ? '#7af0b3' : '#ffd369'};">
            ${state.hasLiveGameData ? '● 已同步游戏真实数据' : '○ 尚未同步游戏数据（无需手动输入）'}
          </span>
          <button id="runFullSyncBtn" class="btn btn-sm btn-gold" ${sp.running ? 'disabled' : ''}>
            ${sp.running ? `同步中 ${sp.pct}%` : '⚡ 一键自动读取全仓库/素材/水滴/活动'}
          </button>
        </div>
        ${sp.step ? `<div style="margin-top:5px;font-size:10.5px;color:var(--text-gold);">${esc(sp.step)}</div>
          <div class="vbar"><div class="vbar-fill" style="width:${sp.pct || 0}%;background:#38c780;"></div></div>` : ''}
      </div>
    `;

    // 稀有素材实盘（FFJ / JGJ / 黑钢 / 玉髓 / 青纸 / 沙漏 / 金月 / 黑钢碎）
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
    const rareGridHtml = `
      <div class="ribbon">稀有核心资源（自动读取 · 无需手填）</div>
      <div class="rare-grid">
        ${rareItems.map(([lbl, v]) => `
          <div class="rare-cell">
            <div class="rare-val">${v == null ? '--' : v}</div>
            <div class="rare-lbl">${lbl}</div>
          </div>
        `).join('')}
      </div>
    `;

    // 合并展示：Wiki 权威活动时间表（带起止时间与 Wiki 溯源）+ 游戏内实时横幅活动
    const wikiEvs = Array.isArray(state.wikiEvents) ? state.wikiEvents : [];
    const liveEvs = Array.isArray(state.liveEvents) ? state.liveEvents : [];
    const wikiEvHtml = wikiEvs.map(ev => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(43,61,87,0.45);">
        <div style="min-width:0;flex:1;">
          <strong style="color:${ev.kind === '刷取活动' ? '#ff9c9c' : '#8ed0ff'};">[${esc(ev.kind || ev.status || '活动')}]</strong>
          <a href="${esc(ev.url)}" target="_blank" rel="noopener">${esc(ev.name)} ↗</a>
          <div style="font-size:10px;color:var(--text-muted);">时间表：${esc(ev.schedule || ev.remain)} ｜ 溯源：${esc(ev.sourceSite || 'gbf.wiki')}</div>
        </div>
      </div>
    `).join('');
    const gameEvHtml = liveEvs.map(ev => `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;padding:5px 0;border-bottom:1px solid rgba(43,61,87,0.45);">
        <div style="min-width:0;flex:1;">
          <strong style="color:${ev.kind === '刷取活动' ? '#ff9c9c' : '#8ed0ff'};">[游戏内·${esc(ev.kind || '活动')}]</strong>
          <span>${esc(ev.name)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:5px;white-space:nowrap;">
          <span style="font-size:10px;color:var(--text-gold);">${esc(ev.remain || '进行中')}</span>
          <button class="btn btn-sm btn-gold" data-nav-route="${esc(ev.route)}">直达↗</button>
        </div>
      </div>
    `).join('');

    const eventsHtml = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;">
        <span style="font-size:10.5px;color:var(--text-gold);">
          Wiki 活动时间表${state.wikiEventsMeta?.syncedAt ? `（已同步 ${esc(state.wikiEventsMeta.syncedAt)}）` : '（未同步）'}
        </span>
        <div style="display:flex;gap:4px;">
          <button id="syncWikiEventsBtn" class="btn btn-sm btn-gold">同步 Wiki</button>
          <a class="btn btn-sm" href="https://gbf.wiki/Main_Page" target="_blank" rel="noopener">开 Wiki 自动抓表↗</a>
        </div>
      </div>
      ${wikiEvHtml || gameEvHtml || `<div style="font-size:11px;color:var(--text-muted);">暂无活动数据：点右上角「同步 Wiki」或在浏览器打开一次 <strong>gbf.wiki/Main_Page</strong> / <strong>gbf.huijiwiki.com</strong>，插件会自动把完整活动起止时间表抓进来！</div>`}
      ${wikiEvHtml && gameEvHtml ? `<div style="margin-top:5px;font-size:10px;color:var(--text-muted);">── 游戏内当前入口 ──</div>${gameEvHtml}` : ''}
    `;

    const taskEntries = Object.entries(state.tasks || {});
    const tasksHtml = taskEntries.map(([id, t]) => `
      <div class="task-row ${t.done ? 'done' : ''}">
        <div class="task-left" data-toggle-task="${esc(id)}">
          <span class="task-check">${t.done ? '✓' : ''}</span>
          <span class="task-text">${esc(t.label)}</span>
        </div>
        <div style="display:flex;align-items:center;gap:6px;">
          <span class="task-reward">${esc(t.reward)}</span>
          ${t.route ? `<button class="btn btn-sm btn-gold" data-nav-route="${esc(t.route)}" title="直接跳转到游戏内 /#${esc(t.route)}">直达↗</button>` : ''}
        </div>
      </div>
    `).join('');

    const dailyRaids = Array.isArray(state.dailyRaids) ? state.dailyRaids : [];
    const dailyRaidsHtml = dailyRaids.map(r => {
      const done = Number(r.done || 0);
      const target = Math.max(1, Number(r.target || 1));
      const finished = done >= target;
      return `
        <div class="task-row ${finished ? 'done' : ''}">
          <div style="display:flex;align-items:center;gap:6px;min-width:0;flex:1;">
            <span class="task-check" data-raid-delta="${esc(r.id)}" data-delta="${finished ? -done : 1}" style="cursor:pointer;" title="点击快速 +1 / 重置">${finished ? '✓' : ''}</span>
            <span class="task-text" style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(r.name)}</span>
          </div>
          <div style="display:flex;align-items:center;gap:4px;">
            <span style="font-size:11px;font-weight:700;color:${finished ? '#7af0b3' : 'var(--text-gold)'};">${done}/${target}</span>
            <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="-1" title="减 1">-</button>
            <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="1" title="刷完 1 次">+1</button>
            <button class="btn btn-sm btn-gold" data-nav-route="${esc(r.route || 'quest/assist')}" title="直达 /#${esc(r.route || 'quest/assist')}">直达↗</button>
            <button class="btn btn-sm" data-raid-del="${esc(r.id)}" title="删除此副本追踪">×</button>
          </div>
        </div>
      `;
    }).join('') || `<div style="color:var(--text-muted);font-size:11px;padding:4px 0;">暂无自定义每日副本，点下方添加。</div>`;

    const addRaidFormHtml = showAddRaidForm ? `
      <div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-gold-dim);display:flex;flex-direction:column;gap:6px;">
        <input id="newRaidName" class="search-input" type="text" placeholder="副本名称（如：火M3自发 / 极巴 / 天元 / 阿卡夏）" />
        <div style="display:flex;gap:6px;">
          <input id="newRaidTarget" class="search-input" type="number" min="1" max="99" value="1" style="width:86px;" placeholder="次数" />
          <input id="newRaidRoute" class="search-input" type="text" value="quest/assist" placeholder="跳转路由（默认 quest/assist）" />
          <button id="saveNewRaidBtn" class="btn btn-sm btn-gold" style="white-space:nowrap;">保存</button>
        </div>
      </div>
    ` : '';

    return `
      ${syncBarHtml}
      <div class="kpi-strip">
        <div class="kpi-cell"><div class="kpi-num ${st.daily > 0 ? 'warn' : 'ok'}">${st.daily}</div><div class="kpi-lbl">每日待办</div></div>
        <div class="kpi-cell"><div class="kpi-num ${st.weekly > 0 ? 'warn' : 'ok'}">${st.weekly}</div><div class="kpi-lbl">每周待办</div></div>
        <div class="kpi-cell"><div class="kpi-num ${st.monthly > 0 ? 'warn' : 'ok'}">${st.monthly}</div><div class="kpi-lbl">每月待办</div></div>
        <div class="kpi-cell" style="cursor:pointer;" data-nav-route="quest/assist/unclaimed" title="真实游戏内未确认结算的多人战（#quest/assist/unclaimed）"><div class="kpi-num ${st.unclaimedLive > 0 ? 'warn' : 'ok'}">${st.unclaimedLive}</div><div class="kpi-lbl">未确认副本↗</div></div>
      </div>

      ${rareGridHtml}

      <div class="ribbon">水滴（雫）真实状态与当期游戏活动</div>
      <div class="box ${wdUrgent ? 'accent-gold' : 'accent-cyan'}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:${!wd.synced ? '#9eb0c4' : wd.active ? '#8ed0ff' : '#ff9494'};">
            ${!wd.synced ? '[水滴未同步]' : wd.active ? '[水滴生效中]' : '[水滴未开启]'} ${esc(wd.buffs)}
          </strong>
          <span id="wdCountdown" style="font-weight:700;color:${wdUrgent ? '#ff9494' : '#e5c372'};white-space:nowrap;">
            ${!wd.synced ? '未读取' : wd.active ? (wd.expiresAt > 0 ? formatCountdown(remainMs) : '生效中') : '未开启'}
          </span>
        </div>
        ${wd.synced && wd.active && wd.expiresAt > 0 ? `<div class="vbar"><div class="vbar-fill" style="width:${pct}%;background:${wdUrgent ? '#e65252' : '#c8a252'};"></div></div>` : ''}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;font-size:10.5px;color:var(--text-muted);">
          <span>轨迹之雫库存：${state.journeyDropPoints || '--'}</span>
          <button class="btn btn-sm btn-gold" data-nav-route="shop/exchange/trajectory">直达水滴页 ↗</button>
        </div>
      </div>

      <div class="box">${eventsHtml}</div>

      <div class="ribbon">每日副本自发追踪（猎金 / 六龙 / 自定义 · 04:00重置）</div>
      <div class="box accent-gold">
        ${dailyRaidsHtml}
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:7px;">
          <span style="font-size:10.5px;color:var(--text-muted);">剩余未刷完：<strong>${st.pendingDailyRaids}</strong> 个副本</span>
          <button id="toggleAddRaidBtn" class="btn btn-sm btn-gold">${showAddRaidForm ? '收起' : '+ 添加每日副本'}</button>
        </div>
        ${addRaidFormHtml}
      </div>

      <div class="ribbon">日 / 周 / 月宝晶石与沙盒待办（距 04:00 剩 <span id="resetClock">${timeToJstReset()}</span>）</div>
      <div class="box accent-cyan">
        ${tasksHtml}
      </div>

      <div class="box dashed-gold" style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="font-size:11px;color:var(--text-gold);">
          宝晶石：<strong>${state.crystals ? Number(state.crystals).toLocaleString() : '--'}</strong> ｜ 攒井：${state.sparkDraws || 0}/300
        </div>
        <a class="btn btn-sm btn-gold" href="${esc(settings.guideSiteUrl || CAT.guideSiteUrl)}" target="_blank" rel="noopener">2026攻略站 ↗</a>
      </div>
    `;
  }

  // ── Tab 2: 六属体检（选属性＝选做，未设不显示！）──
  function renderElements() {
    const selected = Array.isArray(settings.selectedElements) ? settings.selectedElements : [];
    const selectedEls = CAT.elements.filter(e => selected.includes(e.key));

    let optionalBarHtml = '';
    if (selected.length === 0) {
      optionalBarHtml = `
        <div class="box dashed-gold" style="text-align:center;">
          <button id="toggleElPickerBtn" class="btn btn-gold btn-block">+ 设定主攻强化属性（选做 · 不设则不展示专属路线）</button>
          ${showElementPicker ? renderElementPickerChips(selected) : ''}
        </div>
      `;
    } else {
      const roadmapsHtml = selectedEls.map(el => `
        <div class="box" style="border-left:3px solid ${el.color};">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span class="gbf-art" style="font-size:13px;color:${el.color};">[${el.name}] ${esc(el.plan.priority)}</span>
            <button class="btn btn-sm" data-track-el="${el.key}">追踪缺口</button>
          </div>
          <div style="margin-top:6px;font-size:11px;">
            <div>• <strong>贤者：</strong>${el.plan.evokers.map(x => `${entitySpan(x.entityKey, x.name)}（${esc(x.note)}）`).join(' → ')}</div>
            <div style="margin-top:3px;">• <strong>天人：</strong>${el.plan.eternals.map(x => `${entitySpan(x.entityKey, x.name)}（${esc(x.note)}）`).join(' / ')}</div>
            <div style="margin-top:3px;">• <strong>武器：</strong>${el.plan.weapons.map(x => `${entitySpan(x.entityKey, x.name)}（${esc(x.note)}）`).join(' → ')}</div>
          </div>
          ${provenanceHtml(el.plan.source)}
        </div>
      `).join('');

      optionalBarHtml = `
        <div class="box accent-gold">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
            <span>当前主攻：<strong style="color:var(--text-gold);">${selectedEls.map(e => e.name).join(' + ')}</strong></span>
            <div style="display:flex;gap:5px;">
              <button id="toggleElPickerBtn" class="btn btn-sm">+ 增减</button>
              <button id="clearElPlanBtn" class="btn btn-sm">✕ 清除恢复极简</button>
            </div>
          </div>
          ${showElementPicker ? renderElementPickerChips(selected) : ''}
        </div>
        <div class="ribbon">已选主攻合并路线（选做：点清除即隐藏）</div>
        ${roadmapsHtml}
      `;
    }

    const matrixHtml = CAT.elements.map(el => `
      <div class="el-tile" style="border-left:3px solid ${el.color};">
        <div class="el-head">
          <span>${entitySpan(el.entityKey, el.name)}</span>
          <strong style="color:${el.color};">${el.score}/100</strong>
        </div>
        <div class="vbar"><div class="vbar-fill" style="width:${el.score}%;background:${el.color};"></div></div>
        <div class="el-sub">${esc(el.m3)}</div>
        <div class="el-sub">${esc(el.opus)}</div>
      </div>
    `).join('');

    const coreWeapHtml = CAT.coreWeapons.map(w => `
      <div style="display:flex;justify-content:space-between;padding:5px 0;border-bottom:1px solid rgba(43,61,87,0.45);">
        <span>${entitySpan(w.entityKey, w.name)}</span>
        <span style="color:${w.ok ? '#7af0b3' : '#e5c372'};font-weight:600;">${esc(w.status)}</span>
      </div>
    `).join('');

    return `
      ${optionalBarHtml}
      <div class="ribbon">六属五维战力矩阵（悬浮实体名查看游戏实图）</div>
      <div class="el-grid">${matrixHtml}</div>
      <div class="ribbon">巴武 / U武 / 终末法武 / 真化龙武 制作进度</div>
      <div class="box">${coreWeapHtml}</div>
    `;
  }

  function renderElementPickerChips(selected) {
    return `<div class="el-chip-row">${CAT.elements.map(el => `
      <button class="el-chip ${selected.includes(el.key) ? 'selected' : ''}" data-pick-el="${el.key}" style="border-left:3px solid ${el.color};">${el.name}</button>
    `).join('')}</div>`;
  }

  // ── Tab 3: 材料缺口（平常极简 · 长按 0.5 秒弹最值刷点与溯源配队）──
  function renderMaterials() {
    const goal = CAT.goals[settings.activeGoalId] || CAT.goals.haaselia_flb;
    const inv = state.materialInventory || {};
    const switchBtns = Object.values(CAT.goals).map(g => `
      <button class="btn btn-sm ${g.id === goal.id ? 'btn-gold' : ''}" data-goal-id="${g.id}">${esc(g.title.split('（')[0].replace(/.*·\s*/, ''))}</button>
    `).join('');

    const matRows = goal.materials.map((m, idx) => {
      const have = Number(inv[m.id] ?? 0);
      const gap = Math.max(0, m.need - have);
      return `
        <div class="mat-row" data-longpress-mat="${esc(m.id)}" title="长按 0.5 秒查看最值刷点与 Box 匹配速刷配队">
          <div class="mat-hold-fill"></div>
          <div style="position:relative;z-index:1;">
            <span style="color:var(--text-muted);margin-right:4px;">${idx + 1}.</span>
            ${entitySpan(m.entityKey, m.name)}
          </div>
          <div style="position:relative;z-index:1;display:flex;align-items:center;gap:8px;">
            <span style="color:var(--text-muted);font-size:11px;">${have} / ${m.need}</span>
            <span class="mat-gap ${gap === 0 ? 'ok' : ''}">${gap === 0 ? '[已齐 ✓]' : `[缺 ${gap}]`}</span>
          </div>
        </div>
      `;
    }).join('');

    return `
      <div class="ribbon">当前追踪制作目标（可切换）</div>
      <div class="box accent-cyan" style="display:flex;gap:10px;align-items:center;">
        <img src="${assetUrl(goal.icon)}" style="width:52px;height:52px;border:1px solid var(--border-gold);object-fit:cover;" alt="" />
        <div style="flex:1;">
          <div style="font-size:13px;">${entitySpan(goal.entityKey, goal.title)}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">${switchBtns}</div>
        </div>
      </div>

      <div class="ribbon">当前缺口材料清单（平常极简 · 长按查最值刷点）</div>
      <div class="box" style="padding:2px 0;">${matRows}</div>

      <div class="box dashed-gold" style="font-size:11px;color:var(--text-gold);">
        • 不知道哪个材料怎么刷？<strong>【鼠标左键长按该行 0.5 秒】</strong>即弹最值刷点与按仓库 Box 匹配的速刷配队（全部带溯源链接 ↗）！<br/>
        • 打开一次游戏 <button class="btn btn-sm" data-nav-route="item">素材页 /#item ↗</button> 即可自动同步你的真实材料数量。
      </div>
    `;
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

    if (invSubTab === 'chars') {
      // 合并：已真实采集的角色 + 图鉴 271 核心角色（可搜索并手动点选标记）
      const merged = new Map();
      for (const [id, c] of Object.entries(IDX.charDict || {})) {
        merged.set(id, { id, name: c.zh || c.en, en: c.en, gw: c.gw || '', owned: ownedSet.has(id), live: Boolean(inv.chars[id]?.live), level: inv.chars[id]?.level || '' });
      }
      for (const [id, c] of Object.entries(inv.chars || {})) {
        const prev = merged.get(id);
        merged.set(id, {
          id,
          name: prev?.name || c.name || id,
          en: prev?.en || c.name || '',
          el: c.el || '',
          gw: prev?.gw || '',
          owned: true,
          live: Boolean(c.live),
          level: c.level || ''
        });
      }
      let rows = Array.from(merged.values());
      if (invOnlyOwned) rows = rows.filter(r => r.owned);
      if (invElement !== 'all') rows = rows.filter(r => !r.el || r.el === invElement);
      if (q) rows = rows.filter(r => `${r.name} ${r.en} ${r.id}`.toLowerCase().includes(q));
      rows.sort((a, b) => Number(b.owned) - Number(a.owned) || (parseFloat(b.gw || 0) - parseFloat(a.gw || 0)));

      listHtml = rows.slice(0, 60).map(r => {
        const icon = gbfCdnIcon('char', r.id);
        const liveRec = inv.chars[r.id] || {};
        const uncapRoute = liveRec.userNpcId ? `evolution/npc/confirm/${liveRec.userNpcId}` : 'evolution/npc/base';
        return `
          <div class="inv-row">
            <img class="inv-thumb" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
            <div style="flex:1;min-width:0;">
              <div>${dynamicHoverSpan({ kind: '角色', id: r.id, name: r.name, sub: `${r.gw ? 'GW ' + r.gw : 'ID ' + r.id}${r.level ? ' · Lv' + r.level : ''}`, desc: r.en, icon })}</div>
              <div style="font-size:10px;color:var(--text-muted);">${esc(r.en)} ${r.gw ? `· GW ${esc(r.gw)}` : ''} ${r.live ? '· 真实同步✓' : ''}</div>
            </div>
            <div style="display:flex;gap:4px;">
              ${r.owned ? `<button class="btn btn-sm" data-nav-route="${esc(uncapRoute)}" title="直达该角色的上限解放（突破等级）页面">突破↗</button>` : ''}
              <button class="btn btn-sm ${r.owned ? 'btn-gold' : ''}" data-manual-char="${esc(r.id)}" data-char-name="${esc(r.name)}">${r.owned ? '✓ 已持有' : '+ 标记'}</button>
            </div>
          </div>
        `;
      }).join('') || `<div class="box" style="color:var(--text-muted);text-align:center;">没有匹配的角色</div>`;
    } else if (invSubTab === 'weapons') {
      let rows = Object.values(inv.weapons || {});
      if (invLocFilter === 'bag') rows = rows.filter(r => !r.loc || r.loc === '背包');
      else if (invLocFilter === 'stash') rows = rows.filter(r => r.loc && r.loc.includes('仓库'));
      if (invElement !== 'all') rows = rows.filter(r => r.el === invElement);
      if (q) rows = rows.filter(r => `${r.name} ${r.id} ${r.loc || ''}`.toLowerCase().includes(q));
      listHtml = rows.length > 0
        ? rows.slice(0, 80).map(w => {
            const icon = gbfCdnIcon('weapon', w.id);
            return `
              <div class="inv-row">
                <img class="inv-thumb" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                <div style="flex:1;">
                  <div>${dynamicHoverSpan({ kind: '武器', id: w.id, name: w.name, sub: `${w.loc || '背包'} · Lv${w.level} · SLv${w.skillLevel} · ${w.uncap}★`, desc: `武器ID: ${w.id}`, icon })}</div>
                  <div style="font-size:10px;color:var(--text-muted);">[${esc(w.loc || '背包')}] Lv${w.level} ｜ SLv${w.skillLevel} ｜ ${w.uncap}★</div>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             尚未读取到武器（背包 + 仓库）。点上方 <strong>[⚡ 一键自动读取]</strong> 即可自动全量同步，无需手填！
           </div>`;
    } else if (invSubTab === 'summons') {
      let rows = Object.values(inv.summons || {});
      if (invLocFilter === 'bag') rows = rows.filter(r => !r.loc || r.loc === '背包');
      else if (invLocFilter === 'stash') rows = rows.filter(r => r.loc && r.loc.includes('仓库'));
      if (invElement !== 'all') rows = rows.filter(r => r.el === invElement);
      if (q) rows = rows.filter(r => `${r.name} ${r.id} ${r.loc || ''}`.toLowerCase().includes(q));
      listHtml = rows.length > 0
        ? rows.slice(0, 80).map(sm => {
            const icon = gbfCdnIcon('summon', sm.id);
            return `
              <div class="inv-row">
                <img class="inv-thumb" src="${icon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                <div style="flex:1;">
                  <div>${dynamicHoverSpan({ kind: '召唤石', id: sm.id, name: sm.name, sub: `${sm.loc || '背包'} · Lv${sm.level} · ${sm.uncap}★`, desc: `召唤ID: ${sm.id}`, icon })}</div>
                  <div style="font-size:10px;color:var(--text-muted);">[${esc(sm.loc || '背包')}] Lv${sm.level} ｜ ${sm.uncap}★</div>
                </div>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             尚未读取到召唤石（背包 + 仓库）。点上方 <strong>[⚡ 一键自动读取]</strong> 即可自动全量同步，无需手填！
           </div>`;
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
                <strong style="color:var(--text-gold);">× ${m.num}</strong>
              </div>
            `;
          }).join('')
        : `<div class="box dashed-gold" style="text-align:center;font-size:11px;">
             尚未采集到材料库存。<br/>点上方 <strong>[去录材料 /#item ↗]</strong> 打开游戏道具/素材页即自动同步！
           </div>`;
    } else if (invSubTab === 'teams') {
      // 按玩家真实仓库匹配 68 Boss × 225 套可溯源攻略站配队（默认严格限定近 2 年：当前年份-1 ~ 当前年份，即 2025-2026！）
      // 卡片样式按玩家要求：主角职业 + 角色头像卡（红框「核心」标）+ 武器盘图标条 + 召唤石盘图标条 + 精确溯源日期！
      const flatSetups = [];
      for (const b of IDX.bosses || []) {
        for (const s of b.setups || []) {
          const isFresh = s.year >= MIN_FRESH_YEAR && s.year <= CUR_YEAR;
          if (teamsFreshOnly && !isFresh) continue;
          if (invElement !== 'all' && s.el && s.el !== invElement) continue;
          const hay = `${b.zh} ${b.en} ${b.group} ${s.title} ${s.job} ${s.chars.map(c => c.name + ' ' + c.orig).join(' ')}`.toLowerCase();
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
          <span style="color:var(--text-gold);">
            时效门控：<strong>${teamsFreshOnly ? `严格仅看 ${MIN_FRESH_YEAR}–${CUR_YEAR} 现环境（${flatSetups.length} 套）` : `全部存档含旧攻略（${flatSetups.length} 套）`}</strong>
          </span>
          <button id="toggleFreshOnlyBtn" class="btn btn-sm ${teamsFreshOnly ? 'btn-gold' : ''}">
            ${teamsFreshOnly ? `${MIN_FRESH_YEAR}-${CUR_YEAR} 严格✓` : '点此切回近2年'}
          </button>
        </div>
      `;

      listHtml = filterNotice + (flatSetups.slice(0, 20).map(({ boss, setup, hit, total, isFresh }) => {
        const full = total > 0 && hit === total;
        const bossIcon = boss.iconFile ? assetUrl(`assets/icons/${boss.iconFile}`) : assetUrl('assets/icon-48.png');

        // 1. 图文角色卡条（主角 + 最多 5 名角色，红框「核心」标 + 绿标已持有）
        const jobCard = `
          <div class="unit-card">
            <img src="${bossIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
            <div class="unit-name" title="${esc(setup.job || '主角')}">${esc(setup.job || '主角')}</div>
          </div>
        `;
        const charCards = setup.chars.slice(0, 5).map(c => {
          const has = Boolean(c.id && ownedSet.has(c.id));
          const cIcon = c.id ? gbfCdnIcon('char', c.id) : assetUrl('assets/icon-48.png');
          return `
            <div class="unit-card ${c.core ? 'is-core' : ''} ${has ? 'is-owned' : ''}" title="${esc(c.name)} (${esc(c.orig)})">
              ${c.core ? '<span class="unit-core-tag">核心</span>' : ''}
              ${has ? '<span class="unit-own-tag">✓</span>' : ''}
              <img src="${cIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
              <div class="unit-name">${dynamicHoverSpan({ kind: '角色', id: c.id, name: c.name, sub: `${c.core ? '核心位' : '灵活位'} · ${has ? '仓库已有✓' : '未持有'}`, desc: c.orig, icon: cIcon })}</div>
            </div>
          `;
        }).join('');

        // 2. 武器盘建议条
        const weapHtml = (setup.weapons && setup.weapons.length > 0) ? `
          <div class="grid-strip-label">武器盘建议（${setup.weapons.length} 类 · 悬浮看武器实图）</div>
          <div class="weapon-strip">
            ${setup.weapons.slice(0, 10).map(w => {
              const wIcon = w.id ? gbfCdnIcon('weapon', w.id) : assetUrl('assets/icon-48.png');
              return `
                <div class="weapon-card ${w.core ? 'is-core' : ''}">
                  ${w.count > 1 ? `<span class="weapon-cnt">×${w.count}</span>` : ''}
                  <img src="${wIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                  <div class="unit-name">${dynamicHoverSpan({ kind: '武器', id: w.id, name: w.name, sub: `${w.count}把${w.role ? ' · ' + w.role : ''}`, desc: w.orig, icon: wIcon })}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : `<div style="margin-top:5px;font-size:10px;color:var(--text-muted);">※ 原攻略帖未逐格列出武器盘（请点下方原出处查看文字说明）</div>`;

        // 3. 召唤石盘建议条
        const summHtml = (setup.summons && setup.summons.length > 0) ? `
          <div class="grid-strip-label">召唤石盘建议</div>
          <div class="summon-strip">
            ${setup.summons.slice(0, 5).map(sm => {
              const sIcon = sm.id ? gbfCdnIcon('summon', sm.id) : assetUrl('assets/icon-48.png');
              return `
                <div class="summon-card">
                  <img src="${sIcon}" onerror="this.src='${assetUrl('assets/icon-48.png')}'" alt="" />
                  <div class="unit-name">${dynamicHoverSpan({ kind: '召唤石', id: sm.id, name: sm.name, sub: sm.slot || '召唤位', desc: sm.orig, icon: sIcon })}</div>
                </div>
              `;
            }).join('')}
          </div>
        ` : '';

        return `
          <div class="box ${full ? 'accent-green' : 'accent-cyan'}">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <div style="font-size:11.5px;font-weight:700;color:${full ? '#7af0b3' : 'var(--text-gold)'};">
                [${hit}/${total} ${full ? '齐活' : `缺${total - hit}`}] ${dynamicHoverSpan({ kind: 'Boss', id: boss.id, name: boss.zh, sub: boss.group, desc: boss.en, icon: bossIcon })}
              </div>
              <span class="${isFresh ? 'fresh-badge' : 'stale-badge'}">${isFresh ? `${setup.year} 现环境✓` : '旧版/未标年'}</span>
            </div>
            <div style="font-size:10.5px;color:var(--text-muted);margin-top:2px;">${esc(setup.title)}</div>
            <div class="party-strip">${jobCard}${charCards}</div>
            ${weapHtml}
            ${summHtml}
            ${provenanceHtml(setup.source)}
          </div>
        `;
      }).join('') || `<div class="box" style="color:var(--text-muted);text-align:center;">未找到 ${MIN_FRESH_YEAR}-${CUR_YEAR} 匹配配队，换个 Boss 关键词试试（如：火M3 / 天元 / 六龙 / 极巴）</div>`);
    }

    const bagW = Object.values(inv.weapons || {}).filter(w => !w.loc || w.loc === '背包').length;
    const stashW = weapCnt - bagW;
    const bagS = Object.values(inv.summons || {}).filter(sm => !sm.loc || sm.loc === '背包').length;
    const stashS = summCnt - bagS;
    const sp = state.syncProgress || { running: false, step: '', pct: 0 };

    return `
      <div class="box accent-gold" style="padding:8px 10px;">
        <div style="font-size:11px;">
          角色 <strong>${charCnt}</strong> ｜ 武器 <strong>${bagW}</strong>包+<strong>${stashW}</strong>仓 ｜ 召唤 <strong>${bagS}</strong>包+<strong>${stashS}</strong>仓 ｜ 素材 <strong>${matCnt}</strong>
        </div>
        <div style="display:flex;gap:5px;margin-top:6px;">
          <button id="runFullSyncBtn" class="btn btn-sm btn-gold" style="flex:1;" ${sp.running ? 'disabled' : ''}>
            ${sp.running ? `自动读取中 ${sp.pct}%...` : '⚡ 一键自动读取：背包 + 仓库(1-6) + 稀有素材'}
          </button>
        </div>
        ${sp.step ? `<div style="margin-top:4px;font-size:10px;color:var(--text-gold);">${esc(sp.step)}</div>` : ''}
      </div>

      <div class="seg-group" style="display:grid;grid-template-columns:repeat(5,1fr);">
        <button class="seg-btn ${invSubTab === 'chars' ? 'active' : ''}" data-inv-tab="chars">角色</button>
        <button class="seg-btn ${invSubTab === 'weapons' ? 'active' : ''}" data-inv-tab="weapons">武器</button>
        <button class="seg-btn ${invSubTab === 'summons' ? 'active' : ''}" data-inv-tab="summons">召唤</button>
        <button class="seg-btn ${invSubTab === 'materials' ? 'active' : ''}" data-inv-tab="materials">材料</button>
        <button class="seg-btn ${invSubTab === 'teams' ? 'active' : ''}" data-inv-tab="teams">配队225</button>
      </div>

      <div style="display:flex;gap:6px;">
        <input id="invSearchInput" class="search-input" type="text" value="${esc(invQuery)}" placeholder="${invSubTab === 'teams' ? '搜 Boss / 配队 / 角色（如：天元、火M3、极巴）...' : '搜中文/日文/英文名、背包/仓库或 ID...'}" />
        ${invSubTab === 'chars' ? `<button id="invOwnedFilterBtn" class="btn btn-sm ${invOnlyOwned ? 'btn-gold' : ''}" style="white-space:nowrap;">${invOnlyOwned ? '仅已持有✓' : '全部角色'}</button>` : ''}
        ${(invSubTab === 'weapons' || invSubTab === 'summons') ? `
          <div class="seg-group" style="white-space:nowrap;">
            <button class="seg-btn ${invLocFilter === 'all' ? 'active' : ''}" data-inv-loc="all">全</button>
            <button class="seg-btn ${invLocFilter === 'bag' ? 'active' : ''}" data-inv-loc="bag">背包</button>
            <button class="seg-btn ${invLocFilter === 'stash' ? 'active' : ''}" data-inv-loc="stash">仓库</button>
          </div>
        ` : ''}
      </div>

      <div class="el-chip-row" style="margin-top:0;">
        ${[['all', '全'], ['fire', '火'], ['water', '水'], ['earth', '土'], ['wind', '风'], ['light', '光'], ['dark', '暗']].map(([k, l]) =>
          `<button class="el-chip ${invElement === k ? 'selected' : ''}" data-inv-el="${k}" style="padding:2px 7px;">${l}</button>`
        ).join('')}
      </div>

      <div class="inv-grid">${listHtml}</div>
    `;
  }

  // ── Tab 5: 统一设置与汉化中心（合并原小弹窗所有选项）──
  function renderSettings() {
    const blh = state.blhxfyDetected;
    const badgeMode = settings.imageBadgeMode || 'native_badge';
    const placement = settings.imageBadgePlacement || 'bottom';

    return `
      <div class="ribbon">实时汉化诊断 & 2026 缺漏补翻</div>
      <div class="box accent-green">
        <div style="font-size:11px;margin-bottom:4px;">
          <strong>[注入诊断]</strong> ${state.contentInjectedUrl ? `<span style="color:#7af0b3;">● 已连接游戏页 ✓</span>` : `<span style="color:#ff9494;">○ 尚未注入当前游戏页（请点下方「强制注入汉化」！）</span>`}
        </div>
        <div style="font-size:11px;margin-bottom:6px;">
          <strong>[模式]</strong> ${blh ? '<span style="color:#7af0b3;">已装 BLHXFY → 仅 2026 补漏模式 ✓</span>' : '<span style="color:#ffd369;">未装 BLHXFY → 内置高频汉化 + 2026 补漏 ✓</span>'}
        </div>
        <div style="font-size:10.5px;color:#8ed0ff;margin-bottom:6px;">
          当前游戏页实时生效：已汉化 <strong>${state.lastTextTranslatedCount || 0}</strong> 处文本 ｜ 已贴 <strong>${state.lastBadgeAppliedCount || 0}</strong> 个原风中文角标
        </div>
        <div class="setting-row">
          <span>文本汉化/补漏总开关</span>
          <div class="seg-group">
            <button class="seg-btn ${settings.translationEnabled ? 'active' : ''}" data-set-trans="on">开启</button>
            <button class="seg-btn ${!settings.translationEnabled ? 'active' : ''}" data-set-trans="off">关闭</button>
          </div>
        </div>
        <button id="forceRescanBtn" class="btn btn-sm btn-gold btn-block" style="margin-top:6px;">⚡ 强制注入并立即汉化当前游戏页</button>
      </div>

      <div class="ribbon">游戏内高频图片 · 原风中文角标</div>
      <div class="box accent-cyan">
        <div class="setting-row">
          <span>图片汉化模式</span>
          <div class="seg-group">
            <button class="seg-btn ${badgeMode === 'native_badge' ? 'active' : ''}" data-badge-mode="native_badge">原风角标(推荐)</button>
            <button class="seg-btn ${badgeMode === 'local_replace' ? 'active' : ''}" data-badge-mode="local_replace">本地替图</button>
            <button class="seg-btn ${badgeMode === 'off' ? 'active' : ''}" data-badge-mode="off">关闭</button>
          </div>
        </div>
        <div class="setting-row">
          <span>原风角标位置</span>
          <div class="seg-group">
            <button class="seg-btn ${placement === 'bottom' ? 'active' : ''}" data-badge-pos="bottom">底部原风铭牌</button>
            <button class="seg-btn ${placement === 'center' ? 'active' : ''}" data-badge-pos="center">居中原风覆字</button>
          </div>
        </div>
        <div class="badge-preview-stage">
          <div class="preview-tile"><div class="preview-tile-lbl">原日文按钮</div><div class="mock-diamond">クエスト</div></div>
          <div class="preview-tile"><div class="preview-tile-lbl">底部原风铭牌</div><div class="mock-diamond">クエスト<div class="mock-native-badge">任务</div></div></div>
          <div class="preview-tile"><div class="preview-tile-lbl">居中原风覆字</div><div class="mock-diamond">クエスト<div class="mock-native-badge center">任 务</div></div></div>
        </div>
      </div>

      <div class="ribbon">窗口显示 · 透明度 · 情境卡池</div>
      <div class="box">
        <div class="setting-row">
          <span>面板不透明度</span>
          <div style="display:flex;align-items:center;gap:6px;">
            <input id="opacitySlider" type="range" min="55" max="100" value="${Math.round((settings.panelOpacity ?? 0.96) * 100)}" />
            <span id="opacityVal" style="width:34px;text-align:right;">${Math.round((settings.panelOpacity ?? 0.96) * 100)}%</span>
          </div>
        </div>
        <div class="setting-row">
          <span>进入 /#gacha 卡池页自动滑出评估弹窗</span>
          <div class="seg-group">
            <button class="seg-btn ${settings.inGameGachaPopup ? 'active' : ''}" data-gacha-pop="on">开启</button>
            <button class="seg-btn ${!settings.inGameGachaPopup ? 'active' : ''}" data-gacha-pop="off">关闭</button>
          </div>
        </div>
        <div style="display:flex;gap:6px;margin-top:8px;">
          <button id="settingsMiniBtn" class="btn" style="flex:1;">切换为 2 行迷你窗口</button>
          <button id="previewGachaBtn" class="btn btn-gold" style="flex:1;">预览卡池评估弹窗</button>
        </div>
        <div style="display:flex;gap:6px;margin-top:6px;">
          <button id="syncCloudBtn" class="btn btn-block">同步 GitHub 攻略站快照（${esc(state.cloudSync?.lastSyncedAt || '2026-12-26')}）</button>
        </div>
      </div>
    `;
  }

  // ── 可点击的右上角红色「待确认明细抽屉」（严格区分：未确认副本 vs 每日自发副本 vs 日周月待办）──
  function openPendingDrawer() {
    const st = getStats();
    const unconfirmedTasks = Object.entries(state.tasks || {}).filter(([, t]) => !t.done);
    const unconfirmedRaids = (state.dailyRaids || []).filter(r => (r.done || 0) < (r.target || 1));

    const html = `
      <div class="box ${st.unclaimedLive > 0 ? 'warn-red' : 'accent-green'}" style="display:flex;justify-content:space-between;align-items:center;">
        <div>
          <strong>未确认副本（未領结算）：${st.unclaimedLive} 场</strong>
          <div style="font-size:10px;color:var(--text-muted);">仅统计游戏内 #quest/assist/unclaimed 真实未确认战斗</div>
        </div>
        <button class="btn btn-sm btn-gold" data-nav-route="quest/assist/unclaimed">去领结算↗</button>
      </div>
      ${unconfirmedRaids.length > 0 ? `
        <div class="ribbon">未刷完的每日自发副本（${unconfirmedRaids.length} 个）</div>
        <div class="box">
          ${unconfirmedRaids.map(r => `
            <div class="task-row">
              <span>${esc(r.name)}（${r.done}/${r.target}）</span>
              <div style="display:flex;gap:4px;">
                <button class="btn btn-sm" data-raid-delta="${esc(r.id)}" data-delta="1">+1</button>
                <button class="btn btn-sm btn-gold" data-nav-route="${esc(r.route || 'quest/assist')}">直达↗</button>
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
                <button class="btn btn-sm btn-gold" data-nav-route="${esc(t.route || 'mypage')}">直达↗</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}
      ${st.total === 0 ? `<div class="box accent-green" style="text-align:center;color:#7af0b3;">全部待办、自发副本与未确认结算均已清空 ✓</div>` : ''}
    `;
    openDrawer(`待确认总览（共 ${st.total} 项）`, html);
  }

  // ── 长按材料浮层 —— 最值刷点 & 按真实仓库 Box 匹配配队 ──
  function openLongPressMaterialDrawer(matId) {
    const guide = CAT.farmingGuides[matId] || CAT.farmingGuides._default;
    const owned = new Set(Object.keys(state.inventory?.chars || {}));

    const spotsHtml = guide.spots.map(sp => `
      <div class="box accent-${sp.accent}">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="color:var(--text-gold);">[${esc(sp.tag)}]</strong>
          <span style="font-size:11px;">${entitySpan(sp.entityKey, sp.quest)}</span>
        </div>
        <div style="margin-top:5px;font-size:11px;color:#dce6f2;">${esc(sp.detail)}</div>
        ${provenanceHtml(sp.source)}
      </div>
    `).join('');

    const rankedTeams = guide.teams.map(t => {
      const hit = t.requiredCharIds.filter(id => owned.has(id)).length;
      const total = t.requiredCharIds.length;
      return { ...t, hit, total, ratio: total ? hit / total : 1 };
    }).sort((a, b) => b.ratio - a.ratio);

    const teamsHtml = rankedTeams.map(t => {
      const full = t.hit === t.total;
      const bossEnt = CAT.entities[t.bossEntity];
      return `
        <div class="box ${full ? 'accent-green' : 'accent-cyan'}">
          <div style="display:flex;gap:10px;align-items:flex-start;">
            ${bossEnt ? `<img src="${assetUrl(bossEnt.icon)}" style="width:44px;height:44px;border:1px solid var(--border-gold);object-fit:cover;" alt="" />` : ''}
            <div style="flex:1;">
              <div style="font-weight:700;color:${full ? '#7af0b3' : '#8ed0ff'};">[${t.hit}/${t.total} ${full ? '齐活' : `缺 ${t.total - t.hit}`}] ${esc(t.title)}</div>
              <div style="font-size:10.5px;color:var(--text-muted);margin-top:3px;">主角：${esc(t.job)} ｜ ${esc(t.time)}</div>
              <div style="margin-top:5px;display:flex;flex-wrap:wrap;gap:6px;">
                ${t.chars.map(c => `<span>${entitySpan(c.entityKey, c.name)}${owned.has(c.id) ? '<span style="color:#7af0b3;">✓</span>' : '<span style="color:#ff8080;">(缺)</span>'}</span>`).join(' ')}
              </div>
              <div style="margin-top:5px;font-size:11px;color:#dce6f2;">${esc(t.altNote)}</div>
            </div>
          </div>
          ${provenanceHtml(t.source)}
        </div>
      `;
    }).join('');

    openDrawer(`长按触发 · ${guide.materialName} 最值刷点 & 溯源配队`, `
      <div class="ribbon">最值刷点排行（全链路可溯源）</div>
      ${spotsHtml}
      <div class="ribbon">按你仓库 Box 匹配排序的速刷配队</div>
      ${teamsHtml}
    `);
  }

  function openGachaEvalDrawer() {
    const owned = new Set(Object.keys(state.inventory?.chars || {}));
    const selectedEls = settings.selectedElements || [];
    const cardsHtml = CAT.gachaPoolCatalog.map(item => {
      const has = owned.has(item.id);
      const bonus = selectedEls.includes(item.element) ? 8 : 0;
      const fit = has ? 10 : Math.min(99, item.roleWeight + bonus);
      const verdict = has ? '已持有 · 跳过' : fit >= 88 ? `强推 · 契合度 ${fit}%` : `建议观望 · 契合度 ${fit}%`;
      const accent = has ? 'purple' : fit >= 88 ? 'green' : 'gold';
      const ent = CAT.entities[item.entityKey];
      return `
        <div class="box accent-${accent}" style="display:flex;gap:10px;align-items:flex-start;">
          ${ent ? `<img src="${assetUrl(ent.icon)}" style="width:52px;height:52px;border:1px solid var(--border-gold);object-fit:cover;" alt="" />` : ''}
          <div style="flex:1;">
            <div style="font-weight:700;color:${fit >= 88 && !has ? '#7af0b3' : 'var(--text-gold)'};">[${verdict}] ${entitySpan(item.entityKey, item.name)}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:3px;">评分：GW ${item.gwScore.toFixed(1)} ｜ 仓库状态：${has ? '已持有 ✓' : '未持有'}</div>
            <div style="font-size:11px;margin-top:4px;">${esc(item.reason)}</div>
            ${provenanceHtml(item.source)}
          </div>
        </div>
      `;
    }).join('');

    openDrawer('[情境触发] 卡池评估 · 仅进 /#gacha 自动弹出', `
      <div class="box" style="display:flex;justify-content:space-between;align-items:center;">
        <span style="color:#7af0b3;font-weight:700;">● ${esc(state.gachaContext?.rate || '6% FLASH / 复刻池')}</span>
        <span style="color:var(--text-gold);">攒井：${state.sparkDraws || 0} / 300 抽</span>
      </div>
      ${cardsHtml}
      <div class="box dashed-gold">
        <button id="copyBoxPromptBtn" class="btn btn-gold btn-block">一键复制「当前卡池 + 真实仓库 Box」结构化 Prompt</button>
      </div>
    `);

    const copyBtn = $('#copyBoxPromptBtn');
    if (copyBtn) {
      copyBtn.addEventListener('click', async () => {
        const ownedList = Object.values(state.inventory?.chars || {}).map(c => c.name || c.id).slice(0, 60).join('、');
        const prompt = `【GBF 2026 抽卡/下井决策咨询】\n- 当前卡池：${state.gachaContext?.rate || '6% FLASH'}\n- 资源：宝晶石 ${state.crystals || 0}（约 ${state.sparkDraws || 0}/300 抽）\n- 主攻属性：${(settings.selectedElements || []).join('+') || '未锁单属'}\n- 已持有角色：${ownedList || '暂未录入'}\n请直接给出「是否下井 / 井谁 / 理由」三点结论。`;
        await navigator.clipboard.writeText(prompt);
        copyBtn.textContent = '✓ 已复制！可直接粘贴到 Gemini / DeepSeek';
      });
    }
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
    const fullSyncBtn = root.querySelector('#runFullSyncBtn');
    if (fullSyncBtn) {
      fullSyncBtn.addEventListener('click', async () => {
        fullSyncBtn.disabled = true;
        fullSyncBtn.textContent = '启动同步...';
        const res = await sendMsg({ type: 'RUN_FULL_SYNC' });
        if (!res.ok) {
          fullSyncBtn.disabled = false;
          fullSyncBtn.textContent = res.reason || '请先打开并刷新游戏页';
        }
      });
    }

    root.querySelectorAll('[data-inv-loc]').forEach(btn => {
      btn.addEventListener('click', () => { invLocFilter = btn.dataset.invLoc; render(); });
    });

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
    root.querySelectorAll('[data-track-el]').forEach(el => {
      el.addEventListener('click', async () => {
        const map = { fire: 'alanaan_flb', water: 'haaselia_flb', dark: 'seox_150' };
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { activeGoalId: map[el.dataset.trackEl] || 'haaselia_flb' } });
        if (res.ok) settings = res.settings;
        activeTab = 'materials';
        render();
      });
    });

    root.querySelectorAll('[data-goal-id]').forEach(el => {
      el.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { activeGoalId: el.dataset.goalId } });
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

    // 仓库检索交互
    root.querySelectorAll('[data-inv-tab]').forEach(btn => {
      btn.addEventListener('click', () => { invSubTab = btn.dataset.invTab; render(); });
    });
    root.querySelectorAll('[data-inv-el]').forEach(btn => {
      btn.addEventListener('click', () => { invElement = btn.dataset.invEl; render(); });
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

    root.querySelectorAll('[data-manual-char]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'TOGGLE_MANUAL_CHAR', charId: btn.dataset.manualChar, name: btn.dataset.charName });
        if (res.ok && res.state) { state = res.state; render(); }
      });
    });

    // 设置页交互
    root.querySelectorAll('[data-set-trans]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { translationEnabled: btn.dataset.setTrans === 'on' } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-badge-mode]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { imageBadgeMode: btn.dataset.badgeMode } });
        if (res.ok) { settings = res.settings; render(); }
      });
    });
    root.querySelectorAll('[data-badge-pos]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const res = await sendMsg({ type: 'UPDATE_SETTINGS', patch: { imageBadgePlacement: btn.dataset.badgePos } });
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

    const syncWikiBtn = root.querySelector('#syncWikiEventsBtn');
    if (syncWikiBtn) {
      syncWikiBtn.addEventListener('click', async () => {
        syncWikiBtn.textContent = '拉取中...';
        const res = await sendMsg({ type: 'SYNC_WIKI_EVENTS' });
        if (res.ok) {
          syncWikiBtn.textContent = `已同步 ${res.count} 项✓`;
          setTimeout(() => loadAll(), 300);
        } else {
          syncWikiBtn.textContent = '需先点右侧开 Wiki↗';
        }
      });
    }

    const freshBtn = root.querySelector('#toggleFreshOnlyBtn');
    if (freshBtn) {
      freshBtn.addEventListener('click', () => { teamsFreshOnly = !teamsFreshOnly; render(); });
    }

    const rescanBtn = root.querySelector('#forceRescanBtn');
    if (rescanBtn) {
      rescanBtn.addEventListener('click', async () => {
        rescanBtn.textContent = '正在强制注入并汉化...';
        const res = await sendMsg({ type: 'FORCE_INJECT_GAME' });
        rescanBtn.textContent = res.ok ? `已注入 ${res.injected} 个游戏页 ✓` : '未找到已打开的游戏标签页';
        setTimeout(() => loadAll(), 500);
      });
    }
    const settingsMiniBtn = root.querySelector('#settingsMiniBtn');
    if (settingsMiniBtn) settingsMiniBtn.addEventListener('click', () => switchMini(true));
    const previewGachaBtn = root.querySelector('#previewGachaBtn');
    if (previewGachaBtn) previewGachaBtn.addEventListener('click', openGachaEvalDrawer);

    const syncBtn = root.querySelector('#syncCloudBtn');
    if (syncBtn) {
      syncBtn.addEventListener('click', async () => {
        syncBtn.textContent = '同步中...';
        await sendMsg({ type: 'SYNC_CLOUD' });
        await loadAll();
      });
    }
  }

  function render() {
    applyChromeAndMode();
    if (settings.miniMode) return;
    const body = $('#panelBody');
    if (activeTab === 'today') body.innerHTML = renderToday();
    else if (activeTab === 'elements') body.innerHTML = renderElements();
    else if (activeTab === 'materials') body.innerHTML = renderMaterials();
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
  $('#miniRaidLine').addEventListener('click', async () => {
    await sendMsg({ type: 'NAVIGATE_GAME_ROUTE', route: 'quest/assist/unclaimed' });
  });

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

  setInterval(() => {
    const cd = $('#wdCountdown');
    if (cd && state.waterDrop?.synced && state.waterDrop?.active && state.waterDrop?.expiresAt > 0) {
      cd.textContent = formatCountdown(Math.max(0, state.waterDrop.expiresAt - Date.now()));
    }
    const rc = $('#resetClock');
    if (rc) rc.textContent = timeToJstReset();
  }, 1000);

  loadAll();
})();
