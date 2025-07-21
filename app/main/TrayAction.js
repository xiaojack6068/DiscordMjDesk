'use strict';
// 引入模块
const { app, Menu, Tray, nativeImage, shell, BrowserWindow } = require('electron');
const path = require('node:path');
const { APP_NAME } = require('../config/config');
const { AppActions } = require('./appActions');

// -----定义常量-----
/**
 * 托盘图标路径
 * @type {Electron.NativeImage}
 */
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
 */
class TrayClass {
    /**
     * 创建系统托盘图标和菜单
     * @param {BrowserWindow} win 主窗口对象
     * @returns 返回创建的托盘对象
     */
    static createTray(win) {
        // 创建托盘图标
        const tray = new Tray(trayImagePath);

        // 设置图标提示
        tray.setToolTip(APP_NAME);

        // 点击图标显示和隐藏主窗口
        tray.on('click', () => {
            if (win.isVisible()) {
                win.hide();
            } else {
                win.show();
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

