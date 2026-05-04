// Electron 主进程
const { app, BrowserWindow, shell } = require('electron');
const path = require('path');

const isDev = !app.isPackaged;

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1100,
    minHeight: 700,
    title: 'Task Planner',
    backgroundColor: '#ffffff',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  // 加载页面
  if (isDev) {
    win.loadURL('http://localhost:5173');
    win.webContents.openDevTools({ mode: 'detach' });
  } else {
    win.loadFile(path.join(__dirname, '../dist/index.html'));
    // TODO: remove before final release, used for debugging packaged white screen
    win.webContents.openDevTools({ mode: 'detach' });
  }

  // 渲染进程错误日志
  win.webContents.on('did-fail-load', (_event, errorCode, errorDescription, validatedURL) => {
    console.error('did-fail-load:', errorCode, errorDescription, validatedURL);
  });
  win.webContents.on('render-process-gone', (_event, details) => {
    console.error('render-process-gone:', details);
  });
  win.webContents.on('unresponsive', () => {
    console.error('renderer unresponsive');
  });

  // 外部链接通过系统浏览器打开，不在窗口内导航
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  // 拦截外部站点导航
  win.webContents.on('will-navigate', (event, url) => {
    const allowedPrefixes = isDev
      ? ['http://localhost:5173', 'devtools://']
      : ['file://', 'devtools://'];
    if (!allowedPrefixes.some((p) => url.startsWith(p))) {
      event.preventDefault();
      if (/^https?:\/\//.test(url)) shell.openExternal(url);
    }
  });
}

app.whenReady().then(createWindow);

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
