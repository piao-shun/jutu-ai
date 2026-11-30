import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // P0-2 代码分割：大依赖单独拆 chunk，首屏只加载业务代码
        // P3：echarts 不再强制合并——按图表类型拆分后，rollup 会把 echarts/core
        // 复用为公共 chunk，各图表模块随引用它们的页面 chunk 加载
        manualChunks: {
          react: ['react', 'react-dom'],
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    proxy: {
      // 本地开发：前端 5173 直接打到本地后端 8000（/health 供启动时的服务状态检查）
      '/v1': { target: 'http://127.0.0.1:8000', changeOrigin: true },
      '/health': { target: 'http://127.0.0.1:8000', changeOrigin: true },
    },
  },
})
