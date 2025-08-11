// app/main/ModalWindow.js  模态窗口管理器
// 主要用于在主窗口中打开模态窗口
const { BrowserWindow, ipcMain } = require('electron');
const log = require('electron-log');
const path = require('path');

class ModalWindowManager {
    constructor() {
        this.modalWindows = new Set(); // 跟踪所有打开的模态窗口
        this.setupIpcHandlers();
    }

    /**
     * 创建模态窗口
     * @param {string} url - 要加载的URL
     * @param {BrowserWindow} parentWindow - 父窗口
     * @param {Object} options - 窗口选项
     */
    createModalWindow(url, parentWindow, options = {}) {
        const defaultOptions = {
            width: 1000,
            height: 700,
            parent: parentWindow,
            modal: false,               // 取消模态效果，允许主窗口操作
            show: false,
            resizable: true,            // 默认允许调整大小
            minimizable: true,          // 默认允许最小化
            maximizable: true,          // 默认允许最大化
            fullscreenable: true,       // 默认允许全屏
            closable: true,             // 保留关闭功能
            skipTaskbar: false,         // 在任务栏中显示独立图标
            icon: options.icon || path.join(__dirname, '..', '..', 'app', 'icons', 'icon.png'),
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                enableRemoteModule: false,
                webSecurity: false,         // 禁用Web安全（允许不安全的SSL和token注入）
                sandbox: false,             // 禁用沙盒以避免网络限制
                allowRunningInsecureContent: true,  // 允许不安全内容
                experimentalFeatures: true, // 启用实验性功能
                // SSL相关配置
                additionalArguments: [
                    '--ignore-ssl-errors',
                    '--ignore-certificate-errors',
                    '--ignore-certificate-errors-spki-list',
                    '--disable-web-security',
                    '--allow-running-insecure-content'
                ]
            }
        };

        // 合并用户提供的选项
        const windowOptions = { ...defaultOptions, ...options };

        // 确保parent关系，但取消modal效果
        windowOptions.parent = parentWindow;
        windowOptions.modal = false;

        // 如果是Discord窗口，保留所有控制按钮
        if (url && url.includes('discord.com')) {
            windowOptions.minimizable = true;
            windowOptions.maximizable = true;
            windowOptions.fullscreenable = true;
            windowOptions.resizable = true;
            log.info('Discord窗口启用所有控制按钮');
        } else {
            // 非Discord窗口禁用部分控制按钮
            windowOptions.minimizable = false;
            windowOptions.maximizable = false;
            windowOptions.fullscreenable = false;
        }

        // 确保在任务栏显示
        windowOptions.skipTaskbar = false;

        const modalWindow = new BrowserWindow(windowOptions);

        // 存储token用于注入（如果提供）
        if (options.token) {
            modalWindow.discordToken = options.token;
            log.info('Discord token已存储到窗口实例中');
        }

        // 添加到跟踪集合
        this.modalWindows.add(modalWindow);

        // 设置窗口标题（根据URL动态调整）
        const setWindowTitle = () => {
            try {
                // 获取网页标题
                const title = modalWindow.webContents.getTitle();
                modalWindow.setTitle(title);
            } catch (error) {
                modalWindow.setTitle('Discord使用教程');
            }
        };

        // SSL证书错误处理
        modalWindow.webContents.on('certificate-error', (event, url, error, certificate, callback) => {
            // 忽略SSL证书错误
            event.preventDefault();
            callback(true);
            log.warn('模态窗口忽略SSL证书错误:', { url, error });
        });

        // 网络请求失败处理
        modalWindow.webContents.session.webRequest.onErrorOccurred((details) => {
            if (details.error && (
                details.error.includes('SSL') ||
                details.error.includes('CERTIFICATE') ||
                details.error.includes('CERT') ||
                details.error.includes('TLS')
            )) {
                log.warn('模态窗口SSL/证书错误被忽略:', details);
            }
        });

        // 加载URL
        modalWindow.loadURL(url).then(() => {
            setWindowTitle();
        }).catch(error => {
            log.error('模态窗口加载URL失败:', error);
            // 不立即关闭，给用户机会看到错误页面
            modalWindow.setTitle('连接失败 - Discord');
        });

