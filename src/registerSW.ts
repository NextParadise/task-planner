/** 检测是否运行在 Electron 环境 */
function isElectronRuntime() {
  return (
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('electron')
  );
}

export function registerSW() {
  // Electron 通过 file:// 加载，不支持 service worker，直接跳过
  if (isElectronRuntime()) return;

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js');
    });
  }
}
