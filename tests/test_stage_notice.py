"""stage_notice.py: 구청 고시 해석과 zone_stage.csv 병합. 게시판 샘플 HTML(tests/fixtures/notice)로 파서를 검증한다."""
import csv
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import stage  # noqa: E402
import stage_notice as sn  # noqa: E402

FIX = Path(__file__).resolve().parent / "fixtures" / "notice"


def N(title, number="고시 제2026-1호", gu="관악구", date="2026-11-01", detail=""):
    return sn.Notice(gu=gu, number=number, title=title, date=date, url="https://example/view", detail_text=detail)


# ---------------------------------------------------------------- 제목 해석
@pytest.mark.parametrize("title, stage_, kw, changed", [
    ("봉천제4-1-3구역 주택재개발정비사업 관리처분계획인가 고시", "관리처분인가", "봉천4-1-3", False),
    ("신림8구역 주택정비형 재개발사업 조합설립인가 고시", "조합설립인가", "신림8", False),
    ("신림10구역 주택정비형 재개발사업 조합설립추진위원회 승인 고시", "추진위원회", "신림10", False),
    ("신림7구역 주택정비형 재개발사업 정비계획 결정 및 정비구역 지정, 지구단위계획(구역) 결정 및 지형도면 고시",
     "정비구역지정", "신림7", False),
    ("강남아파트 재건축정비사업 관리처분계획(변경)인가", "관리처분인가", "강남아파트", True),
    ("신림2재정비촉진구역 재개발정비사업 관리처분계획 변경인가 고시", "관리처분인가", "신림2", True),
    ("자양 현대한창 가로주택정비사업 사업시행계획인가 고시", "사업시행인가", "자양현대한창", False),
    ("자양동 92-1번지 일원 소규모재개발정비사업 조합설립(변경)인가 고시", "조합설립인가", "자양동92-1번지", True),
    ("자양4동 A구역 주택정비형 재개발사업 사업시행계획인가 고시", "사업시행인가", "자양4동A", False),
    ("봉천 제14구역 주택재개발정비사업 준공인가 고시", "준공", "봉천14", False),
])
def test_classify_target(title, stage_, kw, changed):
    result, info = sn.classify(N(title))
    assert result == "대상"
    assert (info["단계"], info["구역키워드"], info["변경"]) == (stage_, kw, changed)


def test_sale_notice_is_target_even_as_gongo():
    result, info = sn.classify(N("봉천14구역 주택재개발정비사업 조합원 분양신청 공고", number="공고 제2026-10호"))
    assert result == "대상" and info["단계"] == "분양신청"


@pytest.mark.parametrize("title, number", [
    ("봉천 제14구역 주택재개발정비사업 사업시행계획 변경 공람공고", "공고 제2026-2233호"),
    ("사업시행계획인가를 위한 주민공람 공고(중곡아파트 공공재건축정비사업)", "공고 제2026-1308호"),
    ("자양3동 A구역 주택정비형 재개발사업 조합설립주민협의체 부위원장(주민대표) 선거 선거인명부 확정 공고", "공고 제2026-1305호"),
    ("신림2재정비촉진구역 재개발정비사업 재결서 정본 공시송달 공고", "공고 제2026-1956호"),
    ("봉천제4-1-2구역 주택재개발 정비계획 (경미한)변경 및 지형도면 정정 고시", "고시 제2026-103호"),  # 단계 변화 없음
    ("자양1 주택재건축 소공원 조성계획결정(최초) 및 지형도면 고시", "고시 제2025-2호"),
    ("도시계획시설(도로)사업 실시계획 인가 고시", "고시 제2024-106호"),
    ("신림5구역 주택정비형 재개발사업 조합설립인가 고시", "공고 제2026-1호"),  # 고시가 아닌 공고
])
def test_classify_not_target(title, number):
    assert sn.classify(N(title, number=number))[0] in ("무관", "해석불가")


def test_cancel_notice_needs_check():
    assert sn.classify(N("신림11구역 정비구역 해제 고시"))[0] == "확인필요"
    assert sn.classify(N("OO구역 주택재개발정비사업 조합설립인가 취소 고시"))[0] == "확인필요"


