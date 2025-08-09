/**
 * 安全退出管理器
 * 统一处理所有应用退出场景，确保安全清理并记录退出原因
 */
const log = require('electron-log');
const { app } = require('electron');

class SecureExitManager {
    constructor() {
        this.exitReasons = {
            USER_REQUEST: 'user_request',           // 用户主动退出
            WINDOW_CLOSED: 'window_closed',         // 窗口关闭
            SECURITY_VIOLATION: 'security_violation', // 安全违规
            MEMORY_SCAN_DETECTED: 'memory_scan_detected', // 检测到内存扫描
            DEBUG_TOOL_DETECTED: 'debug_tool_detected',   // 检测到调试工具
            TOKEN_COMPROMISED: 'token_compromised',       // Token被泄露
            INTEGRITY_CHECK_FAILED: 'integrity_check_failed', // 完整性检查失败
            UNAUTHORIZED_ACCESS: 'unauthorized_access',    // 未授权访问
            SYSTEM_ERROR: 'system_error',           // 系统错误
            FORCED_SHUTDOWN: 'forced_shutdown',     // 强制关闭
            SESSION_EXPIRED: 'session_expired'      // 会话过期
        };
        
        this.exitInProgress = false;
        this.cleanupCallbacks = new Set();
        this.backendReportUrl = null; // 后端记录URL
        this.userInfo = null;
        
        // 绑定进程退出事件
        this.setupExitHandlers();
    }
    
    /**
     * 设置后端报告URL
     * @param {string} url - 后端API地址
     */
    setBackendReportUrl(url) {
        this.backendReportUrl = url;
        log.info('后端退出记录URL已设置:', url);
    }
    
    /**
     * 设置当前用户信息
     * @param {Object} userInfo - 用户信息
     */
    setUserInfo(userInfo) {
        this.userInfo = userInfo;
    }
    
    /**
     * 注册清理回调函数
     * @param {Function} callback - 清理函数
     */
    registerCleanupCallback(callback) {
        this.cleanupCallbacks.add(callback);
    }
    
    /**
     * 移除清理回调函数
     * @param {Function} callback - 清理函数
     */
    unregisterCleanupCallback(callback) {
        this.cleanupCallbacks.delete(callback);
    }
    
    /**
     * 安全退出应用
     * @param {string} reason - 退出原因（使用 exitReasons 中的值）
     * @param {Object} details - 详细信息
     * @param {boolean} immediate - 是否立即退出（跳过清理）
     */
    async secureExit(reason, details = {}, immediate = false) {
        if (this.exitInProgress) {
            log.warn('退出已在进行中，忽略重复请求');
            return;
        }
        
        this.exitInProgress = true;
        
        const exitInfo = {
            reason,
            details,
            timestamp: new Date().toISOString(),
            userInfo: this.userInfo,
            immediate,
            appVersion: app.getVersion(),
            platform: process.platform,
            nodeVersion: process.version
        };
        
        log.info('开始安全退出流程:', exitInfo);
        
        try {
            // 1. 立即发送退出记录到后端（优先级最高）
            await this.reportExitToBackend(exitInfo);
            
            // 2. 如果是安全威胁，立即退出
            if (this.isSecurityThreat(reason) || immediate) {
                log.warn('检测到安全威胁，执行紧急退出');
                await this.emergencyExit(exitInfo);
                return;
            }
            
            // 3. 正常退出流程 - 执行清理
            await this.performCleanup(exitInfo);
            
            // 4. 最终退出
            this.finalExit();
            
        } catch (error) {
            log.error('安全退出过程中发生错误:', error);
            // 出错时强制退出
            this.forceExit();
        }
    }
    
    /**
     * 判断是否为安全威胁
     * @param {string} reason - 退出原因
     * @returns {boolean}
     */
    isSecurityThreat(reason) {
        const threatReasons = [
            this.exitReasons.SECURITY_VIOLATION,
            this.exitReasons.MEMORY_SCAN_DETECTED,
            this.exitReasons.DEBUG_TOOL_DETECTED,
            this.exitReasons.TOKEN_COMPROMISED,
            this.exitReasons.INTEGRITY_CHECK_FAILED,
            this.exitReasons.UNAUTHORIZED_ACCESS
        ];
        
        return threatReasons.includes(reason);
    }
    
    /**
     * 紧急退出
     * @param {Object} exitInfo - 退出信息
     */
    async emergencyExit(exitInfo) {
        log.warn('执行紧急退出流程');
        
        try {
            // 只执行最关键的清理（限时3秒）
            const emergencyCleanup = Promise.race([
                this.performEmergencyCleanup(),
                new Promise(resolve => setTimeout(resolve, 3000))
            ]);
            
            await emergencyCleanup;
            
        } catch (error) {
            log.error('紧急清理失败:', error);
        } finally {
            // 无论如何都要退出
            this.forceExit();
        }
    }
    
