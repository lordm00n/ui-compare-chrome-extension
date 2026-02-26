// background脚本，用于处理插件的后台任务

// 监听插件安装事件
chrome.runtime.onInstalled.addListener(() => {
  console.log('UI对比工具已安装');
  
  // 初始化存储设置
  chrome.storage.sync.set({
    enabled: false,
    opacity: 50,
    locked: false,
    visible: true
  });
});

// 监听消息通信
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  console.log('收到来自内容脚本的消息:', message);
  
  switch (message.action) {
    case 'toggleTool':
      // 切换工具的启用状态
      chrome.storage.sync.set({ enabled: message.enabled });
      sendResponse({ success: true });
      break;
    
    case 'updateSettings':
      // 更新设置
      chrome.storage.sync.set(message.settings);
      sendResponse({ success: true });
      break;
    
    default:
      sendResponse({ success: false, message: '未知的操作' });
  }
  
  // 必须返回true以保持消息通道开放（对于异步响应）
  return true;
});

// 监听标签页更新事件
chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    // 当标签页加载完成时，可以在这里执行一些操作
    console.log('标签页已加载完成:', tab.url);
  }
});