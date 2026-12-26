// GBF 领航员 · GBF Wiki / 灰机 Wiki 实时活动时间表读取器
// 仅在用户自己于浏览器打开 gbf.wiki/Main_Page 或 gbf.huijiwiki.com 时被动解析活动时间表（绝不绕过人机校验）
(() => {
  if (window.__GBF_NAV_WIKI_LOADED__) return;
  window.__GBF_NAV_WIKI_LOADED__ = true;

  function parseGbfWikiMainPage() {
    const events = [];
    const seen = new Set();

    // gbf.wiki Main_Page 的 Current Events / Upcoming Events 表格与列表
    const tables = Array.from(document.querySelectorAll('table.wikitable, .events-table, #mp-events table, .mp-box table'));
    for (const tb of tables) {
      const heading = (tb.closest('.mp-box, section, div')?.querySelector('h2, h3, .mp-header')?.textContent || tb.previousElementSibling?.textContent || '').trim();
      const isUpcoming = /upcoming/i.test(heading);
      const rows = Array.from(tb.querySelectorAll('tr'));
      for (const tr of rows) {
        const links = Array.from(tr.querySelectorAll('a[href^="/"]')).filter(a => (a.textContent || '').trim().length > 2);
        if (links.length === 0) continue;
        const mainLink = links[0];
        const title = mainLink.textContent.trim();
        const url = new URL(mainLink.getAttribute('href'), location.origin).href;
        const rowText = (tr.textContent || '').replace(/\s+/g, ' ').trim();
        // 提取活动起止日期（例如 Dec 22 - Dec 29 / 2026-12-22 / JST）
        const dateMatch = rowText.match(/(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{1,2}[^)]*(?:JST|\d{1,2}:\d{2})?|20\d{2}[/-]\d{1,2}[/-]\d{1,2}[^|]*/i);
        const timerEl = tr.querySelector('.countdown, [data-end], [data-timestamp]');
        const remain = timerEl ? timerEl.textContent.trim() : (dateMatch ? dateMatch[0].trim().slice(0, 42) : (isUpcoming ? '即将开启' : '进行中'));
        if (!title || seen.has(title)) continue;
        seen.add(title);
        events.push({
          name: title,
          status: isUpcoming ? '预告' : '进行中',
          kind: /unification|unite|guild|godslayer|exo|rise of the beasts|prove|dread|tales/i.test(title) ? '刷取活动' : '任务/剧情活动',
          schedule: dateMatch ? dateMatch[0].trim().slice(0, 48) : remain,
          remain,
          sourceSite: 'gbf.wiki Main_Page',
          url
        });
      }
    }
    return events.slice(0, 12);
  }

  function parseHuijiMainPage() {
    const events = [];
    const seen = new Set();
    const rows = Array.from(document.querySelectorAll('.event-item, .wikitable tr, .home-event tr'));
    for (const tr of rows) {
      const a = tr.querySelector('a[href*="/wiki/"]');
      if (!a) continue;
      const title = a.textContent.trim();
      const txt = (tr.textContent || '').replace(/\s+/g, ' ').trim();
      const dt = txt.match(/\d{1,2}[月/.-]\d{1,2}[^\s]*\s*[~～-]\s*\d{1,2}[月/.-]\d{1,2}[^\s]*/);
      if (!title || title.length < 2 || !dt || seen.has(title)) continue;
      seen.add(title);
      events.push({
        name: title,
        status: '进行中',
        kind: /神灭|古战场|四象|转世|团战|讨灭/i.test(title) ? '刷取活动' : '任务/剧情活动',
        schedule: dt[0],
        remain: dt[0],
        sourceSite: 'gbf.huijiwiki.com',
        url: new URL(a.getAttribute('href'), location.origin).href
      });
    }
    return events.slice(0, 12);
  }

  setTimeout(() => {
    const events = location.hostname.includes('huijiwiki') ? parseHuijiMainPage() : parseGbfWikiMainPage();
    if (events.length > 0) {
      chrome.runtime.sendMessage({
        type: 'SAVE_WIKI_EVENTS',
        events,
        source: location.href,
        syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
      }).catch(() => {});
    }
  }, 1200);
})();
