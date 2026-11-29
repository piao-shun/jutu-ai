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
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["upstream_configured"] is False
    assert data["model"] == settings.UPSTREAM_MODEL
    assert data["version"] == "0.1.0"


def test_health_with_key(client, monkeypatch):
    monkeypatch.setattr(settings, "UPSTREAM_API_KEY", "sk-test000000")
    resp = client.get("/health")
    assert resp.status_code == 200
    data = resp.json()
    assert data["status"] == "ok"
    assert data["upstream_configured"] is True