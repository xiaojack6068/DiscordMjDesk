/**
 * 登录处理模块
 * 负责密码输入框交互和登录验证
 */

// 初始化登录模块
function initLogin() {
  // 初始化授权API
  if (!initializeAuthAPI()) {
    return;
  }
  
  // 设置密码输入框行为
  setupPasswordInput();
  
  // 绑定登录按钮事件
  setupLoginButton();
  
  console.log('登录模块已初始化');
}

// 设置密码输入框行为
function setupPasswordInput() {
  const passwordInput = document.getElementById('password');
  
  if (!passwordInput) {
    console.error('密码输入框未找到');
    return;
  }
  
  // 获得焦点时显示明文
  passwordInput.addEventListener('focus', function() {
    this.type = 'text';
  });
  
  // 失去焦点时隐藏密码
  passwordInput.addEventListener('blur', function() {
    this.type = 'password';
  });
  
  // 输入时移除错误状态
  passwordInput.addEventListener('input', function() {
    this.classList.remove('input-error');
    this.style.borderColor = '';
    
    // 移除错误消息
    const errorMessage = document.querySelector('.error-message');
    if (errorMessage) {
      errorMessage.remove();
    }
  });
  
  // 监听回车键
  passwordInput.addEventListener('keydown', function(event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      const loginButton = document.querySelector('#login');
      if (loginButton && !loginButton.disabled) {
        loginButton.click();
      }
    }
  });
  
  // 初始聚焦
  setTimeout(() => passwordInput.focus(), 300);
}

// 设置登录按钮事件
function setupLoginButton() {
  const loginButton = document.querySelector('#login');
  
  if (!loginButton) {
    console.error('登录按钮未找到');
    return;
  }
  
  loginButton.addEventListener('click', handleLoginAttempt);
}

// 处理登录尝试
function handleLoginAttempt() {
  const passwordInput = document.getElementById('password');
  const loginButton = document.querySelector('#login');
  
  if (!passwordInput || !loginButton) {
    console.error('登录元素未找到');
    return;
  }
  
  const password = passwordInput.value.trim();
  
  // 移除已有错误提示
  removeErrorMessage();
  
  // 设置登录中状态
  loginButton.disabled = true;
  loginButton.textContent = '登录中...';
  
  // 验证密码是否为空
  if (password === '') {
    showInputError(passwordInput, '授权码不能为空');
    resetLoginButton();
    return;
  }
  
  // 检查网络状态
  if (window.networkModule && !window.networkModule.isConnected()) {
    showInputError(passwordInput, '网络不可用，请检查您的网络连接');
    resetLoginButton();
    return;
  }

  // 发送登录请求
  performLogin(password);
}

// 执行登录
async function performLogin(password) {
  console.log('验证授权码中...');
  
  // 检查Discord授权API是否可用
  if (!checkAuthAPIAvailability()) {
    handleLoginFailure('授权系统不可用，请刷新页面重试');
    return;
  }
  
  try {
    // 使用Discord授权API进行登录
    const loginResult = await window.discordAuthAPI.login(password);
    
    if (loginResult.success) {
      // 登录成功
      showSuccessMessage(loginResult.message || '登录成功！Discord正在启动...');
      
      // 显示用户信息（可选）
      if (loginResult.userInfo) {
        console.log('用户信息:', loginResult.userInfo);
      }
      
      // 登录成功后的处理
      setTimeout(() => {
        console.log('Discord应用已启动');
        // 可以在这里添加额外的成功后处理逻辑
      }, 2000);
    } else {
      // 登录失败
      handleLoginFailure(loginResult.error || '授权码验证失败，请检查后重试');
    }
  } catch (error) {
    console.error('登录过程发生错误:', error);
    handleLoginFailure('登录过程发生错误，请稍后重试');
  }
}

// 检查Discord授权API是否可用
function checkAuthAPIAvailability() {
  if (!window.discordAuthAPI) {
    console.error('Discord授权API未加载');
    return false;
  }
  return true;
}

// 初始化时检查API可用性
function initializeAuthAPI() {
  if (!checkAuthAPIAvailability()) {
    showErrorMessage('授权系统初始化失败，请刷新页面重试');
    return false;
  }
  
  // 检查是否已经登录
  if (window.discordAuthAPI.isLoggedIn()) {
    console.log('检测到已有有效登录状态');
    // 可以选择自动跳转或显示提示
  }
  
  return true;
}

// 处理登录成功
function handleLoginSuccess() {
  console.log('登录成功');
  showSuccessMessage('登录成功，正在跳转...');
  // 登录成功跳转到Discord 界面
}

