/**
 * 公告处理模块
 * 负责公告的获取、显示和隐藏
 */

// 存储当前公告内容
let noticeContent = '';
// 标记是否已获取过公告
let hasAttemptedFetch = false;

// 初始化公告模块
function initAnnouncement() {
  // 初始状态下不获取公告，不显示公告
  // 公告区域已在HTML中通过style="display: none"隐藏
  console.log('公告模块已初始化，默认不显示，等待网络状态检测结果');
}

// 获取公告内容
function getNotice() {
  const announcementContent = document.getElementById('announcement-content');
  
  if (!announcementContent) {
    console.error('公告内容元素未找到');
    return;
  }
  
  // 显示加载状态
  announcementContent.innerHTML = '<p class="loading-text">公告加载中...</p>';
  
  // 设置请求超时控制
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 5000); // 5秒超时
  
  fetch('http://116.62.7.68:9999/NetworkNotice/NetworkNotice/1', { 
    method: 'GET',
    signal: controller.signal
  })
  .then(response => {
    clearTimeout(timeoutId); // 清除超时计时器
    
    if (!response.ok) {
      throw new Error('获取公告失败: ' + response.status);
    }
    return response.json();
  })
  .then(res => {
    if (res.data && res.data.content) {
      noticeContent = res.data.content;
      
      // 使用innerHTML设置富文本内容
      announcementContent.innerHTML = noticeContent;
      
      // 给内部链接添加事件监听，使其通过模态窗口打开
      processAnnouncementLinks();
      
      console.log('公告内容已更新:', new Date().toLocaleTimeString());
    } else {
      announcementContent.innerHTML = '<p>暂无公告</p>';
      console.log('无公告内容');
    }
  })
  .catch(error => {
    clearTimeout(timeoutId); // 确保超时计时器被清除
    
    console.log('获取公告失败:', error);
    
    // 区分超时错误和其他错误
    if (error.name === 'AbortError') {
      announcementContent.innerHTML = `<p class="error-text">公告加载超时，请检查网络连接</p>`;
    } else {
      announcementContent.innerHTML = `<p class="error-text">公告加载失败，请稍后再试</p>`;
    }
  });
}

// 处理公告中的链接
function processAnnouncementLinks() {
  setTimeout(() => {
    const announcementContent = document.getElementById('announcement-content');
    if (!announcementContent) return;
    
    const links = announcementContent.querySelectorAll('a');
    links.forEach(link => {
      // 标记这些链接已被处理，避免全局事件处理器重复处理
      link.setAttribute('data-processed', 'true');
      
      // 清除可能存在的旧事件监听器
      link.removeEventListener('click', handleAnnouncementLinkClick);
      // 添加新的事件监听器
      link.addEventListener('click', handleAnnouncementLinkClick);
    });
    
    console.log('已为公告中的链接添加事件监听，链接数量:', links.length);
  }, 100);
}

// 公告链接点击处理函数
function handleAnnouncementLinkClick(event) {
  // 防止重复处理
  if (event.currentTarget.hasAttribute('data-processing')) {
    return false;
  }
  
  event.preventDefault();
  event.stopPropagation(); // 阻止事件冒泡，防止全局处理器再次处理
  
  // 临时标记为正在处理
  event.currentTarget.setAttribute('data-processing', 'true');
  
  const href = event.currentTarget.href;
  console.log('公告中点击链接:', href);
  
  // 配置选项
  const modalOptions = {
    width: event.currentTarget.dataset.modalWidth ? parseInt(event.currentTarget.dataset.modalWidth) : 1000,
    height: event.currentTarget.dataset.modalHeight ? parseInt(event.currentTarget.dataset.modalHeight) : 700,
    resizable: event.currentTarget.dataset.modalResizable !== 'false'
  };
  
  // 使用日志工具记录链接点击
  if (window.utils && window.utils.logger) {
    window.utils.logger.logLinkClick('announcement', href, modalOptions);
  }
  
  // 使用IPC发送消息，打开模态窗口
  if (window.ipcRenderer) {
    // 发送IPC消息
    window.ipcRenderer.send('openModalUrl', href, modalOptions);
  } else if (window.utils && window.utils.ipc) {
    // 使用工具模块发送
    window.utils.ipc.send('openModalUrl', href);
  } else {
    console.error('IPC通信不可用，无法打开链接');
  }
  
  // 200ms后清除处理标记
  setTimeout(() => {
    event.currentTarget.removeAttribute('data-processing');
  }, 200);
  
  return false;
}

// 关闭公告
function closeNotice() {
  let notice = document.querySelector('.announcement-container');
  if (notice) {
    notice.style.display = 'none';
    console.log('公告已关闭');
  }
}

// 显示公告并每次都重新获取内容
function showNotice() {
  let notice = document.querySelector('.announcement-container');
  if (notice) {
    // 显示公告容器
    notice.style.display = 'block';
    console.log('公告区域已显示，正在获取最新内容');
    
    // 每次显示公告都重新请求最新内容
    getNotice();
  }
}

// 导出公告模块功能
window.announcementModule = {
  init: initAnnouncement,
  getNotice: getNotice,
  closeNotice: closeNotice,
  showNotice: showNotice
};

// 暴露全局函数，以便网络模块调用
window.closeNotice = closeNotice;
window.showNotice = showNotice; 