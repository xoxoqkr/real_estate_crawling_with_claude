"""결혼 준비 탭: 시드·진행률·예식장 비용 계산·예산 연결·저장소(SQLite/Supabase)·접근 제한과 앱 화면(저장 유지)."""
import os
import sys
from pathlib import Path

import pandas as pd
import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "web"))
import weddingdb as wd  # noqa: E402


# ---------------------------------------------------------------- 마일스톤
def test_seed_matches_spec():
    ms = wd.seed_milestones()
    assert [len(s["tasks"]) for s in ms["stages"]] == [8, 4, 5, 5, 6, 8, 4, 4, 6, 4]
    assert [s["title"] for s in ms["stages"]][:3] == ["결혼 결정과 둘의 큰 그림", "양가에 결혼 소식 전하기", "상견례"]
    assert ms["stages"][2]["timing"] == "식 8~12개월 전" and ms["stages"][1]["timing"] == "지금~1개월"
    done = [t["text"] for s in ms["stages"] for t in s["tasks"] if t["done"]]
    assert done == ["결혼하기로 결정", "민영 부모님께 인사", "태준 부모님께 인사"]
    assert all(s["owner"] == "함께" and s["target_date"] is None for s in ms["stages"])
    ids = [t["id"] for s in ms["stages"] for t in s["tasks"]]
    assert len(ids) == len(set(ids)) == 54


def test_progress_and_task_edits():
    ms = wd.seed_milestones()
    p = wd.milestone_progress(ms)
    assert (p["done"], p["total"]) == (3, 54) and p["stages"][0]["done"] == 1 and p["stages"][1]["done"] == 2
    wd.set_task_done(ms, "s1", "s1t2", True)
    wd.add_task(ms, "s3", "  상견례 복장 정하기 ")
    wd.add_task(ms, "s3", "   ")  # 빈 입력은 추가하지 않음
    assert wd.milestone_progress(ms)["done"] == 4 and wd.milestone_progress(ms)["total"] == 55
    new = ms["stages"][2]["tasks"][-1]
    assert new["text"] == "상견례 복장 정하기" and new["done"] is False
    wd.delete_task(ms, "s3", new["id"])
    assert wd.milestone_progress(ms)["total"] == 54
    wd.set_stage_field(ms, "s4", "owner", "민영")
    wd.set_stage_field(ms, "s4", "title", "해킹")  # 허용하지 않는 필드는 무시
    assert ms["stages"][3]["owner"] == "민영" and ms["stages"][3]["title"] == "예식장과 날짜 확정"


# ---------------------------------------------------------------- 예식장 비용
def _venues():
    return pd.DataFrame([
        {"예식장명": "A홀", "대관료": 3_000_000, "식대 1인": 70_000, "보증인원": 150, "예상 하객 수": None, "음주류": 1_000_000,
         "꽃장식": 500_000, "기타 옵션": 0, "상태": "계약"},
        {"예식장명": "B홀", "대관료": 2_000_000, "식대 1인": 60_000, "보증인원": 100, "예상 하객 수": 200, "음주류": None,
         "꽃장식": None, "기타 옵션": 300_000, "상태": "관심"},
        {"예식장명": "", "대관료": None, "식대 1인": None},  # 빈 행
    ])


def test_calc_venues_formulas_and_default_guests():
    c = wd.calc_venues(_venues(), default_guests=120)
    a, b = c.iloc[0], c.iloc[1]
    assert len(c) == 2  # 빈 행은 버림
    assert a["적용 하객 수"] == 120  # 행에 값이 없으면 일괄값
    assert a["식대 총액"] == 70_000 * 150  # max(보증인원 150, 하객 120)
    assert a["총 예상 비용"] == 3_000_000 + 10_500_000 + 1_000_000 + 500_000
    assert a["하객 1인당 비용"] == round(15_000_000 / 120)
    assert b["적용 하객 수"] == 200  # 행별 덮어쓰기
    assert b["식대 총액"] == 60_000 * 200 and b["총 예상 비용"] == 2_000_000 + 12_000_000 + 300_000
    assert c["상태"].tolist() == ["계약", "관심"]
    # 일괄값을 바꾸면 값이 없는 행만 달라진다
    c2 = wd.calc_venues(_venues(), default_guests=200)
    assert c2.iloc[0]["식대 총액"] == 70_000 * 200 and c2.iloc[1]["식대 총액"] == c.iloc[1]["식대 총액"]


