// GBF 领航员 · 中文灰机 Wiki（gbf.huijiwiki.com）实时活动时间表读取器
// 自动按 GBF 真实活动种类归类：神灭战 / 古战场 / 四象降临 / 复刻活动 / 剧情活动 / 刷取活动 / 任务活动 / 减半庆典
(() => {
  if (window.__GBF_NAV_WIKI_LOADED__) return;
  window.__GBF_NAV_WIKI_LOADED__ = true;

  function classifyZhEvent(title) {
    if (/神灭|神滅/i.test(title)) return '神灭战';
    if (/古战场|古戦場|团战|Unite/i.test(title)) return '古战场';
    if (/四象/i.test(title)) return '四象降临';
    if (/公会战|勇武|Dread/i.test(title)) return '公会战';
    if (/复刻|復刻/i.test(title)) return '复刻活动';
    if (/击灭|撃滅|讨灭|討滅|Exo/i.test(title)) return '刷取活动';
    if (/转世|沙盒|外传|外伝/i.test(title)) return '转世沙盒';
    if (/任务|训练|特别训练|Skyscope/i.test(title)) return '任务活动';
    if (/减半|半额|转盘|庆典|周年|免费/i.test(title)) return '减半庆典';
    return '剧情活动';
  }

  function parseHuijiMainPage() {
    const events = [];
    const seen = new Set();
    const candidates = Array.from(document.querySelectorAll('.wikitable tr, .event-item, .home-event li, .mp-box tr, li'));
    for (const node of candidates) {
      const a = node.querySelector('a[href*="/wiki/"]');
      if (!a) continue;
      const title = a.textContent.trim();
      const txt = (node.textContent || '').replace(/\s+/g, ' ').trim();
      const dt = txt.match(/(?:20\d{2}[年/.-])?\d{1,2}[月/.-]\d{1,2}日?[^\s~～-]{0,8}\s*[~～\-—至]\s*(?:20\d{2}[年/.-])?\d{1,2}[月/.-]\d{1,2}日?[^\s]{0,8}/);
      if (!title || title.length < 2 || !dt || seen.has(title)) continue;
      seen.add(title);
      events.push({
        name: title.slice(0, 32),
        kind: classifyZhEvent(title),
        schedule: dt[0].trim(),
        sourceSite: '灰机中文 Wiki',
        url: new URL(a.getAttribute('href'), location.origin).href
      });
      if (events.length >= 10) break;
    }
    return events;
  }

  setTimeout(() => {
    if (!location.hostname.includes('huijiwiki')) return;
    const events = parseHuijiMainPage();
    if (events.length > 0) {
      chrome.runtime.sendMessage({
        type: 'SAVE_WIKI_EVENTS',
        events,
        source: location.href,
        syncedAt: new Date().toLocaleString('zh-CN', { hour12: false }).slice(0, 16)
      }).catch(() => {});
    }
  }, 1000);
})();
