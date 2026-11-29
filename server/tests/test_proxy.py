"""POST /v1/chat/completions 透明代理测试：httpx.MockTransport 伪造上游，不打真实网络。"""

import json

import httpx
import pytest
from fastapi.testclient import TestClient

import settings
import main
from main import app


@pytest.fixture(autouse=True)
def reset_limiter():
    """限流器是模块级单例：每个测试前清空，避免用例间计数互相污染。"""
    main.limiter.reset()
    yield


def abortable_stream_handler(captured):
    """伪造上游：记录 Authorization 与 body；流式返回 SSE 字节块。"""

    def handler(request: httpx.Request) -> httpx.Response:
        captured["auth"] = request.headers.get("authorization")
        captured["body"] = json.loads(request.content.decode("utf-8"))

        async def sse_bytes():
            yield b'data: {"delta": 1}\n\n'
            yield b'data: [DONE]\n\n'

        return httpx.Response(200, content=sse_bytes(), headers={"content-type": "text/event-stream"})

    return handler


def test_proxy_without_key_returns_503(monkeypatch):
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "")
    with TestClient(app) as tc:
        resp = tc.post("/v1/chat/completions", json={"messages": [{"role": "user", "content": "hi"}]})
    assert resp.status_code == 503
    assert resp.json() == {"error": "服务端未配置模型 Key"}


def test_proxy_injects_auth_header_and_fills_model(monkeypatch):
    captured = {}
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-secret123456")
    monkeypatch.setattr(settings, "UPSTREAM_MODEL", "deepseek-chat")

    def handler(request: httpx.Request) -> httpx.Response:
        captured["auth"] = request.headers.get("authorization")
        captured["body"] = json.loads(request.content.decode("utf-8"))
        return httpx.Response(200, json={"id": "chatcmpl-x", "choices": [{"message": {"content": "ok"}}]})

    with TestClient(app) as tc:
        tc.app.state.http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        # body 里故意不写 model，断言被补上默认模型
        resp = tc.post("/v1/chat/completions", json={"messages": [{"role": "user", "content": "hi"}]})

    assert resp.status_code == 200
    assert resp.json()["id"] == "chatcmpl-x"
    assert captured["auth"] == "Bearer sk-secret123456"
    assert captured["body"]["model"] == "deepseek-chat"


def test_proxy_passes_upstream_status_code(monkeypatch):
    captured = {}
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-secret123456")

    def handler(request: httpx.Request) -> httpx.Response:
        captured["auth"] = request.headers.get("authorization")
        return httpx.Response(429, json={"error": {"message": "rate limited"}})

    with TestClient(app) as tc:
        tc.app.state.http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        resp = tc.post("/v1/chat/completions", json={"model": "deepseek-chat", "messages": []})

    assert resp.status_code == 429
    data = resp.json()
    assert data["upstream_status"] == 429
    assert "rate limited" in data["error"]


def test_proxy_streams_raw_sse_bytes(monkeypatch):
    captured = {}
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-secret123456")

    with TestClient(app) as tc:
        tc.app.state.http = httpx.AsyncClient(
            transport=httpx.MockTransport(abortable_stream_handler(captured))
        )
        with tc.stream("POST", "/v1/chat/completions", json={"stream": True, "messages": []}) as resp:
            assert resp.status_code == 200
            assert resp.headers["content-type"].startswith("text/event-stream")
            body = b"".join(resp.iter_bytes())

    # 原始字节逐块透传：\n\n 边界保持原样，未被 decode/encode 破坏
    assert body == b'data: {"delta": 1}\n\ndata: [DONE]\n\n'
    assert captured["body"]["model"] == "deepseek-chat"

def test_proxy_non_stream_consumes_upstream(monkeypatch):
    """非流式路径：代理主动 aread 读完上游流（consumed=True），用完即关（closed=True）。"""
    captured = {}
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-secret123456")

    def handler(request: httpx.Request) -> httpx.Response:
        captured["resp"] = httpx.Response(200, json={"id": "chatcmpl-x"})
        return captured["resp"]

    with TestClient(app) as tc:
        tc.app.state.http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        resp = tc.post("/v1/chat/completions", json={"messages": []})

    assert resp.status_code == 200
    assert captured["resp"].is_stream_consumed is True
    assert captured["resp"].is_closed is True


def test_proxy_stream_closed_by_background_task(monkeypatch):
    """流式路径：body 发完后 BackgroundTask 执行 upstream.aclose——is_closed=True 证明清理生效。"""
    captured = {}
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-secret123456")

    async def sse():
        yield b'data: 1\n\n'
        yield b'data: [DONE]\n\n'

    def handler(request: httpx.Request) -> httpx.Response:
        captured["resp"] = httpx.Response(200, content=sse(), headers={"content-type": "text/event-stream"})
        return captured["resp"]

    with TestClient(app) as tc:
        tc.app.state.http = httpx.AsyncClient(transport=httpx.MockTransport(handler))
        with tc.stream("POST", "/v1/chat/completions", json={"stream": True, "messages": []}) as resp:
            assert resp.status_code == 200
            body = b"".join(resp.iter_bytes())

    assert body == b'data: 1\n\ndata: [DONE]\n\n'
    assert captured["resp"].is_stream_consumed is True
    assert captured["resp"].is_closed is True