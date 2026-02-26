import React from 'react';
import ReactDOM from 'react-dom/client';

const Popup: React.FC = () => {
  const handleEnable = async () => {
    try {
      // 获取当前激活的标签页
      const [tab] = await chrome.tabs.query({
        active: true,
        currentWindow: true
      });

      if (tab && tab.id) {
        // 向当前页面注入content脚本
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['dist/content.js']
        });
        
        // 注入脚本后，发送消息触发配置面板的创建
        // 这样即使脚本已经被注入过，也能重新创建配置面板
        chrome.tabs.sendMessage(tab.id, { action: 'createPanel' });

        // 不显示成功消息，保持界面简洁
        console.log('UI对比工具已启用，配置面板已添加到页面上');
      }
    } catch (error) {
      console.error('启用UI对比工具失败:', error);
      alert('启用UI对比工具失败，请刷新页面后重试');
    }
  };

  return (
    <div>
      <h1>UI对比工具</h1>
      <button onClick={handleEnable}>启用</button>
    </div>
  );
};

const root = ReactDOM.createRoot(
  document.getElementById('root') as HTMLElement
);

root.render(
  <React.StrictMode>
    <Popup />
  </React.StrictMode>
);