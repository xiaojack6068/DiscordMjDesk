// Modules to control application life and create native browser window
const {app, BrowserWindow, Menu} = require('electron')
const log = require('electron-log')
const path = require('node:path')
const os = require('os')
const {TrayClass} = require('./app/main/TrayAction');
const {AppActions} = require('./app/main/AppAction');
require('./app/main/processListeners'); // 异常监听、信号监听

// 导入应用配置
const {
    APP_ICON,
} = require('./app/config/config');

// 资源路径配置
const USER_DATA_PATH = path.join(__dirname, 'cache', 'userdata');
const CACHE_PATH = path.join(__dirname, 'cache', 'cache');
const PRELOAD_PATH = path.join(__dirname, 'app', 'js', 'communt', 'renderer.js');
const INDEX_HTML_PATH = path.join(__dirname, 'app', 'renderer', 'index.html');

log.info('--------------------------------')

log.info('OS：', os.platform());
log.info('当前用户：', os.userInfo().username);
log.info('CACHE_PATH：', CACHE_PATH);
log.info('USER_DATA_PATH：', USER_DATA_PATH);

// 设置应用数据和缓存路径
app.setPath('userData', USER_DATA_PATH)
app.setPath('cache', CACHE_PATH)

// 获取配置
const openDevTools = process.argv.includes('--devtools');

function createWindow() {
    // 创建浏览器窗口
    const mainWindow = new BrowserWindow({
        width: 800, height: 600, icon: APP_ICON, // 跨平台推荐用png
        webPreferences: {
            preload: PRELOAD_PATH, // 添加缓存相关配置
            nodeIntegration: false, contextIsolation: true
        }
    })

    // 加载主页面 index.html
    mainWindow.loadFile(INDEX_HTML_PATH)

    // 创建系统托盘图标
    TrayClass.createTray(mainWindow);

    // 打开开发者工具
    if (openDevTools) {
        mainWindow.webContents.openDevTools();
    }
}

// 当 Electron 完成初始化并准备好创建浏览器窗口时，调用此方法
// 一些 API 只能在事件发生后使用
app.whenReady().then(() => {
    // 禁用菜单栏
    Menu.setApplicationMenu(null);
    // 创建窗口
    createWindow()

    app.on('activate', function () {
        // 在 macOS 上，当点击 dock 图标且没有其他窗口打开时，通常会重新创建一个窗口
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
})


// 当所有窗口关闭时，退出应用程序，除了 macOS 上，通常应用程序和菜单栏会保持活动状态，直到用户明确退出
app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') AppActions.appQuit();
})


// 在这里可以包含应用程序的其余特定主进程代码。您也可以将它们放在单独的文件中，并在需要时在这里 require 它们。
