"""결혼 준비 탭의 데이터: 저장소(Supabase 또는 SQLite)와 계산 로직. Streamlit 없이 테스트한다.

저장 방식: 문서 한 덩어리(JSON)를 key로 저장한다.
  milestones      단계와 할 일 {"stages": [...]}
  venue_settings  {"guests": 일괄 예상 하객 수}
  venues          예식장 후보 행 목록
  budget          예산 행 목록
Supabase가 설정돼 있으면 wedding_docs 표(둘이 같이 쓰고 배포 환경에서도 남음), 없으면 data/wedding.db(SQLite, 로컬 전용).
"""
from __future__ import annotations

import json
import os
import sqlite3
import uuid
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

from webstore import SupabaseStore

OWNERS = ["함께", "태준", "민영"]
VENUE_STATUS = ["관심", "투어 완료", "가계약", "계약"]
BURDEN = ["태준", "민영", "양가", "공동"]
DEFAULT_GUESTS = 150
LINKED_CATEGORY = "예식장"
LINKED_ITEM = "예식장(계약)"  # 계약한 예식장의 총 예상 비용이 이 세부항목의 예산에 자동으로 들어간다

SQL_TABLE = """create table wedding_docs (key text primary key, data jsonb not null,
                          updated_by text default '', updated_at timestamptz default now());
alter table wedding_docs enable row level security;"""

# (제목, 권장 시기, [(할 일, 완료 여부)])
SEED_STAGES = [
    ("결혼 결정과 둘의 큰 그림", "지금", [
        ("결혼하기로 결정", True), ("희망 예식 시기 범위 정하기", False), ("총예산과 양쪽 분담 원칙 정하기", False),
        ("신혼집 지역과 형태(전세·매매) 방향 정하기", False), ("맞벌이·자녀·가사 분담 이야기하기", False),
        ("예단·예물·함 생략 또는 간소화 여부 정하기", False), ("종교 예식 여부 정하기", False), ("예비부부 상담 받을지 정하기", False)]),
    ("양가에 결혼 소식 전하기", "지금~1개월", [
        ("민영 부모님께 인사", True), ("태준 부모님께 인사", True),
        ("민영 부모님께 결혼 결정 말씀드리기", False), ("태준 부모님께 결혼 결정 말씀드리기", False)]),
    ("상견례", "식 8~12개월 전", [
        ("양가 가능한 날짜 모으기", False), ("중간 지점 장소 예약", False), ("다룰 안건 정리(시기·예단·예물·예식 형식)", False),
        ("서로의 가족 정보 미리 공유하기", False), ("당일 식사비 누가 낼지 정하기", False)]),
    ("예식장과 날짜 확정", "식 8~12개월 전", [
        ("웨딩플래너 쓸지 직접 할지 정하기", False), ("예상 하객 수 대략 잡기", False), ("웨딩홀 3~5곳 투어", False),
        ("보증인원·식대·위약금 조건 비교", False), ("날짜 확정하고 계약하기", False)]),
    ("신혼집과 자금", "식 6~10개월 전", [
        ("예산과 지역 확정", False), ("대출 조건 확인(혼인신고 시기 영향 포함)", False), ("집 보러 다니기", False),
        ("계약하고 입주일 맞추기", False), ("지금 사는 집 계약 기간과 이사 시기 확인", False), ("가전·가구 목록 만들기", False)]),
    ("스드메와 본식 준비", "식 4~8개월 전", [
        ("스드메 계약", False), ("웨딩 촬영", False), ("본식 드레스 고르기", False), ("예복 맞추기", False),
        ("반지·예물 정하기", False), ("본식 스냅·영상 예약", False), ("사회자·축가·주례 여부 정하기", False), ("프러포즈", False)]),
    ("신혼여행", "식 4~6개월 전", [
        ("여행지 정하기", False), ("항공·숙소 예약", False), ("여권 유효기간 확인", False), ("회사 휴가 일정 조율", False)]),
    ("청첩장과 하객", "식 2~3개월 전", [
        ("하객 명단 정리", False), ("종이 청첩장 디자인·주문", False), ("모바일 청첩장 만들기", False), ("청첩장 모임 일정 잡기", False)]),
    ("마지막 한 달", "식 1개월 전", [
        ("식순 확정", False), ("최종 하객 인원 예식장에 알리기", False), ("혼주 한복·의상 준비", False), ("부케·답례품 준비", False),
        ("축의금 접수 등 당일 담당자 부탁하기", False), ("당일 동선과 시간표 공유", False)]),
    ("결혼식과 그 이후", "", [
        ("결혼식", False), ("혼인신고", False), ("전입신고와 주소 변경", False), ("부모님·하객께 감사 인사", False)]),
]