        // 窗口准备好后显示
        modalWindow.once('ready-to-show', () => {
            modalWindow.show();
            
            // 检查是否开启 devtools
            const openDevTools = process.argv.includes('--devtools');
            if (openDevTools && url.includes('discord.com')) {
                modalWindow.webContents.openDevTools();
                log.info('Discord窗口已打开devtools');
            }
            
            log.info('模态窗口已显示:', url);
        });

        // DOM准备完成后注入token（如果是Discord页面）
        modalWindow.webContents.once('dom-ready', () => {
            if (modalWindow.discordToken && url.includes('discord.com')) {
                this.injectDiscordToken(modalWindow, modalWindow.discordToken);
            }
        });

        // 窗口关闭时清理
        modalWindow.on('closed', () => {
            this.modalWindows.delete(modalWindow);
            log.info('模态窗口已关闭');
            
            // 如果是Discord窗口关闭，直接退出应用
            if (url.includes('discord.com')) {
                log.info('Discord窗口关闭，退出应用');
                const { app } = require('electron');
                app.quit();
            }
        });

        // 阻止新窗口打开
        modalWindow.webContents.setWindowOpenHandler((details) => {
            log.warn('阻止在模态窗口中打开新窗口:', details.url);
            return { action: 'deny' };
        });

        // 处理导航事件，更新窗口标题
        modalWindow.webContents.on('will-navigate', (event, navigationUrl) => {
            log.info('模态窗口导航到:', navigationUrl);
            setWindowTitle();
        });

        // 页面标题变化时更新窗口标题
        modalWindow.webContents.on('page-title-updated', (event, title) => {
            if (title && title.trim()) {
                modalWindow.setTitle(`${title}`);
            }
        });

        // 页面加载完成后更新标题和重新注入token
        modalWindow.webContents.on('did-finish-load', () => {
            setWindowTitle();
            // 如果是Discord页面且有token，重新注入
            if (modalWindow.discordToken && modalWindow.webContents.getURL().includes('discord.com')) {
                setTimeout(() => {
                    this.injectDiscordToken(modalWindow, modalWindow.discordToken);
                }, 1000);
            }
        });

        // 错误处理
        modalWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
            log.error('模态窗口加载失败:', {
                errorCode,
                errorDescription,
                url: validatedURL
            });

