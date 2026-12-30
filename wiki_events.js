// GBF 领航员 · 灰机中文 Wiki（gbf.huijiwiki.com）实时活动时间表读取器 v2.4.0
// 升级：
//   1. 优先抓取《首页》+《Template:首页新闻》+《活动/年份》+ div.event-timer[data-start][data-end]
//   2. 原生支持跨年无年份日期（如 12.28 17:00 ~ 01.07 20:59 自动推理跨年 year + 1）
//   3. 严格过滤仅保留正在进行中的活动（startMs <= now < endMs）
//   4. 清洗 MediaWiki 粗体/斜体标记，绝不用空数组覆盖有效缓存
(() => {
  if (window.__GBF_NAV_WIKI_LOADED__) return;
  window.__GBF_NAV_WIKI_LOADED__ = true;

  function classifyZhEvent(title, comment) {
    const s = `${title || ''} ${comment || ''}`;
    if (/神灭|神滅/i.test(s)) return '神灭战';
    if (/古战场|古戦場|团战/i.test(s)) return '古战场';
    if (/四象/i.test(s)) return '四象降临';
    if (/公会战|勇武|公会/i.test(s)) return '公会战';
    if (/复刻|復刻|供奉大祭|年年岁岁/i.test(s)) return '复刻活动';
    if (/击灭|撃滅|讨灭|討滅/i.test(s)) return '刷取活动';
    if (/转世|沙盒|外传|外伝/i.test(s)) return '转世沙盒';
    if (/任务|训练|特别训练|天空/i.test(s)) return '任务活动';
    if (/减半|半额|转盘|庆典|周年|免费|登录|迎新|年末|新年|夏活|抽卡|掉落/i.test(s)) return '减半庆典';
    return '剧情活动';
  }

  function parseBjtTime(str, isEnd, refYear = new Date().getFullYear()) {
    const s = String(str || '').trim();
    const m = s.match(/(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?/);
    if (m) {
      const hh = m[4] != null ? Number(m[4]) : (isEnd ? 23 : 0);
      const mi = m[5] != null ? Number(m[5]) : (isEnd ? 59 : 0);
      return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), hh - 8, mi, 0);
    }
    const ms = s.match(/^(\d{1,2})[-/.月](\d{1,2})日?(?:[\sT]+(\d{1,2}):(\d{2}))?$/);
    if (ms) {
      const hh = ms[3] != null ? Number(ms[3]) : (isEnd ? 23 : 0);
      const mi = ms[4] != null ? Number(ms[4]) : (isEnd ? 59 : 0);
      return Date.UTC(refYear, Number(ms[1]) - 1, Number(ms[2]), hh - 8, mi, 0);
    }
    return 0;
  }

  function parseCrossYearRange(startStr, endStr, nowMs = Date.now()) {
    const refYear = new Date(nowMs + 8 * 3600000).getUTCFullYear();
    let startMs = parseBjtTime(startStr, false, refYear);
    let endMs = parseBjtTime(endStr, true, refYear);
    if (!startMs || !endMs) return { startMs: 0, endMs: 0 };
    const hasSY = /\d{4}/.test(String(startStr || ''));
    const hasEY = /\d{4}/.test(String(endStr || ''));
    if (endMs < startMs) {
      if (!hasEY) endMs = parseBjtTime(endStr, true, refYear + 1);
      else if (!hasSY) startMs = parseBjtTime(startStr, false, refYear - 1);
    }
    if (!hasSY && !hasEY && startMs > nowMs + 180 * 86400000) {
      const pStart = parseBjtTime(startStr, false, refYear - 1);
      const pEnd = endMs < startMs ? parseBjtTime(endStr, true, refYear) : parseBjtTime(endStr, true, refYear - 1);
      if (pStart <= nowMs && nowMs < pEnd) {
        startMs = pStart;
        endMs = pEnd;
      }
    }
    return { startMs, endMs };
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
      .replace(/'''+/g, '')
      .replace(/''/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function addEventIfActive(seenMap, { name, comment, startMs, endMs, url }, nowMs = Date.now()) {
    if (!startMs || !endMs || nowMs < startMs || nowMs >= endMs) return;
    if (endMs - startMs > 180 * 86400000) return;
    const cleanName = cleanWikiVal(name);
    if (!cleanName || !/[\u4e00-\u9fa5]/.test(cleanName)) return;
    const cleanComment = cleanWikiVal(comment);
    const key = `${cleanName.replace(/\s+/g, '')}_${Math.round(endMs / 60000)}`;
    if (seenMap.has(key)) return;
    seenMap.set(key, {
      name: cleanName.slice(0, 32),
      comment: cleanComment && cleanComment !== cleanName ? cleanComment.slice(0, 28) : '',
      kind: classifyZhEvent(cleanName, cleanComment),
      startMs,
      endMs,
      totalDays: Math.max(1, Math.round((endMs - startMs) / 86400000)),
      schedule: `${fmtBjt(startMs)} ~ ${fmtBjt(endMs)}`,
      sourceSite: '灰机中文 Wiki',
      url: url || 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5'
    });
  }

  function parseActivityTemplates(wikitext, seenMap) {
    const now = Date.now();
    const rx = /\{\{\s*活动列表[^\n|}]*([\s\S]*?)\}\}/g;
    let m;
    while ((m = rx.exec(wikitext || ''))) {
      const fields = {};
      for (const seg of m[1].split(/\|(?![^\[]*\]\])/)) {
        const eq = seg.indexOf('=');
        if (eq <= 0) continue;
        const k = seg.slice(0, eq).trim().toLowerCase();
        const v = cleanWikiVal(seg.slice(eq + 1));
        if (k) fields[k] = v;
      }
      const { startMs, endMs } = parseCrossYearRange(fields.start, fields.end, now);
      const rawName = fields.title || fields.page || fields.ph_text || fields.name || '';
      const pageTarget = fields.link || fields.page || fields.title || rawName;
      addEventIfActive(seenMap, {
        name: rawName,
        comment: fields.comment || '',
        startMs,
        endMs,
        url: `https://gbf.huijiwiki.com/wiki/${encodeURIComponent(pageTarget.replace(/\s+/g, '_'))}`
      }, now);
    }

    // 兼容 Template:首页新闻 等无年份时间范围行
    const lineRx = /(\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?|\d{1,2}[./月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?)\s*[~～\-—至]\s*(\d{4}[-/.年]\d{1,2}[-/.月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?|\d{1,2}[./月]\d{1,2}日?(?:\s+\d{1,2}:\d{2})?)[^\n]{0,80}?\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g;
    while ((m = lineRx.exec(wikitext || ''))) {
      const { startMs, endMs } = parseCrossYearRange(m[1], m[2], now);
      const target = cleanWikiVal(m[3]);
      const name = cleanWikiVal(m[4] || m[3]);
      addEventIfActive(seenMap, {
        name,
        comment: '',
        startMs,
        endMs,
        url: `https://gbf.huijiwiki.com/wiki/${encodeURIComponent(target.replace(/\s+/g, '_'))}`
      }, now);
    }
  }

  function parseRenderedDomFallback(seenMap) {
    const now = Date.now();
    const nodes = document.querySelectorAll('div.event-timer[data-start][data-end], [data-end], [data-endtime], .event-card, .activity-item, .huiji-countdown');
    for (const el of nodes) {
      const startAttr = el.getAttribute('data-start') || el.getAttribute('data-starttime') || '';
      const endAttr = el.getAttribute('data-end') || el.getAttribute('data-endtime') || '';
      if (!endAttr) continue;
      const range = startAttr
        ? parseCrossYearRange(startAttr, endAttr, now)
        : { startMs: now - 3600000, endMs: parseBjtTime(endAttr, true) };
      const container = el.closest('div, li, tr, section') || el;
      const a = container.querySelector('a[href*="/wiki/"]');
      const img = container.querySelector('img[alt]');
      const title = cleanWikiVal(
        el.getAttribute('data-title') || a?.getAttribute('title') || a?.textContent || img?.getAttribute('alt') || ''
      );
      addEventIfActive(seenMap, {
        name: title,
        comment: '',
        startMs: range.startMs,
        endMs: range.endMs,
        url: a ? new URL(a.getAttribute('href'), location.origin).href : location.href
      }, now);
    }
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
    const seenMap = new Map();

    const baseTitles = ['首页', 'Template:首页新闻', 'Template:首页/活动', 'Template:首页/近期活动', `活动/${year}`, `活动/${year + 1}`];
    const wt1 = await fetchWikitextPages(baseTitles);
    parseActivityTemplates(wt1, seenMap);

    if (wt1) {
      const transcludes = [...wt1.matchAll(/\{\{\s*([^|}#:\n]*(?:活动|日程|新闻|Schedule|Event)[^|}#:\n]*)\s*(?:\||\}\})/gi)]
        .map(x => x[1].trim())
        .filter(t => !/^活动列表/.test(t));
      if (transcludes.length > 0) {
        const extraTitles = [...new Set(transcludes.map(t => (t.startsWith('活动/') || t.startsWith(':')) ? t.replace(/^:/, '') : `Template:${t}`))].slice(0, 8);
        const wt2 = await fetchWikitextPages(extraTitles);
        parseActivityTemplates(wt2, seenMap);
      }
    }

    parseRenderedDomFallback(seenMap);

    const events = Array.from(seenMap.values()).sort((a, b) => a.endMs - b.endMs);
    if (events.length === 0) return;

    chrome.runtime.sendMessage({
      type: 'SAVE_WIKI_EVENTS',
      events,
      source: 'https://gbf.huijiwiki.com/wiki/%E9%A6%96%E9%A1%B5',
      syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
    }).catch(() => {});
  }

  setTimeout(runSync, 900);
})();
