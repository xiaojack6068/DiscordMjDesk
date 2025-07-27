// Modules to control application life and create native browser window
const {app, BrowserWindow, Menu, screen, ipcMain, shell, dialog, globalShortcut} = require('electron')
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
// Discord窗口引用
let discordWindow = null
// 应用状态
let appState = {
    isDiscordActive: false, // 是否已进入Discord界面
    mainWindowHidden: false // 主窗口是否已隐藏
}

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
            session: customSession, // 使用独立会话
            userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/90.0.4430.212 Safari/537.36'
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
    TrayClass.createTray(mainWindow, appState, () => discordWindow);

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

    // 安全的token处理
    ipcMain.handle('secure-set-token', async (event, tokenData) => {
        try {
            // 验证token数据格式
            if (!tokenData || typeof tokenData !== 'object') {
                throw new Error('无效的token数据格式');
            }

            // 验证必要字段
            if (!tokenData.access_token || !tokenData.user_info) {
                throw new Error('缺少必要的token字段');
            }

            // 安全存储token到主进程（避免在渲染进程中暴露）
            global.discordAuthData = {
                access_token: tokenData.access_token,
                user_info: tokenData.user_info,
                timestamp: tokenData.timestamp || Date.now(),
                expires_at: Date.now() + (3600 * 1000) // 1小时后过期
            };

            log.info('Discord token已安全存储到主进程');
            log.info('用户信息:', tokenData.user_info.username);

            return {
                success: true,
                message: 'Token已安全存储'
            };
        } catch (error) {
            log.error('Token存储失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 获取存储的token（用于验证）
    ipcMain.handle('secure-get-token', async (event) => {
        try {
            if (!global.discordAuthData) {
                return {
                    success: false,
                    error: '未找到token数据'
                };
            }

            // 检查token是否过期
            if (Date.now() > global.discordAuthData.expires_at) {
                delete global.discordAuthData;
                return {
                    success: false,
                    error: 'Token已过期'
                };
            }

            return {
                success: true,
                user_info: global.discordAuthData.user_info,
                timestamp: global.discordAuthData.timestamp
            };
        } catch (error) {
            log.error('Token获取失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 清除token
    ipcMain.handle('secure-clear-token', async (event) => {
        try {
            delete global.discordAuthData;
            log.info('Token已清除');
            return {
                success: true,
                message: 'Token已清除'
            };
        } catch (error) {
            log.error('Token清除失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 启动Discord应用
    ipcMain.handle('launch-discord-app', async (event, options = {}) => {
        try {
            // 验证是否有有效的token
            if (!global.discordAuthData || Date.now() > global.discordAuthData.expires_at) {
                throw new Error('无有效的认证token');
            }

            log.info('启动Discord应用...');
            
            // 创建Discord应用窗口或打开Discord网页版
            const discordUrl = options.url || 'https://discord.com/app';
            const discordToken = options.token || global.discordAuthData.access_token;
            
            // 获取主窗口的大小和位置
            const mainWindowBounds = mainWindow.getBounds();
            
            // 使用模态窗口管理器打开Discord，并配置token注入
            discordWindow = modalWindowManager.createModalWindow(discordUrl, mainWindow, {
                width: mainWindowBounds.width,  // 使用主窗口宽度
                height: mainWindowBounds.height, // 使用主窗口高度
                x: mainWindowBounds.x,          // 使用主窗口X位置
                y: mainWindowBounds.y,          // 使用主窗口Y位置
                resizable: true,
                token: discordToken, // 传递token用于注入（由ModalWindow处理）
                webPreferences: {
                    nodeIntegration: false,
                    contextIsolation: true,
                    webSecurity: false, // 允许token注入
                    sandbox: false
                }
            });

            if (discordWindow) {
                // 更新应用状态
                appState.isDiscordActive = true;
                
                // 监听Discord窗口关闭事件
                discordWindow.on('closed', () => {
                    appState.isDiscordActive = false;
                    appState.mainWindowHidden = false;
                    discordWindow = null;
                    log.info('Discord窗口关闭，应用状态已重置');
                });
                
                log.info('Discord应用窗口已创建，token将由模态窗口管理器注入');
                log.info(`Discord窗口大小: ${mainWindowBounds.width}x${mainWindowBounds.height}`);
                
                return {
                    success: true,
                    message: 'Discord应用已启动，token已注入'
                };
            } else {
                throw new Error('Discord窗口创建失败');
            }
        } catch (error) {
            log.error('Discord应用启动失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 在主窗口中加载Discord
    ipcMain.handle('load-discord-in-main-window', async (event, options = {}) => {
        try {
            // 验证是否有有效的token
            if (!global.discordAuthData || Date.now() > global.discordAuthData.expires_at) {
                throw new Error('无有效的认证token');
            }

            log.info('在主窗口中加载Discord...');
            
            const discordUrl = options.url || 'https://discord.com/app';
            const discordToken = options.token || global.discordAuthData.access_token;
            
            // 在主窗口加载完成后注入token
            mainWindow.webContents.once('dom-ready', () => {
                const tokenInjectionScript = `
                    // Discord token注入脚本
                    (function() {
                        try {
                            const token = '${discordToken.replace(/'/g, "\\'")}';
                            console.log('开始在主窗口注入Discord token...');
                            
                            // 注入到localStorage
                            if (typeof localStorage !== 'undefined') {
                                localStorage.setItem('token', '"' + token + '"');
                                console.log('Token已注入到localStorage');
                            }
                            
                            // 注入到sessionStorage
                            if (typeof sessionStorage !== 'undefined') {
                                sessionStorage.setItem('token', '"' + token + '"');
                                console.log('Token已注入到sessionStorage');
                            }
                            
                            // 拦截fetch请求
                            const originalFetch = window.fetch;
                            window.fetch = function(...args) {
                                const [url, options] = args;
                                
                                if (url && typeof url === 'string' && url.includes('discord.com/api')) {
                                    const headers = new Headers(options?.headers || {});
                                    if (!headers.has('Authorization')) {
                                        headers.set('Authorization', token);
                                    }
                                    
                                    const newOptions = {
                                        ...options,
                                        headers: headers
                                    };
                                    
                                    return originalFetch.call(this, url, newOptions);
                                }
                                
                                return originalFetch.apply(this, args);
                            };
                            
                            console.log('主窗口Discord token注入完成');
                        } catch (error) {
                            console.error('主窗口Token注入失败:', error);
                        }
                    })();
                `;
                
                mainWindow.webContents.executeJavaScript(tokenInjectionScript)
                    .then(() => {
                        log.info('主窗口Discord token注入脚本执行成功');
                    })
                    .catch(error => {
                        log.error('主窗口Discord token注入失败:', error);
                    });
            });
            
            // 在主窗口中加载Discord URL
            mainWindow.loadURL(discordUrl)
                .then(() => {
                    log.info('Discord已在主窗口中加载');
                })
                .catch(error => {
                    log.error('主窗口加载Discord失败:', error);
                    throw error;
                });
            
            return {
                success: true,
                message: 'Discord已在主窗口中加载'
            };
            
        } catch (error) {
            log.error('在主窗口中加载Discord失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 隐藏主窗口
    ipcMain.handle('hide-main-window', async (event) => {
        try {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.hide();
                appState.mainWindowHidden = true;
                log.info('主窗口已隐藏');
                return {
                    success: true,
                    message: '主窗口已隐藏'
                };
            } else {
                throw new Error('主窗口不可用');
            }
        } catch (error) {
            log.error('隐藏主窗口失败:', error);
            return {
                success: false,
                error: error.message
            };
        }
    });

    // 显示主窗口
    ipcMain.handle('show-main-window', async (event) => {
        try {
            if (mainWindow && !mainWindow.isDestroyed()) {
                mainWindow.show();
                mainWindow.focus();
                appState.mainWindowHidden = false;
                log.info('主窗口已显示');
                return {
                    success: true,
                    message: '主窗口已显示'
                };
            } else {
                throw new Error('主窗口不可用');
            }
        } catch (error) {
            log.error('显示主窗口失败:', error);
            return {
                success: false,
                error: error.message
            };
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

    // 快捷键 Ctr+R 刷新页面
    const isMacOS = process.platform === 'darwin';
    const refreshShortcut = isMacOS ? 'Command+R' : 'Control+R';

    globalShortcut.register(refreshShortcut, () => {
        // 当快捷键被按下时，刷新页面
        if (mainWindow) {
            mainWindow.webContents.reload();
        }
    });

    // macOS 系统规范：当应用程序处于活动状态时，点击 dock 图标时，会重新创建一个窗口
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