def test_operator_designation_is_not_project_approval():
    """'사업시행자 지정'(신탁·모아타운)은 사업시행계획인가로 보지 않는다."""
    title = "성현동 1021번지 일대 소규모주택정비 관리지역(모아타운) 1구역 가로주택정비사업 사업시행자 지정 고시"
    assert sn.classify(N(title))[0] == "확인필요"
    assert sn.classify(N("신림5구역 주택정비형 재개발사업 사업시행자 고시"))[0] == "확인필요"


def test_non_project_sale_notice_is_ignored():
    assert sn.classify(N('2023년 서울특별시 관악구 "친환경 도시텃밭" 분양 공고', number="공고 제2023-218호"))[0] == "무관"


def test_rebuild_keyword_drops_housing_word():
    assert sn.classify(N("봉천1-1 주택재건축정비사업 사업시행계획인가 정정 고시"))[1]["구역키워드"] == "봉천1-1"


def test_zone_name_from_body_when_title_has_none():
    body = ("「도시 및 주거환경정비법」제31조 … 「워커힐아파트1단지 재건축정비사업 조합설립추진위원회」를 승인하고 "
            "다음과 같이 고시합니다.")
    result, info = sn.classify(N("재건축정비사업 조합설립추진위원회 승인 고시", gu="광진구", detail=body))
    assert result == "대상" and (info["단계"], info["구역키워드"]) == ("추진위원회", "워커힐아파트1단지")


def test_no_zone_name_is_unparsable():
    assert sn.classify(N("자율주택정비사업 준공인가 및 공사완료 고시"))[0] == "해석불가"


@pytest.mark.parametrize("text, want", [
    ("권리산정기준일 : 2025. 1. 23.", "2025-01-23"),
    ("권리산정기준일은 2024년 3월 5일로 한다", "2024-03-05"),
    ("권리 산정 기준일: 2023-12-01", "2023-12-01"),
    ("기준일 없음", ""),
])
def test_rights_date(text, want):
    assert sn.rights_date(text) == want


@pytest.mark.parametrize("text, want", [
    ("다. 고시일자: 2026. 6. 26. 라. 고시방법: 구보 게재", "2026-06-26"),
    ("다음과 같이 고시합니다. 2026년 10월 26일 서울특별시 광진구청장 1. 사업의 종류", "2026-10-26"),
    ("고시합니다. 2026년 8월 27일 서울특별시 광 진 구 청 장 1. 사업의 명칭", "2026-08-27"),
    ("다음과 같이 고시합니다. 2025. 9. 11. 서울특별시 광진구청장 붙임 : 고시문", "2025-09-11"),
    ("날짜 없음", ""),
])
def test_notice_date(text, want):
    assert sn.notice_date(text) == want


def test_merge_prefers_date_in_body(tmp_path):
    p = tmp_path / "zone_stage.csv"
    sn.merge([N("신림8구역 주택정비형 재개발사업 조합설립인가 고시", date="2026-10-06", detail="고시일자: 2026. 10. 8.")],
             p, log=lambda *a: None)
    assert read_csv(p)[0]["확인일"] == "2026-10-08"


# ---------------------------------------------------------------- 병합
def write_csv(path, rows):
    with open(path, "w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=stage.COLS)
        w.writeheader()
        w.writerows(rows)


def read_csv(path):
    with open(path, encoding="utf-8-sig", newline="") as f:
        return list(csv.DictReader(f))


SEOUL = {"구역키워드": "봉천14", "자치구": "관악구", "단계": "분양신청", "확인일": "2026-06-30",
         "출처": "서울시 정비사업 추진현황", "사업유형": "주택정비형 재개발", "비고": "원본 구역명 봉천14"}
MANUAL = {"구역키워드": "신림8", "자치구": "관악구", "단계": "추진위원회", "확인일": "2026-01-01",
          "출처": "수동", "사업유형": "", "비고": "직접 적음"}


def test_merge_adds_and_keeps_other_sources(tmp_path):
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [SEOUL, MANUAL])
    notices = [
        N("봉천14구역 주택재개발정비사업 관리처분계획인가 고시", number="서울특별시 관악구 고시 제2026-70호",
          date="2026-10-01", detail="권리산정기준일 : 2010. 7. 15."),
        N("신림8구역 주택정비형 재개발사업 조합설립인가 고시", number="고시 제2026-101호", date="2026-10-08"),
        N("봉천 제14구역 주택재개발정비사업 사업시행계획 변경 공람공고", number="공고 제2026-2233호"),
    ]
    stats = sn.merge(notices, p, log=lambda *a: None)
    rows = read_csv(p)
    assert stats["관악구"]["추가"] == 2 and stats["관악구"]["무관"] == 1
    assert SEOUL in [dict(r) for r in rows] and MANUAL in [dict(r) for r in rows]  # 다른 출처 행은 그대로
    new = next(r for r in rows if r["출처"] == "관악구 고시 제2026-70호")
    assert (new["구역키워드"], new["단계"], new["확인일"]) == ("봉천14", "관리처분인가", "2026-10-01")
    assert new["사업유형"] == "주택정비형 재개발"  # 같은 구역의 기존 행에서 가져옴
    assert "권리산정기준일 2010-07-15" in new["비고"] and "URL https://example/view" in new["비고"]