def test_zero_guests_does_not_divide_by_zero():
    c = wd.calc_venues(pd.DataFrame([{"예식장명": "C", "대관료": 1_000_000}]), default_guests=0)
    assert c.iloc[0]["하객 1인당 비용"] == 0 and c.iloc[0]["총 예상 비용"] == 1_000_000


def test_normalize_handles_blank_text_and_bad_values():
    df = pd.DataFrame([{"예식장명": " D홀 ", "대관료": "abc", "식대 1인": float("nan"), "보증인원": -5, "상태": "이상한값", "메모": None}])
    n = wd.normalize_venues(df)
    r = n.iloc[0]
    assert r["예식장명"] == "D홀" and r["대관료"] == 0 and r["식대 1인"] == 0 and r["보증인원"] == 0
    assert r["상태"] == "관심" and r["메모"] == ""


def test_venue_summary_and_chart():
    c = wd.calc_venues(_venues(), 120)
    s = wd.venue_summary(c)
    assert s["count"] == 2 and s["cheapest"] == ("B홀", 14_300_000)  # A홀 15,000,000 > B홀 14,300,000
    assert s["contracted"] == [("A홀", 15_000_000)]
    cf = wd.chart_frame(c)
    assert set(cf["구성"]) == {"대관료", "식대", "옵션(음주류·꽃·기타)"} and len(cf) == 6
    assert cf.groupby("예식장명")["금액"].sum().to_dict() == {"A홀": 15_000_000, "B홀": 14_300_000}


def test_venue_records_roundtrip_json_safe():
    import json
    df = _venues()
    df["투어일"] = pd.to_datetime(["2026-12-20", None, None])
    recs = wd.venues_to_records(df)
    json.dumps(recs)  # 저장 가능
    back = wd.venues_from_records(recs)
    assert back.iloc[0]["투어일"] == pd.Timestamp("2026-12-20") and pd.isna(back.iloc[1]["투어일"])
    assert wd.venues_to_records(back) == recs  # 다시 저장해도 같음(불필요한 재저장 방지)
    assert wd.venues_from_records([]).empty


# ---------------------------------------------------------------- 예산
def _budget():
    return pd.DataFrame([
        {"대분류": "예식장", "세부항목": "예식장(계약)", "예산": 5_000_000, "실제 지출": 1_000_000, "부담": "공동"},
        {"대분류": "스드메", "세부항목": "드레스", "예산": 2_000_000, "실제 지출": 2_500_000, "부담": "태준"},
        {"대분류": "스드메", "세부항목": "메이크업", "예산": 1_000_000, "실제 지출": 0, "부담": "태준"},
        {"대분류": "신혼집·가전가구", "세부항목": "가전", "예산": 0, "실제 지출": 2_000_000, "부담": "양가"}])


def test_budget_link_summary_and_manual_value():
    stored = _budget()
    linked = wd.apply_link(stored, 15_000_000)
    is_link = (linked["대분류"] == "예식장") & (linked["세부항목"] == "예식장(계약)")
    assert linked.loc[is_link, "예산"].iloc[0] == 15_000_000
    assert wd.apply_link(stored, None).loc[0, "예산"] == 5_000_000  # 계약이 없으면 직접 입력값
    # 저장할 때는 연결 금액이 아니라 직접 입력한 값을 유지한다
    kept = wd.keep_manual_value(linked, stored, 15_000_000)
    assert kept.loc[(kept["세부항목"] == "예식장(계약)"), "예산"].iloc[0] == 5_000_000
    s = wd.budget_summary(linked)
    assert s["budget"] == 18_000_000 and s["actual"] == 5_500_000 and s["diff"] == 12_500_000
    by = s["by"].set_index("부담")
    assert by.loc["공동", "예산"] == 15_000_000 and by.loc["태준", "예산"] == 3_000_000 and by.loc["양가", "실제 지출"] == 2_000_000
    assert by.loc["민영", "예산"] == 0
    assert wd.linked_budget([("A", 10), ("B", 5)]) == (15, ["A", "B"]) and wd.linked_budget([]) == (None, [])


def test_budget_category_subtotals():
    cat = wd.budget_summary(wd.apply_link(_budget(), 15_000_000))["by_category"].set_index("대분류")
    assert list(cat.index) == ["예식장", "스드메", "신혼집·가전가구"]  # 대분류 순서, 없는 분류는 빼고
    assert cat.loc["스드메", "예산"] == 3_000_000 and cat.loc["스드메", "실제 지출"] == 2_500_000 and cat.loc["스드메", "항목수"] == 2
    assert cat.loc["스드메", "차이"] == 500_000 and cat.loc["신혼집·가전가구", "차이"] == -2_000_000
    assert cat.loc["예식장", "예산"] == 15_000_000
    assert wd.budget_summary(pd.DataFrame(columns=wd.BUDGET_COLS))["by_category"].empty


