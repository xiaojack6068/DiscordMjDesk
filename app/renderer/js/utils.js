/**
 * 公共工具函数模块
 * 包含各个模块可能共用的工具函数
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

// 消息提示工具
const messageHelper = {
  // 显示错误消息
  error: function(message) {
    if (window.layer) {
      layer.msg(message, { icon: 2 });
    } else {
      alert(message);
    }
    console.error(`❌ 错误: ${message}`);
  },
  
  // 显示成功消息
  success: function(message) {
    if (window.layer) {
      layer.msg(message, { icon: 1 });
    } else {
      alert(message);
    }
    console.log(`✅ 成功: ${message}`);
  },
  
  // 显示警告消息
  warn: function(message) {
    if (window.layer) {
      layer.msg(message, { icon: 0 });
    } else {
      alert(message);
    }
    console.warn(`⚠️ 警告: ${message}`);
  },
  
  // 显示提示消息
  info: function(message) {
    if (window.layer) {
      layer.msg(message, { icon: 6 });
    } else {
      alert(message);
    }
    console.log(`ℹ️ 提示: ${message}`);
  }
};

// 本地存储工具
const storageHelper = {
  // 保存数据到本地存储
  save: function(key, value, expiresInMs = null) {
    try {
      const item = {
        value: value,
        timestamp: Date.now()
      };
      
      if (expiresInMs !== null) {
        item.expires = Date.now() + expiresInMs;
      }
      
      localStorage.setItem(key, JSON.stringify(item));
      return true;
    } catch (error) {
      console.error(`❌ 保存数据失败: ${key}`, error);
      return false;
    }
  },
  
  // 从本地存储获取数据
  get: function(key, defaultValue = null) {
    try {
      const itemStr = localStorage.getItem(key);
      
      if (!itemStr) {
        return defaultValue;
      }
      
      const item = JSON.parse(itemStr);
      
      // 检查是否过期
      if (item.expires && Date.now() > item.expires) {
        localStorage.removeItem(key);
        return defaultValue;
      }
      
      return item.value;
    } catch (error) {
      console.error(`❌ 获取数据失败: ${key}`, error);
      return defaultValue;
    }
  },
  
  // 删除本地存储中的数据
  remove: function(key) {
    try {
      localStorage.removeItem(key);
      return true;
    } catch (error) {
      console.error(`❌ 删除数据失败: ${key}`, error);
      return false;
    }
  },
  
  // 清空本地存储
  clear: function() {
    try {
      localStorage.clear();
      return true;
    } catch (error) {
      console.error('❌ 清空数据失败', error);
      return false;
    }
  }
};

// 导出工具模块
window.utils = {
  ipc: ipcHelper,
  message: messageHelper,
  storage: storageHelper,
  // 添加日志工具
  logger: {
    // 记录链接点击
    logLinkClick: function(source, url, options = {}) {
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0]; // 获取时分秒
      console.log(`[${timestamp}][${source}] 链接点击: ${url}`, options);
      
      // 存储点击历史到会话存储
      try {
        const history = JSON.parse(sessionStorage.getItem('linkClickHistory') || '[]');
        history.push({
          timestamp: Date.now(),
          source,
          url,
          options
        });
        // 只保留最近20条记录
        while (history.length > 20) history.shift();
        sessionStorage.setItem('linkClickHistory', JSON.stringify(history));
      } catch (e) { /* 忽略存储错误 */ }
    },
    
    // 获取链接点击历史
    getLinkHistory: function() {
      try {
        return JSON.parse(sessionStorage.getItem('linkClickHistory') || '[]');
      } catch (e) {
        return [];
      }
    },
    
    // 清除链接历史
    clearLinkHistory: function() {
      sessionStorage.removeItem('linkClickHistory');
      return true;
    }
  }
}; 