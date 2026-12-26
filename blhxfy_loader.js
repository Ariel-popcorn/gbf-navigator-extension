// GBF 领航员 · 页面主世界 BLHXFY 零延迟检测与自动装载器 v1.7.1
// 关键修复：
//   1. 在 document_start 0ms 立即注入 vendor/blhxfy.user.js（不再延迟 150ms 错过 GBF 首批 XHR！）
//   2. 清除 sessionStorage['blhxfy:startTime'] 防止快速刷新被 BLHXFY 1 秒节流跳过
//   3. 若用户已装外部 BLHXFY，双方通过 window.BLHXFY 自动互斥，绝不重复加载
(() => {
  if (window.__GBF_NAV_BLHXFY_LOADER_RAN__) return;
  window.__GBF_NAV_BLHXFY_LOADER_RAN__ = true;

  const curScript = document.currentScript;
  const blhUrl = curScript?.dataset?.blhxfyUrl || '';

  // 轻量 GM_xmlhttpRequest 桥接（供内置 BLHXFY 的可选 AI 翻译使用）
  if (typeof window.GM_xmlhttpRequest !== 'function') {
    let seq = 0;
    const pending = new Map();
    window.addEventListener('message', (ev) => {
      if (ev.source !== window || !ev.data || ev.data.source !== 'GBF_NAV_GM_XHR_RES') return;
      const cb = pending.get(ev.data.id);
      if (!cb) return;
      pending.delete(ev.data.id);
      const r = ev.data.res || {};
      if (r.ok) {
        cb.onload && cb.onload({ status: r.status || 200, statusText: 'OK', responseText: r.text || '' });
      } else {
        cb.onerror && cb.onerror(r.error || 'NETWORK_ERROR');
      }
    });
    window.GM_xmlhttpRequest = function (opts) {
      const id = 'gmx_' + (++seq) + '_' + Date.now();
      pending.set(id, opts || {});
      window.postMessage({
        source: 'GBF_NAV_GM_XHR',
        id,
        req: {
          method: opts?.method || 'GET',
          url: opts?.url || '',
          headers: opts?.headers || {},
          data: opts?.data
        }
      }, '*');
    };
  }

  function report(active, mode) {
    window.__GBF_NAV_BLHXFY_MODE__ = mode;
    try { window.postMessage({ source: 'GBF_NAV_BLHXFY_STATUS', active, mode }, '*'); } catch {}
  }

  // 若外部 BLHXFY 已先运行，直接礼让
  if (window.BLHXFY) {
    report(true, 'external');
    return;
  }
  if (!blhUrl) {
    report(false, 'none');
    return;
  }

  try { sessionStorage.removeItem('blhxfy:startTime'); } catch {}

  const s = document.createElement('script');
  s.src = blhUrl;
  s.async = false;
  s.onload = () => {
    report(Boolean(window.BLHXFY), window.BLHXFY ? 'bundled' : 'failed');
    s.remove();
  };
  s.onerror = () => {
    report(false, 'failed');
    s.remove();
  };
  (document.head || document.documentElement).appendChild(s);
})();