def test_budget_link_row_added_when_missing_and_not_saved():
    stored = _budget().iloc[1:]  # 사용자가 자동 연결 행을 지운 경우
    shown = wd.apply_link(stored, 9_000_000)
    assert shown.iloc[0]["세부항목"] == "예식장(계약)" and shown.iloc[0]["예산"] == 9_000_000 and len(shown) == len(stored) + 1
    kept = wd.keep_manual_value(shown, stored, 9_000_000)
    assert kept.iloc[0]["예산"] == 0  # 화면에서 보탠 연결 값은 저장하지 않는다


def test_budget_normalize_blank_rows_and_unknown_category():
    df = pd.DataFrame([{"대분류": "이상한분류", "세부항목": " 선물 ", "예산": "x", "부담": "누구"},
                       {"대분류": "스드메", "세부항목": "", "예산": None},  # 대분류만 고른 빈 행
                       {"대분류": "스드메", "세부항목": None, "예산": 100}])  # 금액만 있는 행은 남김
    n = wd.normalize_budget(df)
    assert len(n) == 2 and n.iloc[0]["대분류"] == "기타" and n.iloc[0]["세부항목"] == "선물" and n.iloc[0]["부담"] == "공동"
    assert n.iloc[0]["예산"] == 0 and n.iloc[1]["예산"] == 100


def test_budget_legacy_rows_migrate_and_seed_sorted():
    legacy = pd.DataFrame([{"항목": "예식장", "예산": 5_000_000}, {"항목": "스드메", "예산": 3_000_000}, {"항목": "헤어샵", "예산": 100_000}])
    n = wd.normalize_budget(legacy)
    assert n.loc[0, ["대분류", "세부항목"]].tolist() == ["예식장", "예식장(계약)"]  # 예전 '예식장' 행은 자동 연결 행
    assert n.loc[1, "대분류"] == "스드메" and n.loc[1, "세부항목"] == ""
    assert n.loc[2, ["대분류", "세부항목"]].tolist() == ["기타", "헤어샵"]
    seed = wd.normalize_budget(pd.DataFrame(wd.seed_budget()))
    assert len(seed) == 13 and seed["대분류"].isin(wd.BUDGET_CATEGORIES).all() and (seed["예산"] == 0).all()
    shuffled = seed.iloc[::-1].reset_index(drop=True)
    assert list(wd.sort_by_category(shuffled)["대분류"].unique()) == [c for c in wd.BUDGET_CATEGORIES if c in set(seed["대분류"])]


# ---------------------------------------------------------------- 저장소
def test_sqlite_docs_roundtrip_and_update_merge(tmp_path):
    d = wd.SqliteDocs(tmp_path / "w.db")
    assert d.get("x") is None
    d.put("x", {"a": 1}, "태준")
    assert d.get("x")["data"] == {"a": 1} and d.get("x")["updated_by"] == "태준"
    d.put("x", {"a": 2}, "민영")
    assert d.get("x")["data"] == {"a": 2}
    # 저장 직전에 다시 읽으므로 서로 다른 칸을 바꾼 두 변경이 함께 남는다
    wd.load_milestones(d)
    wd.update_doc(d, "milestones", lambda ms: wd.set_task_done(ms, "s1", "s1t2", True), wd.seed_milestones, "태준")
    wd.update_doc(d, "milestones", lambda ms: wd.set_stage_field(ms, "s2", "owner", "민영"), wd.seed_milestones, "민영")
    ms = wd.load_milestones(d)
    assert ms["stages"][0]["tasks"][1]["done"] is True and ms["stages"][1]["owner"] == "민영"
    # 다른 연결(=새 세션)에서도 남아 있다
    assert wd.load_milestones(wd.SqliteDocs(tmp_path / "w.db"))["stages"][1]["owner"] == "민영"


class _R:
    def __init__(self, status=200, data=None):
        self.status_code, self.data = status, data or []

    def json(self):
        return self.data

    def raise_for_status(self):
        if self.status_code >= 400:
            raise RuntimeError(f"HTTP {self.status_code}")


class _Sess:
    def __init__(self, status=200, rows=None):
        self.calls, self.status, self.rows = [], status, rows or []

    def get(self, url, **kw):
        self.calls.append(("GET", url, kw))
        return _R(self.status, self.rows)

    def post(self, url, **kw):
        self.calls.append(("POST", url, kw))
        return _R(self.status)


