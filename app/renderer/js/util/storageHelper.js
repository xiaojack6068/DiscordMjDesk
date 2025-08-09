/**
 * 本地存储工具
 * 提供带过期时间的本地存储功能
 */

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

// 导出到全局
window.storageHelper = storageHelper;