            // 对于SSL错误，设置友好的标题
            if (errorDescription.includes('SSL') || errorDescription.includes('CERTIFICATE')) {
                modalWindow.setTitle('SSL连接失败 - Discord');
            }
        });

        return modalWindow;
    }

    /**
     * 注入Discord token到窗口
     * @param {BrowserWindow} window - 目标窗口
     * @param {string} token - Discord token
     */
    injectDiscordToken(window, token) {
        try {
            log.info('开始注入Discord token到窗口...');

            const tokenInjectionScript = `
                // Discord token注入脚本
                (function() {
                    try {
                        const token = '${token.replace(/'/g, "\\'")}'; // 转义单引号
                        console.log('开始注入Discord token...');
                        
                        // 方法1: 注入到localStorage
                        if (typeof localStorage !== 'undefined') {
                            localStorage.setItem('token', '"' + token + '"');
                            console.log('Token已注入到localStorage');
                            
                            // 设置其他相关的localStorage项
                            localStorage.setItem('user_id_cache', '{}');
                            localStorage.setItem('guild_id_cache', '{}');
                        }
                        
                        // 方法2: 注入到sessionStorage
                        if (typeof sessionStorage !== 'undefined') {
                            sessionStorage.setItem('token', '"' + token + '"');
                            console.log('Token已注入到sessionStorage');
                        }
                        
                        // 方法3: 监听Discord的token设置并拦截
                        if (typeof window !== 'undefined') {
                            // 拦截可能的token验证请求
                            const originalFetch = window.fetch;
                            window.fetch = function(...args) {
                                const [url, options] = args;
                                
                                // 如果是Discord API请求，自动添加Authorization头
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
                            
                            console.log('已拦截fetch请求以自动添加Authorization头');
                        }
                        
                        // 方法4: 尝试设置到可能的全局变量
                        if (typeof window !== 'undefined') {
                            window.__DISCORD_TOKEN__ = token;
                            
                            // 监听可能的Discord初始化
                            let checkCount = 0;
                            const checkInterval = setInterval(() => {
                                checkCount++;
                                
                                // 检查是否有Discord的全局对象
                                if (window.webpackChunkdiscord_app || window.__WEBPACK_REQUIRE__) {
                                    console.log('检测到Discord webpack，尝试注入token...');
                                    
                                    try {
                                        // 尝试通过webpack注入
                                        if (window.webpackChunkdiscord_app) {
                                            window.webpackChunkdiscord_app.push([
                                                [Math.random()],
                                                {},
                                                req => {
                                                    for (const id in req.c) {
                                                        try {
                                                            const module = req.c[id].exports;
                                                            if (module?.default?.getToken) {
                                                                module.default.getToken = () => token;
                                                                console.log('已通过webpack注入token');
                                                            }
                                                        } catch (e) {
                                                            // 忽略错误
                                                        }
                                                    }
                                                }
                                            ]);
                                        }
                                    } catch (e) {
                                        console.log('webpack注入失败:', e.message);
                                    }
                                    
                                    clearInterval(checkInterval);
                                } else if (checkCount > 20) {
                                    // 20秒后停止检查
                                    clearInterval(checkInterval);
                                }
                            }, 1000);
                        }
                        
                        // 方法5: 延迟刷新页面以确保token生效
                        setTimeout(() => {
                            console.log('Token注入完成，等待页面加载...');
                            
                            // 检查是否已经登录
                            if (document.body && !document.body.textContent.includes('登录')) {
                                console.log('似乎已经登录，无需刷新');
                                return;
                            }
                            
                            // 如果还在登录页面，刷新页面
                            if (location.pathname === '/login' || document.body?.textContent?.includes('登录')) {
                                console.log('检测到登录页面，刷新以使token生效...');
                                location.reload();
                            }
                        }, 3000);
                        
                    } catch (error) {
                        console.error('Token注入失败:', error);
                    }
                })();
            `;

            window.webContents.executeJavaScript(tokenInjectionScript)
                .then(() => {
                    log.info('Discord token注入脚本执行成功');
                })
                .catch(error => {
                    log.error('Discord token注入失败:', error);
                });

        } catch (error) {
            log.error('注入Discord token时发生错误:', error);
        }
    }

    /**
     * 关闭所有模态窗口
     */
    closeAllModalWindows() {
        this.modalWindows.forEach(window => {
            if (!window.isDestroyed()) {
                window.close();
            }
        });
        this.modalWindows.clear();
        log.info('所有模态窗口已关闭');
    }

    /**
     * 获取当前打开的模态窗口数量
     */
    getModalWindowCount() {
        return this.modalWindows.size;
    }

    /**
     * 设置IPC处理程序
     */
    setupIpcHandlers() {
        // 处理模态窗口打开请求
        ipcMain.on('openModalUrl', (event, url, options = {}) => {
            const senderWindow = BrowserWindow.fromWebContents(event.sender);

            if (url && senderWindow) {
                log.info('收到模态窗口打开请求:', url);

                // 如果传递了token，添加到选项中
                if (options.token) {
                    log.info('检测到token，将注入到Discord页面');
                }

                this.createModalWindow(url, senderWindow, options);
            } else {
                log.warn('无效的模态窗口打开请求:', { url, hasWindow: !!senderWindow });
            }
        });

        // 处理关闭所有模态窗口请求
        ipcMain.on('closeAllModalWindows', () => {
            this.closeAllModalWindows();
        });

        // 处理获取模态窗口数量请求
        ipcMain.handle('getModalWindowCount', () => {
            return this.getModalWindowCount();
        });
    }

    /**
     * 清理所有IPC监听器
     */
    cleanup() {
        ipcMain.removeAllListeners('openModalUrl');
        ipcMain.removeAllListeners('closeAllModalWindows');
        ipcMain.removeHandler('getModalWindowCount');
        this.closeAllModalWindows();
    }
}

// 创建并导出单例实例
module.exports = new ModalWindowManager();
