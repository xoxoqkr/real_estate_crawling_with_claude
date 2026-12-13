"""'결혼 준비' 탭 화면: 마일스톤, 예식장 비용 비교, 결혼 예산. 저장·계산은 weddingdb.py."""
from __future__ import annotations

import os
from datetime import date

import pandas as pd
import streamlit as st

import weddingdb as wd

MONEY = st.column_config.NumberColumn(format="localized", min_value=0, step=10000)  # 천 단위 콤마
COUNT = st.column_config.NumberColumn(format="localized", min_value=0, step=1)


def won(v) -> str:
    return f"{int(v):,}원"


@st.cache_resource
def _docs(version: int):
    try:
        secrets = dict(st.secrets)
    except Exception:  # noqa: BLE001
        secrets = {}
    return wd.make_docs(secrets, os.environ)


def docs():
    return _docs(1)


def secret(name: str) -> str:
    try:
        return str(st.secrets.get(name, "")) or os.environ.get(name, "")
    except Exception:  # noqa: BLE001
        return os.environ.get(name, "")


def who() -> str:
    email = getattr(getattr(st, "user", None), "email", None)
    return email or st.session_state.get("_kept", {}).get("who", "")


def meta_caption(name: str):
    cur = docs().get(name)
    if cur and cur.get("updated_by") not in ("", "seed"):
        st.caption(f"마지막 저장: {cur['updated_by']} · {str(cur['updated_at'])[:16].replace('T', ' ')}")


# ---------------------------------------------------------------- 마일스톤
def _save(fn, key="milestones", default=wd.seed_milestones):
    wd.update_doc(docs(), key, fn, default, who())


def _cb_done(sid, tid, wkey):
    _save(lambda ms: wd.set_task_done(ms, sid, tid, st.session_state[wkey]))


def _cb_field(sid, field, wkey, as_date=False):
    v = st.session_state.get(wkey)
    if as_date:
        v = v.isoformat() if isinstance(v, date) else None
    _save(lambda ms: wd.set_stage_field(ms, sid, field, v))


def _cb_delete(sid, tid):
    _save(lambda ms: wd.delete_task(ms, sid, tid))


def _cb_add(sid, wkey):
    text = st.session_state.get(wkey, "")
    _save(lambda ms: wd.add_task(ms, sid, text))
    st.session_state[wkey] = ""


def milestones_tab():
    ms = wd.load_milestones(docs())
    prog = wd.milestone_progress(ms)
    st.progress(prog["ratio"], text=f"{prog['total']}개 중 {prog['done']}개 완료 ({prog['ratio']:.0%})")
    cols = st.columns(5)
    for i, p in enumerate(prog["stages"]):
        cols[i % 5].caption(f"{i + 1}. {p['title']}  \n**{p['done']}/{p['total']}**")
    meta_caption("milestones")
    if st.button("상대가 바꾼 내용 불러오기", key="ms_reload", help="둘이 동시에 열어 두었다면 눌러서 서로의 변경을 반영합니다"):
        for k in [k for k in st.session_state if str(k).startswith(("ms_done_", "ms_owner_", "ms_date_", "ms_memo_"))]:
            del st.session_state[k]
        st.rerun()

    for n, s in enumerate(ms["stages"], start=1):
        done = sum(1 for t in s["tasks"] if t["done"])
        sid = s["id"]
        head = f"{n}. {s['title']} — {s['timing']}" if s["timing"] else f"{n}. {s['title']}"
        with st.expander(f"{head}  ({done}/{len(s['tasks'])})", expanded=(0 < done < len(s["tasks"]))):
            c1, c2 = st.columns(2)
            c1.caption(f"권장 시기: {s['timing'] or '—'}")
            tdate = date.fromisoformat(s["target_date"]) if s.get("target_date") else None
            wk = f"ms_date_{sid}"
            c1.date_input("목표일", value=tdate, key=wk, on_change=_cb_field, args=(sid, "target_date", wk, True))
            wk = f"ms_owner_{sid}"
            c2.selectbox("담당", wd.OWNERS, index=wd.OWNERS.index(s["owner"]) if s["owner"] in wd.OWNERS else 0, key=wk,
                         on_change=_cb_field, args=(sid, "owner", wk))
            for t in s["tasks"]:
                a, b = st.columns([12, 1])
                wk = f"ms_done_{t['id']}"
                a.checkbox(t["text"], value=t["done"], key=wk, on_change=_cb_done, args=(sid, t["id"], wk))
                b.button("✕", key=f"ms_del_{t['id']}", help="이 할 일 삭제", on_click=_cb_delete, args=(sid, t["id"]))
            wk = f"ms_new_{sid}"
            a, b = st.columns([12, 2])
            a.text_input("할 일 추가", key=wk, placeholder="새 할 일을 입력하고 추가를 누르세요", label_visibility="collapsed")
            b.button("추가", key=f"ms_add_{sid}", on_click=_cb_add, args=(sid, wk))
            wk = f"ms_memo_{sid}"
            st.text_area("메모", value=s["memo"], key=wk, on_change=_cb_field, args=(sid, "memo", wk))


