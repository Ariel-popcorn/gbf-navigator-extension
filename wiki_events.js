// GBF 领航员 · 灰机中文 Wiki（gbf.huijiwiki.com）实时活动时间表读取器 v1.6.1
// 彻底解决时间缺失：
//   1. 同源调用灰机 MediaWiki API 读取《活动/2026》（与《首页》）的原始 {{活动列表}} 源码，直接提取官方维护的
//      中文活动名 + start(北京时间) + end(北京时间) + comment(有利属性等) —— 100% 精确到分钟！
//   2. 同步扫描渲染后 DOM 的 [data-start]/[data-end]/倒计时节点兜底
//   3. 严格过滤：只保留当前正在进行中（startMs <= now <= endMs）且非 10 年常驻占位符的活动
(() => {
  if (window.__GBF_NAV_WIKI_LOADED__) return;
  window.__GBF_NAV_WIKI_LOADED__ = true;

  function classifyZhEvent(title, comment) {
    const s = `${title || ''} ${comment || ''}`;
    if (/神灭|神滅/i.test(s)) return '神灭战';
    if (/古战场|古戦場|团战/i.test(s)) return '古战场';
    if (/四象/i.test(s)) return '四象降临';
    if (/公会战|勇武|公会/i.test(s)) return '公会战';
    if (/复刻|復刻/i.test(s)) return '复刻活动';
    if (/击灭|撃滅|讨灭|討滅/i.test(s)) return '刷取活动';
    if (/转世|沙盒|外传|外伝/i.test(s)) return '转世沙盒';
    if (/任务|训练|特别训练|天空/i.test(s)) return '任务活动';
    if (/减半|半额|转盘|庆典|周年|免费|登录|迎新|年末|新年|夏活|抽卡/i.test(s)) return '减半庆典';
    return '剧情活动';
  }

  // 解析灰机 {{活动列表}} 北京时间（UTC+8）：YYYY-MM-DD HH:MM 或 YYYY-MM-DD
  function parseBjtTime(str, isEnd) {
    const m = String(str || '').trim().match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?/);
    if (!m) return 0;
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const hh = m[4] != null ? Number(m[4]) : (isEnd ? 23 : 0);
    const mi = m[5] != null ? Number(m[5]) : (isEnd ? 59 : 0);
    return Date.UTC(y, mo - 1, d, hh - 8, mi, 0);
  }

  function fmtBjt(ms) {
    const d = new Date(ms + 8 * 3600000);
    const mo = String(d.getUTCMonth() + 1).padStart(2, '0');
    const dd = String(d.getUTCDate()).padStart(2, '0');
    const hh = String(d.getUTCHours()).padStart(2, '0');
    const mi = String(d.getUTCMinutes()).padStart(2, '0');
    return `${mo}/${dd} ${hh}:${mi}`;
  }

  function cleanWikiVal(v) {
    return String(v || '')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/\[\[(?:[^|\]]+\|)?([^\]]+)\]\]/g, '$1')
      .replace(/<[^>]+>/g, '')
      .trim();
  }

  // 解析 {{活动列表 |page=... |title=... |start=... |end=... }} 模板块
  function parseActivityTemplates(wikitext) {
    const now = Date.now();
    const out = [];
    const seen = new Set();
    const rx = /\{\{\s*活动列表[^\n|}]*([\s\S]*?)\}\}/g;
    let m;
    while ((m = rx.exec(wikitext || ''))) {
      const body = m[1];
      const fields = {};
      const lines = body.split(/\|(?![^\[]*\]\])/);
      for (const seg of lines) {
        const eq = seg.indexOf('=');
        if (eq <= 0) continue;
        const k = seg.slice(0, eq).trim().toLowerCase();
        const v = cleanWikiVal(seg.slice(eq + 1));
        if (k) fields[k] = v;
      }
      const startMs = parseBjtTime(fields.start, false);
      const endMs = parseBjtTime(fields.end, true);
      if (!startMs || !endMs) continue;
      // 跳过已结束、未开始、以及灰机"10年后代表未知结束时间"的常驻条目
      if (now < startMs || now > endMs) continue;
      if (endMs - startMs > 180 * 86400000) continue;

      const rawName = fields.title || fields.page || fields.ph_text || fields.name || '';
      if (!rawName || !/[\u4e00-\u9fa5]/.test(rawName)) continue;
      const comment = fields.comment || '';
      const key = `${rawName}_${endMs}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const pageTarget = fields.link || fields.page || fields.title || rawName;
      out.push({
        name: rawName.slice(0, 32),
        comment: comment.slice(0, 28),
        kind: classifyZhEvent(rawName, comment),
        startMs,
        endMs,
        totalDays: Math.max(1, Math.round((endMs - startMs) / 86400000)),
        schedule: `${fmtBjt(startMs)} ~ ${fmtBjt(endMs)}`,
        sourceSite: '灰机中文 Wiki',
        url: `https://gbf.huijiwiki.com/wiki/${encodeURIComponent(pageTarget.replace(/\s+/g, '_'))}`
      });
    }
    return out;
  }

  // 兜底：直接扫描已渲染 DOM 中的 data-start / data-end / 倒计时卡片
  function parseRenderedDomFallback() {
    const now = Date.now();
    const out = [];
    const seen = new Set();
    const nodes = document.querySelectorAll('[data-end], [data-endtime], [data-start], .event-card, .activity-item, .huiji-countdown');
    for (const el of nodes) {
      const startAttr = el.getAttribute('data-start') || el.getAttribute('data-starttime') || '';
      const endAttr = el.getAttribute('data-end') || el.getAttribute('data-endtime') || '';
      const startMs = parseBjtTime(startAttr, false) || (now - 3600000);
      const endMs = parseBjtTime(endAttr, true);
      if (!endMs || now < startMs || now > endMs || (endMs - startMs) > 180 * 86400000) continue;

      const container = el.closest('div, li, tr, section') || el;
      const a = container.querySelector('a[href*="/wiki/"]');
      const img = container.querySelector('img[alt]');
      const title = (a?.getAttribute('title') || a?.textContent || img?.getAttribute('alt') || '').trim();
      if (!title || !/[\u4e00-\u9fa5]/.test(title) || seen.has(title)) continue;
      seen.add(title);
      out.push({
        name: title.slice(0, 32),
        comment: '',
        kind: classifyZhEvent(title, ''),
        startMs,
        endMs,
        totalDays: Math.max(1, Math.round((endMs - startMs) / 86400000)),
        schedule: `${fmtBjt(startMs)} ~ ${fmtBjt(endMs)}`,
        sourceSite: '灰机中文 Wiki',
        url: a ? new URL(a.getAttribute('href'), location.origin).href : location.href
      });
    }
    return out;
  }

  async function fetchWikitextPages(titles) {
    try {
      const url = `/api.php?action=query&titles=${encodeURIComponent(titles.join('|'))}&prop=revisions&rvprop=content&rvslots=main&format=json&formatversion=2`;
      const resp = await fetch(url, { credentials: 'include', cache: 'no-store' });
      if (!resp.ok) return '';
      const json = await resp.json();
      const pages = json?.query?.pages || [];
      return pages.map(p => p?.revisions?.[0]?.slots?.main?.content || p?.revisions?.[0]?.content || '').join('\n');
    } catch {
      return '';
    }
  }

  async function runSync() {
    if (!location.hostname.includes('huijiwiki')) return;
    const year = new Date().getFullYear();
    const titles = [`活动/${year}`, '首页', `Template:首页/活动`, `活动/${year + 1}`];
    const wt = await fetchWikitextPages(titles);

    let events = parseActivityTemplates(wt);
    // 如果首页 transclude 了其他活动子模板（例如 {{首页/活动列表}} 或 {{活动/2026}}），自动二次拉取！
    if (events.length === 0 && wt) {
      const transcludes = [...wt.matchAll(/\{\{\s*([^|}#:\n]*(?:活动|日程|Schedule|Event)[^|}#:\n]*)\s*(?:\||\}\})/gi)].map(x => x[1].trim());
      if (transcludes.length > 0) {
        const extraTitles = [...new Set(transcludes.map(t => t.startsWith('活动/') || t.startsWith(':') ? t.replace(/^:/, '') : `Template:${t}`))].slice(0, 6);
        const wt2 = await fetchWikitextPages(extraTitles);
        events = parseActivityTemplates(wt2);
      }
    }
    if (events.length === 0) {
      events = parseRenderedDomFallback();
    }

    // 按结束时间从近到远排序（快结束的放最上面提醒！）
    events.sort((a, b) => a.endMs - b.endMs);

    chrome.runtime.sendMessage({
      type: 'SAVE_WIKI_EVENTS',
      events,
      source: `https://gbf.huijiwiki.com/wiki/%E6%B4%BB%E5%8A%A8/${year}`,
      syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
    }).catch(() => {});
  }

  setTimeout(runSync, 900);
})();
