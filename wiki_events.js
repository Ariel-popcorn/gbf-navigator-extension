// GBF 领航员 · 灰机中文 Wiki（gbf.huijiwiki.com）实时活动时间表读取器 v2.2.0
// 彻底修复：
//   1. 永远同时合并《活动/年份》+《首页》+ 全部首页活动子模板 + 页面倒计时 DOM（绝不因抓到 1 条就跳过其他活动！）
//   2. 清洗 MediaWiki '''粗体''' / ''斜体'' 残留标记
//   3. 绝不用空数组 [] 覆盖已保存的有效活动缓存（访问其他 Wiki 词条页时保持已有活动倒计时不丢失！）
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
    if (/减半|半额|转盘|庆典|周年|免费|登录|迎新|年末|新年|夏活|抽卡/i.test(s)) return '减半庆典';
    return '剧情活动';
  }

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
      .replace(/'''+/g, '')
      .replace(/''/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function parseActivityTemplates(wikitext, seenMap) {
    const now = Date.now();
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
      if (now < startMs || now > endMs) continue;
      if (endMs - startMs > 180 * 86400000) continue;

      const rawName = fields.title || fields.page || fields.ph_text || fields.name || '';
      if (!rawName || !/[\u4e00-\u9fa5]/.test(rawName)) continue;
      const comment = fields.comment && fields.comment !== rawName ? fields.comment : '';
      const key = `${rawName.replace(/\s+/g, '')}_${Math.round(endMs / 60000)}`;
      if (seenMap.has(key)) continue;

      const pageTarget = fields.link || fields.page || fields.title || rawName;
      seenMap.set(key, {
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
  }

  function parseRenderedDomFallback(seenMap) {
    const now = Date.now();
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
      const title = cleanWikiVal(a?.getAttribute('title') || a?.textContent || img?.getAttribute('alt') || '');
      if (!title || !/[\u4e00-\u9fa5]/.test(title)) continue;
      const key = `${title.replace(/\s+/g, '')}_${Math.round(endMs / 60000)}`;
      if (seenMap.has(key)) continue;
      seenMap.set(key, {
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

    // 永远同时拉取 活动/年份 + 首页 + 常见首页活动子模板，彻底解决“抓到 1 条就跳过其他活动”的 Bug！
    const baseTitles = [`活动/${year}`, '首页', 'Template:首页/活动', 'Template:首页/近期活动', `活动/${year + 1}`];
    const wt1 = await fetchWikitextPages(baseTitles);
    parseActivityTemplates(wt1, seenMap);

    // 无论 wt1 抓到几条，只要首页引用了其他活动子模板，全部一并拉取合并！
    if (wt1) {
      const transcludes = [...wt1.matchAll(/\{\{\s*([^|}#:\n]*(?:活动|日程|Schedule|Event)[^|}#:\n]*)\s*(?:\||\}\})/gi)]
        .map(x => x[1].trim())
        .filter(t => !/^活动列表/.test(t));
      if (transcludes.length > 0) {
        const extraTitles = [...new Set(transcludes.map(t => (t.startsWith('活动/') || t.startsWith(':')) ? t.replace(/^:/, '') : `Template:${t}`))].slice(0, 8);
        const wt2 = await fetchWikitextPages(extraTitles);
        parseActivityTemplates(wt2, seenMap);
      }
    }

    // 同时合并页面已渲染 DOM 中的倒计时节点
    parseRenderedDomFallback(seenMap);

    const events = Array.from(seenMap.values()).sort((a, b) => a.endMs - b.endMs);
    // 关键保护：如果本次访问的非活动页未解析出活动，绝不发空数组清空旧缓存！
    if (events.length === 0) return;

    chrome.runtime.sendMessage({
      type: 'SAVE_WIKI_EVENTS',
      events,
      source: `https://gbf.huijiwiki.com/wiki/%E6%B4%BB%E5%8A%A8/${year}`,
      syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
    }).catch(() => {});
  }

  setTimeout(runSync, 900);
})();
