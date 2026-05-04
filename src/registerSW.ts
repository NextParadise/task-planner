/** 检测是否运行在 Electron 环境 */
function isElectronRuntime() {
  return (
    typeof navigator !== 'undefined' &&
    navigator.userAgent.toLowerCase().includes('electron')
  );
}

export function registerSW() {
  // Electron 或 file:// 协议下不注册 SW
  if (isElectronRuntime()) return;
  if (typeof window !== 'undefined' && window.location.protocol === 'file:') return;

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('/sw.js');
    });
  }
}
