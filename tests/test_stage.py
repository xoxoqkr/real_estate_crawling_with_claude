"""stage.py 단위 테스트: 단계 해석, 입주권 구간 분류, 구역명 매칭, 틀 생성."""
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import stage  # noqa: E402


@pytest.mark.parametrize("text, expected", [
    ("사업시행인가", "사업시행인가"), ("사업시행인가 완료", "사업시행인가"), ("조합설립", "조합설립인가"),
    ("관리처분 중", "관리처분인가"), ("추진위", "추진위원회"), ("정비구역 지정", "정비구역지정"),
    ("분양공고", "분양신청"), ("사업시행인가 완료, 관리처분 준비", None),  # 둘 이상 섞이면 해석 안 함
    ("", None), (None, None), ("알수없음", None),
])
def test_normalize_stage(text, expected):
    assert stage.normalize_stage(text) == expected


@pytest.mark.parametrize("st, tier", [
    ("정비구역지정", "A"), ("추진위원회", "A"), ("조합설립인가", "A"), ("사업시행인가", "A"),
    ("분양신청", "B"), ("관리처분인가", "C"),
    ("후보지", "제외"), ("이주", "제외"), ("철거", "제외"), ("준공", "제외"),
    (None, "단계미확인"),
])
def test_tier(st, tier):
    assert stage.tier_of(st) == tier


def test_lookup_keyword_does_not_match_longer_number():
    rows = [{"kw": "신림1", "stage": "조합설립인가", "date": "2026-01-01"}]
    assert stage.lookup("신림10구역 재개발", rows)[0] is None
    assert stage.lookup("신림1구역 재개발", rows)[0] == "조합설립인가"
    assert stage.lookup("봉천1-1구역", [{"kw": "봉천1", "stage": "사업시행인가", "date": ""}])[0] is None  # 봉천1 ≠ 봉천1-1


def test_lookup_prefers_latest_date():
    rows = [{"kw": "가구역", "stage": "조합설립인가", "date": "2026-01-01"},
            {"kw": "가구역", "stage": "사업시행인가", "date": "2026-06-01"}]
    assert stage.lookup("가구역", rows) == ("사업시행인가", "2026-06-01", "")


def _csv(tmp_path, body):
    p = tmp_path / "zone_stage.csv"
    p.write_text("구역키워드,단계,확인일,출처,비고\n" + body, encoding="utf-8-sig")
    return p


def test_attach_assigns_tier_only_inside_zone(tmp_path):
    p = _csv(tmp_path, "신림5구역,사업시행인가,2026-10-01,수동,\n신림7,관리처분,2026-10-01,수동,\n")
    df = pd.DataFrame({
        "판정": ["구역안", "구역걸침", "경계근접(<50m)", "해당없음", "구역안", "구역안"],
        "구역명": ["(이름 없음) 고시 2026-100 / 신림5구역 주택정비형 [x]", "신림7 재개발", "신림5구역", None,
                 "미지의구역", "신림50구역"],
    })
    out = stage.attach(df, p)
    assert out["입주권단계"].tolist() == ["A", "C", "", "", "단계미확인", "단계미확인"]
    assert out["사업단계"].tolist() == ["사업시행인가", "관리처분인가", "사업시행인가", "", "", ""]


def test_attach_without_stage_file_marks_unknown(tmp_path):
    df = pd.DataFrame({"판정": ["구역안", "해당없음"], "구역명": ["가", None]})
    assert stage.attach(df, tmp_path / "없음.csv")["입주권단계"].tolist() == ["단계미확인", ""]


def test_zone_keywords():
    name = "(이름 없음) 고시 2026-100 / 신림5구역 주택정비형 재개발사업 [주택정비형, 고시 2026.03.20]"
    assert stage.zone_keywords(name) == ["신림5구역"]
    assert stage.zone_keywords("신림7 주택정비형 재개발정비구역 [x] / 신림7 주택정비형 재개발사업 [y]") == ["신림7"]


