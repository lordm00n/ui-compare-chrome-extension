// content脚本，用于向页面注入配置面板和处理图片浮层的逻辑

// 配置面板元素
let configPanel: HTMLElement | null = null;
// 图片浮层元素
let overlayImage: HTMLDivElement | null = null;
// 当前图片数据
let currentImageData: string | null = null;
// 设置状态
let settings = {
  opacity: 50,
  locked: false,
  visible: true
};

// 配置面板状态
let panelMinimized = false;
let originalPanelWidth = '300px';
let minimizedPanelWidth = '60px';

// 拖动相关全局变量
let isDragging = false;
let initialX = 0;
let initialY = 0;
let currentX = 0;
let currentY = 0;
let xOffset = 0;
let yOffset = 0;

// 初始化函数（为了向后兼容保留，但不推荐使用）
// 推荐使用新的initializePanel函数
function init() {
  console.log('UI对比工具content脚本已加载');
  initializePanel();
}

// 创建配置面板
function createConfigPanel() {
  console.log("createConfigPanel");

  // 创建面板容器
  configPanel = document.createElement('div');
  configPanel.id = 'ui-compare-panel';
  configPanel.style.position = 'fixed';
  configPanel.style.top = '20px';
  configPanel.style.right = '20px';
  configPanel.style.width = originalPanelWidth;
  configPanel.style.backgroundColor = 'white';
  configPanel.style.border = '1px solid #ccc';
  configPanel.style.borderRadius = '8px';
  configPanel.style.padding = '16px';
  configPanel.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)';
  configPanel.style.zIndex = '9999';
  configPanel.style.fontFamily = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
  configPanel.style.display = 'flex';
  configPanel.style.flexDirection = 'column';
  configPanel.style.transition = 'all 0.3s ease'; // 使所有属性都有过渡效果
  
  // 创建标题区域，包含标题和最小化按钮
  const headerContainer = document.createElement('div');
  headerContainer.style.display = 'flex';
  headerContainer.style.justifyContent = 'space-between';
  headerContainer.style.alignItems = 'center';
  headerContainer.style.marginBottom = '16px';
  
  // 创建标题
  const title = document.createElement('h3');
  title.textContent = 'UI对比配置';
  title.style.margin = '0';
  title.style.color = '#333';
  title.style.whiteSpace = 'nowrap';
  title.style.overflow = 'hidden';
  title.style.textOverflow = 'ellipsis';
  headerContainer.appendChild(title);
  
  // 创建最小化按钮
  const minimizeButton = document.createElement('button');
  minimizeButton.textContent = '−';
  minimizeButton.style.width = '24px';
  minimizeButton.style.height = '24px';
  minimizeButton.style.padding = '0';
  minimizeButton.style.backgroundColor = '#f5f5f5';
  minimizeButton.style.color = '#666';
  minimizeButton.style.border = '1px solid #ddd';
  minimizeButton.style.borderRadius = '4px';
  minimizeButton.style.cursor = 'pointer';
  minimizeButton.style.fontSize = '16px';
  minimizeButton.style.lineHeight = '1';
  minimizeButton.style.display = 'flex';
  minimizeButton.style.justifyContent = 'center';
  minimizeButton.style.alignItems = 'center';
  minimizeButton.addEventListener('click', togglePanelSize);
  headerContainer.appendChild(minimizeButton);
  
  configPanel.appendChild(headerContainer);
  
  // 创建内容容器，用于在最小化时隐藏
  const contentContainer = document.createElement('div');
  contentContainer.id = 'panel-content';
  
  // 创建按钮容器
  const buttonContainer = document.createElement('div');
  buttonContainer.style.display = 'flex';
  buttonContainer.style.gap = '8px';
  buttonContainer.style.marginBottom = '16px';
  buttonContainer.style.width = '100%';
  
  // 创建上传按钮
  const uploadButton = document.createElement('button');
  uploadButton.textContent = '上传设计稿';
  uploadButton.style.flex = '1';
  uploadButton.style.padding = '8px 16px';
  uploadButton.style.backgroundColor = '#4CAF50';
  uploadButton.style.color = 'white';
  uploadButton.style.border = 'none';
  uploadButton.style.borderRadius = '4px';
  uploadButton.style.cursor = 'pointer';
  uploadButton.addEventListener('click', () => {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = 'image/*';
    fileInput.style.display = 'none';
    fileInput.addEventListener('change', handleFileSelect);
    document.body.appendChild(fileInput);
    fileInput.click();
    document.body.removeChild(fileInput);
  });
  buttonContainer.appendChild(uploadButton);
  
  // 创建粘贴按钮
  const pasteButton = document.createElement('button');
  pasteButton.textContent = '粘贴';
  pasteButton.style.flex = '1';
  pasteButton.style.padding = '8px 16px';
  pasteButton.style.backgroundColor = '#2196F3';
  pasteButton.style.color = 'white';
  pasteButton.style.border = 'none';
  pasteButton.style.borderRadius = '4px';
  pasteButton.style.cursor = 'pointer';
  pasteButton.addEventListener('click', async () => {
    try {
      // 请求剪贴板读取权限
      const permission = await navigator.permissions.query({ name: 'clipboard-read' as PermissionName });
      
      if (permission.state === 'granted' || permission.state === 'prompt') {
        // 尝试从剪贴板读取图片
        const clipboardItems = await navigator.clipboard.read();
        
        for (const item of clipboardItems) {
          // 检查项目是否包含图片
          if (item.types.some(type => type.startsWith('image/'))) {
            // 获取图片blob
            const blob = await item.getType('image/png') || 
                         await item.getType('image/jpeg') || 
                         await item.getType('image/webp');
            
            if (blob) {
              const reader = new FileReader();
              reader.onload = (event) => {
                currentImageData = event.target?.result as string;
                createOrUpdateImageOverlay();
              };
              reader.readAsDataURL(blob);
              break;
            }
          }
        }
      } else {
        console.error('剪贴板读取权限被拒绝');
      }
    } catch (error) {
      console.error('粘贴图片失败:', error);
    }
  });
  buttonContainer.appendChild(pasteButton);
  
  contentContainer.appendChild(buttonContainer); // 添加按钮容器到内容容器而不是面板
  
  // 创建透明度控制
  const opacityContainer = document.createElement('div');
  opacityContainer.style.marginBottom = '16px';
  
  const opacityLabel = document.createElement('label');
  opacityLabel.textContent = `透明度: ${settings.opacity}%`;
  opacityLabel.style.display = 'block';
  opacityLabel.style.marginBottom = '8px';
  opacityLabel.style.color = '#666';
  
  const opacitySlider = document.createElement('input');
  opacitySlider.type = 'range';
  opacitySlider.min = '10';
  opacitySlider.max = '100';
  opacitySlider.value = settings.opacity.toString();
  opacitySlider.style.width = '100%';
  opacitySlider.addEventListener('input', (e) => {
    const target = e.target as HTMLInputElement;
    settings.opacity = parseInt(target.value);
    opacityLabel.textContent = `透明度: ${settings.opacity}%`;
    updateImageOverlay();
    saveSettings();
  });
  
  opacityContainer.appendChild(opacityLabel);
  opacityContainer.appendChild(opacitySlider);
  contentContainer.appendChild(opacityContainer); // 添加到内容容器而不是面板
  
  // 创建锁定按钮
  const lockButton = document.createElement('button');
  lockButton.textContent = settings.locked ? '解锁图片' : '锁定图片';
  lockButton.style.width = '100%';
  lockButton.style.padding = '8px 16px';
  lockButton.style.backgroundColor = settings.locked ? '#f44336' : '#2196F3';
  lockButton.style.color = 'white';
  lockButton.style.border = 'none';
  lockButton.style.borderRadius = '4px';
  lockButton.style.cursor = 'pointer';
  lockButton.style.marginBottom = '16px';
  lockButton.addEventListener('click', () => {
    settings.locked = !settings.locked;
    lockButton.textContent = settings.locked ? '解锁图片' : '锁定图片';
    lockButton.style.backgroundColor = settings.locked ? '#f44336' : '#2196F3';
    updateImageOverlay();
    saveSettings();
  });
  contentContainer.appendChild(lockButton); // 添加到内容容器而不是面板
  
  // 创建显示/隐藏按钮
  const visibilityButton = document.createElement('button');
  visibilityButton.textContent = settings.visible ? '隐藏图片' : '显示图片';
  visibilityButton.style.width = '100%';
  visibilityButton.style.padding = '8px 16px';
  visibilityButton.style.backgroundColor = settings.visible ? '#FF9800' : '#795548';
  visibilityButton.style.color = 'white';
  visibilityButton.style.border = 'none';
  visibilityButton.style.borderRadius = '4px';
  visibilityButton.style.cursor = 'pointer';
  visibilityButton.style.marginBottom = '16px';
  visibilityButton.addEventListener('click', () => {
    settings.visible = !settings.visible;
    visibilityButton.textContent = settings.visible ? '隐藏图片' : '显示图片';
    visibilityButton.style.backgroundColor = settings.visible ? '#FF9800' : '#795548';
    updateImageOverlay();
    saveSettings();
  });
  contentContainer.appendChild(visibilityButton); // 添加到内容容器而不是面板
  
  // 创建关闭按钮
  const closeButton = document.createElement('button');
  closeButton.textContent = '关闭';
  closeButton.style.width = '100%';
  closeButton.style.padding = '8px 16px';
  closeButton.style.backgroundColor = '#f5f5f5';
  closeButton.style.color = '#666';
  closeButton.style.border = '1px solid #ddd';
  closeButton.style.borderRadius = '4px';
  closeButton.style.cursor = 'pointer';
  closeButton.addEventListener('click', () => {
    // 使用专门的清理函数完全移除所有插件相关资源
    cleanupExtension();
  });
  contentContainer.appendChild(closeButton);
  
  configPanel.appendChild(contentContainer);
  
  // 添加到文档中
  document.body.appendChild(configPanel);
}

