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
            resizable: false,           // 禁用调整大小
            minimizable: false,         // 禁用最小化
            maximizable: false,         // 禁用最大化
            fullscreenable: false,      // 禁用全屏
            closable: true,             // 保留关闭功能
            skipTaskbar: false,         // 在任务栏中显示独立图标
            icon: options.icon || path.join(__dirname, '..', '..', 'app', 'icons', 'icon.png'),
            webPreferences: {
                nodeIntegration: false,
                contextIsolation: true,
                enableRemoteModule: false,
                webSecurity: false,         // 禁用Web安全（允许不安全的SSL）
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
        
        // 强制禁用窗口控制按钮（除了关闭）
        windowOptions.minimizable = false;
        windowOptions.maximizable = false;
        windowOptions.fullscreenable = false;
        
        // 确保在任务栏显示
        windowOptions.skipTaskbar = false;

        const modalWindow = new BrowserWindow(windowOptions);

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
            log.info('模态窗口已显示:', url);
        });

        // 窗口关闭时清理
        modalWindow.on('closed', () => {
            this.modalWindows.delete(modalWindow);
            log.info('模态窗口已关闭');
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

        // 页面加载完成后更新标题
        modalWindow.webContents.on('did-finish-load', () => {
            setWindowTitle();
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