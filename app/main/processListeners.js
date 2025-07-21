// app/main/processListeners.js 异常监听、信号监听
const { AppActions } = require('./AppAction');
const log = require('electron-log');

let shouldQuitApp = false;

// 监听未捕获异常
process.on('uncaughtException', (error) => {
  log.error('Unhandled exception:', error);
  if (!shouldQuitApp) {
    shouldQuitApp = true;
    AppActions.appQuit();
  }
});

// 监听 SIGTERM 信号（优雅关闭）
process.on('SIGTERM', () => {
  log.info('Get SIGTERM signal');
  if (!shouldQuitApp) {
    shouldQuitApp = true;
    AppActions.appQuit();
  }
});

// 监听 SIGINT 信号（Ctrl+C）
process.on('SIGINT', () => {
  log.info('Get SIGINT signal');
  if (!shouldQuitApp) {
    shouldQuitApp = true;
    AppActions.appQuit();
  }
});