/**
 * The preload script runs before `index.html` is loaded
 * in the renderer. It has access to web APIs as well as
 * Electron's renderer process modules and some polyfilled
 * Node.js functions.
 *
 * https://www.electronjs.org/docs/latest/tutorial/sandbox
 */
console.log('=== Preload.js 开始执行 ===');

const { contextBridge, ipcRenderer } = require('electron');
const { CustomTitlebar, TitlebarColor } = require('custom-electron-titlebar');
const path = require('path');

console.log('✅ Electron 模块加载成功');
console.log('✅ CustomTitlebar 模块加载成功');
console.log('✅ Path 模块加载成功');

let titleBar = null;

// 等待 DOM 完全加载
window.addEventListener('DOMContentLoaded', () => {
    console.log('🔥 DOM Content Loaded - 开始初始化');

    // 点击事件处理
    document.addEventListener('click', (event) => {
        // 处理背景点击关闭大图
        let bigImg = document.querySelector("#bigImgMen");
        if (event.target && Array.from(event.target.classList).some(cls => cls.includes('backdrop_'))) {
            bigImg && bigImg.remove();
        }

        // 处理链接点击 - 阻止默认行为并通过IPC发送
        if (event.target.tagName === 'A' && event.target.href) {
            event.preventDefault(); // 阻止默认的链接打开行为
            console.log('🔗 点击链接:', event.target.href);

            // 获取链接的自定义属性用于配置模态窗口
            const modalOptions = {
                width: event.target.dataset.modalWidth ? parseInt(event.target.dataset.modalWidth) : 1000,
                height: event.target.dataset.modalHeight ? parseInt(event.target.dataset.modalHeight) : 700,
                resizable: event.target.dataset.modalResizable !== 'false'
            };

            console.log('📤 发送IPC消息: openModalUrl');
            console.log('📋 ipcRenderer 对象:', typeof ipcRenderer);
            ipcRenderer.send('openModalUrl', event.target.href, modalOptions);
            return false; // 确保阻止默认行为
        }

        // 处理打开链接按钮
        if (event.target.id === "openImgUrl" || event.target.innerText === "打开链接") {
            console.log('点击打开链接按钮');
            let urlElement = document.querySelector("#openImgUrl");
            if (urlElement) {
                let url = urlElement.getAttribute("url");
                if (url) {
                    ipcRenderer.send('openImgUrl', url);
                }
            }
        }
    });
});

// 由于 contextIsolation: false，我们可以直接在 window 对象上暴露 API
// 同时也尝试使用 contextBridge 以保持兼容性
const electronAPI = {
    // 标题栏控制
    updateTitle: (title) => {
        if (titleBar) {
            titleBar.updateTitle(title);
        }
    },

    // 获取标题栏实例
    getTitlebar: () => titleBar,

    // 重新初始化标题栏
    reinitTitlebar: () => {
        if (titleBar) {
            titleBar.dispose();
            titleBar = null;
        }
        // 触发重新初始化
        window.dispatchEvent(new Event('DOMContentLoaded'));
    },

    // IPC 通信
    openUrl: (url) => {
        ipcRenderer.send('openImgUrl', url);
    },

    // 安全的token管理
    auth: {
        // 安全设置token
        setToken: async (tokenData) => {
            try {
                return await ipcRenderer.invoke('secure-set-token', tokenData);
            } catch (error) {
                console.error('Token设置失败:', error);
                return { success: false, error: error.message };
            }
        },

        // 获取token
        getToken: async () => {
            try {
                return await ipcRenderer.invoke('secure-get-token');
            } catch (error) {
                console.error('Token获取失败:', error);
                return { success: false, error: error.message };
            }
        },

        // 清除token
        clearToken: async () => {
            try {
                return await ipcRenderer.invoke('secure-clear-token');
            } catch (error) {
                console.error('Token清除失败:', error);
                return { success: false, error: error.message };
            }
        },

        // 启动Discord应用
        launchDiscord: async (options = {}) => {
            try {
                return await ipcRenderer.invoke('launch-discord-app', options);
            } catch (error) {
                console.error('Discord启动失败:', error);
                return { success: false, error: error.message };
            }
        },
        
        // 隐藏主窗口
        hideMainWindow: async () => {
            try {
                return await ipcRenderer.invoke('hide-main-window');
            } catch (error) {
                console.error('隐藏主窗口失败:', error);
                return { success: false, error: error.message };
            }
        },
        
        // 显示主窗口
        showMainWindow: async () => {
            try {
                return await ipcRenderer.invoke('show-main-window');
            } catch (error) {
                console.error('显示主窗口失败:', error);
                return { success: false, error: error.message };
            }
        }
    },

    // 显示mac
    showMac: (callback) => {
        ipcRenderer.on('show-mac', (event, message) => {callback(event, message)})
    },

    // 模态窗口控制
    modal: {
        // 打开模态窗口
        open: (url, options = {}) => {
            console.log('📤 通过API发送IPC消息: openModalUrl', url);
            ipcRenderer.send('openModalUrl', url, options);
        },

        // 关闭所有模态窗口
        closeAll: () => {
            ipcRenderer.send('closeAllModalWindows');
        },

        // 获取模态窗口数量
        getCount: async () => {
            return await ipcRenderer.invoke('getModalWindowCount');
        }
    },

    // 窗口控制
    window: {
        minimize: () => {
            ipcRenderer.send('window-minimize');
        },

        maximize: () => {
            ipcRenderer.send('window-maximize');
        },

        close: () => {
            ipcRenderer.send('window-close');
        }
    },

    // 实用工具
    utils: {
        // 日志记录
        log: {
            info: (message) => console.log('[Renderer]', message),
            error: (message) => console.error('[Renderer]', message),
            warn: (message) => console.warn('[Renderer]', message)
        }
    }
};

// 尝试使用 contextBridge（如果可用）
try {
    contextBridge.exposeInMainWorld('electronAPI', electronAPI);
    console.log('✅ contextBridge API 已暴露');
} catch (error) {
    // 如果 contextBridge 不可用（contextIsolation: false），直接在 window 对象上暴露
    window.electronAPI = electronAPI;
    console.log('✅ window.electronAPI 已暴露（contextIsolation: false 模式）');
}

// 同时暴露 ipcRenderer 供调试使用
window.ipcRenderer = ipcRenderer;

console.log('✅ Preload.js 初始化完成');
