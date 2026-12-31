/**
 * Plot detector v2.0.5 —— SillyTavern 原生扩展轻量引导入口 (index.js)
 * 作用说明：
 *   1. 作为酒馆 `import()` 动态加载的超轻量 ES Module 入口（仅约 2KB，且不使用顶层 await 规避 Safari WebKit 动态模块锁死 Bug），
 *      彻底解决 iOS Safari / 4G 移动网络下加载超大模块时报 `TypeError: Importing a module script failed.` 的问题；
 *   2. 自动定位同目录下的完整主引擎 `core.js`，通过原生 <script> 标签带失败自动重试（最多 3 次）稳妥挂载全部功能。
 */
const PD_VERSION = "2.0.5";
const CORE_URL = new URL("./core.js", import.meta.url).href;

function loadCoreScriptWithRetry(maxRetries = 3) {
  let attempt = 0;

  const tryLoad = () => {
    attempt += 1;
    const oldTag = document.getElementById("pd-core-runtime-script");
    if (oldTag) oldTag.remove();

    const script = document.createElement("script");
    script.id = "pd-core-runtime-script";
    script.async = true;
    const sep = CORE_URL.includes("?") ? "&" : "?";
    script.src = attempt === 1
      ? `${CORE_URL}${sep}v=${PD_VERSION}`
      : `${CORE_URL}${sep}v=${PD_VERSION}&retry=${attempt}_${Date.now()}`;

    script.onerror = () => {
      script.remove();
      if (attempt < maxRetries) {
        setTimeout(tryLoad, 500 * attempt);
      } else {
        const msg = "[Plot detector v2.0.5] 主脚本 core.js 加载失败，请确认 GitHub 仓库根目录下同时包含 manifest.json、index.js、core.js、style.css 四个文件。";
        console.error(msg);
        if (globalThis.toastr?.error) globalThis.toastr.error(msg);
      }
    };

    (document.head || document.documentElement || document.body).appendChild(script);
  };

  tryLoad();
}

loadCoreScriptWithRetry(3);
