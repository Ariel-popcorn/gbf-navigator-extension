// GBF 领航员 · BLHXFY 完整汉化自动检测与免安装启动器 (document_start)
// 逻辑：
//   1. 读取用户设置（默认开启 autoLoadBlhxfy + translationEnabled）
//   2. 注入主世界检测器 blhxfy_loader.js：若检测到外部已安装 BLHXFY，自动礼让不重复加载；
//      若未安装 BLHXFY，则自动加载内置官方 BLHXFY v2.9.5（vendor/blhxfy.user.js），开箱即享完整游戏汉化！
(() => {
  if (window.__GBF_NAV_BLHXFY_BOOTED__) return;
  window.__GBF_NAV_BLHXFY_BOOTED__ = true;

  // 监听主世界发回的 BLHXFY 模式状态 & 可选 GM_xmlhttpRequest 桥接
  window.addEventListener('message', (ev) => {
    if (ev.source !== window || !ev.data) return;
    if (ev.data.source === 'GBF_NAV_BLHXFY_STATUS') {
      chrome.runtime.sendMessage({
        type: 'PASSIVE_OBSERVE',
        payload: {
          blhxfyDetected: Boolean(ev.data.active),
          blhxfyMode: ev.data.mode || 'none'
        }
      }).catch(() => {});
    }
    if (ev.data.source === 'GBF_NAV_GM_XHR' && ev.data.id) {
      chrome.runtime.sendMessage({ type: 'GM_XHR_PROXY', req: ev.data.req }, (res) => {
        try {
          window.postMessage({ source: 'GBF_NAV_GM_XHR_RES', id: ev.data.id, res: res || { ok: false, status: 0, text: '' } }, '*');
        } catch {}
      });
    }
  });

  chrome.storage.local.get(['gbfNavSettings'], (res) => {
    const s = res?.gbfNavSettings || {};
    const transOn = s.translationEnabled !== false;
    const autoBlh = s.autoLoadBlhxfy !== false;
    if (!transOn || !autoBlh) {
      chrome.runtime.sendMessage({ type: 'PASSIVE_OBSERVE', payload: { blhxfyMode: 'disabled' } }).catch(() => {});
      return;
    }

    const injectLoader = () => {
      const parent = document.head || document.documentElement;
      if (!parent) { setTimeout(injectLoader, 20); return; }
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('blhxfy_loader.js');
      script.dataset.blhxfyUrl = chrome.runtime.getURL('vendor/blhxfy.user.js');
      script.onload = () => script.remove();
      parent.appendChild(script);
    };
    injectLoader();
  });
})();