def test_merge_is_idempotent_and_updates_only_with_later_date(tmp_path):
    p = tmp_path / "zone_stage.csv"
    n = N("신림8구역 주택정비형 재개발사업 조합설립인가 고시", number="고시 제2026-101호", date="2026-10-08")
    sn.merge([n], p, log=lambda *a: None)
    st = sn.merge([n], p, log=lambda *a: None)
    assert st["관악구"]["건너뜀"] == 1 and len(read_csv(p)) == 1
    later = N(n.title, number=n.number, date="2026-10-09")
    assert sn.merge([later], p, log=lambda *a: None)["관악구"]["갱신"] == 1
    assert read_csv(p)[0]["확인일"] == "2026-10-09"


def test_merge_never_lowers_stage(tmp_path):
    """착공한 구역에 사업시행계획 변경인가가 나와도 단계를 되돌리지 않는다."""
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [{**SEOUL, "구역키워드": "신림2", "단계": "착공"}])
    st = sn.merge([N("신림2재정비촉진구역 재개발정비사업 사업시행계획 변경인가 고시", date="2026-11-01")], p,
                  log=lambda *a: None)
    assert st["관악구"]["확인필요"] == 1 and len(read_csv(p)) == 1


def test_merge_skips_notices_before_cancellation(tmp_path):
    p = tmp_path / "zone_stage.csv"
    notices = [N("황해연립 재건축정비사업 조합설립(경미한)변경인가 고시", date="2023-04-13"),
               N("황해연립 소규모재건축사업 조합설립인가 취소 고시", date="2025-10-28")]
    st = sn.merge(notices, p, log=lambda *a: None)
    assert st["관악구"]["확인필요"] == 2 and read_csv(p) == []


def test_merge_dry_run_does_not_write(tmp_path):
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [SEOUL])
    sn.merge([N("신림8구역 주택정비형 재개발사업 조합설립인가 고시")], p, dry_run=True, log=lambda *a: None)
    assert len(read_csv(p)) == 1


def test_notice_row_wins_in_stage_attach(tmp_path):
    """병합 뒤 stage.attach가 같은 구역의 서울시 행(분기 자료)보다 고시 행(더 최근)을 쓴다."""
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [SEOUL])
    sn.merge([N("봉천14구역 주택재개발정비사업 관리처분계획인가 고시", date="2026-10-01")], p, log=lambda *a: None)
    df = pd.DataFrame([{"판정": "구역안", "구": "관악구", "구역명": "봉천14구역 주택정비형 재개발구역 [고시 2009.12.24]"}])
    out = stage.attach(df, p)
    assert out.loc[0, "사업단계"] == "관리처분인가"
    assert out.loc[0, "단계확인일"] == "2026-10-01"
    assert out.loc[0, "입주권단계"] == "C"


