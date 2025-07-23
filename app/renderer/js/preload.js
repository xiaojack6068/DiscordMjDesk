const { contextBridge, ipcRenderer } = require('electron');

/*
// electron的BrowserWindow设置nodeIntegration为true时，导致页面可以访问node的module影响页面正常模块引入功能，如jQuery
document.addEventListener('DOMNodeInserted', function(event){
  // 页面内容加载之前需要引入的一些代码
  if (document.head && !document.getElementById('module')) {
    var script = document.createElement('script');
    script.setAttribute('id', 'module');
    script.innerHTML = "if (typeof module === 'object') {window.module = module; module = undefined;}"
    document.head.appendChild(script);
  }
});
document.addEventListener('DOMContentLoaded', function(event) {
  // 页面内容加载之后需要引入的一些操作
  var script = document.createElement('script');
  script.innerHTML = `if (window.module) module = window.module;`
  document.body.appendChild(script);
})



// All the Node.js APIs are available in the preload process.
// It has the same sandbox as a Chrome extension.
window.addEventListener('DOMContentLoaded', () => {
  const replaceText = (selector, text) => {
    const element = document.getElementById(selector)
    if (element) element.innerText = text
  }

  for (const dependency of ['chrome', 'node', 'electron']) {
    replaceText(`${dependency}-version`, process.versions[dependency])
  }
})

contextBridge.exposeInMainWorld("versions", {
  node: () => process.versions.node,
  chrome: () => process.versions.chrome,
  electron: () => process.versions.electron,
  // We can also expose variables, not just functions
});

contextBridge.exposeInMainWorld("require", require);

*/


// contextBridge.exposeInMainWorld('electronAPI', {
//   login: (authorization) => {
//     if (authorization == null || authorization == '') {

//     }
//     ipcRenderer.send('login', authorization);
//   }
// });

contextBridge.exposeInMainWorld(
  "api", {
    send: (channel, data) => { ipcRenderer.send(channel, data) },
    receive: (channel, func) => { ipcRenderer.on(channel, (event, ...args) => func(...args)) }
  }
);

contextBridge.exposeInMainWorld('electronAPI', {
    buttonClicked: (data) => ipcRenderer.send('button-clicked', data),
      //2.1.8修改
      sendUserActivity: (activityData) => ipcRenderer.send('user-activity', activityData),
      //2.1.8修改
      encryptToken: (token) => ipcRenderer.invoke('encrypt-token', token),
       // 添加新的API用于在系统浏览器中打开链接
       //2.1.8修改
    openInBrowser: (url) => ipcRenderer.send('open-in-browser', url),
});

window.addEventListener('custom-event', (event) => {
  ipcRenderer.send('button-cl', event.detail);
});