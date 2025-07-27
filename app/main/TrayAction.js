'use strict';
// 引入模块
const { Menu, Tray, nativeImage, shell, BrowserWindow } = require('electron');
const path = require('node:path');
const { APP_NAME } = require('../config/config');
const { AppActions } = require('./AppAction');

// 设置托盘图标路径
const trayImagePath =  nativeImage.createFromPath(path.join(
    __dirname,
    '..',
    'assets',
    'tray.png',
)).resize({ width: 16 });

/**
 * 创建系统托盘图标和菜单
 * @class TrayClass
 * @param {BrowserWindow} win 主窗口对象
 * @param {Object} appState 应用状态对象
 * @param {Function} getDiscordWindow 获取Discord窗口的函数
 */
class TrayClass {
    /**
     * 创建系统托盘图标和菜单
     * @param {BrowserWindow} win 主窗口对象
     * @param {Object} appState 应用状态对象
     * @param {Function} getDiscordWindow 获取Discord窗口的函数
     * @returns 返回创建的托盘对象
     */
    static createTray(win, appState, getDiscordWindow) {
        // 创建托盘图标
        const tray = new Tray(trayImagePath);

        // 设置图标提示
        tray.setToolTip(APP_NAME);

        // 点击图标智能控制当前活动窗口
        tray.on('click', () => {
            if (appState.isDiscordActive) {
                // 如果Discord界面激活，控制Discord窗口
                const discordWin = getDiscordWindow();
                if (discordWin && !discordWin.isDestroyed()) {
                    if (discordWin.isVisible()) {
                        discordWin.hide();
                    } else {
                        discordWin.show();
                        discordWin.focus();
                    }
                }
            } else {
                // 如果没有Discord界面，控制主窗口
                if (win.isVisible()) {
                    win.hide();
                } else {
                    win.show();
                    win.focus();
                }
            }
        });

        // 创建菜单
        const menu = Menu.buildFromTemplate([
            {
                label: `${APP_NAME}`,
                icon: trayImagePath,
                enabled: false,
            },
            { type: 'separator' },
            {
                label: 'Check Update',
                click: () => {
                    // 这里可以集成你的更新逻辑
                    shell.openExternal('https://discord.com/download');
                }
            },
            {
                label: 'Help',
                click: () => shell.openExternal('https://discord.com/')
            },
            {
                label: 'About',
                click: () => {
                    shell.openExternal('https://discord.com/about');
                }
            },
            { type: 'separator' },
            {
                label: `Quit ${APP_NAME}`,
                click: () => AppActions.appQuit(),
            },
        ]);

        // 设置托盘菜单
        tray.setContextMenu(menu);

        return tray;
    }
}

module.exports = { TrayClass };

