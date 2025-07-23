# ModalWindow 模态窗口模块

这是一个用于管理 Electron 应用中模态窗口的封装模块。

## 特性

- ✅ 真正的模态效果（主窗口无法操作）
- ✅ 自动窗口管理和清理
- ✅ 支持自定义窗口选项
- ✅ 安全的沙盒环境
- ✅ 错误处理和日志记录
- ✅ IPC 通信封装

## 在主进程中使用

### 引入模块
```javascript
const {modalWindowManager} = require('./app/main/ModalWindow');
```

### 手动创建模态窗口
```javascript
const modalWindow = modalWindowManager.createModalWindow(
    'https://example.com',
    mainWindow,
    {
        width: 800,
        height: 600,
        resizable: true
    }
);
```

### 管理模态窗口
```javascript
// 关闭所有模态窗口
modalWindowManager.closeAllModalWindows();

// 获取当前模态窗口数量
const count = modalWindowManager.getModalWindowCount();

// 清理模块（应用退出时）
modalWindowManager.cleanup();
```

## 在渲染进程中使用

### 通过链接自动打开
```html
<!-- 基本用法 -->
<a href="https://example.com">打开链接</a>

<!-- 自定义窗口大小 -->
<a href="https://example.com" 
   data-modal-width="800" 
   data-modal-height="600">
   自定义大小
</a>

<!-- 禁用窗口调整大小 -->
<a href="https://example.com" 
   data-modal-resizable="false">
   固定大小窗口
</a>
```

### 通过 JavaScript API
```javascript
// 打开模态窗口
window.electronAPI.modal.open('https://example.com', {
    width: 1200,
    height: 800,
    resizable: true
});

// 关闭所有模态窗口
window.electronAPI.modal.closeAll();

// 获取模态窗口数量
const count = await window.electronAPI.modal.getCount();
console.log(`当前有 ${count} 个模态窗口`);
```

### 其他可用的 API
```javascript
// 窗口控制
window.electronAPI.window.minimize();
window.electronAPI.window.maximize();
window.electronAPI.window.close();

// 外部链接（在系统浏览器中打开）
window.electronAPI.openUrl('https://example.com');

// 日志记录
window.electronAPI.utils.log.info('信息消息');
window.electronAPI.utils.log.warn('警告消息');
window.electronAPI.utils.log.error('错误消息');
```

## 配置选项

### 模态窗口选项
```javascript
const options = {
    width: 1000,           // 窗口宽度
    height: 700,           // 窗口高度
    resizable: true,       // 是否可调整大小
    minimizable: false,    // 是否可最小化
    maximizable: false,    // 是否可最大化
    alwaysOnTop: false,    // 是否置顶
    // ... 其他 BrowserWindow 选项
};
```

## 安全考虑

- 模态窗口默认启用沙盒模式
- 禁用 Node.js 集成
- 启用上下文隔离
- 阻止在模态窗口中打开新窗口

## 错误处理

模块会自动处理以下情况：
- URL 加载失败
- 窗口创建失败
- 模态窗口异常关闭
- 网络连接问题

所有错误都会记录到 electron-log 中。

## 最佳实践

1. **应用退出时清理**：
   ```javascript
   app.on('before-quit', () => {
       modalWindowManager.cleanup();
   });
   ```

2. **主窗口关闭时处理**：
   ```javascript
   mainWindow.on('close', (event) => {
       modalWindowManager.closeAllModalWindows();
       // ... 其他清理工作
   });
   ```

3. **错误处理**：
   ```javascript
   try {
       modalWindowManager.createModalWindow(url, parent);
   } catch (error) {
       console.error('创建模态窗口失败:', error);
   }
   ``` 