// 切换面板大小（最小化/展开）
function togglePanelSize() {
  if (!configPanel) return;
  
  panelMinimized = !panelMinimized;
  const contentContainer = document.getElementById('panel-content');
  const title = configPanel.querySelector('h3');
  const minimizeButton = configPanel.querySelector('button');
  const headerContainer = configPanel.querySelector('div'); // 获取标题容器
  
  if (contentContainer && title && minimizeButton && headerContainer) {
    if (panelMinimized) {
      // 最小化面板 - 只显示展开按钮
      configPanel.style.width = '40px';
      configPanel.style.height = '40px';
      configPanel.style.padding = '0';
      configPanel.style.borderRadius = '50%'; // 圆形设计
      configPanel.style.backgroundColor = '#2196F3'; // 蓝色背景
      configPanel.style.border = 'none';
      configPanel.style.boxShadow = '0 2px 8px rgba(0, 0, 0, 0.2)';
      
      // 隐藏所有内容
      title.style.display = 'none';
      contentContainer.style.display = 'none';
      headerContainer.style.display = 'flex'; // 保持标题容器显示以容纳按钮
      headerContainer.style.marginBottom = '0'; // 移除底部边距
      headerContainer.style.justifyContent = 'center'; // 居中显示按钮
      
      // 更新最小化按钮为唯一可见元素
      minimizeButton.textContent = '+';
      minimizeButton.style.width = '40px';
      minimizeButton.style.height = '40px';
      minimizeButton.style.padding = '0';
      minimizeButton.style.borderRadius = '50%'; // 圆形按钮
      minimizeButton.style.backgroundColor = 'transparent'; // 透明背景
      minimizeButton.style.color = 'white';
      minimizeButton.style.border = 'none';
      minimizeButton.style.fontSize = '24px';
      minimizeButton.style.lineHeight = '1';
      minimizeButton.style.fontWeight = 'bold';
      minimizeButton.style.display = 'flex';
      minimizeButton.style.justifyContent = 'center';
      minimizeButton.style.alignItems = 'center';
      minimizeButton.style.boxShadow = 'none';
      minimizeButton.style.transform = 'translateY(2px)'; // 微调位置使加号居中
    } else {
      // 展开面板 - 恢复原始样式
      configPanel.style.width = originalPanelWidth;
      configPanel.style.height = 'auto';
      configPanel.style.padding = '16px';
      configPanel.style.borderRadius = '8px'; // 恢复圆角矩形
      configPanel.style.backgroundColor = 'white'; // 恢复白色背景
      configPanel.style.border = '1px solid #ccc'; // 恢复边框
      configPanel.style.boxShadow = '0 4px 12px rgba(0, 0, 0, 0.15)'; // 恢复阴影
      
      // 显示所有内容
      title.style.display = 'block';
      title.textContent = 'UI对比配置';
      contentContainer.style.display = 'block';
      headerContainer.style.display = 'flex';
      headerContainer.style.justifyContent = 'space-between'; // 恢复两端对齐
      headerContainer.style.marginBottom = '16px'; // 恢复底部边距
      
      // 恢复最小化按钮原始样式
      minimizeButton.textContent = '−';
      minimizeButton.style.width = '24px';
      minimizeButton.style.height = '24px';
      minimizeButton.style.padding = '0';
      minimizeButton.style.borderRadius = '4px';
      minimizeButton.style.backgroundColor = '#f5f5f5';
      minimizeButton.style.color = '#666';
      minimizeButton.style.border = '1px solid #ddd';
      minimizeButton.style.fontSize = '16px';
      minimizeButton.style.fontWeight = 'normal';
      minimizeButton.style.transform = 'none'; // 移除位置微调
      minimizeButton.style.boxShadow = 'none';
    }
  }
}

