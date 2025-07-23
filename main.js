// Modules to control application life and create native browser window
const {app, BrowserWindow, Menu, screen, ipcMain, shell, dialog} = require('electron')
const log = require('electron-log')
const path = require('node:path')
const os = require('os')
const {TrayClass} = require('./app/main/TrayAction');
const {AppActions} = require('./app/main/AppAction');
const modalWindowManager = require('./app/main/ModalWindow');
require('./app/main/processListeners'); // 异常监听、信号监听

// 资源路径配置
const APP_ICON = path.join(__dirname, 'app', 'icons', 'icon_bom.png'); // 图标路径
const USER_DATA_PATH = path.join(__dirname, 'cache', 'userdata');
const CACHE_PATH = path.join(__dirname, 'cache', 'cache');
const PRELOAD_PATH = path.join(__dirname, 'app', 'main', 'preload.js');
const INDEX_HTML_PATH = path.join(__dirname, 'app', 'renderer', 'index.html');

// 打印环境信息
log.info('----------环境检测----------')
log.info('App name：', app.getName());
log.info('App version：', app.getVersion());
log.info('Running OS：', os.platform());
log.info('Electron version：', process.versions.electron);
log.info('Node version：', process.versions.node);
log.info('App starting ......')

// 设置应用数据和缓存路径
app.setPath('userData', USER_DATA_PATH)
app.setPath('cache', CACHE_PATH)

// 获取配置
const openDevTools = process.argv.includes('--devtools');

// 自定义会话
let customSession = null
// 主窗口引用
let mainWindow = null 

function createWindow() {
    // 获取屏幕尺寸
    const primaryDisplay = screen.getPrimaryDisplay();
    const {width, height} = primaryDisplay.workAreaSize;

    // 设置监听器最大数量
    app.setMaxListeners(20)

    // 创建浏览器窗口
    mainWindow = new BrowserWindow({
        allowFileAccess: true, // 允许文件访问
        allowRunningInsecureContent: true, // 允许不安全内容（如混合内容）
        width: width * 0.9,
        height: height * 0.9,
        minWidth: 820,
        minHeight: 600,
        icon: APP_ICON, // 跨平台推荐用png
        // frame: false,
        webPreferences: {
            preload: PRELOAD_PATH, // 预加载脚本
            nodeIntegration: true, // 启用 Node.js 集成（自定义标题栏需要）
            contextIsolation: false, // 关闭上下文隔离（与 nodeIntegration: true 配合）
            sandbox: false, // 禁用沙盒
            webSecurity: false, // 禁用 Web 安全
            enableRemoteModule: true, // 启用远程模块（自定义标题栏可能需要）
            disableWebSecurity: true, // 禁用安全策略
            webAuthn: "disabled", // 禁用 webauthn
            session: customSession // 使用独立会话
        }
    })

    // 加载主页面 index.html
    mainWindow.loadFile(INDEX_HTML_PATH)

    // 主窗口关闭确认
    mainWindow.on('close', (event) => {
        // 退出应用
        AppActions.appQuit();
    });

    // 创建系统托盘图标
    TrayClass.createTray(mainWindow);

    // 添加 IPC 事件监听器
    ipcMain.on('window-minimize', () => {
        mainWindow.minimize();
    });

    ipcMain.on('window-maximize', () => {
        if (mainWindow.isMaximized()) {
            mainWindow.unmaximize();
        } else {
            mainWindow.maximize();
        }
    });

    ipcMain.on('window-close', () => {
        mainWindow.close();
    });

    ipcMain.on('openImgUrl', (event, url) => {
        if (url) {
            shell.openExternal(url);
        }
    });

    // 打开开发者工具
    if (openDevTools) {
        mainWindow.webContents.openDevTools();
    }

    return mainWindow;
}

// 当 Electron 完成初始化并准备好创建浏览器窗口时，调用此方法
// 一些 API 只能在事件发生后使用
// 在 app.whenReady() 里面，会在应用启动时设置一次，不会重复执行
app.whenReady().then(() => {
    // macOS 系统规范：必须要设置菜单栏，否则会报错
    if (process.platform === 'darwin') {
        // 创建 macOS 系统规范菜单
        const template = [
            {
                label: "Edit",
                submenu: [
                    {label: "Undo", accelerator: "CmdOrCtrl+Z", selector: "undo:"},
                    {label: "Redo", accelerator: "Shift+CmdOrCtrl+Z", selector: "redo:"},
                    {type: "separator"},
                    {label: "Cut", accelerator: "CmdOrCtrl+X", selector: "cut:"},
                    {label: "Copy", accelerator: "CmdOrCtrl+C", selector: "copy:"},
                    {label: "Paste", accelerator: "CmdOrCtrl+V", selector: "paste:"},
                    {label: "Select All", accelerator: "CmdOrCtrl+A", selector: "selectAll:"}
                ]
            },
        ];

        const menu = Menu.buildFromTemplate(template);
        Menu.setApplicationMenu(menu);
    } else {
        // Windows/Linux：隐藏菜单栏
        Menu.setApplicationMenu(null);
    }

    // 创建窗口
    createWindow()

    app.on('activate', function () {
        // 在 macOS 上，当点击 dock 图标且没有其他窗口打开时，通常会重新创建一个窗口
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })

})

// 当所有窗口关闭时，退出应用程序，除了 macOS 上，通常应用程序和菜单栏会保持活动状态，直到用户明确退出
app.on('window-all-closed', function () {
    if (process.platform !== 'darwin') {
        modalWindowManager.cleanup(); // 清理模态窗口管理器
        AppActions.appQuit();
    }
})

// 应用退出前清理
app.on('before-quit', () => {
    modalWindowManager.cleanup();
})

// 在这里可以包含应用程序的其余特定主进程代码。您也可以将它们放在单独的文件中，并在需要时在这里 require 它们。
