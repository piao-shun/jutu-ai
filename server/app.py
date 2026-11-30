"""SCF Web 函数入口。

云函数要求进程监听 9000 端口，且不会替你 pip install，
所以依赖放在同目录的 ./vendor 里，这里手动加进 sys.path。

本地开发仍然用 `uvicorn main:app`，这个文件不影响本地。
"""

import os
import sys

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(BASE_DIR, "vendor"))
sys.path.insert(0, BASE_DIR)

import uvicorn  # noqa: E402

from main import app  # noqa: E402

if __name__ == "__main__":
    port = int(os.environ.get("PORT", "9000"))
    uvicorn.run(app, host="0.0.0.0", port=port, log_level="info")
