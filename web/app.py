"""경매 재개발 매칭 결과 웹 화면 (Streamlit). 실행: streamlit run web/app.py"""
from __future__ import annotations

import os
import sys
from pathlib import Path

import pandas as pd
import streamlit as st

sys.path.insert(0, str(Path(__file__).resolve().parent))
from webstore import STATUSES, make_store  # noqa: E402
from weblogic import STAGE_COLORS, apply_filters, map_points, merge_reviews, prepare, zone_geojson  # noqa: E402

st.set_page_config(page_title="경매 재개발 매칭", layout="wide")

CHECKLIST = ("① 구역 단계·고시일·권리산정기준일(정비사업 정보몽땅, 구청) ② 집합건물 보존등기일이 기준일보다 앞서는지 "
             "③ 경매신청 채권자가 금융기관인지(조합원 지위 양도 제한 예외) ④ 같은 구역 낙찰가율·대지지분 평당가 비교")
SHOW = ["상태", "입주권단계", "판정", "신규", "구", "구역명", "소재지", "용도", "감정가", "최저가", "최저가율%", "유찰수",
        "매각기일", "사건번호", "대지권평", "메모"]


STORE_VERSION = 3  # webstore.py의 저장소 클래스가 바뀌면 올린다 (재배포 후에도 예전 객체가 캐시에 남는 것을 막음)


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


def who() -> str:
    email = getattr(getattr(st, "user", None), "email", None)
    if email:
        return email
    return st.sidebar.text_input("이름 (상태를 바꾼 사람으로 기록)", key="who").strip()


