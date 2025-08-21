/**
 * 书签清理助手 - 主要逻辑文件
 * 功能：检测无效书签，保护私有链接，提供清理功能
 */

class BookmarkCleaner {
    constructor() {
        this.bookmarks = [];
        this.invalidBookmarks = [];
        this.privateBookmarks = [];
        this.validBookmarks = [];
        this.isScanning = false;
        
        this.initElements();
        this.bindEvents();
    }

    /**
     * 初始化DOM元素引用
     */
    initElements() {
        this.scanBtn = document.getElementById('scanBtn');
        this.cleanBtn = document.getElementById('cleanBtn');
        this.progressContainer = document.querySelector('.progress-container');
        this.progressFill = document.querySelector('.progress-fill');
        this.progressText = document.querySelector('.progress-text');
        
        // 统计元素
        this.totalCount = document.getElementById('totalCount');
        this.invalidCount = document.getElementById('invalidCount');
        this.privateCount = document.getElementById('privateCount');
        this.validCount = document.getElementById('validCount');
        
        // 列表元素
        this.invalidList = document.getElementById('invalidList');
        this.privateList = document.getElementById('privateList');
        this.validList = document.getElementById('validList');
        this.invalidListCount = document.getElementById('invalidListCount');
        this.privateListCount = document.getElementById('privateListCount');
        this.validListCount = document.getElementById('validListCount');
    }

    /**
     * 绑定事件监听器
     */
    bindEvents() {
        this.scanBtn.addEventListener('click', () => this.startScan());
        this.cleanBtn.addEventListener('click', () => this.cleanInvalidBookmarks());
    }

    /**
     * 开始扫描书签
     */
    async startScan() {
        if (this.isScanning) return;
        
        this.isScanning = true;
        this.scanBtn.disabled = true;
        this.cleanBtn.disabled = true;
        this.showProgress();
        
        try {
            // 获取所有书签
            this.bookmarks = await this.getAllBookmarks();
            this.updateStat('totalCount', this.bookmarks.length);
            
            // 检测书签有效性
            await this.checkBookmarksValidity();
            
            // 更新界面
            this.updateUI();
            
        } catch (error) {
            console.error('扫描书签时出错:', error);
            this.showError('扫描书签时出错: ' + error.message);
        } finally {
            this.isScanning = false;
            this.scanBtn.disabled = false;
            this.hideProgress();
        }
    }

    /**
     * 获取所有书签
     */
    async getAllBookmarks() {
        return new Promise((resolve) => {
            chrome.bookmarks.getTree((bookmarkTreeNodes) => {
                const bookmarks = [];
                
                const extractBookmarks = (nodes) => {
                    for (const node of nodes) {
                        if (node.url) {
                            bookmarks.push({
                                id: node.id,
                                title: node.title,
                                url: node.url,
                                parentId: node.parentId,
                                dateAdded: node.dateAdded
                            });
                        } else if (node.children) {
                            extractBookmarks(node.children);
                        }
                    }
                };
                
                extractBookmarks(bookmarkTreeNodes);
                resolve(bookmarks);
            });
        });
    }

    /**
     * 检测书签有效性
     */
    async checkBookmarksValidity() {
        this.invalidBookmarks = [];
        this.privateBookmarks = [];
        this.validBookmarks = [];
        
        const batchSize = 5; // 批量处理，避免过多并发请求
        const totalBatches = Math.ceil(this.bookmarks.length / batchSize);
        
        for (let i = 0; i < totalBatches; i++) {
            const start = i * batchSize;
            const end = Math.min(start + batchSize, this.bookmarks.length);
            const batch = this.bookmarks.slice(start, end);
            
            // 更新进度
            const progress = ((i + 1) / totalBatches) * 100;
            this.updateProgress(progress, `检测中... ${Math.round(progress)}%`);
            
            // 并行检测当前批次
            const promises = batch.map(bookmark => this.checkBookmarkValidity(bookmark));
            await Promise.all(promises);
            
            // 添加小延迟，避免过于频繁的请求
            await this.delay(100);
        }
    }

