/**
 * Discord 授权API模块
 * 负责安全的授权码验证、OAuth流程和token管理
 */

// API配置
const API_CONFIG = {
  // Discord OAuth配置
  DISCORD_CLIENT_ID: '1234567890123456789', // 替换为实际的Discord应用ID
  DISCORD_CLIENT_SECRET: '', // 客户端密钥（在生产环境中应从安全存储获取）
  DISCORD_REDIRECT_URI: 'http://localhost:8080/auth/callback',
  DISCORD_SCOPE: 'identify email guilds',

  // API端点
  AUTH_API_BASE: 'https://your-auth-server.com/api', // 替换为实际的认证服务器
  DISCORD_API_BASE: 'https://discord.com/api/v10',

  // 安全配置
  TOKEN_STORAGE_KEY: 'discord_auth_token',
  REFRESH_TOKEN_KEY: 'discord_refresh_token',
  TOKEN_EXPIRY_KEY: 'discord_token_expiry',

  // 请求超时
  REQUEST_TIMEOUT: 10000
};

// 安全的token存储管理
class SecureTokenManager {
  constructor() {
    this.encryptionKey = this.generateEncryptionKey();
  }

  // 生成加密密钥
  generateEncryptionKey() {
    // 基于设备特征生成密钥，增加安全性
    const deviceInfo = {
      userAgent: navigator.userAgent,
      language: navigator.language,
      platform: navigator.platform,
      timestamp: Date.now()
    };

    // 简单的哈希函数（生产环境应使用更强的加密）
    return btoa(JSON.stringify(deviceInfo)).slice(0, 32);
  }

  // 简单的XOR加密（生产环境应使用AES等强加密）
  encrypt(data) {
    const key = this.encryptionKey;
    let encrypted = '';
    for (let i = 0; i < data.length; i++) {
      encrypted += String.fromCharCode(
          data.charCodeAt(i) ^ key.charCodeAt(i % key.length)
      );
    }
    return btoa(encrypted);
  }

  // 解密
  decrypt(encryptedData) {
    try {
      const key = this.encryptionKey;
      const data = atob(encryptedData);
      let decrypted = '';
      for (let i = 0; i < data.length; i++) {
        decrypted += String.fromCharCode(
            data.charCodeAt(i) ^ key.charCodeAt(i % key.length)
        );
      }
      return decrypted;
    } catch (error) {
      console.error('解密失败:', error);
      return null;
    }
  }

  // 安全存储token
  storeToken(token, refreshToken = null, expiresIn = 3600) {
    try {
      const tokenData = {
        access_token: token,
        refresh_token: refreshToken,
        expires_at: Date.now() + (expiresIn * 1000),
        created_at: Date.now()
      };

      const encryptedData = this.encrypt(JSON.stringify(tokenData));
      sessionStorage.setItem(API_CONFIG.TOKEN_STORAGE_KEY, encryptedData);

      console.log('Token已安全存储');
      return true;
    } catch (error) {
      console.error('Token存储失败:', error);
      return false;
    }
  }

  // 获取token
  getToken() {
    try {
      const encryptedData = sessionStorage.getItem(API_CONFIG.TOKEN_STORAGE_KEY);
      if (!encryptedData) return null;

      const decryptedData = this.decrypt(encryptedData);
      if (!decryptedData) return null;

      const tokenData = JSON.parse(decryptedData);

      // 检查token是否过期
      if (Date.now() > tokenData.expires_at) {
        console.log('Token已过期');
        this.clearToken();
        return null;
      }

      return tokenData;
    } catch (error) {
      console.error('Token获取失败:', error);
      return null;
    }
  }

  // 清除token
  clearToken() {
    sessionStorage.removeItem(API_CONFIG.TOKEN_STORAGE_KEY);
    console.log('Token已清除');
  }

  // 检查token是否有效
  isTokenValid() {
    const tokenData = this.getToken();
    return tokenData && tokenData.access_token;
  }
}

// Discord OAuth授权管理
class DiscordOAuthManager {
  constructor(tokenManager) {
    this.tokenManager = tokenManager;
  }

  // 生成OAuth授权URL
  generateAuthUrl(state = null) {
    const params = new URLSearchParams({
      client_id: API_CONFIG.DISCORD_CLIENT_ID,
      redirect_uri: API_CONFIG.DISCORD_REDIRECT_URI,
      response_type: 'code',
      scope: API_CONFIG.DISCORD_SCOPE,
      state: state || this.generateState()
    });

    return `${API_CONFIG.DISCORD_API_BASE}/oauth2/authorize?${params.toString()}`;
  }

  // 生成随机state参数
  generateState() {
    return btoa(Math.random().toString(36).substring(2, 15) +
        Math.random().toString(36).substring(2, 15));
  }

