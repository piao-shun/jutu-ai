"""client_ip 的取值规则：X-Forwarded-For 必须取最后一段。

为什么重要：限流是按 IP 记的。如果取第一段，客户端自己塞一个
"X-Forwarded-For: 1.2.3.4" 就能每次换一个身份，限流等于没有。
最近的代理会把真实来源追加在末尾，所以末尾才是可信的那一个。
"""

import sys
from pathlib import Path

from starlette.requests import Request


def _request(headers=None, client=("9.9.9.9", 12345)):
    raw_headers = [
        (k.lower().encode("latin-1"), v.encode("latin-1")) for k, v in (headers or {}).items()
    ]
    scope = {
        "type": "http",
        "method": "POST",
        "path": "/v1/chat/completions",
        "headers": raw_headers,
        "client": client,
    }
    return Request(scope)


def test_xff_takes_last_segment(monkeypatch):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from main import client_ip

    # 客户端伪造 1.2.3.4，代理追加真实地址 8.8.8.8 → 必须认 8.8.8.8
    req = _request({"x-forwarded-for": "1.2.3.4, 8.8.8.8"})
    assert client_ip(req) == "8.8.8.8"


def test_xff_single_value(monkeypatch):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from main import client_ip

    assert client_ip(_request({"x-forwarded-for": "8.8.8.8"})) == "8.8.8.8"


def test_xff_whitespace_trimmed(monkeypatch):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from main import client_ip

    assert client_ip(_request({"x-forwarded-for": " 1.2.3.4 ,  8.8.8.8  "})) == "8.8.8.8"


def test_no_xff_falls_back_to_peer(monkeypatch):
    sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
    from main import client_ip

    assert client_ip(_request({}, client=("7.7.7.7", 5000))) == "7.7.7.7"