// 处理文件选择
function handleFileSelect(e: Event) {
  const target = e.target as HTMLInputElement;
  if (target.files && target.files[0]) {
    const file = target.files[0];
    const reader = new FileReader();
    
    reader.onload = (event) => {
      currentImageData = event.target?.result as string;
      createOrUpdateImageOverlay();
    };
    
    reader.readAsDataURL(file);
  }
}

// 命名的粘贴事件处理函数，便于在清理时移除
function handlePaste(e: ClipboardEvent) {
  const items = e.clipboardData?.items;
  if (items) {
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image/') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          const reader = new FileReader();
          
          reader.onload = (event) => {
            currentImageData = event.target?.result as string;
            createOrUpdateImageOverlay();
          };
          
          reader.readAsDataURL(blob);
          break;
        }
      }
    }
  }
}

// 创建或更新图片浮层
function createOrUpdateImageOverlay() {
  if (!currentImageData) return;
  
  if (!overlayImage) {
    overlayImage = document.createElement('div');
    overlayImage.id = 'ui-compare-overlay';
    overlayImage.style.position = 'fixed';
    overlayImage.style.top = '0';
    overlayImage.style.left = '0';
    // 使用像素值的translate实现居中，而不是百分比
    overlayImage.style.transform = `translate(${window.innerWidth * 0.5}px, ${window.innerHeight * 0.5}px)`;
    overlayImage.style.zIndex = '9998';
    overlayImage.style.border = '2px dashed #4CAF50';
    overlayImage.style.borderRadius = '4px';
    overlayImage.style.cursor = 'move';
    overlayImage.style.resize = 'both';
    overlayImage.style.overflow = 'hidden';
    overlayImage.style.minWidth = '100px';
    overlayImage.style.minHeight = '100px';
    
    // 设置tabIndex使元素可选中
    overlayImage.tabIndex = 0;
    // 设置选中时的轮廓样式
    overlayImage.style.outline = '2px solid transparent';
    overlayImage.style.outlineOffset = '2px';
    overlayImage.style.transition = 'outline 0.2s ease';
    
    // 重置拖动状态
    isDragging = false;
    initialX = 0;
    initialY = 0;
    currentX = window.innerWidth * 0.5;
    currentY = window.innerHeight * 0.5;
    xOffset = window.innerWidth * 0.5;
    yOffset = window.innerHeight * 0.5;
    
    // 鼠标按下事件 - 开始拖动
    const startDrag = (e: MouseEvent) => {
      if (settings.locked) return;
      
      // 计算初始位置和偏移量
      // 不再需要特殊判断是否为第一次拖动，因为偏移量已经与当前位置匹配
      initialX = e.clientX - xOffset;
      initialY = e.clientY - yOffset;
      
      isDragging = true;
      overlayImage!.style.zIndex = '9999';
      overlayImage!.focus(); // 拖动开始时让浮层获得焦点
      
      // 阻止默认行为，防止拖动时选中文本
      e.preventDefault();
    };
    
    // 键盘事件处理函数
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!overlayImage || document.activeElement !== overlayImage || settings.locked) return;
      
      // 阻止默认行为，防止方向键滚动页面
      e.preventDefault();
      
      // 根据按键方向移动图片浮层
      switch (e.key) {
        case 'ArrowUp':
          currentY -= 1;
          yOffset = currentY;
          setTranslate(currentX, currentY, overlayImage);
          break;
        case 'ArrowDown':
          currentY += 1;
          yOffset = currentY;
          setTranslate(currentX, currentY, overlayImage);
          break;
        case 'ArrowLeft':
          currentX -= 1;
          xOffset = currentX;
          setTranslate(currentX, currentY, overlayImage);
          break;
        case 'ArrowRight':
          currentX += 1;
          xOffset = currentX;
          setTranslate(currentX, currentY, overlayImage);
          break;
      }
    };
    
    // 点击页面其他地方时取消浮层焦点
    const handleDocumentClick = (e: MouseEvent) => {
      if (overlayImage && e.target !== overlayImage && !overlayImage.contains(e.target as Node)) {
        overlayImage.blur();
      }
    };
    
    // 浮层获得焦点时的处理
    const handleFocus = () => {
      if (overlayImage && !settings.locked) {
        overlayImage.style.outline = '2px solid #2196F3';
        overlayImage.style.zIndex = '9999';
        // 添加更明显的选中状态，例如背景变化
        overlayImage.style.backgroundColor = 'rgba(33, 150, 243, 0.1)';
      }
    };
    
    // 浮层失去焦点时的处理
    const handleBlur = () => {
      if (overlayImage) {
        overlayImage.style.outline = '2px solid transparent';
        overlayImage.style.zIndex = '9998';
        // 恢复原始背景
        overlayImage.style.backgroundColor = 'transparent';
      }
    };
    
    // 鼠标移动事件 - 元素跟随光标
    const drag = (e: MouseEvent) => {
      if (!isDragging || settings.locked || !overlayImage) return;
      
      e.preventDefault();
      
      // 计算当前位置
      currentX = e.clientX - initialX;
      currentY = e.clientY - initialY;
      
      // 更新偏移量
      xOffset = currentX;
      yOffset = currentY;
      
      // 应用新位置 - 元素跟随光标移动
      setTranslate(currentX, currentY, overlayImage);
    };
    
    // 鼠标释放事件 - 结束拖动
    const endDrag = () => {
      if (!overlayImage) return;
      
      // 保存最终位置
      initialX = currentX;
      initialY = currentY;
      
      isDragging = false;
      // 拖动结束后保持z-index为9999，因为我们可能还需要键盘控制
      overlayImage.style.zIndex = '9999';
    };
    
    // 设置元素位置的辅助函数
    const setTranslate = (xPos: number, yPos: number, el: HTMLElement) => {
      // 使用transform来定位元素，性能更好
      el.style.transform = `translate(${xPos}px, ${yPos}px)`;
      // 保持top和left为0
      el.style.top = '0';
      el.style.left = '0';
    };
    
    // 绑定事件监听器
    overlayImage.addEventListener('mousedown', startDrag);
    document.addEventListener('mousemove', drag);
    document.addEventListener('mouseup', endDrag);
    document.addEventListener('mouseleave', endDrag); // 防止鼠标离开窗口时元素卡住
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('click', handleDocumentClick);
    overlayImage.addEventListener('focus', handleFocus);
    overlayImage.addEventListener('blur', handleBlur);
    
    // 将事件监听器存储到overlayImage对象上，便于后续移除
    (overlayImage as any).keyDownHandler = handleKeyDown;
    (overlayImage as any).documentClickHandler = handleDocumentClick;
    (overlayImage as any).focusHandler = handleFocus;
    (overlayImage as any).blurHandler = handleBlur;
    
    document.body.appendChild(overlayImage);
  }
  
  // 设置图片 - 根据上传的设计稿图片实际宽高设置浮层尺寸
  if (!overlayImage) return; // 确保overlayImage不为null
  
  // 先检查是否已有图片元素
  const existingImg = overlayImage.querySelector('img');
  
  if (existingImg && existingImg.src === currentImageData) {
    // 图片源相同，不需要更新
    return;
  }
  
  // 清除现有内容
  overlayImage.innerHTML = '';
  
  // 创建新的图片元素
  const img = new Image();
  img.onload = () => {
    // 由于是异步回调，再次检查overlayImage是否为null
    if (!overlayImage) return;
    
    console.log("图片加载完成，尺寸为：", img.width, img.height);

    // 图片加载完成后，设置浮层尺寸为图片的实际尺寸
    // 保留原始图片尺寸，但需要考虑屏幕尺寸限制
    const originalWidth = img.width;
    const originalHeight = img.height;
    
    // 计算最大允许尺寸，使用更大的屏幕比例以显示更真实的尺寸
    const maxWidth = window.innerWidth * 0.9;
    const maxHeight = window.innerHeight * 0.9;
    
    // 保持图片原有宽高比，只有当图片超过最大尺寸时才进行缩放
    let newWidth = originalWidth;
    let newHeight = originalHeight;
    
    if (originalWidth > maxWidth || originalHeight > maxHeight) {
      console.log("图片尺寸超过最大允许尺寸，需要缩放");
      // 计算缩放比例
      const ratio = Math.min(maxWidth / originalWidth, maxHeight / originalHeight);
      newWidth = Math.floor(originalWidth * ratio);
      newHeight = Math.floor(originalHeight * ratio);
    }
    
    // 设置浮层尺寸为图片的实际或缩放后的尺寸
    overlayImage.style.width = `${newWidth}px`;
    overlayImage.style.height = `${newHeight}px`;
    
    // 确保浮层居中显示，并更新偏移量以匹配这个位置
    const centerX = window.innerWidth * 0.5;
    const centerY = window.innerHeight * 0.5;
    overlayImage.style.transform = `translate(${centerX}px, ${centerY}px)`;
    // 更新偏移量以反映居中位置
    xOffset = centerX;
    yOffset = centerY;
    currentX = centerX;
    currentY = centerY;
    
    // 添加图片到浮层
    // img.style.width = '100%';
    // img.style.height = '100%';
    img.style.objectFit = 'contain';
    // 添加点击事件，确保点击图片时浮层获得焦点`
    img.addEventListener('click', (e) => {
      e.stopPropagation(); // 阻止事件冒泡到document的click处理函数
      overlayImage!.focus(); // 让浮层获得焦点
    });
    overlayImage.appendChild(img);
    
    // 更新样式
    updateImageOverlay();
  };
  
  // 设置图片源，触发onload事件
  img.src = currentImageData;
}

