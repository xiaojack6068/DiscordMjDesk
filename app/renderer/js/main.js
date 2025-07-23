/**
 * 主入口文件
 * 负责初始化和协调各个功能模块
 */

// 全局链接点击事件处理
function setupGlobalLinkHandler() {
  // 用于防止重复触发
  let isProcessingClick = false;
  let lastClickTime = 0;
  let lastClickHref = '';
  
  // 点击事件处理
  document.addEventListener('click', (event) => {
    // 处理背景点击关闭大图
    let bigImg = document.querySelector("#bigImgMen");
    if (event.target && Array.from(event.target.classList || []).some(cls => cls.includes('backdrop_'))) {
      bigImg && bigImg.remove();
      return; // 处理完背景点击后直接返回，不处理其他逻辑
    }

    // 处理链接点击 - 阻止默认行为并通过IPC发送
    if (event.target.tagName === 'A' && event.target.href) {
      // 防重复触发检查 - 同一链接300ms内只处理一次
      const now = Date.now();
      if (isProcessingClick || (now - lastClickTime < 300 && lastClickHref === event.target.href)) {
        console.log('🛑 阻止重复点击:', event.target.href);
        event.preventDefault();
        event.stopPropagation();
        return false;
      }
      
      // 标记链接为正在处理状态
      isProcessingClick = true;
      lastClickTime = now;
      lastClickHref = event.target.href;
      
      // 如果链接已被特殊处理（比如公告模块中已添加data-processed属性），则跳过
      if (event.target.hasAttribute('data-processed')) {
        console.log('🔄 链接已被其他模块处理:', event.target.href);
        isProcessingClick = false; // 重置处理状态
        return true; // 允许继续传播事件
      }
      
      console.log('🔗 全局链接处理: 点击链接:', event.target.href);
      event.preventDefault(); // 阻止默认的链接打开行为
      event.stopPropagation(); // 阻止事件冒泡
      
      // 临时标记此链接为已处理
      event.target.setAttribute('data-processing', 'true');
      
      // 获取链接的自定义属性用于配置模态窗口
      const modalOptions = {
        width: event.target.dataset.modalWidth ? parseInt(event.target.dataset.modalWidth) : 1000,
        height: event.target.dataset.modalHeight ? parseInt(event.target.dataset.modalHeight) : 700,
        resizable: event.target.dataset.modalResizable !== 'false'
      };
      
      // 使用日志工具记录链接点击
      if (window.utils && window.utils.logger) {
        window.utils.logger.logLinkClick('global', event.target.href, modalOptions);
      }
      
      console.log('📤 发送IPC消息: openModalUrl');
      if (window.ipcRenderer) {
        window.ipcRenderer.send('openModalUrl', event.target.href, modalOptions);
      } else {
        console.error('ipcRenderer 不可用');
      }
      
      // 200ms后重置状态，允许处理新的点击
      setTimeout(() => {
        isProcessingClick = false;
        event.target.removeAttribute('data-processing');
      }, 200);
      
      return false; // 确保阻止默认行为
    }
  }, {capture: true}); // 使用捕获阶段，确保此处理器先于其他处理器执行
}

// 应用初始化
function initApp() {
  console.log('🚀 应用初始化开始');
  
  // 初始化各个模块
  try {
    // 1. 初始化网络模块 (必须最先初始化，以便公告模块可以正确响应网络状态)
    if (window.networkModule && window.networkModule.init) {
      window.networkModule.init();
      console.log('✅ 网络模块初始化完成');
    } else {
      console.error('❌ 网络模块不可用');
    }
    
    // 2. 初始化公告模块 (依赖网络模块状态)
    if (window.announcementModule && window.announcementModule.init) {
      window.announcementModule.init();
      console.log('✅ 公告模块初始化完成');
    } else {
      console.error('❌ 公告模块不可用');
    }
    
    // 3. 初始化登录模块
    if (window.loginModule && window.loginModule.init) {
      window.loginModule.init();
      console.log('✅ 登录模块初始化完成');
    } else {
      console.error('❌ 登录模块不可用');
    }
    
    // 4. 初始化二维码模块
    if (window.qrcodeModule && window.qrcodeModule.init) {
      window.qrcodeModule.init();
      console.log('✅ 二维码模块初始化完成');
    } else {
      console.error('❌ 二维码模块不可用');
    }
    
    // 5. 设置全局链接处理
    setupGlobalLinkHandler();
    console.log('✅ 全局链接处理已设置');
    
    console.log('🎉 应用初始化完成');
  } catch (error) {
    console.error('❌ 应用初始化失败:', error);
  }
}

// DOM加载完成后初始化应用
document.addEventListener('DOMContentLoaded', function () {
  console.log('📄 DOM加载完成，开始初始化应用');
  initApp();
}); 