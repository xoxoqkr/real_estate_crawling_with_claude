"""경매 재개발 매칭 결과 웹 화면 (Streamlit). 실행: streamlit run web/app.py"""
from __future__ import annotations

import os
import sys
from datetime import datetime
from pathlib import Path

import pandas as pd
import streamlit as st

sys.path.insert(0, str(Path(__file__).resolve().parent))
from webstore import STATUSES, make_store  # noqa: E402
from weblogic import MOBILE_COLS, batch_time, apply_filters, is_mobile, map_points, merge_reviews, prepare, zone_geojson, zone_info, same_zone, compare_summary, COMPARE_COLS  # noqa: E402

st.set_page_config(page_title="경매 재개발 매칭", layout="wide")

CHECKLIST = ("① 구역 단계·고시일·권리산정기준일(정비사업 정보몽땅, 구청) ② 집합건물 보존등기일이 기준일보다 앞서는지 "
             "③ 경매신청 채권자가 금융기관인지(조합원 지위 양도 제한 예외) ④ 같은 구역 낙찰가율·대지지분 평당가 비교")
SHOW = ["상태", "입주권단계", "판정", "신규", "구", "구역명", "소재지", "용도", "감정가", "최저가", "최저가율%", "유찰수",
        "매각기일", "사건번호", "대지권평", "메모"]


STORE_VERSION = 4  # webstore.py의 저장소 클래스가 바뀌면 올린다 (재배포 후에도 예전 객체가 캐시에 남는 것을 막음)


@st.cache_resource
def _store(version: int):
    try:  # 로컬 실행 때는 .env.credential에서 Supabase 값을 읽는다 (배포 환경은 Secrets 사용)
        from dotenv import load_dotenv
        load_dotenv(Path(__file__).resolve().parent.parent / ".env.credential")
    except ImportError:
        pass
    try:
        secrets = dict(st.secrets)
    except Exception:
        secrets = {}
    return make_store(secrets, os.environ)


def store():
    return _store(STORE_VERSION)


@st.cache_data(ttl=60)
def load_auctions() -> pd.DataFrame:
    df = store().load_auctions()
    return prepare(df) if len(df) else df


@st.cache_data(ttl=300)
def load_zones() -> list:
    return store().load_zones()


def kept() -> dict:
    """결혼 준비로 갔다 돌아와도 유지할 값(필터·이름·화면 설정). 안 그려진 위젯의 상태는 Streamlit이 지우므로 따로 둔다."""
    return st.session_state.setdefault("_kept", {})


def who(box) -> str:
    email = getattr(getattr(st, "user", None), "email", None)
    if email:
        return email
    name = box.text_input("이름 (상태를 바꾼 사람으로 기록)", value=kept().get("who", "")).strip()
    kept()["who"] = name
    return name


def user_agent() -> str:
    try:
        return st.context.headers.get("User-Agent", "")
    except Exception:  # noqa: BLE001  오래된 Streamlit
        return ""


MOBILE_CSS = """
<style>
@media (max-width: 640px) {
  .block-container { padding: 3.2rem 0.7rem 2rem 0.7rem !important; }
  h1 { font-size: 1.5rem !important; }
  [data-testid="stMetricValue"] { font-size: 1.4rem !important; }
  [data-testid="stMetricLabel"] { font-size: 0.8rem !important; }
}
</style>
"""


