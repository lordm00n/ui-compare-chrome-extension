# 项目需求文档

## 需求背景

- 在前端开发完成了页面的样式编写后，需要对比当前页面的样式与设计稿的差异
- 为了方便对比，需要一个 chrome 插件，该插件可以在 chrome 浏览器中运行，并且可以对比当前页面的样式与设计稿的差异

## 需求概要

- 本项目为一个 chrome 插件，插件的功能是对比当前页面的样式与设计稿的差异
- 插件的使用方式为：

  
  1. 点击插件，弹出弹窗，弹窗内有 enable 按钮
  2. 点击 enable 按钮，会在当前网页添加一个面板
  3. 面板用于上传本地图片和复制粘贴图片
  4. 选择图片后，会在当前网页中新增一个图片的浮层，用于对比当前页面的样式与设计稿的差异
  5. 网页中的图片浮层可以拖动、缩放、调整透明度；同时支持锁定图片浮层，防止其被拖动或缩放

## 需求交互细节

插件的交互可以参考业内已有的产品 -- pixelparallel，以下是 pixelparallel 的介绍：

- chrome web store 介绍：[https://chromewebstore.google.com/detail/pixelparallel-by-htmlburg/iffnoibnepbcloaaagchjonfplimpkob?pli=1](https://chromewebstore.google.com/detail/pixelparallel-by-htmlburg/iffnoibnepbcloaaagchjonfplimpkob?pli=1)
- github 仓库：[https://github.com/htmlburger/pixelparallel](https://github.com/htmlburger/pixelparallel)

### 点击插件 icon 后，可选择 enable

![](assets/image.png)

### 点击 enable 后，可以向当前网页插入一个配置面板

- 该配置面板可以上传本地图片、复制粘贴图片
- 配置面板中可以设置图片透明度、锁定图片、控制图片隐藏和显示
  ![](assets/image_1758778473339.png)

### 上传图片后，会在当前网页中新增一个图片的浮层

- 该图片浮层可以通过光标进行拖动和缩放

![](assets/image_1758778800066.png)