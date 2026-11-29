import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { UIProvider } from './context/UIContext.jsx'
import { refreshServerStatus } from './config/ai.js'
import './index.css'

// 启动时刷新服务端状态（异步触发，不阻塞首屏渲染），让首屏的 hasApiKey() 拿到正确值
refreshServerStatus()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <UIProvider>
      <App />
    </UIProvider>
  </React.StrictMode>,
)