def main():
    st.markdown(MOBILE_CSS, unsafe_allow_html=True)
    st.title("경매 재개발 매칭")
    if type(store()).__name__ == "LocalStore":
        st.warning("로컬 파일에 저장하는 중입니다. Supabase 값(SUPABASE_URL, SUPABASE_KEY)이 없어 다른 사람과 공유되지 않습니다.")
    st_time = batch_time(store().latest_batch())
    if st_time:  # 주간 실행이 멈췄는지 알아챌 수 있게 데이터 기준 시각을 보인다 (주 1회 + 여유 2일)
        age = (datetime.now() - st_time).days
        if age > 9:
            st.error(f"데이터가 {age}일 전({st_time:%Y-%m-%d}) 것입니다. 주간 실행이 멈췄는지 확인해 주세요.")
        else:
            st.caption(f"데이터 기준: {st_time:%Y-%m-%d %H:%M}")
    raw = load_auctions()
    if raw.empty:
        st.info("아직 올라온 데이터가 없습니다. 주간 실행 후 web_publish.py로 올려 주세요.")
        return
    reviews = store().load_reviews()  # 상태는 캐시하지 않고 항상 최신으로
    df = merge_reviews(raw, reviews)

    # 화면 종류: 휴대폰이면 필터를 맨 위 접이식 칸으로, 목록·상세를 세로로 쌓는다. 설정에서 바꿀 수 있다
    auto_mobile = is_mobile(user_agent())
    K = kept()
    mode = K.get("mode", "자동")
    mobile = auto_mobile if mode == "자동" else mode == "모바일"
    box = st.expander("필터·설정", expanded=False) if mobile else st.sidebar
    K["mode"] = box.radio("화면", ["자동", "PC", "모바일"], index=["자동", "PC", "모바일"].index(mode), horizontal=True,
                        help="자동은 기기를 보고 고릅니다. 아이패드는 PC 화면이 기본입니다.")
    me = who(box)

    (box.subheader if mobile else box.header)("필터")  # 식 문장은 Streamlit이 화면에 그리므로 호출로 쓴다
    def pick(name, options, default):  # 저장해 둔 선택 중 지금 선택지에 있는 것만 복원
        saved = [x for x in K.get(name, default) if x in options]
        return saved if name in K else default

    all_gus = sorted(df["구"].unique())
    stage_opts = sorted(df["입주권단계"].unique())
    gus = box.multiselect("구", all_gus, default=pick("gus", all_gus, all_gus))
    verdict_opts = ["구역안", "구역걸침", "경계근접*", "해당없음", "좌표실패"]
    verdicts = box.multiselect("판정", verdict_opts, default=pick("verdicts", verdict_opts, ["구역안", "구역걸침"]))
    stages = box.multiselect("입주권단계", stage_opts,
                             default=pick("stages", stage_opts, [s for s in ["A", "B", "C", "단계미확인"] if s in set(df["입주권단계"])]))
    statuses = box.multiselect("검토 상태", STATUSES, default=pick("statuses", STATUSES, ["미확인", "확인 완료"]))
    only_new = box.checkbox("이번에 새로 들어온 물건만", value=K.get("only_new", False))
    dmin, dmax = df["매각기일"].min(), df["매각기일"].max()
    dr = None
    if pd.notna(dmin):
        lo, hi = dmin.date(), dmax.date()
        saved_dr = K.get("dr")
        start = tuple(saved_dr) if saved_dr and len(saved_dr) == 2 and lo <= saved_dr[0] <= saved_dr[1] <= hi else (lo, hi)
        dr = box.date_input("매각기일", value=start, min_value=lo, max_value=hi)
    text = box.text_input("검색 (주소·구역명·사건번호·특수조건·메모)", value=K.get("text", ""))
    K.update(gus=gus, verdicts=verdicts, stages=stages, statuses=statuses, only_new=only_new, text=text)
    if dr is not None and len(dr) == 2:  # 날짜를 하나만 고른 중간 상태는 저장하지 않는다
        K["dr"] = tuple(dr)

    view = apply_filters(df, gus, verdicts, stages, statuses, only_new, dr, None, text).sort_values(
        ["입주권단계", "매각기일"]).reset_index(drop=True)

    metrics = [("조건에 맞는 물건", len(view)), ("미확인", int((view["상태"] == "미확인").sum())),
               ("확인 완료", int((view["상태"] == "확인 완료").sum())), ("새 물건", int((view["신규"] == "신규").sum()))]
    mcols = st.columns(2) if mobile else st.columns(4)
    for i, (label, value) in enumerate(metrics):
        mcols[i % len(mcols)].metric(label, value)

    # 표에서 고른 행 → 상세와 지도의 강조. 휴대폰은 열을 줄여 가로 스크롤을 없앤다
    show_cols = MOBILE_COLS if mobile else SHOW
    cols = [c for c in show_cols if c in view.columns]

    def table():
        st.caption("행을 누르면 상태를 바꿀 수 있습니다.")
        ev = st.dataframe(view[cols], hide_index=True, width="stretch", height=300 if mobile else 330, on_select="rerun",
                          selection_mode="single-row",
                          column_config={"감정가": st.column_config.NumberColumn(format="%d"),
                                         "최저가": st.column_config.NumberColumn("최저가", format="%d"),
                                         "입주권단계": st.column_config.TextColumn("단계", width="small"),
                                         "상태": st.column_config.TextColumn("상태", width="small"),
                                         "매각기일": st.column_config.DateColumn("매각", format="MM-DD" if mobile else "YYYY-MM-DD")})
        rows = ev.selection.rows if ev and ev.selection else []
        return view.iloc[rows[0]] if rows else None

    def map_view(sel):
        show_zones = st.checkbox("정비구역 경계 표시", value=True)
        pts = map_points(view, sel["key"] if sel is not None else None)
        if pts.empty:
            st.info("지도에 표시할 좌표가 없습니다.")
            return
        import pydeck as pdk
        layers = []
        zones = load_zones() if show_zones else []
        if zones:
            layers.append(pdk.Layer("GeoJsonLayer", zone_geojson(zones), id="zones", get_fill_color="[properties.color[0], properties.color[1], properties.color[2], 55]",
                                    get_line_color="[properties.color[0], properties.color[1], properties.color[2], 200]",
                                    get_line_width=2, line_width_min_pixels=1, stroked=True, filled=True, pickable=True, auto_highlight=True))
        layer = pdk.Layer("ScatterplotLayer", pts, id="points", get_position="[경도, 위도]", get_fill_color="color", get_radius="radius",
                          radius_min_pixels=7 if mobile else 5, radius_max_pixels=26 if mobile else 22, pickable=True, stroked=True,
                          get_line_color=[255, 255, 255], line_width_min_pixels=1)
        lat = sel["위도"] if sel is not None and pd.notna(sel["위도"]) else pts["위도"].mean()
        lon = sel["경도"] if sel is not None and pd.notna(sel["경도"]) else pts["경도"].mean()
        ev = st.pydeck_chart(pdk.Deck(layers=layers + [layer], initial_view_state=pdk.ViewState(latitude=lat, longitude=lon,
                             zoom=14 if sel is not None else 11.5), tooltip={"text": "{tip}"}, map_style="light"),
                             height=340 if mobile else 500, on_select="rerun", selection_mode="single-object",
                             key=f"map-{'m' if mobile else 'pc'}")
        objs = (ev.selection.objects if ev and ev.selection else {}) or {}
        zhit = (objs.get("zones") or [None])[0]
        if zhit:  # 구역을 누르면 설명을 보인다 (GeoJSON 속성은 properties 아래 또는 바로 아래에 온다)
            st.info(zone_info(zhit.get("properties", zhit)))
        st.caption("핀 색: A 빨강 · B 주황 · C 노랑 · 단계미확인 파랑 · 회색은 제외 또는 재건축·재개발외. 면·테두리는 정비구역")

    def detail(sel):
        if sel is None:
            st.info("목록에서 물건을 고르세요.")
            return
        st.subheader(f"{sel['사건번호']} · {sel['구']}")
        st.write(sel["소재지"])
        st.write(f"**{sel['구역명']}**  ·  입주권단계 **{sel['입주권단계']}** ({sel['사업단계'] or '단계 미확인'})  ·  {sel['판정']}")
        if pd.notna(sel["최저가"]):
            st.write(f"감정가 {sel['감정가']:,.0f} / 최저가 {sel['최저가']:,.0f} ({sel['최저가율%']:.0f}%) · 유찰 {sel['유찰수']:.0f}회")
        if sel["특수조건"]:
            st.warning(sel["특수조건"])
        st.caption(CHECKLIST)
        group = same_zone(df, sel)
        if len(group) > 1:
            sm = compare_summary(group, sel["key"])
            with st.expander(f"같은 구역 물건 비교 ({sm['count']}건)", expanded=not mobile):
                if sm["rank"]:
                    st.write(f"대지 평당 최저가 **{sm['mine']:,.0f}만원** · 구역 중앙값 {sm['median']:,.0f}만원 · "
                             f"{sm['count']}건 중 싼 순 **{sm['rank']}위**")
                st.dataframe(group[[c for c in COMPARE_COLS if c in group.columns]], hide_index=True, width="stretch",
                             height=min(300, 40 + 35 * len(group)),
                             column_config={"최저가": st.column_config.NumberColumn(format="%d"),
                                            "매각기일": st.column_config.DateColumn("매각", format="MM-DD")})
        idx = STATUSES.index(sel["상태"]) if sel["상태"] in STATUSES else 0
        with st.form(f"review-{sel['key']}"):
            status = st.radio("검토 상태", STATUSES, index=idx, horizontal=not mobile)
            memo = st.text_area("메모", value=sel["메모"])
            if sel["수정자"]:
                st.caption(f"마지막 수정: {sel['수정자']} · {sel['수정시각']}")
            if st.form_submit_button("저장"):
                if not me:
                    st.error("이름을 입력해 주세요. (필터·설정 또는 사이드바)")
                else:
                    store().save_review(sel["key"], status, memo, me)
                    st.success("저장했습니다.")
                    st.rerun()

    if mobile:  # 지도 → 목록 → 상세 순으로 세로 배치 (선택한 물건이 지도에 반영되도록 목록을 먼저 그린다)
        map_slot = st.container()
        sel = table()
        with map_slot:
            map_view(sel)
        detail(sel)
    else:
        sel = table()
        left, right = st.columns([3, 2])
        with left:
            map_view(sel)
        with right:
            detail(sel)


SECTIONS = ["경매 재개발", "결혼 준비"]
HIDE_SIDEBAR_CSS = """<style>
[data-testid="stSidebar"], [data-testid="stSidebarCollapsedControl"], [data-testid="collapsedControl"] { display: none; }
</style>"""


def section_picker() -> str:
    """위쪽 화면 선택. st.tabs는 어느 탭이 열렸는지 알려주지 않아서(왼쪽 필터를 숨기려면 알아야 한다) 가로 선택 버튼으로 둔다.
    첫 화면은 결혼 준비(볼 수 있는 사람에게만, weddingdb.default_section 참고). 같은 세션에서는 마지막으로 고른 화면을 유지한다."""
    import wedding
    from weddingdb import default_section
    email = getattr(getattr(st, "user", None), "email", "") or ""
    first = default_section(email, wedding.secret("WEDDING_ALLOWED_EMAILS"))
    return st.radio("화면 선택", SECTIONS, index=SECTIONS.index(first), key="section", horizontal=True, label_visibility="collapsed")


if section_picker() == "결혼 준비":
    st.markdown(HIDE_SIDEBAR_CSS, unsafe_allow_html=True)
    import wedding
    wedding.render()
else:
    main()
