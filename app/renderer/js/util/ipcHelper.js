/**
 * IPC通信助手工具
 * 封装Electron的IPC通信，提供统一的发送和接收接口
 */

// IPC通信辅助函数
const ipcHelper = {
  // 发送IPC消息并记录日志
  send: function(channel, ...args) {
    if (window.ipcRenderer) {
      console.log(`📤 发送IPC消息: ${channel}`, ...args);
      window.ipcRenderer.send(channel, ...args);
      return true;
    } else {
      console.error(`❌ IPC通信失败: ipcRenderer不可用`);
      return false;
    }
  },
  
  // 发送IPC请求并等待响应
  invoke: async function(channel, ...args) {
    if (window.ipcRenderer) {
      console.log(`📤 发送IPC请求: ${channel}`, ...args);
      try {
        const result = await window.ipcRenderer.invoke(channel, ...args);
        console.log(`📥 收到IPC响应: ${channel}`, result);
        return result;
      } catch (error) {
        console.error(`❌ IPC请求失败: ${channel}`, error);
        throw error;
      }
    } else {
      console.error(`❌ IPC通信失败: ipcRenderer不可用`);
      throw new Error('IPC通信不可用');
    }
  }
};

// 导出到全局
window.ipcHelper = ipcHelper;