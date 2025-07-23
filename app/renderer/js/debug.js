/**
 * 调试工具模块
 * 用于在运行时检查和诊断链接点击问题
 * 
 * 使用方法：
 * 1. 在开发环境引入此脚本
 * 2. 在浏览器控制台调用window.DebugTools中的方法
 */

(function() {
  // 存储原始方法引用
  const originalSend = window.ipcRenderer ? window.ipcRenderer.send : null;
  
  // 计数器
  let modalWindowCount = 0;
  let linkClickCount = 0;
  
  // 拦截IPC消息
  if (originalSend) {
    window.ipcRenderer.send = function(channel, ...args) {
      // 监控模态窗口打开请求
      if (channel === 'openModalUrl') {
        modalWindowCount++;
        console.log(`%c[调试工具] 拦截到模态窗口打开请求 #${modalWindowCount}`, 'background:#ff9; color:#333', {
          url: args[0],
          options: args[1] || {},
          timestamp: new Date().toISOString()
        });
      }
      
      // 调用原始方法
      return originalSend.apply(window.ipcRenderer, [channel, ...args]);
    };
  }
  
  // 添加链接点击监控
  document.addEventListener('click', function(event) {
    if (event.target.tagName === 'A' && event.target.href) {
      linkClickCount++;
      
      // 收集数据
      const data = {
        href: event.target.href,
        id: event.target.id,
        classes: Array.from(event.target.classList || []),
        dataProcessed: event.target.hasAttribute('data-processed'),
        dataProcessing: event.target.hasAttribute('data-processing'),
        parentElement: event.target.parentElement ? event.target.parentElement.tagName : null,
        eventPhase: event.eventPhase, // 1=捕获, 2=目标, 3=冒泡
        timestamp: new Date().toISOString(),
        count: linkClickCount
      };
      
      // 打印详情
      console.log(`%c[调试工具] 监测到链接点击 #${linkClickCount}`, 'background:#dfd; color:#333', data);
    }
  }, true); // 使用捕获阶段监控
  
  // 监控链接点击历史
  const originalLogLinkClick = window.utils && window.utils.logger ? window.utils.logger.logLinkClick : null;
  if (originalLogLinkClick) {
    window.utils.logger.logLinkClick = function(...args) {
      console.log(`%c[调试工具] 记录链接点击`, 'background:#def; color:#333', ...args);
      return originalLogLinkClick.apply(window.utils.logger, args);
    };
  }
  
  // 导出调试工具
  window.DebugTools = {
    // 显示当前状态
    status: function() {
      return {
        linkClicks: linkClickCount,
        modalWindows: modalWindowCount,
        ipcRendererIntercepted: !!originalSend,
        loggerIntercepted: !!originalLogLinkClick,
        utils: !!window.utils,
        windowCount: window.DebugTools.getModalWindows().length
      };
    },
    
    // 获取链接历史
    getLinkHistory: function() {
      if (window.utils && window.utils.logger) {
        return window.utils.logger.getLinkHistory();
      }
      return '日志工具不可用';
    },
    
    // 清除计数
    resetCounters: function() {
      modalWindowCount = 0;
      linkClickCount = 0;
      if (window.utils && window.utils.logger) {
        window.utils.logger.clearLinkHistory();
      }
      console.log('[调试工具] 计数器已重置');
      return true;
    },
    
    // 获取当前打开的模态窗口
    getModalWindows: function() {
      // 此功能需要主进程支持
      if (window.ipcRenderer) {
        try {
          // 异步方式，只能在控制台打印结果
          window.ipcRenderer.invoke('getModalWindowCount').then(count => {
            console.log(`[调试工具] 当前模态窗口数量: ${count}`);
          }).catch(err => {
            console.error('[调试工具] 获取模态窗口失败:', err);
          });
          return ['正在查询模态窗口数量...'];
        } catch (e) {
          return ['查询失败，请确认IPC通信是否可用'];
        }
      }
      return ['IPC通信不可用'];
    },
    
    // 测试模态窗口
    testModalWindow: function(url = 'https://discord.com') {
      if (window.ipcRenderer) {
        window.ipcRenderer.send('openModalUrl', url);
        console.log(`[调试工具] 测试模态窗口请求已发送: ${url}`);
        return true;
      }
      return 'IPC通信不可用';
    },
    
    // 监控所有链接
    monitorAllLinks: function() {
      const links = document.querySelectorAll('a');
      console.log(`[调试工具] 页面中共有 ${links.length} 个链接:`);
      
      links.forEach((link, index) => {
        console.log(`链接 #${index+1}:`, {
          href: link.href,
          id: link.id,
          text: link.textContent,
          dataProcessed: link.hasAttribute('data-processed'),
          location: link.closest('.announcement-container') ? '公告区域' : 
                  link.closest('.network-indicator') ? '网络状态区域' : '其他区域'
        });
      });
      
      return links.length;
    }
  };
  
  console.log('%c调试工具已加载，可以使用window.DebugTools访问工具函数', 'background:#4CAF50; color:white; padding:5px;');
})(); 