  // 使用授权码获取访问token
  async exchangeCodeForToken(code, state = null) {
    try {
      const response = await this.makeSecureRequest('/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: API_CONFIG.DISCORD_CLIENT_ID,
          client_secret: API_CONFIG.DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: API_CONFIG.DISCORD_REDIRECT_URI
        })
      });

      if (response.access_token) {
        // 安全存储token
        this.tokenManager.storeToken(
            response.access_token,
            response.refresh_token,
            response.expires_in
        );

        console.log('Discord token获取成功');
        return {
          success: true,
          token: response.access_token,
          refreshToken: response.refresh_token,
          expiresIn: response.expires_in
        };
      } else {
        throw new Error('无效的响应格式');
      }
    } catch (error) {
      console.error('Token交换失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 刷新访问token
  async refreshAccessToken() {
    try {
      const tokenData = this.tokenManager.getToken();
      if (!tokenData || !tokenData.refresh_token) {
        throw new Error('没有可用的刷新token');
      }

      const response = await this.makeSecureRequest('/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          client_id: API_CONFIG.DISCORD_CLIENT_ID,
          client_secret: API_CONFIG.DISCORD_CLIENT_SECRET,
          grant_type: 'refresh_token',
          refresh_token: tokenData.refresh_token
        })
      });

      if (response.access_token) {
        this.tokenManager.storeToken(
            response.access_token,
            response.refresh_token || tokenData.refresh_token,
            response.expires_in
        );

        console.log('Token刷新成功');
        return {
          success: true,
          token: response.access_token
        };
      } else {
        throw new Error('Token刷新失败');
      }
    } catch (error) {
      console.error('Token刷新失败:', error);
      this.tokenManager.clearToken();
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 安全的API请求
  async makeSecureRequest(endpoint, options = {}) {
    const url = endpoint.startsWith('http') ? endpoint : `${API_CONFIG.DISCORD_API_BASE}${endpoint}`;

    const requestOptions = {
      timeout: API_CONFIG.REQUEST_TIMEOUT,
      ...options,
      headers: {
        'User-Agent': 'DiscordApp/1.0.0',
        ...options.headers
      }
    };

    // 添加超时控制
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), API_CONFIG.REQUEST_TIMEOUT);
    requestOptions.signal = controller.signal;

    try {
      const response = await fetch(url, requestOptions);
      clearTimeout(timeoutId);

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.name === 'AbortError') {
        throw new Error('请求超时');
      }
      throw error;
    }
  }
}

// 授权码验证管理
class AuthCodeValidator {
  constructor(tokenManager, oauthManager) {
    this.tokenManager = tokenManager;
    this.oauthManager = oauthManager;
  }

