// GBF 领航员 · 页面主世界 BLHXFY 检测与自动装载器（零冲突设计）
(() => {
  if (window.__GBF_NAV_BLHXFY_LOADER_RAN__) return;
  window.__GBF_NAV_BLHXFY_LOADER_RAN__ = true;

  const curScript = document.currentScript;
  const blhUrl = curScript?.dataset?.blhxfyUrl || '';

  // 提供轻量 GM_xmlhttpRequest 桥接，让内置 BLHXFY 的可选 AI 翻译也能正常使用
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

  function checkAndLoad() {
    // 若用户已在浏览器用户脚本/油猴里装了外部 BLHXFY，直接礼让，绝不重复加载！
    if (window.BLHXFY) {
      report(true, 'external');
      return;
    }
    if (!blhUrl) {
      report(false, 'none');
      return;
    }
    const s = document.createElement('script');
    s.src = blhUrl;
    s.onload = () => {
      report(Boolean(window.BLHXFY), window.BLHXFY ? 'bundled' : 'failed');
      s.remove();
    };
    s.onerror = () => {
      report(false, 'failed');
      s.remove();
    };
    (document.head || document.documentElement).appendChild(s);
  }

  // 等待 document.body 就绪 + 150ms 礼让窗口给外部用户脚本先注册 window.BLHXFY
  const startWhenReady = () => {
    if (!document.body) {
      setTimeout(startWhenReady, 30);
      return;
    }
    setTimeout(checkAndLoad, 150);
  };
  startWhenReady();
})();