// 更新图片浮层样式
function updateImageOverlay() {
  if (!overlayImage) return;
  
  // 设置透明度
  overlayImage.style.opacity = (settings.opacity / 100).toString();
  
  // 设置锁定状态
  overlayImage.style.pointerEvents = settings.locked ? 'none' : 'auto';
  overlayImage.style.cursor = settings.locked ? 'default' : 'move';
  overlayImage.style.resize = settings.locked ? 'none' : 'both';
  
  // 设置可见性
  overlayImage.style.display = settings.visible ? 'block' : 'none';
}

// 命名的消息处理函数，便于在清理时移除
function handleMessage(message: any, _sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
  console.log('处理消息:', message.action);
  switch (message.action) {
    case 'updateSettings':
      if (message.settings) {
        settings = { ...settings, ...message.settings };
        updateImageOverlay();
        sendResponse({ success: true });
      }
      break;
    case 'createPanel':
      // 创建或重新创建配置面板
      console.log('创建配置面板');
      createConfigPanel();
      sendResponse({ success: true, message: '配置面板已创建' });
      break;
    default:
      sendResponse({ success: false, message: '未知的操作' });
  }
}

// 保存设置到存储
function saveSettings() {
  chrome.storage.sync.set(settings);
}

// 从存储加载设置
function loadSettings() {
  chrome.storage.sync.get(['opacity', 'locked', 'visible'], (result) => {
    if (result.opacity !== undefined) {
      settings.opacity = result.opacity;
    }
    if (result.locked !== undefined) {
      settings.locked = result.locked;
    }
    if (result.visible !== undefined) {
      settings.visible = result.visible;
    }
    
    // 更新UI
    updateImageOverlay();
  });
}

