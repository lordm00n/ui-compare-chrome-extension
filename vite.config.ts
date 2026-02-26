import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath, URL } from 'node:url'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [
    react(),
    {
      name: 'html-transform',
      transformIndexHtml(html, ctx) {
        // 修改script标签路径为相对路径
        return html.replace(/src="\/(popup\.js)"/g, 'src="../../$1"');
      }
    }
  ],
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        popup: fileURLToPath(new URL('src/popup/index.html', import.meta.url)),
        content: fileURLToPath(new URL('src/content/index.ts', import.meta.url)),
        background: fileURLToPath(new URL('src/background/index.ts', import.meta.url))
      },
      output: {
        entryFileNames: (chunkInfo) => {
          // 根据不同的入口生成不同的输出文件
          if (chunkInfo.name === 'popup') {
            return 'popup.js'
          } else if (chunkInfo.name === 'content') {
            return 'content.js'
          } else if (chunkInfo.name === 'background') {
            return 'background.js'
          }
          return 'assets/[name]-[hash].js'
        }
      }
    }
  }
})