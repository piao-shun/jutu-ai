"""SlidingWindowLimiter 单元测试：注入假时间验证窗口边界，禁止 sleep。"""
from limiter import SlidingWindowLimiter

BASE = 1_700_000_000.0  # 任取的 UTC 基准时间戳（2023-11-14 22:13:20 UTC）


def test_minute_window_blocks_11th():
    limiter = SlidingWindowLimiter(per_min=10, per_day=100)
    for i in range(10):
        allowed, wait = limiter.hit("1.1.1.1", now=BASE + i)
        assert allowed, f"第 {i + 1} 次应放行"
    allowed, wait = limiter.hit("1.1.1.1", now=BASE + 10)
    assert not allowed
    assert wait > 0


def test_different_ips_are_independent():
    limiter = SlidingWindowLimiter(per_min=2, per_day=100)
    assert limiter.hit("1.1.1.1", now=BASE)[0] is True
    assert limiter.hit("1.1.1.1", now=BASE + 1)[0] is True
    allowed, _ = limiter.hit("1.1.1.1", now=BASE + 2)
    assert not allowed  # 该 IP 分钟配额已满
    assert limiter.hit("2.2.2.2", now=BASE + 2)[0] is True  # 别的 IP 不受影响


def test_day_window_resets_next_day():
    limiter = SlidingWindowLimiter(per_min=100, per_day=2)
    assert limiter.hit("1.1.1.1", now=BASE)[0] is True
    assert limiter.hit("1.1.1.1", now=BASE + 1)[0] is True
    allowed, wait = limiter.hit("1.1.1.1", now=BASE + 2)
    assert not allowed  # 当天第 3 次被拒
    assert wait > 0
    # 跨天（UTC 日期变化）：天窗口清零，重新放行
    allowed, _ = limiter.hit("1.1.1.1", now=BASE + 86400)
    assert allowed


def test_minute_window_slides_and_cleans_expired():
    limiter = SlidingWindowLimiter(per_min=2, per_day=100)
    assert limiter.hit("1.1.1.1", now=BASE)[0] is True
    assert limiter.hit("1.1.1.1", now=BASE + 1)[0] is True
    allowed, _ = limiter.hit("1.1.1.1", now=BASE + 2)
    assert not allowed
    # 60 秒后旧条目滑出窗口（且被顺手清理），放行恢复
    allowed, _ = limiter.hit("1.1.1.1", now=BASE + 61)
    assert allowed
    assert limiter._min_hits["1.1.1.1"] == [BASE + 61]  # 过期条目已被清理