// 立即初始化，不依赖DOMContentLoaded事件
// 这样每次注入脚本时都能正确创建配置面板
function initializePanel() {
  console.log('执行面板初始化');
  // 先清理可能存在的旧资源
  // 注意：不清理消息监听器，以便能接收createPanel消息
  const panel = document.getElementById('ui-compare-panel');
  if (panel && panel.parentNode) {
    panel.parentNode.removeChild(panel);
  }
  
  const overlay = document.getElementById('ui-compare-overlay');
  if (overlay && overlay.parentNode) {
    overlay.parentNode.removeChild(overlay);
  }
  
  // 重置状态
  configPanel = null;
  overlayImage = null;
  
  // 创建新面板
  createConfigPanel();
  
  // 监听粘贴事件
  document.addEventListener('paste', handlePaste);
  
  // 确保添加消息监听器，但避免重复添加
  chrome.runtime.onMessage.hasListener(handleMessageWrapper) || 
    chrome.runtime.onMessage.addListener(handleMessageWrapper);
  
  // 加载设置
  loadSettings();
}

// 包装的消息处理函数，用于返回true以支持异步响应
function handleMessageWrapper(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void) {
  console.log('接收到消息:', message);
  handleMessage(message, sender, sendResponse);
  return true; // 必须返回true以支持异步响应
}