def test_notice_beats_later_seoul_row_with_lower_stage(tmp_path):
    """6/26 관리처분인가 고시가 6/30 기준 서울시 자료의 '분양신청(추정)'에 밀리지 않는다 (봉천4-1-3 실제 사례)."""
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [{**SEOUL, "구역키워드": "봉천4-1-3", "단계": "분양신청", "확인일": "2026-06-30"}])
    sn.merge([N("봉천제4-1-3구역 주택재개발정비사업 관리처분계획인가 고시", date="2026-06-25",
                detail="다. 고시일자: 2026. 6. 26.")], p, log=lambda *a: None)
    df = pd.DataFrame([{"판정": "구역안", "구": "관악구", "구역명": "봉천4-1-3구역 [고시 2011.02.24]"}])
    out = stage.attach(df, p)
    assert (out.loc[0, "사업단계"], out.loc[0, "단계확인일"], out.loc[0, "입주권단계"]) == ("관리처분인가", "2026-06-26", "C")


def test_manual_row_still_wins_when_latest(tmp_path):
    """가장 최근 행이 사람이 적은 행이면 단계가 낮아도 그 값을 쓴다 (예외는 서울시 분기 자료에만)."""
    p = tmp_path / "zone_stage.csv"
    write_csv(p, [{**SEOUL, "구역키워드": "신림9", "단계": "조합설립인가", "확인일": "2026-06-30"},
                  {**MANUAL, "구역키워드": "신림9", "단계": "정비구역지정", "확인일": "2026-11-01"}])
    assert stage.lookup("신림9구역", stage.load_stage_table(p), "관악구")[0] == "정비구역지정"


# ---------------------------------------------------------------- 게시판 샘플 (실제 HTML)
def test_parse_gwanak_list_fixture():
    html = (FIX / "gwanak_list.html").read_text(encoding="utf-8")
    items = sn.GwanakAdapter().parse_list(html)
    assert len(items) >= 10
    gosi = [n for n in items if n.is_gosi]
    assert gosi, "고시 행이 있어야 함"
    for n in items:
        assert n.number and n.title and len(n.date) == 10
        assert n.url.startswith("https://www.gwanak.go.kr/site/gwanak/ex/bbsNew/View.do?typeCode=1&not_ancmt_mgt_no=")
    assert all(n.source.startswith("관악구 ") and "서울특별시" not in n.source for n in items)


def test_parse_gwangjin_list_fixture():
    html = (FIX / "gwangjin_list.html").read_text(encoding="utf-8")
    items = sn.GwangjinAdapter().parse_list(html)
    assert len(items) >= 5
    for n in items:
        assert n.number and n.title and len(n.date) == 10
        assert "notAncmtMgtNo=" in n.url and n.url.startswith("https://www.gwangjin.go.kr/portal/bbs/B0000378/view.do")
    assert any(n.is_gosi for n in items)


@pytest.mark.parametrize("name, adapter", [("gwanak_detail.html", sn.GwanakAdapter),
                                           ("gwangjin_detail.html", sn.GwangjinAdapter)])
def test_parse_detail_fixture(name, adapter):
    text = adapter.parse_detail((FIX / name).read_text(encoding="utf-8"))
    assert "고시" in text and "<script" not in text and len(text) > 200
    assert len(sn.notice_date(text)) == 10  # 본문에서 고시일을 읽는다


def test_fixture_titles_classify_without_errors():
    """샘플 목록의 모든 제목이 예외 없이 분류된다."""
    for name, ad in [("gwanak_list.html", sn.GwanakAdapter), ("gwangjin_list.html", sn.GwangjinAdapter)]:
        for n in ad().parse_list((FIX / name).read_text(encoding="utf-8")):
            assert sn.classify(n)[0] in ("대상", "무관", "확인필요", "해석불가")


# ---------------------------------------------------------------- 구로구 어댑터
def test_guro_parse_list_fixture():
    items = sn.GuroAdapter().parse_list((FIX / "guro_list.html").read_text(encoding="utf-8"))
    assert len(items) == 10
    first = items[0]
    assert first.gu == "구로구" and first.date == "2026-12-04"
    assert first.title == "남구로역세권 공공임대주택 재개발 정비사업 보상계획 열람・공고"  # 끝의 NEW 제거
    assert first.url.startswith("https://www.guro.go.kr/www/selectBbsNttGosiView.do?bbsNo=663&nttNo=")
    assert all(n.detail_id for n in items)


