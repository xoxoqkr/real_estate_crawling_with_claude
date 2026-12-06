"""notify.py, weekly_report.py: 네트워크 없이 점검 논리와 전송 형식을 검증한다."""
import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import notify  # noqa: E402
import weekly_report as wr  # noqa: E402


class _Resp:
    def raise_for_status(self):
        pass


class _Http:
    def __init__(self, fail=False):
        self.calls, self.fail = [], fail

    def post(self, url, json=None, timeout=None):
        if self.fail:
            raise RuntimeError("down")
        self.calls.append((url, json))
        return _Resp()


def test_notify_sends_json_and_skips_without_topic(monkeypatch):
    monkeypatch.delenv("NTFY_TOPIC", raising=False)
    h = _Http()
    assert notify.send("t", "m", session=h) is False and not h.calls
    monkeypatch.setenv("NTFY_TOPIC", "secret-topic")
    assert notify.send("주간 실행 실패", "내용", priority="high", tags="warning", session=h) is True
    url, body = h.calls[0]
    assert url == "https://ntfy.sh/" and body["topic"] == "secret-topic" and body["priority"] == 4 and body["tags"] == ["warning"]
    assert notify.send("t", "m", session=_Http(fail=True)) is False  # 전송이 실패해도 예외를 내지 않음


def _setup(tmp_path, with_out=True, gus=("관악구", "동작구")):
    inp, out = tmp_path / "input", tmp_path / "output"
    inp.mkdir()
    out.mkdir()
    if with_out:
        (out / "재개발매칭_20261207_0900.xlsx").write_text("x")
    for g in gus:
        (inp / f"speed_{g}_20261207_0900.html").write_text("x")
    return inp, out


def test_problems_none_when_all_good(tmp_path):
    inp, out = _setup(tmp_path)
    assert wr.problems(time.time() - 60, {"a": 0, "b": 0}, "정상 로그", ["관악구", "동작구"], inp, out) == []


def test_problems_reports_each_failure(tmp_path):
    inp, out = _setup(tmp_path, with_out=False, gus=("관악구",))
    p = wr.problems(time.time() - 60, {"sa_collect": 1, "web_publish": 0}, "Traceback ...\n정비구역 폴리곤 업로드 실패",
                    ["관악구", "동작구"], inp, out)
    joined = " | ".join(p)
    assert "sa_collect 종료코드 1" in joined and "Traceback" in joined and "웹 업로드" in joined
    assert "새 결과 엑셀" in joined and "수집 누락 구: 동작구" in joined


def test_problems_ignores_files_from_previous_runs(tmp_path):
    inp, out = _setup(tmp_path)
    old = time.time() - 7 * 86400
    for p in list(inp.iterdir()) + list(out.iterdir()):
        os.utime(p, (old, old))
    p = wr.problems(time.time() - 60, {}, "", ["관악구"], inp, out)
    assert len(p) == 2  # 지난주 파일은 이번 실행 결과로 치지 않는다


def test_problems_finds_inputs_moved_to_subfolder(tmp_path):
    inp, out = _setup(tmp_path, gus=())
    done = inp / "처리완료"
    done.mkdir()
    (done / "speed_관악구_20261207_0900.html").write_text("x")
    assert wr.problems(time.time() - 60, {}, "", ["관악구"], inp, out) == []
