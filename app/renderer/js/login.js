/**
 * 登录处理模块
 * 负责密码输入框交互和登录验证
 */

// 初始化登录模块
function initLogin() {
  // 设置密码输入框行为
  setupPasswordToggle();
  
  // 绑定登录按钮事件
  bindLoginButtonEvent();
  
  console.log('登录模块已初始化');
}

// 密码输入框焦点切换功能
function setupPasswordToggle() {
  const passwordInput = document.getElementById('password');
  
  if (passwordInput) {
    // 获得焦点时显示明文
    passwordInput.addEventListener('focus', function () {
      this.type = 'text';
      this.setAttribute('data-focused', 'true');
      console.log('密码输入框获得焦点，显示明文');
    });
    
    // 失去焦点时隐藏密码
    passwordInput.addEventListener('blur', function () {
      this.type = 'password';
      this.removeAttribute('data-focused');
      console.log('密码输入框失去焦点，隐藏密码');
    });
    
    // 监听回车键
    passwordInput.addEventListener('keydown', function (event) {
      if (event.key === 'Enter') {
        event.preventDefault(); // 阻止表单默认提交
        const loginButton = document.querySelector('#login');
        if (loginButton && !loginButton.disabled) {
          loginButton.click(); // 触发登录按钮点击
          console.log('检测到回车键，触发登录');
        }
      }
    });
  }
}

// 绑定登录按钮事件
function bindLoginButtonEvent() {
  let loginButton = document.querySelector('#login');
  
  if (!loginButton) {
    console.error('登录按钮未找到');
    return;
  }
  
  loginButton.addEventListener('click', function () {
    const passwordInput = document.getElementById('password');
    const password = passwordInput ? passwordInput.value : '';
    
    // 移除可能已存在的错误提示
    removeErrorMessage();
    
    // 禁用按钮防止重复点击
    loginButton.disabled = true;
    loginButton.textContent = '登录中...';
    console.log('登录按钮被点击，开始验证');
    
    if (!password || password.trim() === '') {
      console.log('密码为空，请输入授权码');
      // 显示错误消息在密码输入框下方
      showInputError(passwordInput, '授权码不能为空');
      resetButton();
      return;
    }
    
    // 检查网络状态 (使用网络模块)
    if (window.networkModule && !window.networkModule.isConnected()) {
      console.log('网络不可用，无法登录');
      showErrorMessage('网络不可用，请检查您的网络连接');
      resetButton();
      return;
    }
    
    // 处理登录
    handleLogin(password);
  });
}

// 处理登录过程
function handleLogin(password) {
  console.log('开始验证授权码...');
  
  // 这里应该调用实际的登录API，目前使用模拟延迟
  // 实际应用中替换为真实的API调用
  setTimeout(() => {
    try {
      // 模拟API调用
      if (password === 'admin123') {  // 仅用于测试，实际应改为API验证
        // 假设验证成功（实际应用中应替换为真实API验证）
        console.log('授权码验证成功，正在登录...');
        
        // 这里添加实际的登录逻辑
        // 例如: window.location.href = 'https://discord.com/app';
        // 或者通过IPC发送登录成功消息给主进程
        
        showSuccessMessage('登录成功，正在跳转...');
        
        // 延迟后重置按钮（实际应用中可能会跳转页面）
        setTimeout(resetButton, 2000);
      } else {
        // 登录失败的处理
        console.error('授权码验证失败');
        showErrorMessage('登录失败，请检查授权码是否正确');
        resetButton();
      }
    } catch (error) {
      console.error('登录过程发生错误:', error);
      showErrorMessage('登录失败，发生未知错误');
      resetButton();
    }
  }, 1000); // 模拟网络延迟
}

// 显示错误消息
function showErrorMessage(message) {
  try {
    // 首先检查layer是否已经正确加载和初始化
    if (typeof layer !== 'undefined' && layer && typeof layer.msg === 'function') {
      // 使用layer.js弹窗
      layer.msg(message, { 
        icon: 2,
        time: 3000,  // 显示3秒
        anim: 6,     // 抖动效果
        shade: 0.1   // 轻微遮罩
      });
    } else {
      // 如果layer不可用，使用DOM方式显示错误
      console.warn('Layer库不可用，使用备用方式显示消息');
      
      // 移除可能已存在的消息
      const existingMsg = document.getElementById('global-message');
      if (existingMsg) {
        existingMsg.remove();
      }
      
      // 创建消息元素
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
      
      // 添加到页面
      document.body.appendChild(msgElement);
      
      // 设置自动消失
      setTimeout(() => {
        msgElement.remove();
      }, 3000);
    }
    console.error(`❌ 错误: ${message}`);
  } catch (e) {
    // 最后的备用方案：直接使用alert
    console.error('消息显示失败:', e);
    alert(message);
  }
}

// 显示成功消息
function showSuccessMessage(message) {
  try {
    // 首先检查layer是否已经正确加载和初始化
    if (typeof layer !== 'undefined' && layer && typeof layer.msg === 'function') {
      // 使用layer.js弹窗
      layer.msg(message, { 
        icon: 1, 
        time: 2000,  // 显示2秒
        shade: 0.1   // 轻微遮罩
      });
    } else {
      // 如果layer不可用，使用DOM方式显示成功
      console.warn('Layer库不可用，使用备用方式显示消息');
      
      // 移除可能已存在的消息
      const existingMsg = document.getElementById('global-message');
      if (existingMsg) {
        existingMsg.remove();
      }
      
      // 创建消息元素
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
      
      // 添加到页面
      document.body.appendChild(msgElement);
      
      // 设置自动消失
      setTimeout(() => {
        msgElement.remove();
      }, 2000);
    }
    console.log(`✅ 成功: ${message}`);
  } catch (e) {
    // 最后的备用方案：直接使用alert
    console.error('消息显示失败:', e);
    alert(message);
  }
}

// 重置登录按钮状态
function resetButton() {
  const loginButton = document.querySelector('#login');
  if (loginButton) {
    loginButton.disabled = false;
    loginButton.textContent = '登录';
  }
  
  console.log('登录按钮已重置');
}

// 显示输入框错误提示
function showInputError(inputElement, message) {
  // 移除可能已存在的错误提示
  removeErrorMessage();
  
  // 创建错误提示元素
  const errorElement = document.createElement('div');
  errorElement.className = 'error-message';
  errorElement.textContent = message;
  errorElement.style.color = '#f04747';
  errorElement.style.fontSize = '12px';
  errorElement.style.marginTop = '5px';
  errorElement.style.marginBottom = '5px';
  
  // 将错误提示插入到输入框后面
  inputElement.parentNode.insertBefore(errorElement, inputElement.nextSibling);
  
  // 为输入框添加错误状态样式
  inputElement.classList.add('input-error');
  inputElement.style.borderColor = '#f04747';
  
  // 让输入框获得焦点
  inputElement.focus();
}

// 移除错误提示
function removeErrorMessage() {
  // 移除所有错误提示元素
  const errorMessages = document.querySelectorAll('.error-message');
  errorMessages.forEach(element => element.remove());
  
  // 移除输入框的错误状态
  const inputs = document.querySelectorAll('input.input-error');
  inputs.forEach(input => {
    input.classList.remove('input-error');
    input.style.borderColor = '';
  });
}

// 导出登录模块功能
window.loginModule = {
  init: initLogin,
  resetButton: resetButton
};