def test_guro_gosi_becomes_target_with_source_and_date():
    items = sn.GuroAdapter().parse_list((FIX / "guro_list.html").read_text(encoding="utf-8"))
    n = next(i for i in items if "구로주공아파트" in i.title)
    assert n.is_gosi and n.source == "구로구 고시 제2026-182호"
    result, info = sn.classify(n)
    assert result == "대상"
    assert (info["단계"], info["구역키워드"], info["사업유형"]) == ("추진위원회", "구로주공아파트", "재건축")
    assert n.date == "2026-12-03"


def test_guro_detail_has_no_notice_date_so_posting_date_is_used():
    text = sn.GuroAdapter.parse_detail((FIX / "guro_detail.html").read_text(encoding="utf-8"))
    assert "구로주공아파트 재건축정비사업 조합설립추진위원회 승인" in text
    assert sn.notice_date(text) == ""  # 본문이 첨부에 있어 고시일 줄이 없다 → merge가 작성일을 쓴다


@pytest.mark.parametrize("title, expected", [
    ("고척동 241-157번지 일원 가로주택정비사업 조합설립인가 및 지형도면 고시", "대상"),
    ("구로동 719번지 일대 주택정비형 재개발사업 조합설립추진위원회 승인 고시", "대상"),
    ("한효아파트 재건축정비사업 추진위원회 예비감사 재선거 선거인명부 열람 공고", "무관"),
    ("남구로역세권 공공임대주택 재개발 정비사업 보상계획 열람・공고", "무관"),
    ("오류동 4번지 일대 주택정비형 재개발사업 조합설립주민협의체 부위원장(주민대표) 선거 선거인명부 열람공고", "무관"),
])
def test_guro_titles(title, expected):
    num = "서울특별시 구로구 고시 제2026-1호" if expected == "대상" else "서울특별시 구로구 공고 제2026-1호"
    assert sn.classify(N(title, number=num, gu="구로구"))[0] == expected


def test_dongjak_online_adapter_registered():
    assert sn.ADAPTERS["동작구"] is sn.DongjakAdapter  # 동작구도 온라인 수집(주간 실행 포함)


def test_ydp_online_adapter_registered():
    assert sn.ADAPTERS["영등포구"] is sn.YdpAdapter  # 영등포구는 온라인 수집(주간 실행 포함)


def test_zone_name_in_square_brackets():
    n = N("관리처분계획(변경)인가 고시 [천왕역세권 공공임대주택 도시정비형 재개발사업]", number="서울특별시 구로구 고시 제2025-151호", gu="구로구")
    result, info = sn.classify(n)
    assert result == "대상" and info["단계"] == "관리처분인가" and info["변경"] is True
    assert info["구역명"].startswith("천왕역세권")


# ---------------------------------------------------------------- 영등포구 (저장된 HTML만 해석)
YDP = sn.OFFLINE_ADAPTERS["영등포구"]


def test_ydp_parse_list_fixture():
    items = YDP().parse_list((FIX / "ydp_list.html").read_text(encoding="utf-8"))
    assert len(items) == 10
    first = items[0]
    assert (first.gu, first.number, first.date) == ("영등포구", "서울특별시 영등포구 공고 제2026-2368호", "2026-12-04")
    assert first.detail_id == "40354" and "notAncmtMgtNo=40354" in first.url and first.url.startswith("https://www.ydp.go.kr/")
    assert first.extra["부서"] == "재개발사업과"
    assert all(n.detail_id for n in items)


def test_ydp_page_kind_and_detail_id():
    ad = YDP()
    assert ad.page_kind((FIX / "ydp_list.html").read_text(encoding="utf-8")) == "list"
    assert ad.page_kind((FIX / "ydp_detail.html").read_text(encoding="utf-8")) == "detail"
    assert ad.page_kind("<html><body><table><caption>다른 표</caption></table></body></html>") == ""
    assert ad.detail_id("<!-- saved from url=(0087)https://www.ydp.go.kr/www/selectEminwonView.do?menuFlag=01&notAncmtMgtNo=40354&key=2851 -->") == "40354"
    assert ad.detail_id("<html></html>") == ""


def test_ydp_parse_detail_excludes_attachments():
    text = YDP.parse_detail((FIX / "ydp_detail.html").read_text(encoding="utf-8"))
    assert "당산현대2차아파트 소규모재건축정비사업" in text and "재개발사업과" in text
    assert "hwpx" not in text and "공람의견서" not in text  # 첨부(파일 행)는 읽지 않는다