def test_make_template_keeps_existing_rows(tmp_path):
    xlsx = tmp_path / "r.xlsx"
    pd.DataFrame({"판정": ["구역안", "경계근접(<50m)", "해당없음"],
                  "구역명": ["가구역 재개발 [a]", "나구역 [b]", "다구역"]}).to_excel(xlsx, sheet_name="전체", index=False)
    p = _csv(tmp_path, "가구역,관리처분인가,2026-10-01,수동,메모\n")
    assert stage.make_template(xlsx, p) == 1  # 나구역만 추가, 다구역은 해당없음이라 제외
    rows = stage.load_stage_table(p)
    assert rows == [{"kw": "가구역", "loc": "", "stage": "관리처분인가", "date": "2026-10-01", "gu": "", "kind": "", "src": "수동"}]
    assert "나구역" in p.read_text(encoding="utf-8-sig")


def test_lookup_respects_district_and_kind(tmp_path):
    p = _csv_gu(tmp_path, "신림1,관악구,조합설립인가,2026-06-30,서울시,주택정비형 재개발,\n"
                          "신림1,동작구,관리처분인가,2026-06-30,서울시,공동주택재건축,\n")
    rows = stage.load_stage_table(p)
    assert stage.lookup("신림1구역", rows, "관악구")[:2] == ("조합설립인가", "2026-06-30")
    assert stage.lookup("신림1구역", rows, "동작구")[0] == "관리처분인가"
    assert stage.lookup("신림1구역", rows, "광진구")[0] is None  # 자치구가 다른 행만 있으면 매칭 안 함


def _csv_gu(tmp_path, body):
    p = tmp_path / "zs.csv"
    p.write_text("구역키워드,자치구,단계,확인일,출처,사업유형,비고\n" + body, encoding="utf-8-sig")
    return p


def test_rebuild_kind_gets_separate_tier(tmp_path):
    p = _csv_gu(tmp_path, "가아파트,관악구,조합설립인가,2026-06-30,서울시,공동주택재건축,\n")
    df = pd.DataFrame({"판정": ["구역안"], "구역명": ["가아파트 재건축"], "구": ["관악구"]})
    assert stage.attach(df, p)["입주권단계"].tolist() == ["재건축"]


def test_non_redevelopment_zones_are_separate(tmp_path):
    df = pd.DataFrame({"판정": ["구역안", "구역안", "구역안"],
                       "구역명": ["은천동 938-5번지 일대 소규모주택정비 관리지역 [가로주택정비사업]", "난곡동 주거환경관리사업",
                                "신림재정비촉진지구"]})
    assert stage.attach(df, tmp_path / "없음.csv")["입주권단계"].tolist() == ["재개발외", "재개발외", "지구면"]


@pytest.mark.parametrize("kind, expected", [
    ("가로주택정비사업", "재개발외"), ("자율주택정비사업", "재개발외"), ("소규모재개발", "재개발외"),
    ("시장정비사업", "재개발외"), ("소규모재건축", "재건축"), ("공동주택재건축", "재건축"),
    ("주택정비형 재개발", "A"), ("도시정비형 재개발", "A"), ("", "A"),
])
def test_business_kind_guard(tmp_path, kind, expected):
    """구역명에 사업 이름이 없어도(주소형 이름) 사업유형으로 재개발 기준을 잘못 적용하지 않는다."""
    p = _csv_gu(tmp_path, f"신림동655-78번지,관악구,조합설립인가,2026-10-01,관악구 고시,{kind},\n")
    df = pd.DataFrame({"판정": ["구역안"], "구역명": ["신림동655-78번지 일대 정비구역"], "구": ["관악구"]})
    assert stage.attach(df, p)["입주권단계"].tolist() == [expected]


def _row(kw, stage_, gu="", loc="", date="2026-06-30", kind="주택정비형 재개발", src="서울시 정비사업 추진현황"):
    return {"kw": kw, "loc": loc, "stage": stage_, "date": date, "gu": gu, "kind": kind, "src": src}


def test_lookup_ignores_whitespace_in_zone_name():
    rows = [_row("고척동253번지일대", "추진위원회", gu="구로구")]
    assert stage.lookup("고척동 253번지 일대 주택정비형 재개발사업 [주택정비형 재개발구역, 고시 2024.08.20]", rows, "구로구")[0] == "추진위원회"