VENUE_COLS = ["예식장명", "지역", "투어일", "예식 날짜·시간 후보", "대관료", "식대 1인", "보증인원", "예상 하객 수",
              "음주류", "꽃장식", "기타 옵션", "계약금", "잔금 납부 시기", "위약금 조건", "상태", "메모"]
VENUE_MONEY = ["대관료", "식대 1인", "음주류", "꽃장식", "기타 옵션", "계약금"]
VENUE_COUNTS = ["보증인원", "예상 하객 수"]
VENUE_TEXT = ["예식장명", "지역", "예식 날짜·시간 후보", "잔금 납부 시기", "위약금 조건", "메모"]
BUDGET_COLS = ["대분류", "세부항목", "예산", "실제 지출", "부담", "메모"]
BUDGET_CATEGORIES = ["예식장", "스드메", "예물·예복", "신혼여행", "신혼집·가전가구", "상견례·예단", "기타"]


def now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


# ---------------------------------------------------------------- 저장소
class SqliteDocs:
    """로컬 전용 저장소(data/wedding.db). Streamlit Cloud처럼 디스크가 초기화되는 곳에서는 데이터가 사라진다."""
    kind = "sqlite"

    def __init__(self, path):
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        with self._conn() as c:
            c.execute("create table if not exists docs (key text primary key, data text not null, updated_by text, updated_at text)")

    def _conn(self):
        return sqlite3.connect(self.path)

    def get(self, key: str):
        with self._conn() as c:
            r = c.execute("select data, updated_by, updated_at from docs where key = ?", (key,)).fetchone()
        return {"data": json.loads(r[0]), "updated_by": r[1] or "", "updated_at": r[2] or ""} if r else None

    def put(self, key: str, data, by: str = ""):
        with self._conn() as c:
            c.execute("insert into docs (key, data, updated_by, updated_at) values (?, ?, ?, ?) "
                      "on conflict(key) do update set data = excluded.data, updated_by = excluded.updated_by, updated_at = excluded.updated_at",
                      (key, json.dumps(data, ensure_ascii=False), by, now_iso()))


class SupabaseDocs(SupabaseStore):
    """Supabase wedding_docs 표. 표가 없으면 MissingTable을 낸다(SQL_TABLE을 실행해 만든다)."""
    kind = "supabase"

    def _check(self, r):
        if r.status_code == 404:
            raise MissingTable("wedding_docs 표가 없습니다.")
        r.raise_for_status()

    def get(self, key: str):
        r = self.s.get(f"{self.base}/wedding_docs", params={"select": "data,updated_by,updated_at", "key": f"eq.{key}"},
                       headers=self.h, timeout=30)
        self._check(r)
        rows = r.json()
        return {"data": rows[0]["data"], "updated_by": rows[0].get("updated_by") or "", "updated_at": rows[0].get("updated_at") or ""} if rows else None

    def put(self, key: str, data, by: str = ""):
        row = {"key": key, "data": data, "updated_by": by, "updated_at": now_iso()}
        r = self.s.post(f"{self.base}/wedding_docs", params={"on_conflict": "key"}, json=row, timeout=30,
                        headers={**self.h, "Prefer": "resolution=merge-duplicates,return=minimal"})
        self._check(r)


class MissingTable(RuntimeError):
    pass


def make_docs(secrets=None, env=None, sqlite_path=None):
    """Supabase 값이 있으면 Supabase, 없으면 SQLite(data/wedding.db 또는 WEDDING_DB 환경변수)."""
    env = env if env is not None else os.environ
    get = lambda k: ((secrets or {}).get(k) if secrets else None) or env.get(k)
    url, key = get("SUPABASE_URL"), get("SUPABASE_KEY")
    if url and key:
        return SupabaseDocs(url, key)
    path = sqlite_path or get("WEDDING_DB") or Path(__file__).resolve().parent.parent / "data" / "wedding.db"
    return SqliteDocs(path)


def update_doc(docs, key: str, fn, default, by: str = ""):
    """읽고 → 고치고 → 저장. 둘이 서로 다른 칸을 바꾸면 서로의 변경을 덮어쓰지 않도록 저장 직전에 다시 읽는다."""
    cur = docs.get(key)
    data = cur["data"] if cur else default()
    out = fn(data)
    data = data if out is None else out
    docs.put(key, data, by)
    return data