    /**
     * 检测单个书签的有效性
     */
    async checkBookmarkValidity(bookmark) {
        try {
            const url = new URL(bookmark.url);
            const hostname = url.hostname;
            
            // 检查是否为私有IP地址
            if (this.isPrivateIP(hostname)) {
                this.privateBookmarks.push(bookmark);
                return;
            }
            
            // 检查是否为特殊协议
            if (this.isSpecialProtocol(url.protocol)) {
                this.validBookmarks.push(bookmark);
                return;
            }
            
            // 检测网络可达性
            const isValid = await this.checkNetworkAccess(bookmark.url);
            if (isValid) {
                this.validBookmarks.push(bookmark);
            } else {
                this.invalidBookmarks.push(bookmark);
            }
            
        } catch (error) {
            // URL解析失败，认为是无效书签
            this.invalidBookmarks.push(bookmark);
        }
    }

    /**
     * 检查是否为私有IP地址
     */
    isPrivateIP(hostname) {
        // 检查是否为IP地址
        const ipRegex = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/;
        const match = hostname.match(ipRegex);
        
        if (!match) return false;
        
        const [, a, b, c, d] = match.map(Number);
        
        // 检查IP地址范围
        return (
            // 127.0.0.0/8 (localhost)
            (a === 127) ||
            // 10.0.0.0/8 (私有网络)
            (a === 10) ||
            // 172.16.0.0/12 (私有网络)
            (a === 172 && b >= 16 && b <= 31) ||
            // 192.168.0.0/16 (私有网络)
            (a === 192 && b === 168) ||
            // 169.254.0.0/16 (链路本地地址)
            (a === 169 && b === 254) ||
            // 224.0.0.0/4 (多播地址)
            (a >= 224 && a <= 239) ||
            // 240.0.0.0/4 (保留地址)
            (a >= 240)
        );
    }

    /**
     * 检查是否为特殊协议
     */
    isSpecialProtocol(protocol) {
        const specialProtocols = ['chrome:', 'chrome-extension:', 'moz-extension:', 'file:', 'data:', 'about:'];
        return specialProtocols.includes(protocol);
    }

    /**
     * 检查网络访问
     */
    async checkNetworkAccess(url) {
        return new Promise((resolve) => {
            const timeout = setTimeout(() => {
                resolve(false);
            }, 5000); // 5秒超时
            
            fetch(url, { 
                method: 'HEAD',
                mode: 'no-cors'
            }).then(() => {
                clearTimeout(timeout);
                resolve(true);
            }).catch(() => {
                clearTimeout(timeout);
                resolve(false);
            });
        });
    }

    /**
     * 清理无效书签
     */
    async cleanInvalidBookmarks() {
        if (this.invalidBookmarks.length === 0) {
            this.showMessage('没有无效书签需要清理');
            return;
        }
        
        const confirmed = confirm(`确定要删除 ${this.invalidBookmarks.length} 个无效书签吗？\n\n此操作不可撤销！`);
        if (!confirmed) return;
        
        this.cleanBtn.disabled = true;
        this.showProgress();
        
        try {
            let deletedCount = 0;
            
            for (const bookmark of this.invalidBookmarks) {
                try {
                    await this.deleteBookmark(bookmark.id);
                    deletedCount++;
                    
                    const progress = (deletedCount / this.invalidBookmarks.length) * 100;
                    this.updateProgress(progress, `清理中... ${deletedCount}/${this.invalidBookmarks.length}`);
                    
                } catch (error) {
                    console.error('删除书签失败:', bookmark.title, error);
                }
                
                await this.delay(100); // 添加延迟
            }
            
            this.showMessage(`成功清理 ${deletedCount} 个无效书签！`);
            
            // 重新扫描
            await this.startScan();
            
        } catch (error) {
            console.error('清理书签时出错:', error);
            this.showError('清理书签时出错: ' + error.message);
        } finally {
            this.cleanBtn.disabled = false;
            this.hideProgress();
        }
    }

