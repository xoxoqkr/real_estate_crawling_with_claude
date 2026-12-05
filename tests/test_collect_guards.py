"""수집 방어선: 스피드옥션 구 필터 확인(region_ok)과 관악구 게시판 토큰 위치 변경."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import sa_collect as sc  # noqa: E402
import stage_notice as sn  # noqa: E402


def row(addr):
    return ["서울중앙 3계 2025-103268", addr, "주택", "1,000 1,000"]


def test_region_ok_accepts_matching_rows_and_empty():
    assert sc.region_ok([row("서울특별시 동작구 신대방동 344-140 토지")] * 10, "동작구")
    assert sc.region_ok([], "동작구")  # 물건이 없는 구


def test_region_ok_rejects_seoul_wide_results():
    mixed = [row("서울특별시 강서구 화곡동 1")] * 8 + [row("서울특별시 동작구 상도동 1")] * 2
    assert not sc.region_ok(mixed, "동작구")  # 필터가 안 먹어 서울 전체가 온 경우


def test_region_ok_tolerates_few_exceptions():
    rows = [row("서울특별시 관악구 봉천동 1")] * 19 + [row("서울특별시 동작구 사당동 1")]
    assert sc.region_ok(rows, "관악구")  # 95%


def test_region_ok_does_not_match_gu_prefix_of_another_name():
    assert not sc.region_ok([row("서울특별시 강동구 천호동 1")] * 5, "동구")


class FakeResp:
    def __init__(self, text):
        self.text = text

    def raise_for_status(self):
        pass


class FakeSession:
    def __init__(self, text):
        self.text, self.calls = text, 0

    def get(self, url, timeout=0):
        self.calls += 1
        return FakeResp(self.text)


def make_gwanak(page_html):
    ad = sn.GwanakAdapter(FakeSession(page_html))
    ad.wait = lambda: None
    return ad


def test_gwanak_token_from_form_input():
    html = '<form id="BbsNewFVo"><input name="csrfToken" value="FORM-TOKEN"></form>'
    assert make_gwanak(html)._token() == "FORM-TOKEN"


def test_gwanak_token_from_meta_when_form_input_removed():
    html = '<html><head><meta name="_csrf" content="META-TOKEN"/></head><body><form id="BbsNewFVo"></form></body></html>'
    assert make_gwanak(html)._token() == "META-TOKEN"


def test_gwanak_missing_token_raises_clear_error():
    import pytest
    with pytest.raises(RuntimeError, match="csrfToken"):
        make_gwanak("<html><body><form id='BbsNewFVo'></form></body></html>")._token()
