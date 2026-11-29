"""炬途轻后端：把模型 API Key 从浏览器挪到服务端的透明代理。

职责：前端 → 本服务（注入 Key）→ 上游模型 API。
硬要求：健康检查不打真实上游请求（免费）；完整 API Key 永远不进日志或响应。
"""
import logging
from contextlib import asynccontextmanager

import httpx
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from starlette.background import BackgroundTask

import settings

VERSION = "0.1.0"

logger = logging.getLogger("backend-proxy")


@asynccontextmanager
async def lifespan(app: FastAPI):
    """全局唯一 httpx.AsyncClient：lifespan 里创建与关闭，连接池全进程复用。"""
    app.state.http = httpx.AsyncClient(
        timeout=httpx.Timeout(connect=10, read=settings.READ_TIMEOUT, write=30, pool=10),
    )
    # 日志只出现掩码 Key（sk-***abc），完整 Key 永远不进日志
    logger.info("代理启动 upstream=%s key=%s", settings.UPSTREAM_BASE_URL, settings.masked_key())
    try:
        yield
    finally:
        await app.state.http.aclose()


app = FastAPI(title="炬途后端代理", version=VERSION, lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    allow_credentials=False,
)


@app.get("/health")
async def health():
    # 硬要求：健康检查不打真实上游请求，必须免费
    return {
        "status": "ok",
        "upstream_configured": settings.upstream_configured(),
        "model": settings.UPSTREAM_MODEL,
        "version": VERSION,
    }


@app.post("/v1/chat/completions")
async def chat_completions(request: Request):
    if not settings.upstream_configured():
        return JSONResponse(status_code=503, content={"error": "服务端未配置模型 Key"})

    try:
        body = await request.json()
    except Exception:
        return JSONResponse(status_code=400, content={"error": "请求体不是合法 JSON"})

    # 类型保护：body 必须是 JSON 对象。JSON 数组会让后面 body.get("stream") 抛 AttributeError → 500
    if not isinstance(body, dict):
        return JSONResponse(status_code=400, content={"error": "请求体必须是 JSON 对象"})

    # 请求体没写 model 就补上默认模型
    if not body.get("model"):
        body["model"] = settings.UPSTREAM_MODEL

    client: httpx.AsyncClient = request.app.state.http
    headers = {
        "Authorization": f"Bearer {settings.UPSTREAM_API_KEY}",
        "Content-Type": "application/json",
    }

    try:
        # stream=True：不读完上游响应体，只拿响应头——流式分支才能真正逐块转发
        req = client.build_request(
            "POST",
            f"{settings.UPSTREAM_BASE_URL}/chat/completions",
            json=body,
            headers=headers,
        )
        upstream = await client.send(req, stream=True)
    except httpx.HTTPError as exc:
        logger.warning("上游请求失败: %s", exc)
        return JSONResponse(
            status_code=502,
            content={"error": "上游连接失败", "upstream_status": 502},
        )

    if upstream.status_code >= 300:
        # 上游非 2xx：保留原状态码。上游错误体不含本服务 Key，回显其 message 帮助定位。
        # 顺序固定：先 aread 读完错误体 → 构造响应 → aclose 关闭上游流 → 再返回
        await upstream.aread()
        detail = None
        try:
            # httpx.Response.json() 是同步方法（aread 后 content 已就绪），不能 await
            payload = upstream.json()
            if isinstance(payload, dict) and isinstance(payload.get("error"), dict):
                detail = payload["error"].get("message")
        except Exception:
            detail = None
        await upstream.aclose()
        return JSONResponse(
            status_code=upstream.status_code,
            content={
                "error": detail or f"上游返回 {upstream.status_code}",
                "upstream_status": upstream.status_code,
            },
        )

    if body.get("stream"):
        # SSE 逐块透传原始字节：不 decode 再 encode，\n\n 边界不能动。
        # 用 aiter_bytes（非 aiter_raw）：会解 gzip 等 transport 层压缩但不动 SSE 文本——
        # 不能动的是 SSE 的 \n\n 边界，不是 HTTP 压缩层。
        # 上游流的生命周期交给 BackgroundTask 在响应发完后关闭。
        return StreamingResponse(
            upstream.aiter_bytes(),
            media_type="text/event-stream",
            background=BackgroundTask(upstream.aclose),
        )

    # 非流式：读完上游响应体 → 原样返回 JSON → 显式关闭上游流
    await upstream.aread()
    data = upstream.json()
    await upstream.aclose()
    return JSONResponse(content=data)