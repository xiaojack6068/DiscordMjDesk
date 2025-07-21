// app/core/AppActions.js
const { app, dialog } = require('electron');
const log = require('electron-log');

class AppActions {
    /**
     * 退出应用
     * @returns {void}
     */
    static appQuit(mainWindow) {
        // TODO 退出应用之前发送退出信号给服务端
        // sendQuitSignalToServer();

        log.info('应用程序已退出');
        app.quit();
    }

    /**
     * 打开设置
     */
    static appOpenSettings() {
        openSettings();
    }

    /**
     * 开启开发者模式
     */
    static appEnableDevTools() {
        enableDevTools();
    }
}

module.exports = { AppActions };