// 清理函数，用于完全移除插件相关的所有元素和资源
function cleanupExtension() {
  console.log('执行扩展清理');
  // 移除面板和覆盖层
  const panel = document.getElementById('ui-compare-panel');
  if (panel && panel.parentNode) {
    panel.parentNode.removeChild(panel);
  }
  
  const overlay = document.getElementById('ui-compare-overlay');
  if (overlay && overlay.parentNode) {
    // 移除与浮层相关的事件监听器
    document.removeEventListener('keydown', (overlay as any).keyDownHandler);
    document.removeEventListener('click', (overlay as any).documentClickHandler);
    overlay.removeEventListener('focus', (overlay as any).focusHandler);
    overlay.removeEventListener('blur', (overlay as any).blurHandler);
    
    overlay.parentNode.removeChild(overlay);
  }
  
  // 移除事件监听器，防止内存泄漏
  document.removeEventListener('paste', handlePaste);
  // 注意：不要在这里移除handleMessageWrapper，因为我们希望能继续接收消息
  
  // 重置状态
  configPanel = null;
  overlayImage = null;
}

// 初始化消息监听器，等待popup发送创建面板的消息
// 这样配置面板只会在用户点击"启用"按钮后才被创建
chrome.runtime.onMessage.addListener(handleMessageWrapper);

console.log('UI对比工具content脚本已加载，等待启用命令...');
