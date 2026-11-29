"""服务端配置：从 server/.env 读取（python-dotenv），全部项都有默认值，
仅 UPSTREAM_API_KEY 允许缺省——缺了不报错，/health 会如实反映"未配置"。"""
import os
from pathlib import Path

from dotenv import load_dotenv

# .env 与本文件同目录（server/.env），无论从哪个工作目录启动都能找到
BASE_DIR = Path(__file__).resolve().parent
load_dotenv(BASE_DIR / ".env")


def _get(name: str, default: str) -> str:
    value = os.getenv(name, "").strip()
    return value if value else default


UPSTREAM_BASE_URL = _get("UPSTREAM_BASE_URL", "https://api.deepseek.com/v1").rstrip("/")
UPSTREAM_API_KEY = os.getenv("UPSTREAM_API_KEY", "").strip()
UPSTREAM_MODEL = _get("UPSTREAM_MODEL", "deepseek-chat")
ALLOWED_ORIGINS = [
    o.strip()
    for o in _get("ALLOWED_ORIGINS", "http://localhost:5173").split(",")
    if o.strip()
]
READ_TIMEOUT = float(_get("READ_TIMEOUT", "120"))

# 限流与访问令牌（公开部署前的最后一道闸）
RATE_LIMIT_PER_MIN = int(_get("RATE_LIMIT_PER_MIN", "10"))   # 单 IP 每分钟请求数
RATE_LIMIT_PER_DAY = int(_get("RATE_LIMIT_PER_DAY", "80"))   # 单 IP 每天请求数
ACCESS_TOKEN = os.getenv("ACCESS_TOKEN", "").strip()         # 为空表示不校验（本地开发用）


def upstream_configured() -> bool:
    """/health 与代理接口共用：Key 是否已配置。"""
    return bool(UPSTREAM_API_KEY)


def masked_key() -> str:
    """日志专用掩码：sk-***abc。完整 Key 永远不进日志或响应。"""
    if not UPSTREAM_API_KEY:
        return "(未配置)"
    if len(UPSTREAM_API_KEY) <= 7:
        return "sk-***"
    return f"{UPSTREAM_API_KEY[:3]}***{UPSTREAM_API_KEY[-3:]}"