  // 验证授权码并直接作为Discord token使用
  async validateAuthCode(authCode) {
    try {
      console.log('开始验证授权码并将其作为Discord token...');

      // 1. 验证token格式（Discord token通常以特定格式开头）
      if (!this.isValidDiscordToken(authCode)) {
        throw new Error('Discord token格式无效');
      }

      // 2. 直接使用输入的密码作为Discord token
      const discordToken = authCode;

      // 3. 验证token是否有效（通过调用Discord API）
      const userInfo = await this.getUserInfo(discordToken);
      if (!userInfo) {
        throw new Error('Discord token无效或已过期');
      }

      // 4. 存储token
      this.tokenManager.storeToken(discordToken, null, 86400); // 24小时有效期

      console.log('Discord token验证成功');
      return {
        success: true,
        token: discordToken,
        refreshToken: null,
        userInfo: userInfo,
        discordCode: null
      };

    } catch (error) {
      console.error('Discord token验证失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 验证Discord token格式
  isValidDiscordToken(token) {
    // Discord token基本格式验证
    // User tokens: 通常是24个字符的base64编码
    // Bot tokens: 通常以特定前缀开头，如 "MTE..." 或包含点分隔符
    if (!token || typeof token !== 'string') {
      return false;
    }

    // 移除空白字符
    token = token.trim();

    // 检查长度 (Discord tokens通常在24-70个字符之间)
    if (token.length < 24 || token.length > 100) {
      return false;
    }

    // 检查字符集 (Discord tokens使用base64字符集加上一些特殊字符)
    if (!/^[A-Za-z0-9+/=._-]+$/.test(token)) {
      return false;
    }

    return true;
  }

  // 验证授权码格式
  isValidAuthCodeFormat(authCode) {
    // 基本格式验证（根据实际需求调整）
    return authCode &&
        typeof authCode === 'string' &&
        authCode.length >= 6 &&
        authCode.length <= 50 &&
        /^[a-zA-Z0-9_-]+$/.test(authCode);
  }

  // 调用认证服务器验证授权码
  async callAuthServer(authCode) {
    try {
      // 模拟认证服务器调用（实际应用中替换为真实的API）
      const response = await this.oauthManager.makeSecureRequest(`${API_CONFIG.AUTH_API_BASE}/validate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Client-Version': '1.0.0'
        },
        body: JSON.stringify({
          auth_code: authCode,
          client_id: API_CONFIG.DISCORD_CLIENT_ID,
          timestamp: Date.now()
        })
      });

      return response;
    } catch (error) {
      // 如果认证服务器不可用，使用本地验证（仅用于开发测试）
      console.warn('认证服务器不可用，使用本地验证');
      return this.localAuthValidation(authCode);
    }
  }

  // 本地授权验证（仅用于开发测试）
  localAuthValidation(authCode) {
    // 测试用的授权码
    const validCodes = {
      'admin123': 'mock_discord_code_123',
      'test456': 'mock_discord_code_456',
      'demo789': 'mock_discord_code_789'
    };

    if (validCodes[authCode]) {
      return {
        success: true,
        discord_code: validCodes[authCode],
        user_id: 'test_user_' + authCode
      };
    } else {
      return {
        success: false,
        error: '授权码无效'
      };
    }
  }

  // 获取Discord用户信息
  async getUserInfo(accessToken) {
    try {
      const response = await this.oauthManager.makeSecureRequest('/users/@me', {
        headers: {
          'Authorization': `${accessToken}` // 直接使用token，不添加"Bearer "前缀
        }
      });

      if (response && response.id) {
        return {
          id: response.id,
          username: response.username,
          discriminator: response.discriminator || response.global_name || '0000',
          avatar: response.avatar,
          email: response.email,
          verified: response.verified || false,
          global_name: response.global_name
        };
      } else {
        throw new Error('获取用户信息失败：响应格式无效');
      }
    } catch (error) {
      console.error('获取用户信息失败:', error);

      // 如果是网络错误或API不可用，返回null让上层处理
      if (error.message.includes('fetch') || error.message.includes('网络') || error.message.includes('超时')) {
        throw new Error('网络连接失败，请检查网络连接后重试');
      }

      // 如果是401错误，说明token无效
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        throw new Error('Discord token无效或已过期');
      }

      // 其他错误
      throw new Error('验证Discord token时发生错误：' + error.message);
    }
  }
}

// Discord应用启动管理
class DiscordAppLauncher {
  constructor(tokenManager) {
    this.tokenManager = tokenManager;
  }

  // 启动Discord应用
  async launchDiscordApp(userInfo, token) {
    try {
      console.log('准备启动Discord应用...');

      // 1. 验证token有效性
      if (!this.tokenManager.isTokenValid()) {
        throw new Error('Token无效，无法启动应用');
      }

      // 2. 通过安全IPC发送token到主进程
      if (window.electronAPI && window.electronAPI.auth && window.electronAPI.auth.setToken) {
        const tokenResult = await window.electronAPI.auth.setToken({
          access_token: token,
          user_info: userInfo,
          timestamp: Date.now()
        });

        if (!tokenResult.success) {
          throw new Error(tokenResult.error || 'Token存储到主进程失败');
        }

        console.log('Token已安全存储到主进程');
      } else {
        console.warn('安全IPC接口不可用，token仅存储在渲染进程');
      }

      // 3. 显示启动成功消息
      this.showLaunchSuccess(userInfo);

      // 4. 延迟后跳转到Discord界面并注入token
      setTimeout(() => {
        this.redirectToDiscordWithToken(token);
      }, 2000);

      return {
        success: true,
        message: 'Discord应用启动成功'
      };

    } catch (error) {
      console.error('Discord应用启动失败:', error);
      return {
        success: false,
        error: error.message
      };
    }
  }

  // 显示启动成功消息
  showLaunchSuccess(userInfo) {
    const message = `欢迎 ${userInfo.username}！正在启动Discord...`;

    // 使用现有的成功消息显示函数
    if (window.loginModule && typeof showSuccessMessage === 'function') {
      showSuccessMessage(message);
    } else {
      console.log(message);
    }
  }

  // 跳转到Discord界面并注入token
  async redirectToDiscordWithToken(token) {
    console.log('跳转到Discord主界面并注入token');

    // 通过安全IPC启动Discord应用并注入token
    if (window.electronAPI && window.electronAPI.auth && window.electronAPI.auth.launchDiscord) {
      try {
        const launchResult = await window.electronAPI.auth.launchDiscord({
          url: 'https://discord.com/app',
          width: 1200,
          height: 800,
          resizable: true,
          token: token // 传递token用于注入
        });

        if (launchResult.success) {
          console.log('Discord应用启动成功，token已注入');
          
          // Discord启动成功后隐藏主窗口
          setTimeout(async () => {
            try {
              const hideResult = await window.electronAPI.auth.hideMainWindow();
              if (hideResult.success) {
                console.log('主窗口已隐藏，用户现在只看到Discord窗口');
              } else {
                console.warn('隐藏主窗口失败:', hideResult.error);
              }
            } catch (error) {
              console.error('隐藏主窗口时发生错误:', error);
            }
          }, 1000); // 延迟1秒确保Discord窗口完全加载
          
        } else {
          console.error('Discord应用启动失败:', launchResult.error);
          // 备用方案：使用模态窗口
          this.fallbackToModal(token);
        }
      } catch (error) {
        console.error('Discord启动过程发生错误:', error);
        this.fallbackToModal(token);
      }
    } else {
      // 备用方案：使用模态窗口
      this.fallbackToModal(token);
    }
  }

  // 备用方案：使用模态窗口打开Discord
  fallbackToModal(token) {
    if (window.electronAPI && window.electronAPI.modal) {
      // 创建带token注入功能的URL
      const discordUrl = 'https://discord.com/app';

      window.electronAPI.modal.open(discordUrl, {
        width: 1200,
        height: 800,
        resizable: true,
        token: token, // 传递token用于注入
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          webSecurity: false, // 允许token注入
          sandbox: false
        }
      });
    } else {
      console.error('无可用的Discord启动方法');
    }
  }

  // 跳转到Discord界面
  async redirectToDiscord() {
    // 这里可以加载Discord的主界面
    // 实际实现中可能需要加载不同的HTML页面或组件
    console.log('跳转到Discord主界面');

    // 示例：可以通过修改页面内容或加载新页面来实现
    // window.location.href = './discord-main.html';

    // 通过安全IPC启动Discord应用
    if (window.electronAPI && window.electronAPI.auth && window.electronAPI.auth.launchDiscord) {
      try {
        const launchResult = await window.electronAPI.auth.launchDiscord({
          url: 'https://discord.com/app',
          width: 1200,
          height: 800,
          resizable: true
        });

        if (launchResult.success) {
          console.log('Discord应用启动成功');
        } else {
          console.error('Discord应用启动失败:', launchResult.error);
          // 备用方案：使用模态窗口
          if (window.electronAPI.modal) {
            window.electronAPI.modal.open('https://discord.com/app', {
              width: 1200,
              height: 800,
              resizable: true
            });
          }
        }
      } catch (error) {
        console.error('Discord启动过程发生错误:', error);
      }
    } else {
      // 备用方案：使用模态窗口
      if (window.electronAPI && window.electronAPI.modal) {
        window.electronAPI.modal.open('https://discord.com/app', {
          width: 1200,
          height: 800,
          resizable: true
        });
      }
    }
  }
}

// 主要的认证API类
class DiscordAuthAPI {
  constructor() {
    this.tokenManager = new SecureTokenManager();
    this.oauthManager = new DiscordOAuthManager(this.tokenManager);
    this.authValidator = new AuthCodeValidator(this.tokenManager, this.oauthManager);
    this.appLauncher = new DiscordAppLauncher(this.tokenManager);
  }

  // 主要的登录方法
  async login(authCode) {
    try {
      console.log('开始Discord授权登录流程...');

      // 1. 验证授权码并获取token
      const authResult = await this.authValidator.validateAuthCode(authCode);

      if (!authResult.success) {
        return {
          success: false,
          error: authResult.error
        };
      }

      // 2. 启动Discord应用
      const launchResult = await this.appLauncher.launchDiscordApp(
          authResult.userInfo,
          authResult.token
      );

      if (!launchResult.success) {
        return {
          success: false,
          error: launchResult.error
        };
      }

      console.log('Discord登录流程完成');
      return {
        success: true,
        userInfo: authResult.userInfo,
        message: '登录成功，Discord正在启动...'
      };

    } catch (error) {
      console.error('Discord登录失败:', error);
      return {
        success: false,
        error: error.message || '登录过程发生未知错误'
      };
    }
  }

  // 检查当前登录状态
  isLoggedIn() {
    return this.tokenManager.isTokenValid();
  }

  // 登出
  logout() {
    this.tokenManager.clearToken();
    console.log('已登出Discord');
  }

  // 获取当前用户信息
  async getCurrentUser() {
    const tokenData = this.tokenManager.getToken();
    if (!tokenData) return null;

    try {
      return await this.authValidator.getUserInfo(tokenData.access_token);
    } catch (error) {
      console.error('获取当前用户信息失败:', error);
      return null;
    }
  }
}

// 导出API实例
window.discordAuthAPI = new DiscordAuthAPI();

// 导出给其他模块使用
if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    DiscordAuthAPI,
    SecureTokenManager,
    DiscordOAuthManager,
    AuthCodeValidator,
    DiscordAppLauncher
  };
}

console.log('Discord授权API模块已加载');