# ---------------------------------------------------------------- 예식장 비용 비교
def _snapshot(name: str, loader):
    """편집기 안의 표는 처음 불러온 값을 고정해 둔다(저장 뒤 다시 넣으면 편집 내용이 이중으로 적용되는 문제를 피함)."""
    if name not in st.session_state:
        st.session_state[name] = loader()
    return st.session_state[name]


def _reload_button(label, snap_names, editor_keys, key):
    if st.button(label, key=key, help="둘이 동시에 열어 두었다면 눌러서 서로의 변경을 반영합니다"):
        for k in list(snap_names) + list(editor_keys):
            st.session_state.pop(k, None)
        st.rerun()


def _cb_guests():
    g = int(st.session_state.get("venue_guests", wd.DEFAULT_GUESTS) or 0)
    wd.update_doc(docs(), "venue_settings", lambda d: d.update(guests=g), lambda: {"guests": wd.DEFAULT_GUESTS}, who())


def venues_calc_now():
    """이 화면에서 편집 중인 예식장 표를 계산한 결과(예산 탭의 연결에도 씀)."""
    cur = docs().get("venue_settings")
    guests = (cur["data"].get("guests") if cur else None) or wd.DEFAULT_GUESTS
    snap = st.session_state.get("venues_snapshot")
    edited = st.session_state.get("venues_edited", snap)
    return guests, (wd.calc_venues(edited, guests) if edited is not None else None)


