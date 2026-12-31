/**
 * Plot detector v2.0.5 —— SillyTavern 原生扩展轻量引导入口 (index.js)
 * 作用说明：
 *   1. 作为酒馆 `import()` 动态加载的超轻量 ES Module 入口（仅约 2KB，无顶层 await），
 *      规避移动端 iOS Safari / 4G 网络下加载超大模块时报 `TypeError: Importing a module script failed.`；
 *   2. 带防并发重复挂载锁与失败自动重试（最多 3 次），稳妥加载同目录下的完整主引擎 `core.js`。
 */
const PD_VERSION = "2.0.5";
const CORE_URL = new URL("./core.js", import.meta.url).href;

function bootPlotDetectorCore(maxRetries = 3) {
  if (globalThis.__pdCoreLoadingLock) return;
  globalThis.__pdCoreLoadingLock = true;

  let attempt = 0;
  const tryLoad = () => {
    attempt += 1;
    try { globalThis.__pdCleanup?.(); } catch {}
    const oldTag = document.getElementById("pd-core-runtime-script");
    if (oldTag) oldTag.remove();

    const script = document.createElement("script");
    script.id = "pd-core-runtime-script";
    script.async = true;
    const sep = CORE_URL.includes("?") ? "&" : "?";
    script.src = attempt === 1
      ? `${CORE_URL}${sep}v=${PD_VERSION}`
      : `${CORE_URL}${sep}v=${PD_VERSION}&retry=${attempt}_${Date.now()}`;

    script.onload = () => {
      globalThis.__pdCoreLoadingLock = false;
    };
    script.onerror = () => {
      script.remove();
      if (attempt < maxRetries) {
        setTimeout(tryLoad, 450 * attempt);
      } else {
        globalThis.__pdCoreLoadingLock = false;
        const msg = "[Plot detector v2.0.5] 主脚本 core.js 加载失败，请确认 GitHub 仓库根目录下同时包含 manifest.json、index.js、core.js、style.css 四个文件。";
        console.error(msg);
        if (globalThis.toastr?.error) globalThis.toastr.error(msg);
      }
    };

    const mountRoot = document.head || document.documentElement || document.body;
    if (mountRoot) {
      mountRoot.appendChild(script);
    } else {
      document.addEventListener("DOMContentLoaded", () => {
        (document.head || document.documentElement || document.body)?.appendChild(script);
      }, { once: true });
    }
  };

  tryLoad();
}

bootPlotDetectorCore(3);
