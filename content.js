/**
 * 书签清理助手 - 内容脚本
 * 功能：在页面中注入侧边栏界面
 */

// 防止重复注入
if (window.bookmarkSidebarInstance) {
    console.log('书签清理助手已存在，跳过重复注入');
} else {
    class BookmarkSidebar {
    constructor() {
        this.isOpen = false;
        this.sidebar = null;
        this.overlay = null;
        this.init();
    }

    /**
     * 初始化侧边栏
     */
    init() {
        this.loadStyles();
        this.createSidebar();
        this.createOverlay();
        this.bindEvents();
    }

    /**
     * 动态加载样式
     */
    loadStyles() {
        // 检查是否已经加载了样式
        if (document.getElementById('bookmark-cleaner-styles')) {
            return;
        }

        const style = document.createElement('style');
        style.id = 'bookmark-cleaner-styles';
        style.textContent = `
/* 书签清理助手 - 侧边栏样式 */

/* 侧边栏容器 */
.bookmark-cleaner-sidebar {
    position: fixed;
    top: 0;
    right: -400px;
    width: 400px;
    height: 100vh;
    background: white;
    box-shadow: -5px 0 20px rgba(0, 0, 0, 0.15);
    z-index: 2147483647;
    transition: right 0.3s ease;
    overflow-y: auto;
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.bookmark-cleaner-sidebar.open {
    right: 0;
}

/* 遮罩层 */
.bookmark-cleaner-overlay {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background: rgba(0, 0, 0, 0.5);
    z-index: 2147483646;
    opacity: 0;
    visibility: hidden;
    transition: all 0.3s ease;
}

.bookmark-cleaner-overlay.open {
    opacity: 1;
    visibility: visible;
}

/* 侧边栏头部 */
.sidebar-header {
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 20px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    position: sticky;
    top: 0;
    z-index: 10;
}

.sidebar-header h2 {
    margin: 0;
    font-size: 20px;
    font-weight: 600;
}

.close-btn {
    background: none;
    border: none;
    color: white;
    font-size: 24px;
    cursor: pointer;
    padding: 0;
    width: 30px;
    height: 30px;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 50%;
    transition: background 0.2s ease;
}

.close-btn:hover {
    background: rgba(255, 255, 255, 0.2);
}

/* 侧边栏内容 */
.sidebar-content {
    padding: 20px;
}

/* 控制面板 */
.control-panel {
    margin-bottom: 20px;
}

.folder-selector {
    margin-bottom: 15px;
}

.folder-selector label {
    display: block;
    font-size: 14px;
    font-weight: 500;
    color: #333;
    margin-bottom: 8px;
}

.folder-tree-container {
    border: 1px solid #ddd;
    border-radius: 6px;
    background: white;
    max-height: 250px;
    overflow-y: auto;
}

.folder-tree {
    padding: 8px;
}

.tree-node {
    margin: 1px 0;
    font-size: 14px;
    line-height: 1.4;
}

.tree-node-content {
    display: flex;
    align-items: center;
    padding: 4px 6px;
    border-radius: 4px;
    cursor: pointer;
    transition: background 0.2s ease;
    user-select: none;
}

.tree-node-content:hover {
    background: #f5f5f5;
}

.tree-node-content.selected {
    background: #e3f2fd;
}

.tree-expand-icon {
    width: 16px;
    height: 16px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    margin-right: 4px;
    font-size: 12px;
    color: #666;
    transition: transform 0.2s ease;
}

.tree-expand-icon.expanded {
    transform: rotate(90deg);
}

.tree-checkbox {
    margin: 0 6px 0 0;
    cursor: pointer;
}

.tree-icon {
    width: 16px;
    height: 16px;
    margin-right: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 14px;
}

.tree-label {
    flex: 1;
    color: #333;
    font-size: 14px;
}

.tree-count {
    color: #666;
    font-size: 12px;
    margin-left: 8px;
}

.tree-children {
    margin-left: 20px;
    border-left: 1px solid #e0e0e0;
    padding-left: 12px;
    overflow: hidden;
    transition: all 0.3s ease;
}

.tree-children.collapsed {
    max-height: 0;
    opacity: 0;
}

.tree-children.expanded {
    max-height: 1000px;
    opacity: 1;
}

.folder-info {
    padding: 8px 10px;
    color: #666;
    font-size: 12px;
    border-top: 1px solid #e9ecef;
    background: #f8f9fa;
}

/* 复选框样式 */
.tree-checkbox {
    appearance: none;
    -webkit-appearance: none;
    width: 16px;
    height: 16px;
    border: 1px solid #ccc;
    border-radius: 2px;
    background: white;
    position: relative;
    cursor: pointer;
}

.tree-checkbox:checked {
    background: #667eea;
    border-color: #667eea;
}

.tree-checkbox:checked::after {
    content: '✓';
    position: absolute;
    top: 0;
    left: 2px;
    color: white;
    font-size: 12px;
    font-weight: bold;
}

.tree-checkbox.indeterminate {
    background: #667eea;
    border-color: #667eea;
}

.tree-checkbox.indeterminate::after {
    content: '−';
    position: absolute;
    top: -2px;
    left: 3px;
    color: white;
    font-size: 14px;
    font-weight: bold;
}

.action-buttons {
    display: flex;
    gap: 10px;
}

.btn {
    flex: 1;
    padding: 12px 16px;
    border: none;
    border-radius: 8px;
    font-size: 14px;
    font-weight: 500;
    cursor: pointer;
    transition: all 0.3s ease;
}

/* 清理选项 */
.clean-options {
    margin-bottom: 20px;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
    border: 1px solid #e9ecef;
}

.clean-options h4 {
    margin: 0 0 10px 0;
    font-size: 16px;
    color: #333;
}

.option-group {
    display: flex;
    flex-direction: column;
    gap: 10px;
}

.radio-option {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 8px;
    border-radius: 6px;
    transition: background 0.2s ease;
}

.radio-option:hover {
    background: #e9ecef;
}

.radio-option input[type="radio"] {
    margin: 0;
}

.radio-option span {
    font-size: 14px;
    color: #333;
}

/* 设置选项 */
.settings-options {
    margin-bottom: 20px;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
    border: 1px solid #e9ecef;
}

.settings-options h4 {
    margin: 0 0 10px 0;
    font-size: 16px;
    color: #333;
}

.setting-option {
    display: flex;
    flex-direction: column;
    gap: 5px;
    cursor: pointer;
    padding: 8px;
    border-radius: 6px;
    transition: background 0.2s ease;
}

.setting-option:hover {
    background: #e9ecef;
}

.setting-option span {
    font-size: 14px;
    color: #333;
    font-weight: 500;
}

.timeout-input {
    width: 80px;
    padding: 6px 8px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    background: white;
}

.timeout-input:focus {
    outline: none;
    border-color: #667eea;
    box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

.setting-option small {
    font-size: 12px;
    color: #666;
    font-style: italic;
}

.btn-primary {
    background: #667eea;
    color: white;
}

.btn-primary:hover:not(:disabled) {
    background: #5a6fd8;
    transform: translateY(-1px);
}

.btn-danger {
    background: #e74c3c;
    color: white;
}

.btn-danger:hover:not(:disabled) {
    background: #c0392b;
    transform: translateY(-1px);
}

.btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
    transform: none;
}

/* 进度条 */
.progress-container {
    margin-bottom: 20px;
    padding: 15px;
    background: #f8f9fa;
    border-radius: 8px;
    border: 1px solid #e9ecef;
}

.progress-bar {
    width: 100%;
    height: 8px;
    background: #f0f0f0;
    border-radius: 4px;
    overflow: hidden;
    margin-bottom: 10px;
}

.progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #667eea, #764ba2);
    width: 0%;
    transition: width 0.3s ease;
    animation: pulse 2s infinite;
}

@keyframes pulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.7; }
}

.progress-text {
    text-align: center;
    font-size: 14px;
    color: #666;
}

/* 统计信息 */
.stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 15px;
    margin-bottom: 20px;
}

.stat-item {
    background: #f8f9fa;
    padding: 15px;
    border-radius: 8px;
    text-align: center;
    border: 1px solid #e9ecef;
}

.stat-label {
    display: block;
    font-size: 12px;
    color: #666;
    margin-bottom: 5px;
}

.stat-value {
    display: block;
    font-size: 24px;
    font-weight: 600;
    color: #333;
}

/* 书签列表 */
.bookmark-lists {
    margin-bottom: 20px;
}

.list-section {
    margin-bottom: 20px;
}

.list-section h3 {
    font-size: 16px;
    margin-bottom: 10px;
    padding: 10px;
    background: #f8f9fa;
    border-radius: 6px;
    border-left: 4px solid #667eea;
}

.bookmark-list {
    max-height: 200px;
    overflow-y: auto;
    border: 1px solid #e9ecef;
    border-radius: 6px;
    background: white;
}

.bookmark-list.protected {
    border-left-color: #28a745;
}

.bookmark-item {
    padding: 12px;
    border-bottom: 1px solid #f0f0f0;
    display: flex;
    align-items: flex-start;
    gap: 12px;
    transition: background 0.2s ease;
}

.bookmark-item:hover {
    background: #f8f9fa;
}

.bookmark-item:last-child {
    border-bottom: none;
}

.bookmark-icon {
    width: 20px;
    height: 20px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
}

.bookmark-info {
    flex: 1;
    min-width: 0;
}

.bookmark-title {
    font-size: 14px;
    font-weight: 500;
    color: #333;
    margin-bottom: 4px;
    line-height: 1.3;
    word-wrap: break-word;
}

.bookmark-url {
    font-size: 12px;
    color: #666;
    line-height: 1.3;
    word-wrap: break-word;
    font-family: 'Courier New', monospace;
}

/* 页脚 */
.footer {
    padding: 15px 20px;
    background: #f8f9fa;
    border-top: 1px solid #e9ecef;
    text-align: center;
    margin: 0 -20px -20px -20px;
}

.footer p {
    font-size: 12px;
    color: #666;
    line-height: 1.4;
    margin: 0;
}

/* 响应式设计 */
@media (max-width: 480px) {
    .bookmark-cleaner-sidebar {
        width: 100vw;
        right: -100vw;
    }
    
    .stats {
        grid-template-columns: 1fr;
    }
    
    .control-panel {
        flex-direction: column;
    }
}
        `;
        
        document.head.appendChild(style);
    }

    /**
     * 创建侧边栏元素
     */
    createSidebar() {
        this.sidebar = document.createElement('div');
        this.sidebar.id = 'bookmark-cleaner-sidebar';
        this.sidebar.className = 'bookmark-cleaner-sidebar';
        this.sidebar.innerHTML = `
            <div class="sidebar-header">
                <h2>📚 书签清理助手</h2>
                <button class="close-btn" id="close-sidebar">×</button>
            </div>
            
            <div class="sidebar-content">
                <div class="control-panel">
                    <div class="folder-selector">
                        <label>选择书签文件夹:</label>
                        <div class="folder-tree-container">
                            <div class="folder-tree" id="folderTree">
                                <!-- 树形控件将在这里动态生成 -->
                            </div>
                            <div class="folder-info">
                                <small>支持多选和逐层级展开，默认展开包含书签的文件夹</small>
                            </div>
                        </div>
                    </div>
                    <div class="action-buttons">
                        <button id="scanBtn" class="btn btn-primary">
                            🔍 开始检测
                        </button>
                        <button id="cleanBtn" class="btn btn-danger" disabled>
                            🗑️ 清理无效书签
                        </button>
                    </div>
                </div>

                <div class="clean-options" style="display: none;">
                    <h4>清理选项</h4>
                    <div class="option-group">
                        <label class="radio-option">
                            <input type="radio" name="cleanOption" value="move" checked>
                            <span>📁 移动到"失效书签"文件夹</span>
                        </label>
                        <label class="radio-option">
                            <input type="radio" name="cleanOption" value="delete">
                            <span>🗑️ 直接删除</span>
                        </label>
                    </div>
                </div>

                <div class="settings-options">
                    <h4>检测设置</h4>
                    <div class="option-group">
                        <label class="setting-option">
                            <span>⏱️ 超时时间 (秒):</span>
                            <input type="number" id="timeoutInput" min="5" max="60" value="15" class="timeout-input">
                            <small>建议范围: 5-60秒，默认15秒</small>
                        </label>
                    </div>
                </div>

                <div class="progress-container" style="display: none;">
                    <div class="progress-bar">
                        <div class="progress-fill"></div>
                    </div>
                    <div class="progress-text">检测中...</div>
                </div>

                <div class="results-container">
                    <div class="stats">
                        <div class="stat-item">
                            <span class="stat-label">总书签数</span>
                            <span id="totalCount" class="stat-value">0</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">无效书签</span>
                            <span id="invalidCount" class="stat-value">0</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">私有链接</span>
                            <span id="privateCount" class="stat-value">0</span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">有效书签</span>
                            <span id="validCount" class="stat-value">0</span>
                        </div>
                    </div>

                    <div class="bookmark-lists">
                        <div class="list-section">
                            <h3>❌ 无效书签 (<span id="invalidListCount">0</span>)</h3>
                            <div id="invalidList" class="bookmark-list"></div>
                        </div>

                        <div class="list-section">
                            <h3>🔒 私有链接 (<span id="privateListCount">0</span>)</h3>
                            <div id="privateList" class="bookmark-list protected"></div>
                        </div>

                        <div class="list-section">
                            <h3>✅ 有效书签 (<span id="validListCount">0</span>)</h3>
                            <div id="validList" class="bookmark-list"></div>
                        </div>
                    </div>
                </div>

                <div class="footer">
                    <p>💡 提示：私有链接（内网地址）将被自动保护，不会被清理</p>
                </div>
            </div>
        `;

        document.body.appendChild(this.sidebar);
    }

    /**
     * 创建遮罩层
     */
    createOverlay() {
        this.overlay = document.createElement('div');
        this.overlay.id = 'bookmark-cleaner-overlay';
        this.overlay.className = 'bookmark-cleaner-overlay';
        document.body.appendChild(this.overlay);
    }

    /**
     * 绑定事件
     */
    bindEvents() {
        // 关闭按钮
        document.getElementById('close-sidebar').addEventListener('click', () => {
            this.close();
        });

        // 遮罩层点击关闭
        this.overlay.addEventListener('click', () => {
            this.close();
        });

        // ESC键关闭
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.isOpen) {
                this.close();
            }
        });

        // 文件夹选择器事件已在bindFolderTreeEvents中处理

        // 检测按钮
        document.getElementById('scanBtn').addEventListener('click', () => {
            this.startScan();
        });

        // 清理按钮
        document.getElementById('cleanBtn').addEventListener('click', () => {
            this.cleanInvalidBookmarks();
        });

        // 超时时间输入框验证
        document.getElementById('timeoutInput').addEventListener('input', (e) => {
            let value = parseInt(e.target.value);
            if (isNaN(value)) {
                e.target.value = 15;
            } else if (value < 5) {
                e.target.value = 5;
            } else if (value > 60) {
                e.target.value = 60;
            }
        });
    }

    /**
     * 加载书签文件夹
     */
    async loadFolders() {
        // 防止重复加载
        if (this.isLoadingFolders) {
            console.log('文件夹正在加载中，跳过重复请求');
            return;
        }
        
        this.isLoadingFolders = true;
        
        try {
            console.log('开始加载文件夹列表');
            const response = await chrome.runtime.sendMessage({ action: 'getBookmarkFolders' });
            console.log('收到文件夹响应:', response);
            
            if (response && response.success) {
                console.log('文件夹加载成功，数量:', response.folders.length);
                this.populateFolderSelect(response.folders);
            } else {
                console.error('获取文件夹失败:', response ? response.error : '无响应');
                this.showError('获取文件夹失败');
            }
        } catch (error) {
            console.error('加载文件夹时出错:', error);
            this.showError('加载文件夹时出错: ' + error.message);
        } finally {
            this.isLoadingFolders = false;
        }
    }

    /**
     * 填充文件夹选择器
     */
    populateFolderSelect(folders) {
        console.log('开始填充文件夹选择器，文件夹数量:', folders.length);
        
        const treeContainer = document.getElementById('folderTree');
        if (!treeContainer) {
            console.error('找不到folderTree容器');
            return;
        }
        
        // 清空现有内容
        treeContainer.innerHTML = '';
        
        try {
            // 添加"所有书签"选项
            const allNode = this.createTreeNode({
                id: 'all',
                title: '所有书签',
                hasBookmarks: true,
                childrenCount: 0
            }, true);
            treeContainer.appendChild(allNode);
            
            // 构建文件夹树
            const folderTree = this.buildFolderTree(folders);
            console.log('构建的文件夹树:', folderTree);
            
            // 渲染文件夹树
            this.renderFolderTree(folderTree, treeContainer);
            
            // 绑定事件
            this.bindTreeEvents();
            
            console.log('文件夹选择器填充完成');
        } catch (error) {
            console.error('填充文件夹选择器时出错:', error);
        }
    }

    /**
     * 构建文件夹树结构
     */
    buildFolderTree(folders) {
        const tree = [];
        const folderMap = new Map();
        
        // 创建文件夹映射
        folders.forEach(folder => {
            if (folder.hasBookmarks) {
                folderMap.set(folder.id, {
                    ...folder,
                    children: []
                });
            }
        });
        
        // 构建树结构
        folders.forEach(folder => {
            if (folder.hasBookmarks) {
                const node = folderMap.get(folder.id);
                if (folder.parentId && folder.parentId !== '0' && folder.parentId !== '1') {
                    const parent = folderMap.get(folder.parentId);
                    if (parent) {
                        parent.children.push(node);
                    }
                } else {
                    tree.push(node);
                }
            }
        });
        
        return tree;
    }

    /**
     * 创建树节点
     */
    createTreeNode(folder, isAllNode = false) {
        try {
            const node = document.createElement('div');
            node.className = 'tree-node';
            node.dataset.folderId = folder.id;
            
            const hasChildren = folder.children && folder.children.length > 0;
            const expandIcon = hasChildren ? '▶' : '';
            
            node.innerHTML = `
                <div class="tree-node-content">
                    ${hasChildren ? `<span class="tree-expand-icon" data-folder-id="${folder.id}">${expandIcon}</span>` : '<span class="tree-expand-icon" style="visibility: hidden;"></span>'}
                    <input type="checkbox" class="tree-checkbox" value="${folder.id}" ${isAllNode ? 'checked' : ''}>
                    <span class="tree-icon">📁</span>
                    <span class="tree-label">${folder.title}</span>
                    ${folder.childrenCount > 0 ? `<span class="tree-count">(${folder.childrenCount})</span>` : ''}
                </div>
                ${hasChildren ? `<div class="tree-children collapsed" id="children-${folder.id}"></div>` : ''}
            `;
            
            // 递归创建子节点
            if (hasChildren) {
                const childrenContainer = node.querySelector(`#children-${folder.id}`);
                if (childrenContainer) {
                    folder.children.forEach(child => {
                        const childNode = this.createTreeNode(child);
                        childrenContainer.appendChild(childNode);
                    });
                }
            }
            
            return node;
        } catch (error) {
            console.error('创建树节点时出错:', error, folder);
            // 返回一个简单的错误节点
            const errorNode = document.createElement('div');
            errorNode.className = 'tree-node';
            errorNode.innerHTML = `<div class="tree-node-content"><span class="tree-label">错误: ${folder.title}</span></div>`;
            return errorNode;
        }
    }

    /**
     * 渲染文件夹树
     */
    renderFolderTree(folders, container) {
        folders.forEach(folder => {
            const node = this.createTreeNode(folder);
            container.appendChild(node);
        });
    }

    /**
     * 绑定树事件
     */
    bindTreeEvents() {
        // 复选框事件
        document.querySelectorAll('.tree-checkbox').forEach(checkbox => {
            checkbox.addEventListener('change', (e) => {
                this.handleTreeSelection(e);
            });
        });
        
        // 展开/折叠事件
        document.querySelectorAll('.tree-expand-icon').forEach(expandBtn => {
            if (expandBtn.style.visibility !== 'hidden') {
                expandBtn.addEventListener('click', (e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    this.toggleTreeExpansion(e.target.dataset.folderId);
                });
            }
        });
    }

    /**
     * 处理树选择
     */
    handleTreeSelection(event) {
        const checkbox = event.target;
        const folderId = checkbox.value;
        
        if (folderId === 'all') {
            // 如果选择了"所有书签"，取消其他选择
            if (checkbox.checked) {
                document.querySelectorAll('.tree-checkbox').forEach(cb => {
                    if (cb.value !== 'all') {
                        cb.checked = false;
                        cb.classList.remove('indeterminate');
                    }
                });
            }
        } else {
            // 如果选择了特定文件夹，取消"所有书签"的选择
            if (checkbox.checked) {
                const allCheckbox = document.querySelector('.tree-checkbox[value="all"]');
                if (allCheckbox) {
                    allCheckbox.checked = false;
                    allCheckbox.classList.remove('indeterminate');
                }
            }
            
            // 更新父节点的状态
            this.updateParentCheckbox(checkbox);
        }
    }

    /**
     * 更新父节点复选框状态
     */
    updateParentCheckbox(checkbox) {
        const node = checkbox.closest('.tree-node');
        const parentNode = node.parentElement.closest('.tree-node');
        
        if (parentNode) {
            const parentCheckbox = parentNode.querySelector('.tree-checkbox');
            const siblingCheckboxes = parentNode.querySelectorAll('.tree-children .tree-checkbox');
            const checkedCount = Array.from(siblingCheckboxes).filter(cb => cb.checked).length;
            
            if (checkedCount === 0) {
                parentCheckbox.checked = false;
                parentCheckbox.classList.remove('indeterminate');
            } else if (checkedCount === siblingCheckboxes.length) {
                parentCheckbox.checked = true;
                parentCheckbox.classList.remove('indeterminate');
            } else {
                parentCheckbox.checked = false;
                parentCheckbox.classList.add('indeterminate');
            }
        }
    }

    /**
     * 切换树展开/折叠
     */
    toggleTreeExpansion(folderId) {
        const childrenContainer = document.getElementById(`children-${folderId}`);
        const expandBtn = document.querySelector(`[data-folder-id="${folderId}"]`);
        
        if (childrenContainer.classList.contains('collapsed')) {
            childrenContainer.classList.remove('collapsed');
            childrenContainer.classList.add('expanded');
            expandBtn.classList.add('expanded');
        } else {
            childrenContainer.classList.remove('expanded');
            childrenContainer.classList.add('collapsed');
            expandBtn.classList.remove('expanded');
        }
    }

    /**
     * 默认展开包含书签的文件夹
     */
    expandBookmarkFolders() {
        // 展开所有包含书签的文件夹
        document.querySelectorAll('.tree-node').forEach(node => {
            const checkbox = node.querySelector('.tree-checkbox');
            if (checkbox && checkbox.value !== 'all') {
                const expandBtn = node.querySelector('.tree-expand-icon');
                if (expandBtn && expandBtn.style.visibility !== 'hidden') {
                    this.toggleTreeExpansion(checkbox.value);
                }
            }
        });
    }

    /**
     * 打开侧边栏
     */
    open() {
        this.isOpen = true;
        this.sidebar.classList.add('open');
        this.overlay.classList.add('open');
        document.body.style.overflow = 'hidden';
        
        // 延迟加载文件夹列表，确保DOM完全准备好
        setTimeout(() => {
            this.loadFolders();
        }, 100);
    }

    /**
     * 关闭侧边栏
     */
    close() {
        this.isOpen = false;
        this.sidebar.classList.remove('open');
        this.overlay.classList.remove('open');
        document.body.style.overflow = '';
    }

    /**
     * 开始扫描书签
     */
    async startScan() {
        const scanBtn = document.getElementById('scanBtn');
        const cleanBtn = document.getElementById('cleanBtn');
        
        if (scanBtn.disabled) return;
        
        scanBtn.disabled = true;
        cleanBtn.disabled = true;
        this.showProgress();
        
        try {
            // 获取选中的文件夹
            const selectedCheckboxes = document.querySelectorAll('.tree-checkbox:checked');
            const selectedFolderIds = Array.from(selectedCheckboxes).map(cb => cb.value);
            let allBookmarks = [];
            
            console.log('选中的文件夹:', selectedFolderIds);
            
            // 处理多选文件夹
            for (const folderId of selectedFolderIds) {
                let response;
                
                if (folderId === 'all') {
                    // 获取所有书签
                    response = await chrome.runtime.sendMessage({ action: 'getBookmarks' });
                } else {
                    // 获取指定文件夹的书签
                    response = await chrome.runtime.sendMessage({ 
                        action: 'getBookmarksByFolder', 
                        folderId: folderId 
                    });
                }
                
                if (response.success) {
                    allBookmarks = allBookmarks.concat(response.bookmarks);
                }
            }
            
            // 去重（避免重复的书签）
            const uniqueBookmarks = allBookmarks.filter((bookmark, index, self) => 
                index === self.findIndex(b => b.id === bookmark.id)
            );
            
            console.log(`总共获取到 ${uniqueBookmarks.length} 个书签`);
            this.updateStat('totalCount', uniqueBookmarks.length);
            
            // 获取用户设置的超时时间
            const timeoutInput = document.getElementById('timeoutInput');
            let timeoutSeconds = parseInt(timeoutInput.value) || 15;
            
            // 验证超时时间范围
            if (timeoutSeconds < 5) {
                timeoutSeconds = 5;
                timeoutInput.value = 5;
            } else if (timeoutSeconds > 60) {
                timeoutSeconds = 60;
                timeoutInput.value = 60;
            }
            
            console.log(`使用超时时间: ${timeoutSeconds}秒`);
            
            // 检测书签有效性
            await this.checkBookmarksValidity(uniqueBookmarks, timeoutSeconds);
            
            // 更新界面
            this.updateUI();
            
        } catch (error) {
            console.error('扫描书签时出错:', error);
            this.showError('扫描书签时出错: ' + error.message);
        } finally {
            scanBtn.disabled = false;
            this.hideProgress();
        }
    }

    /**
     * 检测书签有效性
     */
    async checkBookmarksValidity(bookmarks, timeoutSeconds = 15) {
        this.invalidBookmarks = [];
        this.privateBookmarks = [];
        this.validBookmarks = [];
        
        const batchSize = 5;
        const totalBatches = Math.ceil(bookmarks.length / batchSize);
        
        for (let i = 0; i < totalBatches; i++) {
            const start = i * batchSize;
            const end = Math.min(start + batchSize, bookmarks.length);
            const batch = bookmarks.slice(start, end);
            
            // 更新进度
            const progress = ((i + 1) / totalBatches) * 100;
            this.updateProgress(progress, `检测中... ${Math.round(progress)}%`);
            
            // 并行检测当前批次
            const promises = batch.map(bookmark => this.checkBookmarkValidity(bookmark, timeoutSeconds));
            await Promise.all(promises);
            
            // 添加小延迟
            await this.delay(100);
        }
    }

    /**
     * 检测单个书签的有效性
     */
    async checkBookmarkValidity(bookmark, timeoutSeconds = 15) {
        try {
            const response = await chrome.runtime.sendMessage({
                action: 'checkBookmarkValidity',
                url: bookmark.url,
                timeout: timeoutSeconds * 1000 // 转换为毫秒
            });
            
            if (response.success) {
                if (response.isPrivate) {
                    this.privateBookmarks.push(bookmark);
                } else if (response.isValid) {
                    this.validBookmarks.push(bookmark);
                } else {
                    this.invalidBookmarks.push(bookmark);
                }
            } else {
                this.invalidBookmarks.push(bookmark);
            }
            
        } catch (error) {
            this.invalidBookmarks.push(bookmark);
        }
    }

    /**
     * 清理无效书签
     */
    async cleanInvalidBookmarks() {
        if (!this.invalidBookmarks || this.invalidBookmarks.length === 0) {
            this.showMessage('没有无效书签需要清理');
            return;
        }

        // 获取清理选项
        const cleanOption = document.querySelector('input[name="cleanOption"]:checked').value;
        const actionText = cleanOption === 'move' ? '移动' : '删除';
        
        const confirmed = confirm(`确定要${actionText} ${this.invalidBookmarks.length} 个无效书签吗？\n\n此操作不可撤销！`);
        if (!confirmed) return;
        
        const cleanBtn = document.getElementById('cleanBtn');
        cleanBtn.disabled = true;
        this.showProgress();
        
        try {
            let successCount = 0;
            let errorCount = 0;

            if (cleanOption === 'move') {
                // 移动到失效书签文件夹
                const bookmarkIds = this.invalidBookmarks.map(b => b.id);
                const response = await chrome.runtime.sendMessage({
                    action: 'moveToInvalidFolder',
                    bookmarkIds: bookmarkIds
                });
                
                if (response.success) {
                    successCount = response.movedCount;
                    errorCount = response.errorCount;
                }
            } else {
                // 直接删除
                for (const bookmark of this.invalidBookmarks) {
                    try {
                        const response = await chrome.runtime.sendMessage({
                            action: 'deleteBookmark',
                            bookmarkId: bookmark.id
                        });
                        
                        if (response.success) {
                            successCount++;
                        }
                        
                        const progress = (successCount / this.invalidBookmarks.length) * 100;
                        this.updateProgress(progress, `清理中... ${successCount}/${this.invalidBookmarks.length}`);
                        
                    } catch (error) {
                        console.error('删除书签失败:', bookmark.title, error);
                        errorCount++;
                    }
                    
                    await this.delay(100);
                }
            }
            
            this.showMessage(`${actionText}完成！成功${actionText} ${successCount} 个书签，失败 ${errorCount} 个`);
            
            // 重新扫描
            await this.startScan();
            
        } catch (error) {
            console.error('清理书签时出错:', error);
            this.showError('清理书签时出错: ' + error.message);
        } finally {
            cleanBtn.disabled = false;
            this.hideProgress();
        }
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
        document.getElementById('invalidListCount').textContent = this.invalidBookmarks.length;
        document.getElementById('privateListCount').textContent = this.privateBookmarks.length;
        document.getElementById('validListCount').textContent = this.validBookmarks.length;
        
        // 渲染列表
        this.renderBookmarkList('invalidList', this.invalidBookmarks, 'invalid');
        this.renderBookmarkList('privateList', this.privateBookmarks, 'private');
        this.renderBookmarkList('validList', this.validBookmarks, 'valid');
        
        // 启用清理按钮并显示清理选项
        const cleanBtn = document.getElementById('cleanBtn');
        const cleanOptions = document.querySelector('.clean-options');
        
        if (this.invalidBookmarks.length > 0) {
            cleanBtn.disabled = false;
            cleanOptions.style.display = 'block';
        } else {
            cleanBtn.disabled = true;
            cleanOptions.style.display = 'none';
        }
    }

    /**
     * 渲染书签列表
     */
    renderBookmarkList(containerId, bookmarks, type) {
        const container = document.getElementById(containerId);
        container.innerHTML = '';
        
        if (!bookmarks || bookmarks.length === 0) {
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
        document.querySelector('.progress-container').style.display = 'block';
    }

    /**
     * 隐藏进度条
     */
    hideProgress() {
        document.querySelector('.progress-container').style.display = 'none';
    }

    /**
     * 更新进度
     */
    updateProgress(percentage, text) {
        document.querySelector('.progress-fill').style.width = percentage + '%';
        document.querySelector('.progress-text').textContent = text;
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

// 创建全局实例并防止重复注入
if (!window.bookmarkSidebarInstance) {
    window.bookmarkSidebarInstance = new BookmarkSidebar();
    console.log('书签清理助手实例已创建 - 版本:', Date.now());
}

// 监听来自background script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
    console.log('收到消息:', request);
    
    if (request.action === 'openSidebar') {
        console.log('准备打开侧边栏');
        try {
            window.bookmarkSidebarInstance.open();
            console.log('侧边栏已打开');
            sendResponse({ success: true });
        } catch (error) {
            console.error('打开侧边栏时出错:', error);
            sendResponse({ success: false, error: error.message });
        }
        return true; // 保持消息通道开放
    }
});

// 移除自动测试，避免重复创建
// console.log('书签清理助手内容脚本已加载完成');
}