def venues_tab():
    cur = docs().get("venue_settings")
    guests = (cur["data"].get("guests") if cur else None) or wd.DEFAULT_GUESTS
    st.number_input("예상 하객 수 일괄 적용 (명)", min_value=0, step=10, value=int(guests), key="venue_guests", on_change=_cb_guests,
                    help="모든 후보의 계산에 쓰입니다. 표의 '예상 하객 수'에 값을 넣은 행은 그 값이 우선합니다.")

    snap = _snapshot("venues_snapshot", lambda: wd.venues_from_records((docs().get("venues") or {"data": []})["data"]))
    st.caption("행을 추가·수정·삭제하면 자동 저장됩니다. 금액은 원 단위 정수, 빈 칸은 0으로 계산합니다.")
    edited = st.data_editor(
        snap, key="venues_editor", num_rows="dynamic", hide_index=True, width="stretch",
        column_order=wd.VENUE_COLS,
        column_config={
            "투어일": st.column_config.DateColumn(format="YYYY-MM-DD"),
            **{c: st.column_config.NumberColumn(c, format="localized", min_value=0, step=10000) for c in wd.VENUE_MONEY},
            "보증인원": COUNT, "예상 하객 수": st.column_config.NumberColumn("예상 하객 수 (행별)", format="localized", min_value=0, step=1,
                                                                    help="비우면 위의 일괄값을 씁니다"),
            "상태": st.column_config.SelectboxColumn(options=wd.VENUE_STATUS, default="관심", required=True),
        })
    norm = wd.normalize_venues(edited)
    st.session_state["venues_edited"] = norm
    recs = wd.venues_to_records(norm)
    if recs != st.session_state.get("venues_saved", wd.venues_to_records(snap)):  # 바뀐 때만 저장
        wd.update_doc(docs(), "venues", lambda _d: recs, list, who())
        st.session_state["venues_saved"] = recs
    _reload_button("상대가 바꾼 내용 불러오기", ["venues_snapshot", "venues_edited", "venues_saved"], ["venues_editor"], "venues_reload")
    meta_caption("venues")

    calc = wd.calc_venues(norm, guests)
    sm = wd.venue_summary(calc)
    c1, c2, c3 = st.columns(3)
    c1.metric("후보 수", sm["count"])
    c2.metric("최저 총비용 예식장", sm["cheapest"][0] if sm["cheapest"] else "—", won(sm["cheapest"][1]) if sm["cheapest"] else None,
              delta_color="off")
    if sm["contracted"]:
        amount, names = wd.linked_budget(sm["contracted"])
        c3.metric("계약한 예식장", ", ".join(names), won(amount), delta_color="off")
    else:
        c3.metric("계약한 예식장", "아직 없음")

    if calc.empty or sm["count"] == 0:
        st.info("예식장 후보를 표에 추가하면 비용이 계산됩니다.")
        return
    show = ["예식장명", "상태", "적용 하객 수", "대관료", "식대 총액", "옵션 합계", "총 예상 비용", "하객 1인당 비용"]
    st.dataframe(calc[show].sort_values("총 예상 비용"), hide_index=True, width="stretch",
                 column_config={c: st.column_config.NumberColumn(format="localized") for c in show[2:]})
    st.caption("식대 총액 = 식대 1인 × max(보증인원, 적용 하객 수) · 총 예상 비용 = 대관료 + 식대 총액 + 음주류 + 꽃장식 + 기타 옵션 · "
               "하객 1인당 비용 = 총 예상 비용 ÷ 적용 하객 수")
    import altair as alt
    cf = wd.chart_frame(calc)
    order = list(calc.sort_values("총 예상 비용")["예식장명"])
    chart = alt.Chart(cf).mark_bar().encode(
        y=alt.Y("예식장명:N", sort=order, title=None),
        x=alt.X("금액:Q", title="총 예상 비용 (원)", axis=alt.Axis(format=",.0f")),
        color=alt.Color("구성:N", sort=["대관료", "식대", "옵션(음주류·꽃·기타)"], legend=alt.Legend(orient="bottom", title=None)),
        order=alt.Order("구성:N"),
        tooltip=["예식장명", "구성", alt.Tooltip("금액:Q", format=",.0f"), alt.Tooltip("총 예상 비용:Q", format=",.0f")])
    chart = chart.properties(height=max(120, 46 * len(order)))
    try:
        st.altair_chart(chart, width="stretch")
    except TypeError:  # 이 Streamlit 버전의 altair_chart에는 width 인자가 없다
        st.altair_chart(chart, use_container_width=True)


# ---------------------------------------------------------------- 결혼 예산
def _category_cards(cat: pd.DataFrame):
    """대분류별 소계 카드: 예산·지출과 진행 막대. 지출이 예산을 넘으면 초과 표시."""
    if cat.empty:
        return
    cols = st.columns(3)
    for i, (_, r) in enumerate(cat.iterrows()):
        budget, spent = int(r["예산"]), int(r["실제 지출"])
        with cols[i % 3].container(border=True):
            st.markdown(f"**{r['대분류']}** · 세부 {int(r['항목수'])}개")
            st.markdown(f"예산 {won(budget)}  \n지출 {won(spent)}")
            if budget > 0:
                st.progress(min(spent / budget, 1.0), text=f"{spent / budget:.0%}" + (f" · 초과 {won(spent - budget)}" if spent > budget else ""))
            elif spent > 0:
                st.caption("예산 없이 지출만 있음")


