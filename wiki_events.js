// GBF 领航员 · 灰机中文 Wiki（gbf.huijiwiki.com）实时活动时间表读取器 v1.6.0
// 严格规则：
//   1. 仅读取灰机中文 Wiki 中文活动名，绝不收录英文 Wiki 条目
//   2. 严格解析起止时间戳（JST UTC+9），只保留当前正在进行中的活动（startMs <= now <= endMs），彻底剔除已结束与未开始活动
//   3. 自动附带精确结束时间戳 endMs，面板实时显示「还剩 X天 Y小时」
(() => {
  if (window.__GBF_NAV_WIKI_LOADED__) return;
  window.__GBF_NAV_WIKI_LOADED__ = true;

  function classifyZhEvent(title) {
    if (/神灭|神滅/i.test(title)) return '神灭战';
    if (/古战场|古戦場|团战/i.test(title)) return '古战场';
    if (/四象/i.test(title)) return '四象降临';
    if (/公会战|勇武|公会/i.test(title)) return '公会战';
    if (/复刻|復刻/i.test(title)) return '复刻活动';
    if (/击灭|撃滅|讨灭|討滅/i.test(title)) return '刷取活动';
    if (/转世|沙盒|外传|外伝/i.test(title)) return '转世沙盒';
    if (/任务|训练|特别训练|天空/i.test(title)) return '任务活动';
    if (/减半|半额|转盘|庆典|周年|免费|登录/i.test(title)) return '减半庆典';
    return '剧情活动';
  }

  function parseDatePoint(str, defaultYear, isEnd) {
    const m = String(str || '').match(/(?:(20\d{2})[年/.-])?(\d{1,2})[月/.-](\d{1,2})日?(?:\s*(\d{1,2}):(\d{2}))?/);
    if (!m) return null;
    const y = m[1] ? Number(m[1]) : defaultYear;
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const hh = m[4] != null ? Number(m[4]) : (isEnd ? 23 : 0);
    const mi = m[5] != null ? Number(m[5]) : (isEnd ? 59 : 0);
    // 灰机 Wiki 活动时间默认按东京时间 JST (UTC+9) 标示
    return { y, mo, d, ms: Date.UTC(y, mo - 1, d, hh - 9, mi, 0), hasYear: Boolean(m[1]) };
  }

  function parseScheduleRange(rawText) {
    const rx = /((?:20\d{2}[年/.-])?\d{1,2}[月/.-]\d{1,2}日?(?:\s*\d{1,2}:\d{2})?)\s*[~～\-—至]\s*((?:20\d{2}[年/.-])?\d{1,2}[月/.-]\d{1,2}日?(?:\s*\d{1,2}:\d{2})?)/;
    const m = String(rawText || '').match(rx);
    if (!m) return null;
    const now = new Date();
    const curYear = now.getUTCFullYear();
    const p1 = parseDatePoint(m[1], curYear, false);
    const p2 = parseDatePoint(m[2], p1 ? p1.y : curYear, true);
    if (!p1 || !p2) return null;

    let startMs = p1.ms;
    let endMs = p2.ms;
    // 跨年处理（例如 12月28日 ~ 1月5日）
    if (endMs < startMs && !p2.hasYear) {
      endMs = Date.UTC(p1.y + 1, p2.mo - 1, p2.d, 14, 59, 0);
    }
    return { startMs, endMs, schedule: `${m[1].trim()} ~ ${m[2].trim()}` };
  }

  function parseHuijiMainPage() {
    const now = Date.now();
    const events = [];
    const seen = new Set();
    const candidates = Array.from(document.querySelectorAll('.wikitable tr, .event-item, .home-event li, .mp-box tr, li'));
    for (const node of candidates) {
      const a = node.querySelector('a[href*="/wiki/"]');
      if (!a) continue;
      const title = a.textContent.trim();
      // 强制中文活动名（至少包含中文汉字，排除英文词条或导航按钮）
      if (!title || title.length < 2 || !/[\u4e00-\u9fa5]/.test(title) || seen.has(title)) continue;
      const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
      const range = parseScheduleRange(txt);
      if (!range) continue;
      // 严格只要当前正在进行中的活动（startMs <= now <= endMs）
      if (now < range.startMs || now > range.endMs) continue;
      seen.add(title);
      events.push({
        name: title.slice(0, 32),
        kind: classifyZhEvent(title),
        startMs: range.startMs,
        endMs: range.endMs,
        schedule: range.schedule,
        sourceSite: '灰机中文 Wiki',
        url: new URL(a.getAttribute('href'), location.origin).href
      });
      if (events.length >= 6) break;
    }
    return events;
  }

  setTimeout(() => {
    if (!location.hostname.includes('huijiwiki')) return;
    const events = parseHuijiMainPage();
    chrome.runtime.sendMessage({
      type: 'SAVE_WIKI_EVENTS',
      events,
      source: location.href,
      syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
    }).catch(() => {});
  }, 1000);
})();