    /**
     * 执行紧急清理
     */
    async performEmergencyCleanup() {
        log.info('执行紧急清理...');
        
        try {
            // 清理全局token数据
            if (global.discordAuthData) {
                delete global.discordAuthData;
            }
            
            // 清理安全内存（如果存在）
            if (global.secureMemoryManager) {
                global.secureMemoryManager.emergencyCleanup();
            }
            
            // 清理模态窗口
            if (global.modalWindowManager) {
                global.modalWindowManager.closeAllModalWindows();
            }
            
            log.info('紧急清理完成');
        } catch (error) {
            log.error('紧急清理失败:', error);
        }
    }
    
    /**
     * 执行正常清理
     * @param {Object} exitInfo - 退出信息
     */
    async performCleanup(exitInfo) {
        log.info('执行正常清理流程...');
        
        try {
            // 执行所有注册的清理回调
            const cleanupPromises = Array.from(this.cleanupCallbacks).map(callback => {
                return Promise.race([
                    callback(exitInfo),
                    new Promise(resolve => setTimeout(resolve, 5000)) // 单个清理最多5秒
                ]);
            });
            
            await Promise.allSettled(cleanupPromises);
            
            log.info('正常清理完成');
        } catch (error) {
            log.error('清理过程发生错误:', error);
        }
    }
    
    /**
     * 发送退出记录到后端
     * @param {Object} exitInfo - 退出信息
     */
    async reportExitToBackend(exitInfo) {
        if (!this.backendReportUrl) {
            log.warn('未设置后端报告URL，跳过退出记录');
            return;
        }
        
        try {
            log.info('发送退出记录到后端...');
            
            const reportData = {
                ...exitInfo,
                // 移除敏感信息
                userInfo: this.userInfo ? {
                    id: this.userInfo.id,
                    username: this.userInfo.username
                } : null
            };
            
            const response = await fetch(this.backendReportUrl, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                },
                body: JSON.stringify(reportData),
                signal: AbortSignal.timeout(5000) // 5秒超时
            });
            
            if (response.ok) {
                log.info('退出记录发送成功');
            } else {
                log.warn('退出记录发送失败:', response.status);
            }
            
        } catch (error) {
            log.error('发送退出记录失败:', error);
            // 不阻断退出流程
        }
    }
    
    /**
     * 最终退出
     */
    finalExit() {
        log.info('执行最终退出');
        
        try {
            // 关闭所有窗口
            const windows = require('electron').BrowserWindow.getAllWindows();
            windows.forEach(window => {
                if (!window.isDestroyed()) {
                    window.close();
                }
            });
            
            // 退出应用
            setTimeout(() => {
                app.quit();
            }, 1000);
            
        } catch (error) {
            log.error('最终退出失败:', error);
            this.forceExit();
        }
    }
    
    /**
     * 强制退出
     */
    forceExit() {
        log.warn('执行强制退出');
        
        try {
            app.exit(1); // 非正常退出码
        } catch (error) {
            // 最后的手段
            process.exit(1);
        }
    }
    
    /**
     * 设置进程退出处理器
     */
    setupExitHandlers() {
        // 正常退出
        app.on('before-quit', (event) => {
            if (!this.exitInProgress) {
                event.preventDefault();
                this.secureExit(this.exitReasons.USER_REQUEST, {
                    source: 'app_before_quit'
                });
            }
        });
        
        // 所有窗口关闭
        app.on('window-all-closed', () => {
            if (!this.exitInProgress) {
                this.secureExit(this.exitReasons.WINDOW_CLOSED, {
                    source: 'all_windows_closed'
                });
            }
        });
        
        // 处理未捕获异常
        process.on('uncaughtException', (error) => {
            log.error('未捕获异常:', error);
            this.secureExit(this.exitReasons.SYSTEM_ERROR, {
                error: error.message,
                stack: error.stack
            }, true); // 立即退出
        });
        
        // 处理未处理的Promise拒绝
        process.on('unhandledRejection', (reason) => {
            log.error('未处理的Promise拒绝:', reason);
            this.secureExit(this.exitReasons.SYSTEM_ERROR, {
                reason: reason.toString()
            }, true); // 立即退出
        });
        
        // 处理系统信号
        ['SIGINT', 'SIGTERM'].forEach(signal => {
            process.on(signal, () => {
                log.info(`收到系统信号 ${signal}`);
                this.secureExit(this.exitReasons.FORCED_SHUTDOWN, {
                    signal
                }, true);
            });
        });
    }
    
    /**
     * 获取退出原因枚举
     */
    getExitReasons() {
        return { ...this.exitReasons };
    }
}

// 创建全局实例
const secureExitManager = new SecureExitManager();

module.exports = secureExitManager;