# ---------------------------------------------------------------- 마일스톤
def seed_milestones() -> dict:
    stages = []
    for i, (title, timing, tasks) in enumerate(SEED_STAGES, start=1):
        stages.append({"id": f"s{i}", "title": title, "timing": timing, "target_date": None, "owner": "함께", "memo": "",
                       "tasks": [{"id": f"s{i}t{j}", "text": t, "done": d} for j, (t, d) in enumerate(tasks, start=1)]})
    return {"stages": stages}


def load_milestones(docs) -> dict:
    cur = docs.get("milestones")
    if cur:
        return cur["data"]
    data = seed_milestones()
    docs.put("milestones", data, "seed")
    return data


def find_stage(ms: dict, sid: str):
    return next((s for s in ms["stages"] if s["id"] == sid), None)


def milestone_progress(ms: dict) -> dict:
    per = []
    for s in ms["stages"]:
        done = sum(1 for t in s["tasks"] if t["done"])
        per.append({"id": s["id"], "title": s["title"], "done": done, "total": len(s["tasks"])})
    done, total = sum(p["done"] for p in per), sum(p["total"] for p in per)
    return {"done": done, "total": total, "ratio": (done / total) if total else 0.0, "stages": per}


def set_task_done(ms: dict, sid: str, tid: str, done: bool):
    s = find_stage(ms, sid)
    for t in (s["tasks"] if s else []):
        if t["id"] == tid:
            t["done"] = bool(done)


def add_task(ms: dict, sid: str, text: str):
    s, text = find_stage(ms, sid), (text or "").strip()
    if s and text:
        s["tasks"].append({"id": uuid.uuid4().hex[:8], "text": text, "done": False})


def delete_task(ms: dict, sid: str, tid: str):
    s = find_stage(ms, sid)
    if s:
        s["tasks"] = [t for t in s["tasks"] if t["id"] != tid]


def set_stage_field(ms: dict, sid: str, field: str, value):
    s = find_stage(ms, sid)
    if s and field in ("target_date", "owner", "memo"):
        s[field] = value


# ---------------------------------------------------------------- 예식장 비용 비교
def _int(v) -> int:
    """빈 값·NaN·문자는 0, 소수는 버림."""
    try:
        if v is None or pd.isna(v):
            return 0
        return max(0, int(float(v)))
    except (TypeError, ValueError):
        return 0


def _text(v) -> str:
    return "" if v is None or (not isinstance(v, str) and pd.isna(v)) else str(v).strip()


def normalize_venues(df: pd.DataFrame) -> pd.DataFrame:
    """편집한 표를 저장·계산용으로 정리: 금액·인원은 정수(빈 값 0), 글자는 문자열, 상태는 기본값 '관심', 이름 없는 빈 행은 버림."""
    df = df.copy() if df is not None else pd.DataFrame()
    for c in VENUE_COLS:
        if c not in df.columns:
            df[c] = None
    out = pd.DataFrame(index=df.index)
    for c in VENUE_TEXT:
        out[c] = df[c].map(_text)
    for c in VENUE_MONEY + VENUE_COUNTS:
        out[c] = df[c].map(_int)
    out["투어일"] = pd.to_datetime(df["투어일"], errors="coerce")
    st = df["상태"].map(_text)
    out["상태"] = st.where(st.isin(VENUE_STATUS), "관심")
    keep = (out["예식장명"] != "") | (out[VENUE_MONEY + VENUE_COUNTS].sum(axis=1) > 0)
    return out.loc[keep, VENUE_COLS].reset_index(drop=True)


def venues_to_records(df: pd.DataFrame) -> list:
    recs = []
    for r in normalize_venues(df).to_dict("records"):
        r["투어일"] = r["투어일"].strftime("%Y-%m-%d") if pd.notna(r["투어일"]) else None
        recs.append({k: (int(v) if hasattr(v, "item") and not isinstance(v, str) else v) for k, v in r.items()})
    return recs


def venues_from_records(recs: list) -> pd.DataFrame:
    df = pd.DataFrame(recs or [], columns=VENUE_COLS)
    df["투어일"] = pd.to_datetime(df["투어일"], errors="coerce")
    for c in VENUE_MONEY + VENUE_COUNTS:  # 편집기가 숫자 칸으로 다루도록 정수형으로
        df[c] = pd.to_numeric(df[c], errors="coerce").fillna(0).astype(int)
    for c in VENUE_TEXT + ["상태"]:
        df[c] = df[c].fillna("").astype(str)
    return df


