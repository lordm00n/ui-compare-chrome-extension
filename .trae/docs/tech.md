# 技术实现

## 技术选型
- 使用 pnpm 管理前端依赖
- 前端使用 react 实现，需要注意将 react 代码打包为 chrome 插件的格式
- 请使用 typescript 实现前端代码
- 前端代码的打包工具请使用 vite

## 技术细节
- 实现图片浮层锁定时，可使用 css 中的 `pointer-events: none;` 来禁用浮层的交互
- 在向页面插入配置面板是，需要动态地执行 js 文件代码，考虑使用 `chrome.scripting.executeScript` 来执行