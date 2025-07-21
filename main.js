// Modules to control application life and create native browser window
const { app, BrowserWindow } = require('electron')
const { log } = require('node:console')
const path = require('node:path')
const os = require('os')

// 设置缓存路径到项目根目录下的 cache 文件夹
const userDataPath = path.join(__dirname, 'cache', 'userdata')
const cachePath = path.join(__dirname, 'cache', 'cache')
log("用户数据路径:", userDataPath)
log("缓存路径:", cachePath)

// 设置应用数据和缓存路径
app.setPath('userData', userDataPath)
app.setPath('cache', cachePath)


function createWindow () {
  // 创建浏览器窗口
  const mainWindow = new BrowserWindow({
    width: 800,
    height: 600,
    icon: path.join(__dirname, 'app', 'icons/icon.png'), // 跨平台推荐用png
    webPreferences: {
      preload: path.join(__dirname, 'app', 'js', 'communt', 'renderer.js'),
      // 添加缓存相关配置
      nodeIntegration: false,
      contextIsolation: true
    }
  })

  // 加载主页面 index.html  
  mainWindow.loadFile(path.join(__dirname, 'app', 'index.html'))

  // 打开开发者工具 开发时使用
  // mainWindow.webContents.openDevTools()
}

// 当 Electron 完成初始化并准备好创建浏览器窗口时，调用此方法
// 一些 API 只能在事件发生后使用
app.whenReady().then(() => {
  createWindow()

  app.on('activate', function () {
    // 在 macOS 上，当点击 dock 图标且没有其他窗口打开时，通常会重新创建一个窗口
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

// Quit when all windows are closed, except on macOS. There, it's common
// for applications and their menu bar to stay active until the user quits
// explicitly with Cmd + Q.
// 当所有窗口关闭时，退出应用程序，除了 macOS 上，通常应用程序和菜单栏会保持活动状态，直到用户明确退出
app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit()
})

// In this file you can include the rest of your app's specific main process
// code. You can also put them in separate files and require them here.
// 在这里可以包含应用程序的其余特定主进程代码。您也可以将它们放在单独的文件中，并在需要时在这里 require 它们。
