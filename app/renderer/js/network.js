/**
 * 网络状态检测模块
 * 负责检查Discord网络连接状态（基于IP地理位置）
 */

// 全局网络状态变量
let isCon = false;

// 记录上一次的网络状态
let lastNetworkState = null;

// 初始化网络检测
function initNetworkDetection() {
  // 获取网络状态指示器元素
  const type1 = document.querySelector('#type1'); // 不可用
  const type2 = document.querySelector('#type2'); // 可用
  
  if (!type1 || !type2) {
    console.error('网络状态指示器元素未找到');
    return;
  }
  
  // 立即检查一次网络状态
  checkNetworkStatus();
  
  // 每隔3秒检查一次网络状态
  setInterval(checkNetworkStatus, 3000);
  
  console.log('网络检测已初始化，使用IP地理位置检测方式');
}

// 基于IP地理位置的网络状态检查
function checkNetworkStatus() {
  const type1 = document.querySelector('#type1'); // 不可用
  const type2 = document.querySelector('#type2'); // 可用
  
  // 设置超时处理
  const timeoutId = setTimeout(() => {
    console.log('网络检测超时，默认为不可用状态');
    updateNetworkUI(false);
  }, 5000);
  
  // 获取IP
  fetch('https://api.ipify.org')
    .then(response => response.text())
    .then(ip => {
      console.log('当前IP:', ip);
      
      // 获取IP地理位置
      return fetch(`https://ip234.in/ip.json?ip=${ip}?json=true`);
    })
    .then(response => response.text())
    .then(res => {
      // 清除超时定时器
      clearTimeout(timeoutId);
      
      // 解析JSON
      let data = JSON.parse(res);
      console.log('IP地理位置:', data.country);
      
      // 检查IP是否在中国
      const isDiscordAvailable = data.country !== 'China';
      
      // 只有当网络状态发生变化时才更新UI
      if (lastNetworkState !== isDiscordAvailable) {
        console.log('网络状态发生变化:', isDiscordAvailable ? '可用' : '不可用');
        updateNetworkUI(isDiscordAvailable);
        lastNetworkState = isDiscordAvailable;
      } else {
        console.log('网络状态未变化:', isDiscordAvailable ? '仍然可用' : '仍然不可用');
      }
    })
    .catch(error => {
      // 清除超时定时器
      clearTimeout(timeoutId);
      
      console.error('网络检测失败:', error);
      
      // 请求过程中出错，如果之前不是false状态，才更新UI
      if (lastNetworkState !== false) {
        updateNetworkUI(false);
        lastNetworkState = false;
      }
    });
}

// 更新网络状态UI
function updateNetworkUI(isAvailable) {
  const type1 = document.querySelector('#type1'); // 不可用
  const type2 = document.querySelector('#type2'); // 可用
  
  if (isAvailable) {
    // Discord可访问
    isCon = true;
    type1.style.display = 'none';
    type2.style.display = 'flex';
    console.log('网络状态: Discord可访问（基于IP地理位置判断）');
    
    // 隐藏公告 (使用公告模块函数)
    if (typeof closeNotice === 'function') {
      closeNotice();
    } else if (window.announcementModule && window.announcementModule.closeNotice) {
      window.announcementModule.closeNotice();
    }
  } else {
    // Discord不可访问或超时
    handleNetworkUnavailable();
  }
}

// 处理网络不可用情况
function handleNetworkUnavailable() {
  const type1 = document.querySelector('#type1'); // 不可用
  const type2 = document.querySelector('#type2'); // 可用
  
  isCon = false;
  type1.style.display = 'flex';
  type2.style.display = 'none';
  
  // 显示公告 (使用公告模块函数)
  if (typeof showNotice === 'function') {
    // 这将会在需要时获取并显示公告
    showNotice();
  } else if (window.announcementModule && window.announcementModule.showNotice) {
    window.announcementModule.showNotice();
  }
  
  console.log('网络状态: Discord不可访问（基于IP地理位置判断），显示公告');
}

// 导出网络状态和函数
window.networkModule = {
  isConnected: () => isCon,
  checkStatus: checkNetworkStatus,
  init: initNetworkDetection
};