// 处理登录失败
function handleLoginFailure(reason) {
  console.log('登录失败:', reason);
  
  // 重置按钮状态
  resetLoginButton();
  
  // 获取密码输入框
  const passwordInput = document.getElementById('password');
  if (passwordInput) {
    // 移除之前的错误提示
    removeErrorMessage();
    
    // 显示输入框下方的错误提示
    showInputError(passwordInput, '登录失败，请检查授权码是否正确');
  }
}

// 重置登录按钮
function resetLoginButton() {
  const loginButton = document.querySelector('#login');
  if (loginButton) {
    loginButton.disabled = false;
    loginButton.textContent = '登录';
  }
}

// 显示输入错误
function showInputError(input, message) {
  if (!input) return;
  
  // 移除之前的错误提示
  const existingError = input.parentNode.querySelector('.error-message');
  if (existingError) {
    existingError.remove();
  }
  
  // 添加错误样式
  input.classList.add('input-error');
  input.style.borderColor = '#f04747';
  
  // 创建错误消息
  const errorElement = document.createElement('div');
  errorElement.className = 'error-message';
  errorElement.textContent = message;
  errorElement.style.color = '#f04747';
  errorElement.style.fontSize = '12px';
  errorElement.style.marginTop = '5px';
  
  // 插入错误消息
  input.parentNode.insertBefore(errorElement, input.nextSibling);
  
  // 确保输入框可以正常使用，但不清空内容
  setTimeout(() => {
    // 确保输入框可以获得焦点
    input.disabled = false;
    input.readOnly = false;
    
    // 如果输入框为空，则聚焦并设置为文本模式便于输入
    if (!input.value.trim()) {
      input.type = 'text';
      input.focus();
    }
  }, 100);
}

// 显示错误消息
function showErrorMessage(message) {
  try {
    // 首先尝试使用layer.js
    if (typeof layer !== 'undefined' && layer && typeof layer.msg === 'function') {
      layer.msg(message, { 
        icon: 2,
        time: 3000,
        end: function() {
          // 弹窗关闭后重新聚焦密码输入框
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
      return;
    }
    
    // 备用方案：创建DOM消息
    const existingMsg = document.getElementById('global-message');
    if (existingMsg) existingMsg.remove();
    
    const msgElement = document.createElement('div');
    msgElement.id = 'global-message';
    msgElement.textContent = message;
    msgElement.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      background-color: rgba(240, 71, 71, 0.9);
      color: white;
      border-radius: 4px;
      z-index: 9999;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    `;
    
    document.body.appendChild(msgElement);
    
    // 自动消失后重新聚焦
    setTimeout(() => {
      msgElement.remove();
      const passwordInput = document.getElementById('password');
      if (passwordInput) {
        passwordInput.type = 'text'; // 聚焦时显示明文
        passwordInput.focus();
        passwordInput.select();
      }
    }, 3000);
    
    console.error(`错误: ${message}`);
  } catch (e) {
    console.error('显示错误消息失败:', e);
    alert(message);
    // alert关闭后也要聚焦
    const passwordInput = document.getElementById('password');
    if (passwordInput) {
      setTimeout(() => {
        passwordInput.type = 'text'; // 聚焦时显示明文
        passwordInput.focus();
        passwordInput.select();
      }, 100);
    }
  }
}

// 显示成功消息
function showSuccessMessage(message) {
  try {
    // 首先尝试使用layer.js
    if (typeof layer !== 'undefined' && layer && typeof layer.msg === 'function') {
      layer.msg(message, { 
        icon: 1,
        time: 2000
      });
      return;
    }
    
    // 备用方案：创建DOM消息
    const existingMsg = document.getElementById('global-message');
    if (existingMsg) existingMsg.remove();
    
    const msgElement = document.createElement('div');
    msgElement.id = 'global-message';
    msgElement.textContent = message;
    msgElement.style.cssText = `
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      padding: 10px 20px;
      background-color: rgba(76, 175, 80, 0.9);
      color: white;
      border-radius: 4px;
      z-index: 9999;
      box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
    `;
    
    document.body.appendChild(msgElement);
    
    // 自动消失
    setTimeout(() => msgElement.remove(), 2000);
    
    console.log(`成功: ${message}`);
  } catch (e) {
    console.error('显示成功消息失败:', e);
    alert(message);
  }
}

// 移除错误提示
function removeErrorMessage() {
  // 移除错误消息
  document.querySelectorAll('.error-message').forEach(el => el.remove());
  
  // 移除输入框错误样式
  document.querySelectorAll('input.input-error').forEach(input => {
    input.classList.remove('input-error');
    input.style.borderColor = '';
  });
}

// 导出登录模块功能
window.loginModule = {
  init: initLogin,
  resetButton: resetLoginButton
};
