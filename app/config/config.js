// app/config/config.js
const path = require("node:path");

const APP_NAME = 'Discord'; // 应用名称
const APP_VERSION = '1.0.0'; // 应用版本
const APP_AUTHOR = 'Discord'; // 应用作者
const APP_DESCRIPTION = 'Discord'; // 应用描述
const APP_ICON = path.join(__dirname, 'icons', 'icon'); // 图标路径
const APP_BACKGROUND_COLOR = '#000000'; // 背景颜色
const APP_FONT_COLOR = '#000000'; // 字体颜色


module.exports = {
    APP_NAME,
    APP_VERSION,
    APP_AUTHOR,
    APP_DESCRIPTION,
    APP_ICON,
    APP_BACKGROUND_COLOR,
    APP_FONT_COLOR,
};
