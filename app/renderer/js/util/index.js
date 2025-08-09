/**
 * 工具类统一入口文件
 * 检查工具类加载状态并提供状态报告
 */

// 工具类加载状态检查
function checkUtilsStatus() {
  const status = {
    messageHelper: !!window.messageHelper,
    ipcHelper: !!window.ipcHelper,
    storageHelper: !!window.storageHelper,
    loggerHelper: !!window.loggerHelper
  };
  
  const loaded = Object.values(status).filter(Boolean).length;
  const total = Object.keys(status).length;
  
  console.log(`📦 工具类加载状态: ${loaded}/${total}`, status);
  
  if (loaded === total) {
    console.log('✅ 所有工具类加载完成');
  }
  
  return status;
}

// DOM加载完成后检查状态
document.addEventListener('DOMContentLoaded', function() {
  setTimeout(checkUtilsStatus, 100);
});