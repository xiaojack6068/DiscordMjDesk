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
    window.messageHelper.loginError('网络不可用，请检查您的网络连接');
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
    window.messageHelper.loginError('授权系统不可用，请刷新页面重试');
    resetLoginButton();
    return;
  }
  
  try {
    // 使用Discord授权API进行登录
    const loginResult = await window.discordAuthAPI.login(password);
    
    if (loginResult.success) {
      // 登录成功
      window.messageHelper.success(loginResult.message || '登录成功！Discord正在启动...');
      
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
      window.messageHelper.loginError(loginResult.error || '授权码验证失败，请检查后重试');
      resetLoginButton();
    }
  } catch (error) {
    console.error('登录过程发生错误:', error);
    window.messageHelper.loginError('登录过程发生错误，请稍后重试');
    resetLoginButton();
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
    window.messageHelper.error('授权系统初始化失败，请刷新页面重试');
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
  window.messageHelper.success('登录成功，正在跳转...');
  // 登录成功跳转到Discord 界面
}

// 注意：handleLoginFailure 函数已被移除，直接使用 window.messageHelper.loginError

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

// 注意：showErrorMessage 和 showSuccessMessage 函数已被移除
// 现在统一使用 window.messageHelper 中的方法：
// - window.messageHelper.success(message) - 显示成功消息
// - window.messageHelper.error(message) - 显示错误消息  
// - window.messageHelper.loginError(message) - 登录错误（自动聚焦输入框）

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
