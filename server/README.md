# 炬途轻后端（模型 Key 代理）

把模型 Key 从浏览器挪到服务端：前端 → 本服务（注入 Key）→ 上游模型 API。

## 安装与启动

    cd server
    python -m venv .venv
    .venv\Scripts\python -m pip install -r requirements.txt
    copy .env.example .env        # 然后填 UPSTREAM_API_KEY
    .venv\Scripts\python -m uvicorn main:app --port 8000

## 测试

    cd server
    .venv\Scripts\python -m pytest tests/ -v

## 接口

- GET /health：健康检查（免费，不打真实上游）
- POST /v1/chat/completions：透明代理（body 原样转发，没写 model 则补默认；支持 stream）