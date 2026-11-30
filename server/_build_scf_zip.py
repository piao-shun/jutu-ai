"""把 _scf_pkg 目录打成 SCF 可用的 zip。

关键点：Windows 的 Compress-Archive 不写 Unix 权限位，
而 SCF 要求 scf_bootstrap 是「可执行文件」，
所以这里用 zipfile 手动设置 external_attr（0o755）。
"""

import os
import sys
import zipfile

STAGE = sys.argv[1]
OUT = sys.argv[2]
EXECUTABLE = {"scf_bootstrap"}
SKIP_DIRS = {"__pycache__", ".pytest_cache", ".venv", "_wheels", "_scf_pkg"}


def main() -> None:
    if os.path.exists(OUT):
        os.remove(OUT)
    count = 0
    with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as zf:
        for root, dirs, files in os.walk(STAGE):
            dirs[:] = [d for d in dirs if d not in SKIP_DIRS]
            for name in files:
                full = os.path.join(root, name)
                arc = os.path.relpath(full, STAGE).replace(os.sep, "/")
                info = zipfile.ZipInfo(arc)
                mode = 0o755 if name in EXECUTABLE else 0o644
                info.external_attr = (0o100000 | mode) << 16
                info.compress_type = zipfile.ZIP_DEFLATED
                with open(full, "rb") as fh:
                    zf.writestr(info, fh.read())
                count += 1
    size = os.path.getsize(OUT) / 1024 / 1024
    print(f"files={count} size={size:.2f}MB out={OUT}")


if __name__ == "__main__":
    main()