    /**
     * 删除书签
     */
    deleteBookmark(bookmarkId) {
        return new Promise((resolve, reject) => {
            chrome.bookmarks.remove(bookmarkId, () => {
                if (chrome.runtime.lastError) {
                    reject(new Error(chrome.runtime.lastError.message));
                } else {
                    resolve();
                }
            });
        });
    }

    /**
     * 更新界面
     */
    updateUI() {
        // 更新统计
        this.updateStat('invalidCount', this.invalidBookmarks.length);
        this.updateStat('privateCount', this.privateBookmarks.length);
        this.updateStat('validCount', this.validBookmarks.length);
        
        // 更新列表计数
        this.invalidListCount.textContent = this.invalidBookmarks.length;
        this.privateListCount.textContent = this.privateBookmarks.length;
        this.validListCount.textContent = this.validBookmarks.length;
        
        // 渲染列表
        this.renderBookmarkList(this.invalidList, this.invalidBookmarks, 'invalid');
        this.renderBookmarkList(this.privateList, this.privateBookmarks, 'private');
        this.renderBookmarkList(this.validList, this.validBookmarks, 'valid');
        
        // 启用清理按钮
        this.cleanBtn.disabled = this.invalidBookmarks.length === 0;
    }

    /**
     * 渲染书签列表
     */
    renderBookmarkList(container, bookmarks, type) {
        container.innerHTML = '';
        
        if (bookmarks.length === 0) {
            const emptyMsg = document.createElement('div');
            emptyMsg.className = 'empty-message';
            emptyMsg.textContent = type === 'invalid' ? '没有无效书签' : 
                                  type === 'private' ? '没有私有链接' : '没有有效书签';
            emptyMsg.style.padding = '20px';
            emptyMsg.style.textAlign = 'center';
            emptyMsg.style.color = '#666';
            container.appendChild(emptyMsg);
            return;
        }
        
        bookmarks.forEach(bookmark => {
            const item = document.createElement('div');
            item.className = 'bookmark-item';
            
            const icon = document.createElement('div');
            icon.className = 'bookmark-icon';
            icon.textContent = type === 'invalid' ? '❌' : 
                              type === 'private' ? '🔒' : '✅';
            
            const info = document.createElement('div');
            info.className = 'bookmark-info';
            
            const title = document.createElement('div');
            title.className = 'bookmark-title';
            title.textContent = bookmark.title || '无标题';
            
            const url = document.createElement('div');
            url.className = 'bookmark-url';
            url.textContent = bookmark.url;
            
            info.appendChild(title);
            info.appendChild(url);
            item.appendChild(icon);
            item.appendChild(info);
            container.appendChild(item);
        });
    }

    /**
     * 更新统计数字
     */
    updateStat(elementId, value) {
        const element = document.getElementById(elementId);
        if (element) {
            element.textContent = value;
        }
    }

    /**
     * 显示进度条
     */
    showProgress() {
        this.progressContainer.style.display = 'block';
    }

    /**
     * 隐藏进度条
     */
    hideProgress() {
        this.progressContainer.style.display = 'none';
    }

    /**
     * 更新进度
     */
    updateProgress(percentage, text) {
        this.progressFill.style.width = percentage + '%';
        this.progressText.textContent = text;
    }

    /**
     * 显示消息
     */
    showMessage(message) {
        alert(message);
    }

    /**
     * 显示错误
     */
    showError(error) {
        alert('错误: ' + error);
    }

    /**
     * 延迟函数
     */
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}

// 初始化应用
document.addEventListener('DOMContentLoaded', () => {
    new BookmarkCleaner();
});


