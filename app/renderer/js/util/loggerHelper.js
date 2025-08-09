/**
 * 日志记录工具
 * 提供链接点击记录和历史管理功能
 */

// 日志工具
const loggerHelper = {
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
    } catch (e) { 
      console.warn('保存链接历史失败:', e);
    }
  },
  
  // 获取链接点击历史
  getLinkHistory: function() {
    try {
      return JSON.parse(sessionStorage.getItem('linkClickHistory') || '[]');
    } catch (e) {
      console.warn('获取链接历史失败:', e);
      return [];
    }
  },
  
  // 清除链接历史
  clearLinkHistory: function() {
    try {
      sessionStorage.removeItem('linkClickHistory');
      console.log('链接历史已清除');
      return true;
    } catch (e) {
      console.warn('清除链接历史失败:', e);
      return false;
    }
  },

  // 通用日志方法
  log: function(level, message, ...args) {
    const timestamp = new Date().toISOString();
    const logMessage = `[${timestamp}] ${message}`;
    
    switch (level) {
      case 'error':
        console.error(logMessage, ...args);
        break;
      case 'warn':
        console.warn(logMessage, ...args);
        break;
      case 'info':
        console.info(logMessage, ...args);
        break;
      case 'debug':
        console.debug(logMessage, ...args);
        break;
      default:
        console.log(logMessage, ...args);
    }
  },

  // 便捷方法
  error: function(message, ...args) {
    this.log('error', message, ...args);
  },

  warn: function(message, ...args) {
    this.log('warn', message, ...args);
  },

  info: function(message, ...args) {
    this.log('info', message, ...args);
  },

  debug: function(message, ...args) {
    this.log('debug', message, ...args);
  }
};

// 导出到全局
window.loggerHelper = loggerHelper;