def budget_tab():
    _, vcalc = venues_calc_now()
    contracted = wd.venue_summary(vcalc)["contracted"] if vcalc is not None else []
    amount, names = wd.linked_budget(contracted)

    snap = _snapshot("budget_snapshot", lambda: wd.sort_by_category(wd.normalize_budget(pd.DataFrame(
        (docs().get("budget") or {"data": wd.seed_budget()})["data"]))))
    top = st.container()  # 합계·소계는 아래 표를 편집한 결과로 채우므로 자리를 먼저 잡아 둔다
    if amount is not None:
        st.caption(f"'{wd.LINKED_CATEGORY} › {wd.LINKED_ITEM}' 세부항목의 예산은 계약한 예식장({', '.join(names)})의 총 예상 비용 "
                   f"{won(amount)}으로 자동 반영됩니다." + (" (계약 상태가 여러 곳입니다. 합계로 계산합니다)" if len(names) > 1 else ""))
    else:
        st.caption(f"예식장 탭에서 상태를 '계약'으로 바꾸면 '{wd.LINKED_CATEGORY} › {wd.LINKED_ITEM}' 세부항목의 예산에 자동 반영됩니다.")
    shown = wd.apply_link(snap, amount)
    edited = st.data_editor(
        shown, key="budget_editor", num_rows="dynamic", hide_index=True, width="stretch",
        column_config={"대분류": st.column_config.SelectboxColumn(options=wd.BUDGET_CATEGORIES, default="기타", required=True),
                       "세부항목": st.column_config.TextColumn(help="예: 드레스, 항공, 가전"),
                       "예산": MONEY, "실제 지출": MONEY,
                       "부담": st.column_config.SelectboxColumn(options=wd.BURDEN, default="공동", required=True)})
    to_save = wd.keep_manual_value(edited, snap, amount)
    recs = [{k: (int(v) if hasattr(v, "item") and not isinstance(v, str) else v) for k, v in r.items()}
            for r in to_save.to_dict("records")]
    if recs != st.session_state.get("budget_saved", wd.normalize_budget(snap).to_dict("records")):
        wd.update_doc(docs(), "budget", lambda _d: recs, list, who())
        st.session_state["budget_saved"] = recs
    _reload_button("상대가 바꾼 내용 불러오기", ["budget_snapshot", "budget_saved"], ["budget_editor"], "budget_reload")
    meta_caption("budget")

    summ = wd.budget_summary(wd.apply_link(to_save, amount))
    with top:
        c1, c2, c3 = st.columns(3)
        c1.metric("예산 합계", won(summ["budget"]))
        c2.metric("실제 지출 합계", won(summ["actual"]))
        c3.metric("예산 − 지출", won(summ["diff"]) if summ["diff"] >= 0 else "-" + won(-summ["diff"]), delta_color="off")
        st.subheader("대분류별 소계")
        _category_cards(summ["by_category"])
    st.subheader("부담 주체별 합계")
    st.dataframe(summ["by"], hide_index=True, width="stretch",
                 column_config={"예산": st.column_config.NumberColumn(format="localized"),
                                "실제 지출": st.column_config.NumberColumn(format="localized")})


# ---------------------------------------------------------------- 진입점
def render():
    st.title("결혼 준비")
    access = wd.wedding_access(getattr(getattr(st, "user", None), "email", "") or "", secret("WEDDING_ALLOWED_EMAILS"))
    if access == "denied":
        st.info("이 탭은 접근이 허용된 사람만 볼 수 있습니다.")
        return
    if access == "open" and getattr(getattr(st, "user", None), "email", None):
        st.warning("이 탭은 앱에 접속할 수 있는 모든 사람에게 보입니다. 둘만 보려면 Streamlit Secrets에 "
                   "WEDDING_ALLOWED_EMAILS = \"내 이메일,민영 이메일\"을 추가하세요.")
    if docs().kind == "sqlite":
        st.caption("로컬 파일(data/wedding.db)에 저장하는 중입니다. 배포 환경에서는 Supabase를 설정해야 데이터가 남습니다.")
    try:
        t1, t2, t3 = st.tabs(["마일스톤", "예식장 비용 비교", "결혼 예산"])
        with t1:
            milestones_tab()
        with t2:
            venues_tab()
        with t3:
            budget_tab()
    except wd.MissingTable:
        st.error("Supabase에 wedding_docs 표가 없습니다. SQL Editor에서 아래를 한 번 실행한 뒤 새로고침하세요.")
        st.code(wd.SQL_TABLE, language="sql")