def test_ydp_titles_classified():
    items = {n.number[-9:]: n for n in YDP().parse_list((FIX / "ydp_list.html").read_text(encoding="utf-8"))}
    by_title = {n.title[:12]: n for n in items.values()}
    gosi = next(n for n in items.values() if "신길동 3922번지" in n.title)
    result, info = sn.classify(gosi)
    assert result == "대상" and gosi.is_gosi and gosi.source == "영등포구 고시 제2026-193호"
    assert (info["단계"], info["구역키워드"], info["사업유형"]) == ("추진위원회", "신길동3922번지", "주택정비형 재개발")
    r2, i2 = sn.classify(next(n for n in items.values() if "신길16-2구역" in n.title))
    assert r2 == "대상" and (i2["단계"], i2["구역키워드"]) == ("추진위원회", "신길16-2")
    # 공람공고, 주민참여단 모집, 옥외광고물, 사업추진 철회 안내는 단계 정보가 아니다
    for n in items.values():
        if n is not gosi and "신길16-2구역" not in n.title:
            assert sn.classify(n)[0] in ("무관", "해석불가"), n.title


class _FakeResp:
    apparent_encoding = "utf-8"
    encoding = None

    def __init__(self, text):
        self.text = text

    def raise_for_status(self):
        pass


class _FakeSession:
    """네트워크 대신 요청 주소를 기록하고 정해진 HTML을 돌려준다."""

    def __init__(self, pages):
        self.pages, self.urls = pages, []

    def get(self, url, timeout=None):
        self.urls.append(url)
        return _FakeResp(self.pages.pop(0) if len(self.pages) > 1 else self.pages[0])


def test_ydp_online_fetch_list_uses_signature_and_params(monkeypatch):
    home = '<html><body><form><input type="hidden" name="csSignature" value="SIG123"></form></body></html>'
    sess = _FakeSession([home, "<html>LIST</html>"])
    ad = YDP(sess)
    monkeypatch.setattr(ad, "wait", lambda: None)
    assert ad.fetch_list("정비", 2) == "<html>LIST</html>"
    assert len(sess.urls) == 2  # 서명용 첫 요청 + 목록 요청
    assert all(u.startswith("https://www.ydp.go.kr/www/selectEminwonList.do?") for u in sess.urls)
    q = sess.urls[1]
    assert "pageIndex=2" in q and "csSignature=SIG123" in q and "searchCnd=B_Subject" in q and "menuFlag=01" in q and "key=2851" in q
    ad.fetch_list("정비", 3)
    assert len(sess.urls) == 3  # 서명은 한 번만 가져온다


def test_ydp_online_signature_from_link_fallback(monkeypatch):
    home = '<html><body><a href="/www/selectEminwonView.do?csSignature=ABC%2Bx&amp;key=2851">x</a></body></html>'
    ad = YDP(_FakeSession([home]))
    monkeypatch.setattr(ad, "wait", lambda: None)
    assert ad._signature() == "ABC%2Bx"


def test_ydp_online_fetch_detail_gets_notice_url():
    sess = _FakeSession(["<html>DETAIL</html>"])
    n = sn.Notice(gu="영등포구", number="", title="", date="", url="https://www.ydp.go.kr/www/selectEminwonView.do?notAncmtMgtNo=1")
    assert YDP(sess).fetch_detail(n) == "<html>DETAIL</html>"
    assert sess.urls == [n.url]


def test_ydp_collect_from_saved_links_detail_to_list(tmp_path):
    lst = tmp_path / "list.html"
    lst.write_text((FIX / "ydp_list.html").read_text(encoding="utf-8"), encoding="utf-8")
    det = tmp_path / "detail.html"  # 브라우저가 남기는 'saved from url' 주석이 있는 상세 파일
    det.write_text("<!-- saved from url=(0087)https://www.ydp.go.kr/www/selectEminwonView.do?menuFlag=01&notAncmtMgtNo=40354&key=2851 -->\n"
                   + (FIX / "ydp_detail.html").read_text(encoding="utf-8"), encoding="utf-8")
    junk = tmp_path / "junk.html"
    junk.write_text("<html><body>목록도 상세도 아님</body></html>", encoding="utf-8")
    out = sn.collect_from_saved("영등포구", [lst, det, junk])
    assert len(out) == 10
    linked = next(n for n in out if n.detail_id == "40354")
    assert "경미한 변경신고" in linked.detail_text
    assert sum(1 for n in out if n.detail_text) == 1


