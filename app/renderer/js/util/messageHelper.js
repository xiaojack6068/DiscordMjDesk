/**
 * 统一消息提示工具
 * 提供错误、成功、警告、信息等类型的消息显示
 */

// 消息提示工具
const messageHelper = {
  // 显示错误消息
  error: function(message, options = {}) {
    try {
      // 首先尝试使用layer.js
      if (window.layer && typeof layer.msg === 'function') {
        const layerOptions = {
          icon: 2,
          time: options.time || 3000,
          end: options.callback || null
        };
        layer.msg(message, layerOptions);
      } else {
        // 备用方案：创建DOM消息
        this._showDOMMessage(message, 'error');
        if (options.callback) {
          setTimeout(options.callback, 100);
        }
      }
      console.error(`❌ 错误: ${message}`);
    } catch (e) {
      console.error('显示错误消息失败:', e);
      alert(message);
      if (options.callback) {
        setTimeout(options.callback, 100);
      }
    }
  },
  
  // 显示成功消息
  success: function(message, options = {}) {
    try {
      if (window.layer && typeof layer.msg === 'function') {
        const layerOptions = {
          icon: 1,
          time: options.time || 2000,
          end: options.callback || null
        };
        layer.msg(message, layerOptions);
      } else {
        this._showDOMMessage(message, 'success');
        if (options.callback) {
          setTimeout(options.callback, options.time || 2000);
        }
      }
      console.log(`✅ 成功: ${message}`);
    } catch (e) {
      console.error('显示成功消息失败:', e);
      alert(message);
      if (options.callback) {
        setTimeout(options.callback, 100);
      }
    }
  },
  
  // 显示警告消息
  warn: function(message, options = {}) {
    if (window.layer) {
      layer.msg(message, { 
        icon: 0,
        time: options.time || 3000,
        end: options.callback || null
      });
    } else {
      this._showDOMMessage(message, 'warning');
      if (options.callback) {
        setTimeout(options.callback, options.time || 3000);
      }
    }
    console.warn(`⚠️ 警告: ${message}`);
  },
  
  // 显示提示消息
  info: function(message, options = {}) {
    if (window.layer) {
      layer.msg(message, { 
        icon: 6,
        time: options.time || 3000,
        end: options.callback || null
      });
    } else {
      this._showDOMMessage(message, 'info');
      if (options.callback) {
        setTimeout(options.callback, options.time || 3000);
      }
    }
    console.log(`ℹ️ 提示: ${message}`);
  },

  // 私有方法：创建DOM消息元素
  _showDOMMessage: function(message, type) {
    const existingMsg = document.getElementById('global-message');
    if (existingMsg) existingMsg.remove();
    
    const colors = {
      error: 'rgba(240, 71, 71, 0.9)',
      success: 'rgba(76, 175, 80, 0.9)',
      warning: 'rgba(255, 152, 0, 0.9)',
      info: 'rgba(33, 150, 243, 0.9)'
    };
    
    const msgElement = document.createElement('div');
    msgElement.id = 'global-message';
    msgElement.textContent = message;
    msgElement.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      background-color: ${colors[type] || colors.info};
      color: white;
      border-radius: 4px;
      z-index: 9999;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
      font-size: 14px;
    `;
    
    document.body.appendChild(msgElement);
    
    // 自动消失
    setTimeout(() => {
      if (msgElement && msgElement.parentNode) {
        msgElement.remove();
      }
    }, type === 'success' ? 2000 : 3000);
  },

  // 登录页面专用：错误后聚焦密码输入框
  loginError: function(message) {
    this.error(message, {
      callback: () => {
        const passwordInput = document.getElementById('password');
        if (passwordInput) {
          setTimeout(() => {
            passwordInput.type = 'text'; // 聚焦时显示明文
            passwordInput.focus();
            passwordInput.select();
          }, 100);
        }
      }
    });
  }
};

// 导出到全局
window.messageHelper = messageHelper;