def calc_venues(df: pd.DataFrame, default_guests: int) -> pd.DataFrame:
    """행별 계산. 적용 하객 수 = 행의 '예상 하객 수'(0이면 일괄값), 식대 총액 = 식대 1인 × max(보증인원, 적용 하객 수)."""
    d = normalize_venues(df)
    guests = d["예상 하객 수"].where(d["예상 하객 수"] > 0, _int(default_guests))
    d["적용 하객 수"] = guests
    d["식대 총액"] = d["식대 1인"] * d[["보증인원"]].join(guests.rename("g")).max(axis=1).astype(int)
    d["옵션 합계"] = d["음주류"] + d["꽃장식"] + d["기타 옵션"]
    d["총 예상 비용"] = d["대관료"] + d["식대 총액"] + d["옵션 합계"]
    d["하객 1인당 비용"] = (d["총 예상 비용"] / guests.where(guests > 0)).fillna(0).round().astype(int)
    return d


def venue_summary(calc: pd.DataFrame) -> dict:
    named = calc[calc["예식장명"] != ""]
    cheapest = named.loc[named["총 예상 비용"].idxmin()] if len(named) else None
    contracted = named[named["상태"] == "계약"]
    return {"count": len(named),
            "cheapest": (cheapest["예식장명"], int(cheapest["총 예상 비용"])) if cheapest is not None else None,
            "contracted": [(r["예식장명"], int(r["총 예상 비용"])) for _, r in contracted.iterrows()]}


def chart_frame(calc: pd.DataFrame) -> pd.DataFrame:
    """가로 막대 누적 차트용(대관료/식대/옵션)."""
    rows = []
    for _, r in calc[calc["예식장명"] != ""].iterrows():
        for label, col in (("대관료", "대관료"), ("식대", "식대 총액"), ("옵션(음주류·꽃·기타)", "옵션 합계")):
            rows.append({"예식장명": r["예식장명"], "구성": label, "금액": int(r[col]), "총 예상 비용": int(r["총 예상 비용"])})
    return pd.DataFrame(rows, columns=["예식장명", "구성", "금액", "총 예상 비용"])


# ---------------------------------------------------------------- 결혼 예산 (대분류 → 세부항목)
SEED_BUDGET = [
    ("예식장", LINKED_ITEM), ("스드메", "스튜디오 촬영"), ("스드메", "드레스"), ("스드메", "메이크업"),
    ("예물·예복", "예물(반지)"), ("예물·예복", "예복"), ("신혼여행", "항공"), ("신혼여행", "숙소"),
    ("신혼집·가전가구", "집(보증금·매매대금)"), ("신혼집·가전가구", "가전"), ("신혼집·가전가구", "가구"),
    ("상견례·예단", "상견례 식사"), ("기타", "기타"),
]


def seed_budget() -> list:
    return [{"대분류": c, "세부항목": i, "예산": 0, "실제 지출": 0, "부담": "공동", "메모": ""} for c, i in SEED_BUDGET]


def _migrate_legacy(df: pd.DataFrame) -> pd.DataFrame:
    """예전 표(항목 한 칸)를 대분류/세부항목으로 옮긴다: 항목이 대분류 이름이면 대분류로, 아니면 '기타' 아래 세부항목으로."""
    if "항목" not in df.columns or "세부항목" in df.columns:
        return df
    df = df.copy()
    item = df["항목"].map(_text)
    is_cat = item.isin(BUDGET_CATEGORIES)
    df["대분류"] = item.where(is_cat, "기타")
    df["세부항목"] = item.where(~is_cat, "")
    df.loc[item == LINKED_CATEGORY, "세부항목"] = LINKED_ITEM  # 예전 '예식장' 행은 자동 연결 행으로
    return df


def normalize_budget(df: pd.DataFrame) -> pd.DataFrame:
    df = _migrate_legacy(df.copy() if df is not None else pd.DataFrame())
    for c in BUDGET_COLS:
        if c not in df.columns:
            df[c] = None
    out = pd.DataFrame(index=df.index)
    cat = df["대분류"].map(_text)
    out["대분류"] = cat.where(cat.isin(BUDGET_CATEGORIES), "기타")
    out["세부항목"] = df["세부항목"].map(_text)
    out["예산"] = df["예산"].map(_int)
    out["실제 지출"] = df["실제 지출"].map(_int)
    b = df["부담"].map(_text)
    out["부담"] = b.where(b.isin(BURDEN), "공동")
    out["메모"] = df["메모"].map(_text)
    keep = (out["세부항목"] != "") | (out["예산"] > 0) | (out["실제 지출"] > 0)  # 대분류만 고른 빈 행은 버림
    return out.loc[keep, BUDGET_COLS].reset_index(drop=True)


