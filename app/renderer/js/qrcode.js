/**
 * 微信二维码显示处理模块
 * 负责获取和显示微信二维码
 */

// 本地备用二维码路径
const DEFAULT_QR_PATH = './img/default_qr.png';

// 初始化二维码模块
function initQRCode() {
  // 获取微信二维码图片元素
  const wechatImg = document.getElementById('wechat');
  
  if (!wechatImg) {
    console.error('微信二维码图片元素未找到');
    return;
  }
  
  // 初始化微信二维码
  fetchWechatQR();
  
  console.log('二维码模块已初始化');
}

// 尝试从服务器获取微信二维码
function fetchWechatQR() {
  const wechatImg = document.getElementById('wechat');
  
  if (!wechatImg) return;
  
  fetch('http://116.62.7.68:9999/wechat/wechat/1', { 
    method: 'GET',
    // 添加超时控制
    signal: AbortSignal.timeout(5000) // 5秒超时
  })
  .then(response => {
    if (!response.ok) {
      throw new Error('服务器响应错误: ' + response.status);
    }
    return response.json();
  })
  .then(res => {
    if (res.data && res.data.img) {
      wechatImg.src = 'http://116.62.7.68:9999' + res.data.img;
      console.log('成功加载微信二维码');
      // 缓存二维码到本地存储供离线使用
      try {
        localStorage.setItem('cachedWechatQR', 'http://116.62.7.68:9999' + res.data.img);
        localStorage.setItem('cachedWechatQRTime', Date.now().toString());
      } catch (e) {
        console.log('缓存二维码失败:', e);
      }
    } else {
      throw new Error('返回数据格式不正确');
    }
  })
  .catch(error => {
    console.log('获取微信二维码失败:', error);
    useLocalQRCode();
  });
}

// 使用本地存储的二维码或默认图片
function useLocalQRCode() {
  const wechatImg = document.getElementById('wechat');
  
  if (!wechatImg) return;
  
  // 先尝试使用本地存储的二维码（如果存在且未过期）
  const cachedQR = localStorage.getItem('cachedWechatQR');
  const cachedTime = localStorage.getItem('cachedWechatQRTime');
  
  if (cachedQR && cachedTime) {
    // 检查缓存是否在一天内（86400000 ms = 24h）
    const isRecent = (Date.now() - parseInt(cachedTime)) < 86400000;
    
    if (isRecent) {
      console.log('使用缓存的微信二维码');
      wechatImg.src = cachedQR;
      return;
    }
  }
  
  // 如果没有可用的缓存，使用默认图片
  console.log('使用本地默认微信二维码');
  wechatImg.src = DEFAULT_QR_PATH;
  
  // 确保默认图片加载失败时显示提示
  wechatImg.onerror = function () {
    this.onerror = null; // 防止无限循环
    this.src = '';
    this.alt = '二维码加载失败，请联系客服';
    console.log('默认二维码也加载失败');
  };
}

// 导出二维码模块功能
window.qrcodeModule = {
  init: initQRCode,
  refresh: fetchWechatQR
}; 