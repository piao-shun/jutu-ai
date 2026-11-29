"""内存态双窗口限流器（分钟滑动窗口 + 天计数窗口）。

明确说明：**内存态，进程重启清零；多 worker 不共享**——当前单实例部署够用，
若未来多 worker / 多实例，需换成 Redis 等共享存储。

now 参数可注入：测试传假时间即可验证窗口边界与跨天重置，禁止在测试里 sleep。
"""
import datetime
import time
from collections import defaultdict


class SlidingWindowLimiter:
    """每 ip 双窗口：分钟内最多 per_min 次、一个 UTC 日内最多 per_day 次。

    - 分钟窗口：{ip: [时间戳, ...]}，滑动窗口，清掉 now-60 之前的
    - 天窗口：{ip: (UTC 日期字符串, 计数)}，跨天重置
    - 被拒绝的请求不计入配额（否则持续请求会自我延长封禁窗口）
    """

    def __init__(self, per_min: int, per_day: int):
        self.per_min = per_min
        self.per_day = per_day
        self._min_hits: dict[str, list[float]] = defaultdict(list)
        self._day_hits: dict[str, tuple[str, int]] = {}

    def _day_key(self, now: float) -> str:
        # 用 UTC 日期：服务器时区不确定，UTC 判定稳定
        return time.strftime("%Y-%m-%d", time.gmtime(now))

    def _seconds_until_next_day(self, now: float) -> int:
        dt = datetime.datetime.fromtimestamp(now, tz=datetime.timezone.utc)
        next_day = datetime.datetime(
            dt.year, dt.month, dt.day, tzinfo=datetime.timezone.utc
        ) + datetime.timedelta(days=1)
        return max(1, int((next_day - dt).total_seconds()) + 1)

    def reset(self) -> None:
        """清空全部计数（测试隔离用）。"""
        self._min_hits.clear()
        self._day_hits.clear()

    def hit(self, ip: str, now: float | None = None) -> tuple[bool, int]:
        """记录一次请求并判定是否放行。返回 (是否放行, 建议等待秒数)。"""
        now = time.time() if now is None else now
        today = self._day_key(now)

        # 内存增长控制：每次 hit 顺手清理所有 ip 的过期条目（单实例量级小，遍历开销可忽略）
        for key, stamps in list(self._min_hits.items()):
            live = [t for t in stamps if t > now - 60]
            if live:
                self._min_hits[key] = live
            else:
                del self._min_hits[key]
        for key, (day, _) in list(self._day_hits.items()):
            if day != today:
                del self._day_hits[key]

        # 当前 ip 的双窗口状态
        min_hits = [t for t in self._min_hits.get(ip, []) if t > now - 60]
        day_key, day_count = self._day_hits.get(ip, ("", 0))
        if day_key != today:
            day_count = 0

        if day_count >= self.per_day:
            # 天窗口超限：等到次日 0 点（UTC）重置
            return False, self._seconds_until_next_day(now)
        if len(min_hits) >= self.per_min:
            # 分钟窗口超限：等到最早一条滑出 60s 窗口
            retry = int(min_hits[0] + 60 - now) + 1
            return False, max(1, retry)

        # 放行：计入两个窗口
        min_hits.append(now)
        self._min_hits[ip] = min_hits
        self._day_hits[ip] = (today, day_count + 1)
        return True, 0