def test_lookup_falls_back_to_location_address():
    rows = [_row("개봉7", "정비구역지정", gu="구로구", loc="개봉동49번지")]
    assert stage.lookup("개봉동 49번지 일대 주택정비형 재개발사업 [주택정비형 재개발구역]", rows, "구로구")[0] == "정비구역지정"
    assert stage.lookup("개봉동 49번지 일대", rows, "관악구")[0] is None  # 다른 구는 안 맞춘다
    assert stage.lookup("개봉동 490번지 일대", rows, "구로구")[0] is None  # 번지 앞뒤 숫자 경계
    assert stage.lookup("개봉동 49-1번지 일대", rows, "구로구")[0] is None


def test_location_fallback_only_when_no_name_hit():
    rows = [_row("개봉7", "정비구역지정", gu="구로구", loc="개봉동49번지"), _row("개봉동49번지일대", "추진위원회", gu="구로구")]
    assert stage.lookup("개봉동 49번지 일대", rows, "구로구")[0] == "추진위원회"  # 이름이 맞으면 위치 대체는 쓰지 않음


def test_stage_todo_categorize_and_build():
    import stage_todo as td
    assert td.categorize("노량진 재정비촉진지구 [주거지형 재정비촉진지구, 고시 2025.04.03]")[0] == "지구 전체 면"
    assert td.categorize("(이름 없음) 고시일 None, 고시 2026-235")[0] == "이름 없음(고시번호)"
    assert "2026-235" in td.categorize("(이름 없음) 고시일 None, 고시 2026-235")[1]
    assert td.categorize("구로3구역주택재개발정비사업 [주택정비형 재개발구역, 고시 1985.11.27]")[0] == "오래된 구역"
    assert td.categorize("흑석11 가로주택정비사업 [가로주택정비사업, 고시 2024.03.01]")[0] == "구역명 있음"
    df = pd.DataFrame([
        {"key": "a", "구": "구로구", "구역명": "구로3구역주택재개발정비사업 [주택정비형 재개발구역, 고시 1985.11.27]", "판정": "구역안", "입주권단계": "단계미확인", "사건번호": "1"},
        {"key": "b", "구": "구로구", "구역명": "구로3구역주택재개발정비사업 [주택정비형 재개발구역, 고시 1985.11.27]", "판정": "구역걸침", "입주권단계": "단계미확인", "사건번호": "2"},
        {"key": "c", "구": "구로구", "구역명": "x", "판정": "구역안", "입주권단계": "A", "사건번호": "3"},
        {"key": "d", "구": "구로구", "구역명": "y", "판정": "경계근접(<50m)", "입주권단계": "단계미확인", "사건번호": "4"}])
    out = td.build(df)
    assert len(out) == 1 and out.iloc[0]["물건수"] == 2  # 구역안·걸침의 단계미확인만, 구역별로 묶음


def test_district_face_only_tier():
    assert stage.is_district_face_only("노량진 재정비촉진지구 [주거지형 재정비촉진지구, 고시 2025.04.03]")
    assert stage.is_district_face_only("구의·자양 재정비 촉진지구 [x] / 구의·자양 재정비 촉진지구 [y]")
    assert not stage.is_district_face_only("노량진 재정비촉진지구 [x] / 노량진1구역 [y]")  # 개별 구역이 섞이면 지구 면이 아님
    assert not stage.is_district_face_only("(이름 없음) 고시 2026-1 / 신길 재정비촉진지구 [x]")
    assert not stage.is_district_face_only("영등포 1-11 재정비촉진구역 [고시일 None]")  # 촉진'구역'은 개별 구역
    assert not stage.is_district_face_only("") and not stage.is_district_face_only(None)
    df = pd.DataFrame([{"판정": "구역안", "구": "동작구", "구역명": "노량진 재정비촉진지구 [주거지형 재정비촉진지구, 고시 2025.04.03]"},
                       {"판정": "구역안", "구": "동작구", "구역명": "알수없는구역 [x]"}])
    assert list(stage.attach(df, Path("/nonexistent.csv"))["입주권단계"]) == ["지구면", "단계미확인"]
    assert "지구면" not in "A,B,C,단계미확인".split(",")  # 기본 관심물건 단계에 들어 있지 않다