def sort_by_category(df: pd.DataFrame) -> pd.DataFrame:
    """처음 불러올 때만 대분류 순서로 모은다(편집 중에는 순서를 바꾸지 않는다). 같은 대분류 안의 순서는 유지."""
    order = {c: i for i, c in enumerate(BUDGET_CATEGORIES)}
    return df.assign(_o=df["대분류"].map(order)).sort_values("_o", kind="stable").drop(columns="_o").reset_index(drop=True)


def _is_linked(df: pd.DataFrame):
    return (df["대분류"] == LINKED_CATEGORY) & (df["세부항목"] == LINKED_ITEM)


def linked_budget(contracted: list):
    """계약한 예식장 목록 → (예산에 넣을 금액, 이름들). 계약한 곳이 없으면 (None, [])."""
    if not contracted:
        return None, []
    return sum(a for _, a in contracted), [n for n, _ in contracted]


def apply_link(budget: pd.DataFrame, linked_amount):
    """'예식장 › 예식장(계약)' 세부항목의 예산을 계약한 예식장 비용으로 덮은 표(화면·합계용). 그 행이 없으면 맨 위에 보태 준다.
    연결할 금액이 없으면(계약한 예식장이 없으면) 그대로 둔다."""
    b = normalize_budget(budget)
    if linked_amount is None:
        return b
    if not _is_linked(b).any():
        row = pd.DataFrame([{"대분류": LINKED_CATEGORY, "세부항목": LINKED_ITEM, "예산": 0, "실제 지출": 0, "부담": "공동", "메모": ""}])
        b = pd.concat([row, b], ignore_index=True)
    b.loc[_is_linked(b), "예산"] = int(linked_amount)
    return b


def keep_manual_value(edited: pd.DataFrame, stored: pd.DataFrame, linked_amount) -> pd.DataFrame:
    """저장할 표: 연결로 덮어 보여 준 예산은 저장하지 않고 직접 입력해 둔 값을 유지한다(화면에서 보태 준 연결 행은 0)."""
    e = normalize_budget(edited)
    if linked_amount is None:
        return e
    manual = normalize_budget(stored)
    m = manual.loc[_is_linked(manual), "예산"]
    e.loc[_is_linked(e), "예산"] = int(m.iloc[0]) if len(m) else 0
    return e


def budget_summary(b: pd.DataFrame) -> dict:
    b = normalize_budget(b)
    by = b.groupby("부담")[["예산", "실제 지출"]].sum().reindex(BURDEN, fill_value=0).reset_index()
    cat = b.groupby("대분류").agg(예산=("예산", "sum"), 실제=("실제 지출", "sum"), 항목수=("세부항목", "size")).reindex(BUDGET_CATEGORIES)
    cat = cat[cat["항목수"].notna()].reset_index().rename(columns={"index": "대분류", "실제": "실제 지출"})
    cat[["예산", "실제 지출", "항목수"]] = cat[["예산", "실제 지출", "항목수"]].astype(int)
    cat["차이"] = cat["예산"] - cat["실제 지출"]
    return {"budget": int(b["예산"].sum()), "actual": int(b["실제 지출"].sum()),
            "diff": int(b["예산"].sum() - b["실제 지출"].sum()), "by": by, "by_category": cat}


# ---------------------------------------------------------------- 접근 제한
def wedding_access(email: str, allowed_csv: str) -> str:
    """'open'(제한 없음), 'allowed', 'denied'. allowed_csv는 쉼표로 구분한 이메일 목록(대소문자 무시)."""
    allowed = {x.strip().lower() for x in (allowed_csv or "").split(",") if x.strip()}
    if not allowed:
        return "open"
    return "allowed" if (email or "").strip().lower() in allowed else "denied"


def default_section(email: str, allowed_csv: str) -> str:
    """첫 화면. 결혼 준비를 볼 수 있다고 확실한 경우(허용 목록에 있는 사람, 또는 로그인 정보가 없는 로컬 실행)에만 결혼 준비,
    그 밖에는 경매 재개발. 허용 목록을 설정하지 않은 배포 환경에서는 동료에게 결혼 준비가 첫 화면으로 뜨지 않게 한다."""
    access = wedding_access(email, allowed_csv)
    return "결혼 준비" if access == "allowed" or (access == "open" and not (email or "").strip()) else "경매 재개발"