def test_supabase_docs_get_put_and_missing_table():
    s = _Sess(rows=[{"data": {"k": 1}, "updated_by": "민영", "updated_at": "2026-12-13T10:00:00+09:00"}])
    d = wd.SupabaseDocs("https://p.supabase.co", "KEY", session=s)
    got = d.get("venues")
    assert got["data"] == {"k": 1} and got["updated_by"] == "민영"
    assert s.calls[0][2]["params"]["key"] == "eq.venues" and s.calls[0][1].endswith("/wedding_docs")
    d.put("venues", [1], "태준")
    post = s.calls[-1]
    assert post[2]["params"] == {"on_conflict": "key"} and post[2]["json"]["key"] == "venues" and post[2]["json"]["updated_by"] == "태준"
    assert wd.SupabaseDocs("https://p.supabase.co", "K", session=_Sess(rows=[])).get("none") is None
    with pytest.raises(wd.MissingTable):
        wd.SupabaseDocs("https://p.supabase.co", "K", session=_Sess(status=404)).get("x")
    assert "wedding_docs" in wd.SQL_TABLE


def test_make_docs_backend_choice(tmp_path):
    assert isinstance(wd.make_docs({}, {}, tmp_path / "a.db"), wd.SqliteDocs)
    assert isinstance(wd.make_docs({"SUPABASE_URL": "https://p.supabase.co", "SUPABASE_KEY": "k"}, {}), wd.SupabaseDocs)
    assert wd.make_docs({}, {"WEDDING_DB": str(tmp_path / "env.db")}).path == tmp_path / "env.db"


# ---------------------------------------------------------------- 접근 제한
def test_wedding_access():
    assert wd.wedding_access("a@x.com", "") == "open" and wd.wedding_access("", None) == "open"
    assert wd.wedding_access("A@x.com", "a@x.com, b@x.com") == "allowed"  # 대소문자·공백 무시
    assert wd.wedding_access("c@x.com", "a@x.com,b@x.com") == "denied" and wd.wedding_access("", "a@x.com") == "denied"


# ---------------------------------------------------------------- 앱 화면
def _pick(at, section):
    """위쪽 화면 선택 버튼에서 section을 고른다."""
    [r for r in at.radio if r.key == "section"][0].set_value(section)
    at.run()


def _run(tmp_path, monkeypatch, section="결혼 준비"):
    import streamlit as st
    from streamlit.testing.v1 import AppTest
    st.cache_resource.clear()  # 저장소 객체가 캐시되므로 테스트마다 비운다
    monkeypatch.setenv("SUPABASE_URL", "")
    monkeypatch.setenv("SUPABASE_KEY", "")
    monkeypatch.setenv("WEDDING_DB", str(tmp_path / "wedding.db"))
    if "WEDDING_ALLOWED_EMAILS" not in os.environ:  # AppTest의 로그인 이메일은 test@example.com
        monkeypatch.setenv("WEDDING_ALLOWED_EMAILS", "test@example.com")
    root = Path(__file__).resolve().parent.parent
    at = AppTest.from_file(str(root / "web" / "app.py"), default_timeout=90)
    at.run()
    if section and [r for r in at.radio if r.key == "section"][0].value != section:
        _pick(at, section)
    return at


def test_app_has_three_wedding_subtabs_and_keeps_data(tmp_path, monkeypatch):
    at = _run(tmp_path, monkeypatch)
    assert not at.exception
    assert [t.label for t in at.tabs] == ["마일스톤", "예식장 비용 비교", "결혼 예산"]
    assert at.get("progress")[0].text.startswith("54개 중 3개 완료")
    # 체크하고 → 새 세션(새로고침)에서도 남아 있다
    [c for c in at.checkbox if c.label == "희망 예식 시기 범위 정하기"][0].check().run()
    assert at.get("progress")[0].text.startswith("54개 중 4개 완료") and not at.exception
    at2 = _run(tmp_path, monkeypatch)
    assert at2.get("progress")[0].text.startswith("54개 중 4개 완료")
    # 할 일 추가·담당 변경도 남는다
    [t for t in at2.text_input if t.key == "ms_new_s7"][0].input("보험 가입").run()
    [b for b in at2.button if b.key == "ms_add_s7"][0].click().run()
    [s for s in at2.selectbox if s.key == "ms_owner_s7"][0].select("민영").run()
    s7 = wd.find_stage(wd.load_milestones(wd.SqliteDocs(tmp_path / "wedding.db")), "s7")
    assert s7["tasks"][-1]["text"] == "보험 가입" and s7["owner"] == "민영"


