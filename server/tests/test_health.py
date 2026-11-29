"""GET /health 健康检查测试：不打真实上游请求（免费）。"""
import pytest
from fastapi.testclient import TestClient

import settings
from main import app


@pytest.fixture
def client():
    # with 语句进入/退出时触发 lifespan（创建并关闭全局 AsyncClient）
    with TestClient(app) as c:
        yield c


def test_health_without_key(client, monkeypatch):
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "")
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "")
    monkeypatch.setattr(settings, "RATE_LIMIT_PER_MIN", 10)
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["upstream_configured"] is False
    assert data["model"] == settings.UPSTREAM_MODEL
    assert data["version"] == "0.1.0"
    assert data["token_required"] is False
    assert data["rate_limit_per_min"] == 10


def test_health_with_key(client, monkeypatch):
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-test000000")
    monkeypatch.setattr(settings, "ACCESS_TOKEN", "test123")
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["upstream_configured"] is True
    assert data["token_required"] is True
    assert data["rate_limit_per_min"] == settings.RATE_LIMIT_PER_MIN