def main():
    st.title("경매 재개발 매칭")
    if type(store()).__name__ == "LocalStore":
        st.warning("로컬 파일에 저장하는 중입니다. Supabase 값(SUPABASE_URL, SUPABASE_KEY)이 없어 다른 사람과 공유되지 않습니다.")
    raw = load_auctions()
    if raw.empty:
        st.info("아직 올라온 데이터가 없습니다. 주간 실행 후 web_publish.py로 올려 주세요.")
        return
    reviews = store().load_reviews()  # 상태는 캐시하지 않고 항상 최신으로
    df = merge_reviews(raw, reviews)
    me = who()

    sb = st.sidebar
    sb.header("필터")
    gus = sb.multiselect("구", sorted(df["구"].unique()), default=sorted(df["구"].unique()))
    verdicts = sb.multiselect("판정", ["구역안", "구역걸침", "경계근접*", "해당없음", "좌표실패"], default=["구역안", "구역걸침"])
    stages = sb.multiselect("입주권단계", sorted(df["입주권단계"].unique()),
                            default=[s for s in ["A", "B", "C", "단계미확인"] if s in set(df["입주권단계"])])
    statuses = sb.multiselect("검토 상태", STATUSES, default=["미확인", "확인 완료"])
    only_new = sb.checkbox("이번에 새로 들어온 물건만")
    dmin, dmax = df["매각기일"].min(), df["매각기일"].max()
    dr = sb.date_input("매각기일", value=(dmin.date(), dmax.date()), min_value=dmin.date(), max_value=dmax.date()) if pd.notna(dmin) else None
    text = sb.text_input("검색 (주소·구역명·사건번호·특수조건·메모)")

    view = apply_filters(df, gus, verdicts, stages, statuses, only_new, dr, None, text).sort_values(
        ["입주권단계", "매각기일"]).reset_index(drop=True)

    c1, c2, c3, c4 = st.columns(4)
    c1.metric("조건에 맞는 물건", len(view))
    c2.metric("미확인", int((view["상태"] == "미확인").sum()))
    c3.metric("확인 완료", int((view["상태"] == "확인 완료").sum()))
    c4.metric("새 물건", int((view["신규"] == "신규").sum()))

    # 표에서 고른 행 → 아래 상세와 지도의 강조
    st.caption("표에서 행을 클릭하면 아래에서 상태를 바꿀 수 있습니다.")
    cols = [c for c in SHOW if c in view.columns]
    ev = st.dataframe(view[cols], hide_index=True, width="stretch", height=330, on_select="rerun",
                      selection_mode="single-row",
                      column_config={"감정가": st.column_config.NumberColumn(format="%d"),
                                     "최저가": st.column_config.NumberColumn(format="%d"),
                                     "매각기일": st.column_config.DateColumn(format="YYYY-MM-DD")})
    rows = ev.selection.rows if ev and ev.selection else []
    sel = view.iloc[rows[0]] if rows else None

    pts = map_points(view, sel["key"] if sel is not None else None)
    left, right = st.columns([3, 2])
    show_zones = left.checkbox("정비구역 경계 표시", value=True)
    with left:
        if pts.empty:
            st.info("지도에 표시할 좌표가 없습니다.")
        else:
            import pydeck as pdk
            layers = []
            zones = load_zones() if show_zones else []
            if zones:
                layers.append(pdk.Layer("GeoJsonLayer", zone_geojson(zones), get_fill_color="[properties.color[0], properties.color[1], properties.color[2], 55]",
                                        get_line_color="[properties.color[0], properties.color[1], properties.color[2], 200]",
                                        get_line_width=2, line_width_min_pixels=1, stroked=True, filled=True, pickable=False))
            layer = pdk.Layer("ScatterplotLayer", pts, get_position="[경도, 위도]", get_fill_color="color", get_radius="radius",
                              radius_min_pixels=5, radius_max_pixels=22, pickable=True, stroked=True,
                              get_line_color=[255, 255, 255], line_width_min_pixels=1)
            lat = sel["위도"] if sel is not None and pd.notna(sel["위도"]) else pts["위도"].mean()
            lon = sel["경도"] if sel is not None and pd.notna(sel["경도"]) else pts["경도"].mean()
            st.pydeck_chart(pdk.Deck(layers=layers + [layer], initial_view_state=pdk.ViewState(latitude=lat, longitude=lon,
                            zoom=14 if sel is not None else 11.5), tooltip={"text": "{tip}"}, map_style="light"))
            st.caption("색: " + " ".join(f"{k}" for k in ["A", "B", "C", "단계미확인"]) + " (빨강·주황·노랑·파랑) / 회색은 제외 또는 재건축·재개발외. 면과 테두리는 정비구역(같은 색 기준)")
    with right:
        if sel is None:
            st.info("표에서 물건을 고르세요.")
        else:
            st.subheader(f"{sel['사건번호']} · {sel['구']}")
            st.write(sel["소재지"])
            st.write(f"**{sel['구역명']}**  ·  입주권단계 **{sel['입주권단계']}** ({sel['사업단계'] or '단계 미확인'})  ·  {sel['판정']}")
            st.write(f"감정가 {sel['감정가']:,.0f} / 최저가 {sel['최저가']:,.0f} ({sel['최저가율%']:.0f}%) · 유찰 {sel['유찰수']:.0f}회"
                     if pd.notna(sel["최저가"]) else "")
            if sel["특수조건"]:
                st.warning(sel["특수조건"])
            st.caption(CHECKLIST)
            idx = STATUSES.index(sel["상태"]) if sel["상태"] in STATUSES else 0
            with st.form(f"review-{sel['key']}"):
                status = st.radio("검토 상태", STATUSES, index=idx, horizontal=True)
                memo = st.text_area("메모", value=sel["메모"])
                if sel["수정자"]:
                    st.caption(f"마지막 수정: {sel['수정자']} · {sel['수정시각']}")
                if st.form_submit_button("저장"):
                    if not me:
                        st.error("왼쪽 사이드바에 이름을 입력해 주세요.")
                    else:
                        store().save_review(sel["key"], status, memo, me)
                        st.success("저장했습니다.")
                        st.rerun()


main()