def test_app_renders_venues_and_budget_link(tmp_path, monkeypatch):
    docs = wd.SqliteDocs(tmp_path / "wedding.db")
    docs.put("venues", wd.venues_to_records(_venues()), "t")
    docs.put("venue_settings", {"guests": 120}, "t")
    at = _run(tmp_path, monkeypatch)
    assert not at.exception
    m = {x.label: x.value for x in at.metric}
    assert m["후보 수"] == "2" and m["최저 총비용 예식장"] == "B홀" and m["계약한 예식장"] == "A홀"
    assert m["예산 합계"] == "15,000,000원"  # '계약' 예식장의 총 예상 비용이 예식장 예산에 연결됨
    assert any("자동 반영" in c.value for c in at.caption)
    assert any("대분류별 소계" in h.value for h in at.subheader)  # 대분류 소계 카드가 그려진다


def test_wedding_tab_denied_for_other_email(tmp_path, monkeypatch):
    monkeypatch.setenv("WEDDING_ALLOWED_EMAILS", "me@x.com")
    at = _run(tmp_path, monkeypatch)  # 로컬에는 로그인 이메일이 없어 허용 목록에 없는 사람으로 취급
    assert not at.exception
    assert any("허용된 사람만" in i.value for i in at.info)
    assert not at.get("progress")  # 마일스톤이 그려지지 않음


def test_wedding_section_hides_auction_sidebar(tmp_path, monkeypatch):
    at = _run(tmp_path, monkeypatch, section="결혼 준비")
    assert not at.exception
    assert not at.sidebar.multiselect and not at.sidebar.radio  # 경매용 왼쪽 필터는 그리지 않는다
    assert any("stSidebar" in m.value and "display: none" in m.value for m in at.markdown)  # 사이드바 자체도 숨김
    assert at.get("progress")  # 결혼 준비 화면은 그려짐
    auction = _run(tmp_path, monkeypatch, section="경매 재개발")
    assert not auction.exception and len(auction.sidebar.multiselect) == 4
    assert not auction.get("progress") and not any("stSidebar" in m.value and "display: none" in m.value for m in auction.markdown)


def test_filters_survive_switching_to_wedding_and_back(tmp_path, monkeypatch):
    at = _run(tmp_path, monkeypatch, section="경매 재개발")
    gu = [m for m in at.sidebar.multiselect if m.label == "구"][0]
    first = list(gu.options)[0]
    gu.set_value([first]).run()
    at.sidebar.text_input[-1].input("관악").run()
    _pick(at, "결혼 준비")
    assert not at.sidebar.multiselect
    _pick(at, "경매 재개발")
    assert not at.exception
    back = [m for m in at.sidebar.multiselect if m.label == "구"][0]
    assert list(back.value) == [first]  # 갔다 와도 필터가 그대로
    assert at.sidebar.text_input[-1].value == "관악"
    assert not at.warning or all("위젯" not in w.value for w in at.warning)


def test_default_section_only_wedding_when_sure_it_is_private():
    assert wd.default_section("", "") == "결혼 준비"  # 로그인이 없는 로컬 실행
    assert wd.default_section("me@x.com", "me@x.com,min@x.com") == "결혼 준비"  # 허용 목록에 있는 사람
    assert wd.default_section("coworker@x.com", "me@x.com") == "경매 재개발"  # 허용 목록에 없는 사람
    assert wd.default_section("me@x.com", "") == "경매 재개발"  # 목록을 설정하지 않은 배포 환경: 동료에게 안 보이게
    assert wd.default_section("ME@X.com", "me@x.com") == "결혼 준비"


def test_first_screen_is_wedding_for_allowed_user(tmp_path, monkeypatch):
    at = _run(tmp_path, monkeypatch, section=None)  # 허용 목록에 test@example.com이 있음
    assert not at.exception and at.get("progress")
    assert [r for r in at.radio if r.key == "section"][0].value == "결혼 준비"


def test_first_screen_is_auction_when_allowed_list_not_set(tmp_path, monkeypatch):
    monkeypatch.setenv("WEDDING_ALLOWED_EMAILS", "")  # 배포 환경에서 허용 목록을 설정하지 않음
    at = _run(tmp_path, monkeypatch, section=None)
    assert not at.exception and not at.get("progress")
    assert [r for r in at.radio if r.key == "section"][0].value == "경매 재개발"
