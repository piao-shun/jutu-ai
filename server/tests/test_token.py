"""POST /v1/chat/completions 访问令牌闸门测试。"""
import pytest
from fastapi.testclient import TestClient

import main
import settings
from main import app


@pytest.fixture(autouse=True)
def reset_limiter():
    """限流器是模块级单例：每个测试前清空，避免用例间计数互相污染。"""
    main.limiter.reset()
    yield


def test_token_not_configured_passes_gate(monkeypatch):
    """未配置 token（空）→ 不校验，直接走到后续逻辑（无 key 时是 503）。"""
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "")
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "")
    with TestClient(app) as tc:
        resp = tc.post("/v1/chat/completions", json={"messages": [{"role": "user", "content": "hi"}]})
    assert resp.status_code == 503  # 令牌闸放行，卡在"服务端未配置 Key"


def test_token_missing_returns_401_required(monkeypatch):
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "test123")
    with TestClient(app) as tc:
        resp = tc.post("/v1/chat/completions", json={"messages": []})
    assert resp.status_code == 401
    data = resp.json()
    assert data["error"]["code"] == "TOKEN_REQUIRED"
    assert data["error"]["message"] == "该服务需要访问令牌，请在设置中填写"


def test_token_invalid_returns_401_invalid(monkeypatch):
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "test123")
    with TestClient(app) as tc:
        resp = tc.post(
            "/v1/chat/completions",
            json={"messages": []},
            headers={"X-Access-Token": "wrong-token"},
        )
    assert resp.status_code == 401
    data = resp.json()
    assert data["error"]["code"] == "TOKEN_INVALID"
    assert data["error"]["message"] == "访问令牌不正确"


def test_token_correct_passes_gate(monkeypatch):
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "test123")
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "")
    with TestClient(app) as tc:
        resp = tc.post(
            "/v1/chat/completions",
            json={"messages": []},
            headers={"X-Access-Token": "test123"},
        )
    assert resp.status_code == 503  # 令牌闸放行，后续卡在"服务端未配置 Key"