def test_ydp_collect_from_saved_falls_back_to_notice_number(tmp_path):
    lst = tmp_path / "list.html"
    lst.write_text((FIX / "ydp_list.html").read_text(encoding="utf-8"), encoding="utf-8")
    det = tmp_path / "detail.html"  # 주석 없이 저장된 상세: 본문 속 공고번호로 잇는다
    det.write_text((FIX / "ydp_detail.html").read_text(encoding="utf-8"), encoding="utf-8")
    out = sn.collect_from_saved("영등포구", [lst, det])
    assert sum(1 for n in out if n.detail_text) == 1


def test_ydp_merge_writes_gosi_row(tmp_path):
    items = YDP().parse_list((FIX / "ydp_list.html").read_text(encoding="utf-8"))
    csv_path = tmp_path / "zone_stage.csv"
    st = sn.merge(items, csv_path)["영등포구"]
    assert st["추가"] == 2 and st["읽음"] == 10
    rows = list(csv.DictReader(open(csv_path, encoding="utf-8-sig")))
    r = next(x for x in rows if x["구역키워드"] == "신길동3922번지")
    assert (r["자치구"], r["단계"], r["확인일"], r["출처"]) == ("영등포구", "추진위원회", "2026-11-19", "영등포구 고시 제2026-193호")


# ---------------------------------------------------------------- 동작구 (저장한 HTML만 읽음)
DJ = sn.DongjakAdapter


def _dj(name):
    return (FIX / name).read_text(encoding="utf-8")


def test_dongjak_parse_list_fixture():
    items = DJ().parse_list(_dj("dongjak_list_sub.html"))
    assert len(items) == 10
    first = items[0]
    assert first.gu == "동작구" and first.number == "서울특별시 동작구 고시 제2026-165호"
    assert first.date == "2026-12-04" and first.detail_id == "30215"
    assert first.url.startswith("https://dongjak.eminwon.seoul.kr/emwp/") and first.url.endswith("not_ancmt_mgt_no=30215")
    assert first.extra["부서"] == "부동산정보과"
    assert [n.extra["제목잘림"] for n in items].count(True) == 1  # '...'로 잘린 제목 1건


def test_dongjak_page_kind_and_shell():
    ad = DJ()
    assert ad.page_kind(_dj("dongjak_list_sub.html")) == "list"
    assert ad.page_kind(_dj("dongjak_detail_sub.html")) == "detail"
    assert ad.page_kind("<html><body><p>없음</p></body></html>") == ""
    shell = '<html><body><iframe title="고시공고 목록" src="./x_files/Sub.html"></iframe></body></html>'
    assert ad.page_kind(shell) == "shell"


def test_dongjak_shell_target(tmp_path):
    shell = '<html><body><iframe title="고시공고" src="./x_files/Sub.html"></iframe></body></html>'
    assert DJ.shell_target(shell, tmp_path) is None  # 파일이 없으면 None
    (tmp_path / "x_files").mkdir()
    (tmp_path / "x_files" / "Sub.html").write_text("<html></html>", encoding="utf-8")
    assert DJ.shell_target(shell, tmp_path) == (tmp_path / "x_files" / "Sub.html").resolve()
    web = '<html><body><iframe title="고시공고" src="https://dongjak.eminwon.seoul.kr/x"></iframe></body></html>'
    assert DJ.shell_target(web, tmp_path) is None  # 외부 주소는 따라가지 않음


def test_dongjak_parse_detail_excludes_attachments():
    text = DJ.parse_detail(_dj("dongjak_detail_sub.html"))
    assert "상도15구역" in text and "정비구역 지정" in text and "도시정비과" in text
    assert "첨부파일" not in text and ".pdf" not in text.lower() and ".hwp" not in text.lower()


