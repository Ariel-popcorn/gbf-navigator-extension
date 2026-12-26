// GBF 领航员 · Content Script v1.1（完整内置汉化 + 2026补漏 + 原风中文角标 + 情境卡池 + 只读被动采集）
(() => {
  if (window.__GBF_NAV_CONTENT_LOADED__) return;
  window.__GBF_NAV_CONTENT_LOADED__ = true;

  const CAT = window.GBF_NAV_CATALOG || {};
  const I18N = window.GBF_I18N_ZH || { gap2026: [], baseUi: [] };
  let settings = {
    translationEnabled: true,
    imageBadgeMode: 'native_badge',
    imageBadgePlacement: 'bottom',
    inGameGachaPopup: true,
    panelOpacity: 0.96
  };
  let liveState = {};
  let blhxfyDetected = false;
  let gachaHost = null;
  let gachaDismissedForHash = '';
  let expHost = null;
  let expDismissedForHash = '';

  // 1. 注入主世界只读监听器（零主动发包、不碰 debugger）
  try {
    const s = document.createElement('script');
    s.src = chrome.runtime.getURL('inject_passive.js');
    s.onload = () => s.remove();
    (document.head || document.documentElement).appendChild(s);
  } catch {}

  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data || ev.data.source !== 'GBF_NAV_PASSIVE') return;
    chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload: ev.data.payload }).catch(() => {});
  });

  // 2. 自动检测是否已装外部/内置 BLHXFY 汉化（避免被内容脚本误覆盖）
  function detectBlhxfy() {
    const domHit = Boolean(
      document.querySelector('[id*="blhxfy"], [class*="blhxfy"], script[src*="blhxfy"], script[src*="granblue-fantasy-zh"]') ||
      document.documentElement.dataset.blhxfy
    );
    if (domHit) {
      blhxfyDetected = true;
      chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload: { blhxfyDetected: true } }).catch(() => {});
    }
    return blhxfyDetected;
  }

  // 3. 注入原风中文角标样式
  function ensureNativeBadgeStyles() {
    if (document.getElementById('gbf-nav-badge-style')) return;
    const style = document.createElement('style');
    style.id = 'gbf-nav-badge-style';
    style.textContent = `
      .gbf-nav-anchor-rel { position: relative !important; }
      .gbf-nav-native-badge {
        position: absolute;
        left: 50%;
        bottom: 2px;
        transform: translateX(-50%);
        z-index: 25;
        pointer-events: none;
        white-space: nowrap;
        padding: 1px 6px;
        background: linear-gradient(180deg, rgba(24, 16, 16, 0.94) 0%, rgba(11, 8, 10, 0.97) 100%);
        border: 1px solid #d4af5a;
        box-shadow: 0 1px 4px rgba(0, 0, 0, 0.92), inset 0 0 0 1px rgba(255, 232, 168, 0.22);
        color: #fff6df;
        font-family: 'ZCOOL XiaoWei', 'Songti SC', 'Microsoft YaHei', serif;
        font-size: 11px;
        font-weight: 700;
        letter-spacing: 0.08em;
        line-height: 1.25;
        text-shadow: 0 1px 2px #000, 0 0 3px #000;
      }
      .gbf-nav-native-badge.pos-center {
        bottom: auto;
        top: 50%;
        transform: translate(-50%, -50%);
        padding: 2px 8px;
        font-size: 12.5px;
        letter-spacing: 0.14em;
        border-width: 1.5px;
      }
      .gbf-nav-native-badge.style-crimson { background: linear-gradient(180deg, rgba(132, 24, 30, 0.96), rgba(58, 10, 14, 0.98)); }
      .gbf-nav-native-badge.style-royal { background: linear-gradient(180deg, rgba(26, 68, 122, 0.96), rgba(12, 32, 62, 0.98)); }
      .gbf-nav-native-badge.style-teal { background: linear-gradient(180deg, rgba(24, 84, 108, 0.96), rgba(11, 40, 54, 0.98)); }
      .gbf-nav-native-badge.style-gold { background: linear-gradient(180deg, rgba(128, 86, 20, 0.96), rgba(58, 36, 8, 0.98)); }
      .gbf-nav-native-badge.style-purple { background: linear-gradient(180deg, rgba(84, 38, 112, 0.96), rgba(38, 16, 54, 0.98)); }
      .gbf-nav-native-badge.style-emerald { background: linear-gradient(180deg, rgba(28, 92, 62, 0.96), rgba(12, 42, 28, 0.98)); }
      .gbf-nav-local-img {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        object-fit: contain;
        z-index: 25;
        pointer-events: none;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function clearImageOverlays() {
    document.querySelectorAll('.gbf-nav-native-badge, .gbf-nav-local-img').forEach(el => el.remove());
    document.querySelectorAll('.gbf-nav-has-badge').forEach(el => el.classList.remove('gbf-nav-has-badge'));
  }

  function mountBadge(el, zh, styleName, svgPath) {
    if (!el) return false;
    const host = (String(el.className || '').includes('txt-global-') && el.parentElement) ? el.parentElement : el;
    if (host.classList.contains('gbf-nav-has-badge') || host.closest('.gbf-nav-has-badge') || host.querySelector('.gbf-nav-native-badge, .gbf-nav-local-img')) return false;
    if (host.closest('.prt-special-banner, .prt-campaign-banners, .cnt-campaign-banner')) return false;
    const rect = host.getBoundingClientRect();
    if (rect.width < 20 || rect.height < 12) return false;

    host.classList.add('gbf-nav-anchor-rel', 'gbf-nav-has-badge');
    if (settings.imageBadgeMode === 'local_replace' && svgPath) {
      const img = document.createElement('img');
      img.className = 'gbf-nav-local-img';
      img.src = chrome.runtime.getURL(svgPath);
      img.alt = zh;
      host.appendChild(img);
    } else {
      const badge = document.createElement('span');
      const posClass = settings.imageBadgePlacement === 'center' ? 'pos-center' : '';
      badge.className = `gbf-nav-native-badge style-${styleName || 'gold'} ${posClass}`;
      badge.textContent = zh;
      host.appendChild(badge);
    }
    return true;
  }

  // 4. 高频常驻按钮原风中文角标 / 本地替图（增量挂载，绝不清空重绘导致闪烁或死循环！）
  function applyImageBadges(forceRebuild = false) {
    if (forceRebuild) clearImageOverlays();
    if (!settings.imageBadgeMode || settings.imageBadgeMode === 'off') {
      clearImageOverlays();
      return 0;
    }
    ensureNativeBadgeStyles();

    const anchors = CAT.uiImageAnchors || [];
    const candidates = Array.from(document.querySelectorAll(
      '[data-href], .prt-global-party, .prt-global-enhancement, .prt-global-coopraid, .prt-global-gacha, .prt-global-quest, .btn-global-party, .btn-global-enhancement, .btn-global-coopraid, .btn-global-gacha, .btn-global-quest, .btn-sub-main-trialbattle, .btn-sub-main-sidestory, .btn-sub-main-arcarum, .btn-global-sub-3, .btn-global-sub-4, .btn-global-setting, .btn-global-help, [class*="txt-global-"], .btn-footer-party, .btn-footer-quest, .btn-footer-gacha, .btn-banner, .btn-banner-s, .btn-link-banner, .btn-thumbnail, .btn-quest, .btn-party, .btn-list, .btn-enhance, .btn-gacha, .btn-shop, .btn-treasure-shop, .btn-archaic, .btn-arcarum-banner, .btn-coin-shop, .btn-stone-shop, .btn-present, .btn-link-guild'
    ));

    for (const el of candidates) {
      if (el.classList.contains('gbf-nav-has-badge') || el.closest('.gbf-nav-has-badge')) continue;
      const href = (el.getAttribute('data-href') || '').replace(/^#\/?/, '');
      const cls = String(el.className || '');
      const childImg = el.querySelector('img[src]');
      const imgSrc = childImg ? (childImg.getAttribute('src') || '') : '';
      const bgImg = !imgSrc ? (getComputedStyle(el).backgroundImage || '') : '';
      const signal = `${href} ${cls} ${imgSrc} ${bgImg}`;

      for (const rule of anchors) {
        const hitHref = rule.hrefMatch && href && rule.hrefMatch.test(href);
        const hitSignal = rule.match && rule.match.test(signal);
        let hitSel = false;
        if (rule.selector) {
          try { hitSel = el.matches(rule.selector); } catch {}
        }
        if (hitHref || hitSel || hitSignal) {
          mountBadge(el, rule.zh, rule.style, rule.svg);
          break;
        }
      }
    }

    // 商店「素材兑换」4 个底/顶部胶囊标签
    if (/^#?shop\/exchange\/list/i.test(location.hash || '')) {
      const tabs = document.querySelectorAll('.prt-tab-button-wrapper .btn-tab-button, .btn-tab-button');
      const labels = CAT.shopExchangeTabs || [];
      tabs.forEach((tabEl, i) => {
        if (labels[i]) mountBadge(tabEl, labels[i], 'teal', null);
      });
    }

    return document.querySelectorAll('.gbf-nav-native-badge, .gbf-nav-local-img').length;
  }

  // 5. 静态 SSR 界面补翻 + 2025-2026 缺漏补翻（始终补全 BLHXFY 不翻译的静态菜单提示与 2026 新词）
  const STATIC_MENU_DICT = [
    ['バトルなどの動作が重い時は、設定変更により改善される場合があります。', '战斗等画面卡顿时，可通过修改「设置」改善流畅度。'],
    ['イベント情報', '活动情报']
  ];
  function applyTextTranslation(root = document.body) {
    if (!settings.translationEnabled || !root) return 0;
    const dict = [...STATIC_MENU_DICT, ...I18N.gap2026, ...I18N.baseUi];
    if (!dict.length) return 0;

    let hitCount = 0;
    const walkRoot = (container) => {
      if (!container) return;
      const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || /^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(parent.tagName)) continue;
        if (parent.closest('#gbf-nav-gacha-host, #gbf-nav-exp-host, .gbf-nav-native-badge')) continue;
        const orig = node.nodeValue;
        if (!orig || orig.trim().length < 2) continue;
        if (!/[\u3040-\u30ff\u4e00-\u9faf]|FP|AP|BP|SKIP/i.test(orig)) continue;
        let next = orig;
        for (const [jp, zh] of dict) {
          if (next.includes(jp)) next = next.split(jp).join(zh);
        }
        if (next !== orig) {
          node.nodeValue = next;
          hitCount++;
        }
      }
      // 递归扫描游戏内可能存在的开放 ShadowRoot
      if (container.querySelectorAll) {
        container.querySelectorAll('*').forEach(el => {
          if (el.shadowRoot && el.id !== 'gbf-nav-gacha-host' && el.id !== 'gbf-nav-exp-host') {
            walkRoot(el.shadowRoot);
          }
        });
      }
    };
    walkRoot(root);
    return hitCount;
  }

  // 6. 情境卡池弹窗（仅进入 /#gacha 时滑出）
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
    if (gachaHost) return;

    gachaHost = document.createElement('div');
    gachaHost.id = 'gbf-nav-gacha-host';
    gachaHost.style.cssText = 'position:fixed;right:10px;bottom:14px;z-index:2147483640;width:308px;';
    const shadow = gachaHost.attachShadow({ mode: 'open' });

    const owned = new Set(liveState.ownedCharIds || []);
    const items = (CAT.gachaPoolCatalog || []).slice(0, 2).map(c => {
      const has = owned.has(c.id);
      const tag = has ? '已持有·跳过' : c.roleWeight >= 88 ? `强推 ${c.roleWeight}%` : `观望 ${c.roleWeight}%`;
      const color = has ? '#9eb0c4' : c.roleWeight >= 88 ? '#7af0b3' : '#e5c372';
      return `
        <div class="card">
          <img src="${chrome.runtime.getURL(CAT.entities[c.entityKey]?.icon || 'assets/icon-48.png')}" />
          <div>
            <div class="title" style="color:${color}">[${tag}] ${c.name}</div>
            <div class="meta">GW ${c.gwScore.toFixed(1)} · 溯源：${c.source.site}</div>
          </div>
        </div>
      `;
    }).join('');

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; border-radius: 0; }
        .wrap {
          background: rgba(14, 19, 29, ${Number(settings.panelOpacity ?? 0.96)});
          border: 1px solid #c8a252; box-shadow: 0 10px 28px rgba(0,0,0,0.85);
          color: #faf5f2; font-family: 'Google Sans Flex','Sarasa UI SC','Microsoft YaHei UI',sans-serif; font-size: 11px;
        }
        .head { display:flex; justify-content:space-between; align-items:center; padding:7px 10px; background:#1a2b42; border-bottom:1px solid #c8a252; color:#e5c372; font-weight:700; }
        .body { padding:8px 10px; display:flex; flex-direction:column; gap:7px; }
        .card { display:flex; gap:8px; align-items:center; padding:6px; background:#131c29; border:1px solid #2b3d57; border-left:3px solid #c8a252; }
        .card img { width:38px; height:38px; object-fit:cover; border:1px solid #c8a252; }
        .title { font-weight:700; font-size:11px; }
        .meta { color:#9eb0c4; font-size:10px; margin-top:2px; }
        button { width:100%; padding:5px 8px; cursor:pointer; font-size:10.5px; font-weight:600; background:#233349; border:1px solid #c8a252; color:#e5c372; }
        button.ghost { width:auto; background:#131c29; border-color:#2b3d57; color:#9eb0c4; padding:1px 6px; }
      </style>
      <div class="wrap">
        <div class="head">
          <span>[情境触发] 卡池 0-Token 评估</span>
          <button id="closeBtn" class="ghost">×</button>
        </div>
        <div class="body">
          <div style="display:flex;justify-content:space-between;color:#7af0b3;">
            <span>● ${liveState.gachaContext?.rate || '6% FLASH / 复刻池'}</span>
          </div>
          ${items}
          <button id="openPanelBtn">展开完整评估 & 复制 Prompt</button>
        </div>
      </div>
    `;
    shadow.getElementById('closeBtn').addEventListener('click', () => { gachaDismissedForHash = hash; removeGachaPopup(); });
    shadow.getElementById('openPanelBtn').addEventListener('click', () => { chrome.runtime.sendMessage({ type: 'OPEN_PANEL' }).catch(() => {}); });
    document.body.appendChild(gachaHost);
  }

  // 7. 自动探索部队编成助手（仅当进入 #expedition/party 时自动出现，离开自动收起！）
  //    ① 自动识别当前 4 名探索角色是否卡等级上限（如 Lv70/70、Lv60/60、Lv50/50、Lv30/30），提供一键直达突破上限页！
  //    ② 从你真实仓库里按优先级推荐最该上场吃经验的未满级角色（优先高稀有 SSR / 高分角色 / 未卡上限）！
  function removeExpeditionOverlay() {
    if (expHost) { expHost.remove(); expHost = null; }
  }

  function isLikelyCapped(level, rarity, maxLevel) {
    if (maxLevel && level >= maxLevel) return true;
    // GBF 标准突破卡点：SSR 40/50/60/70/80/90/100，SR 30/40/50/60/70，R 20/30/40/50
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
        slot: idx + 1,
        masterId,
        userNpcId,
        name: cached.name || (masterId ? `角色 ${masterId}` : `第 ${idx + 1} 位`),
        level,
        maxLevel,
        rarity,
        imgSrc: imgSrc || (masterId ? `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/npc/s/${masterId}_01.jpg` : ''),
        needUncap,
        maxedAll
      });
    });

    if (results.length === 0 && expApi.length > 0) {
      expApi.forEach((c, idx) => {
        const maxedAll = c.maxLevel > 0 && c.level >= c.maxLevel && c.uncap >= c.maxUncap;
        const needUncap = !maxedAll && isLikelyCapped(c.level, c.rarity, c.maxLevel);
        results.push({
          slot: idx + 1,
          masterId: c.id,
          userNpcId: c.userNpcId || '',
          name: c.name || c.id,
          level: c.level,
          maxLevel: c.maxLevel,
          rarity: c.rarity,
          imgSrc: `https://prd-game-a-granbluefantasy.akamaized.net/assets/img/sp/assets/npc/s/${c.id}_01.jpg`,
          needUncap,
          maxedAll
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
    // 从真实仓库筛选「未满级且没卡上限」的角色推荐上场吃经验（优先 SSR → 低级优先）
    const recCandidates = allOwned
      .filter(c => {
        const lv = Number(c.level || 1);
        const cap = Number(c.maxLevel || (c.rarity === 4 ? 80 : 60));
        return lv < cap;
      })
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
      : `<div class="hint">尚未录入角色仓库：点 <button class="btn-mini" data-jump="list">去录角色 /#list↗</button> 加载一次后，这里会自动推荐最该吃经验的 SSR！</div>`;

    shadow.innerHTML = `
      <style>
        * { box-sizing: border-box; border-radius: 0; }
        .wrap {
          background: rgba(14, 19, 29, 0.96);
          border: 1px solid #c8a252;
          box-shadow: 0 8px 24px rgba(0,0,0,0.88);
          color: #faf5f2;
          font-family: 'Google Sans Flex','Sarasa UI SC','Microsoft YaHei UI',sans-serif;
          font-size: 11px;
        }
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

    shadow.getElementById('expCloseBtn').addEventListener('click', () => {
      expDismissedForHash = hash;
      removeExpeditionOverlay();
    });
    shadow.querySelectorAll('[data-jump]').forEach(btn => {
      btn.addEventListener('click', () => {
        location.hash = '#' + btn.getAttribute('data-jump');
      });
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
      [/mission|skyscope/i, '当期限定任务活动'],
      [/campaign|半額|ルーレット/i, '当期减半 / 庆典活动']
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
      const href = (el.getAttribute('data-href') || '').replace(/^#\/?/, '');
      if (!href || seen.has(href) || /^(?:gacha\/|campaign\/prebuiltset|shop\/|present|news\/)/i.test(href)) return;
      seen.add(href);
      const img = el.querySelector('img');
      const alt = (img?.getAttribute('alt') || el.getAttribute('title') || el.textContent || '').replace(/\s+/g, ' ').trim();
      const rawTxt = (el.textContent || '').replace(/\s+/g, ' ').trim();
      const kind = classifyDomEvent(href, alt);
      found.push({
        name: localizeDomBannerTitle(href, alt, kind),
        kind,
        route: href,
        endMs: parseDomRemainToEndMs(`${alt} ${rawTxt}`)
      });
    });
    return found;
  }

  let isApplyingBadges = false;
  function scheduleScan(forceRebuild = false) {
    if (isApplyingBadges) return;
    if (scanTimer) clearTimeout(scanTimer);
    scanTimer = setTimeout(() => {
      isApplyingBadges = true;
      try {
        const textTranslatedCount = applyTextTranslation(document.body);
        const badgeAppliedCount = applyImageBadges(forceRebuild);
        renderGachaContextPopup();
        renderExpeditionOverlay();
        const domEvents = detectDomEvents();
        const payload = { badgeAppliedCount, textTranslatedCount, contentUrl: location.href };
        if (domEvents.length > 0) payload.liveEvents = domEvents;
        chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload }).catch(() => {});
      } finally {
        isApplyingBadges = false;
      }
    }, 220);
  }

  function init() {
    chrome.runtime.sendMessage({ type: 'GET_ALL' }, (res) => {
      if (res && res.ok) {
        settings = { ...settings, ...(res.settings || {}) };
        liveState = res.state || {};
      }
      detectBlhxfy();
      scheduleScan();
    });

    window.addEventListener('hashchange', () => {
      gachaDismissedForHash = '';
      expDismissedForHash = '';
      scheduleScan();
    });

    const obs = new MutationObserver(() => scheduleScan());
    obs.observe(document.body || document.documentElement, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style']
    });
    document.addEventListener('click', () => setTimeout(scheduleScan, 180), true);

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.gbfNavState?.newValue) {
        liveState = changes.gbfNavState.newValue;
        if (/^#\/?expedition\/party\b/i.test(location.hash || '')) renderExpeditionOverlay();
      }
    });

    chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
      if (msg.type === 'PING') {
        sendResponse({ ok: true, url: location.href });
        return true;
      }
      if (msg.type === 'SETTINGS_UPDATED' && msg.settings) {
        settings = { ...settings, ...msg.settings };
        removeGachaPopup();
        scheduleScan(true);
      }
      if (msg.type === 'FORCE_RESCAN') scheduleScan(true);
      if (msg.type === 'RUN_FULL_SYNC') {
        window.postMessage({ source: 'GBF_NAV_CMD', cmd: 'RUN_FULL_SYNC' }, '*');
      }
    });
  }

  init();
})();