def test_dongjak_notice_from_detail():
    n = DJ.notice_from_detail(_dj("dongjak_detail_sub.html"))
    assert n.number == "서울특별시 동작구 고시 제2026-157호" and n.date == "2026-11-26"
    assert n.title.startswith("상도15구역") and n.title.endswith("고시")
    assert DJ.notice_from_detail("<html><body>x</body></html>") is None


def test_dongjak_detail_title_classified():
    n = DJ.notice_from_detail(_dj("dongjak_detail_sub.html"))
    kind, info = sn.classify(n)
    assert kind == "대상" and info["단계"] == "정비구역지정" and info["구역키워드"] == "상도15"


class _FakePost:
    """POST 요청을 기록하고 정해진 HTML을 돌려주는 가짜 세션."""

    def __init__(self, text):
        self.text, self.calls = text, []

    def post(self, url, data=None, headers=None, timeout=None):
        self.calls.append((url, data, headers))
        return _FakeResp(self.text)


def test_dongjak_online_fetch_list_posts_form():
    sess = _FakePost("<html>LIST</html>")
    assert DJ(sess).fetch_list("정비", 2) == "<html>LIST</html>"
    url, body, headers = sess.calls[0]
    assert url == "https://dongjak.eminwon.seoul.kr/emwp/gov/mogaha/ntis/web/ofr/action/OfrAction.do"
    assert "pageIndex=2" in body and "method=selectListOfrNotAncmt" in body
    assert "not_ancmt_sj=%C1%A4%BA%F1" in body  # 검색어는 euc-kr로 인코딩
    assert "euc-kr" in headers["Content-Type"]


def test_dongjak_online_fetch_detail_posts_id_and_restores_title():
    sess = _FakePost(_dj("dongjak_detail_sub.html"))
    n = sn.Notice(gu="동작구", number="서울특별시 동작구 고시 제2026-157호", title="상도15구역 ...", date="2026-11-26",
                  url="", detail_id="30000", extra={"제목잘림": True})
    out = DJ(sess).fetch_detail(n)
    url, data, _ = sess.calls[0]
    assert data["not_ancmt_mgt_no"] == "30000" and data["methodnm"] == "selectOfrNotAncmtRegst"
    assert "상도15구역" in out and n.title.endswith("고시") and "..." not in n.title  # 잘린 제목을 상세의 전체 제목으로 교체
    # 고유번호가 없으면 요청하지 않는다
    sess2 = _FakePost("x")
    assert DJ(sess2).fetch_detail(sn.Notice(gu="동작구", number="", title="", date="", url="")) == "" and not sess2.calls


def test_dongjak_collect_from_saved_direct_files(tmp_path):
    lst, det = tmp_path / "l.html", tmp_path / "d.html"
    lst.write_text(_dj("dongjak_list_sub.html"), encoding="utf-8")
    det.write_text(_dj("dongjak_detail_sub.html"), encoding="utf-8")
    out = sn.collect_from_saved("동작구", [lst, det])
    assert len(out) == 11  # 목록 10건 + 목록에 없는 상세 1건
    solo = next(n for n in out if n.number.endswith("제2026-157호"))
    assert "상도15구역" in solo.title and solo.detail_text


def test_dongjak_collect_from_saved_follows_shell(tmp_path):
    (tmp_path / "list_files").mkdir()
    (tmp_path / "list_files" / "OfrNotAncmtLSub.html").write_text(_dj("dongjak_list_sub.html"), encoding="utf-8")
    shell = tmp_path / "list.html"
    shell.write_text('<html><body><iframe title="고시공고 목록" src="./list_files/OfrNotAncmtLSub.html"></iframe></body></html>',
                     encoding="utf-8")
    assert len(sn.collect_from_saved("동작구", [shell])) == 10
    lonely = tmp_path / "lonely.html"
    lonely.write_text('<html><body><iframe title="고시공고" src="./nope/Sub.html"></iframe></body></html>', encoding="utf-8")
    assert sn.collect_from_saved("동작구", [lonely]) == []


def test_date_handles_zero_day_and_bad_month():
    assert sn._date("2019-12-00") == "2019-12-01"
    assert sn._date("2026.11.12") == "2026-11-12" and sn._date("20261105") == "2026-11-05"
    assert sn._date("2026-13-05") == "" and sn._date("") == ""
