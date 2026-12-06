"""웹 화면의 순수 로직(필터, 상태 합치기, 색). Streamlit 없이 테스트한다."""
from __future__ import annotations

import re

import pandas as pd

from webstore import STATUSES

STAGE_COLORS = {  # 입주권단계 → RGB
    "A": (220, 38, 38), "B": (234, 138, 20), "C": (202, 168, 8),
    "단계미확인": (37, 99, 235), "지구면": (150, 150, 150), "재건축": (120, 120, 140), "재개발외": (150, 150, 150), "제외": (170, 170, 170),
}
DEFAULT_COLOR = (130, 130, 130)
GRAY = (190, 190, 190)
NUM_COLS = ["겹침%", "경계거리m", "대지권㎡", "대지권평", "전용㎡", "감정가", "최저가", "최저가율%", "대지평당최저가(만원)", "유찰수",
            "경도", "위도", "최근고시연도"]


def prepare(df: pd.DataFrame) -> pd.DataFrame:
    df = df.copy()
    for c in NUM_COLS:
        if c in df.columns:
            df[c] = pd.to_numeric(df[c], errors="coerce")
    for c in ("판정", "입주권단계", "구", "신규", "사업단계", "구역명", "소재지", "사건번호", "특수조건"):
        if c not in df.columns:
            df[c] = ""
        df[c] = df[c].fillna("").astype(str)
    if "매각기일" in df.columns:
        df["매각기일"] = pd.to_datetime(df["매각기일"], errors="coerce")
    return df


def merge_reviews(df: pd.DataFrame, reviews: dict) -> pd.DataFrame:
    df = df.copy()
    get = lambda k, f, d="": (reviews.get(k) or {}).get(f) or d
    df["상태"] = [get(k, "status", "미확인") for k in df["key"]]
    df["메모"] = [get(k, "memo") for k in df["key"]]
    df["수정자"] = [get(k, "updated_by") for k in df["key"]]
    df["수정시각"] = [get(k, "updated_at") for k in df["key"]]
    return df


def apply_filters(df, gus=None, verdicts=None, stages=None, statuses=None, only_new=False,
                  date_range=None, max_price=None, text="") -> pd.DataFrame:
    m = pd.Series(True, index=df.index)
    if gus:
        m &= df["구"].isin(gus)
    if verdicts:
        m &= df["판정"].apply(lambda v: any(v == x or (x.endswith("*") and v.startswith(x[:-1])) for x in verdicts))
    if stages:
        m &= df["입주권단계"].isin(stages)
    if statuses:
        m &= df["상태"].isin(statuses)
    if only_new:
        m &= df["신규"] == "신규"
    if date_range and len(date_range) == 2 and "매각기일" in df.columns:
        lo, hi = pd.Timestamp(date_range[0]), pd.Timestamp(date_range[1])
        m &= df["매각기일"].between(lo, hi) | df["매각기일"].isna()
    if max_price is not None and "최저가" in df.columns:
        m &= df["최저가"].isna() | (df["최저가"] <= max_price)
    if text:
        blob = (df["소재지"] + " " + df["구역명"] + " " + df["사건번호"] + " " + df["특수조건"] + " " + df["메모"]).str.lower()
        m &= blob.str.contains(text.strip().lower(), regex=False)
    return df[m]


def map_points(df: pd.DataFrame, selected_key=None) -> pd.DataFrame:
    """지도에 찍을 점. 제외 상태는 회색, 선택한 물건은 크게."""
    d = df.dropna(subset=["경도", "위도"]).copy()

    def color(r):
        if r["상태"] == "제외":
            return list(GRAY)
        return list(STAGE_COLORS.get(r["입주권단계"], DEFAULT_COLOR))

    d["color"] = d.apply(color, axis=1) if len(d) else []
    d["radius"] = [40 if k == selected_key else 18 for k in d["key"]]
    d["tip"] = (d["소재지"] + "\n" + d["구역명"].str.slice(0, 30) + "\n" + d["입주권단계"] + " · " + d["판정"]
                + " · " + d["상태"])
    return d


def zone_geojson(zones: list, tiers=None) -> dict:
    """정비구역 목록 → GeoJSON FeatureCollection. 단계(tier)별 색을 properties.color에 넣는다. tiers로 거를 수 있다."""
    feats = []
    for z in zones:
        if tiers and z.get("tier") not in tiers:
            continue
        feats.append({"type": "Feature", "geometry": z["geometry"],
                      "properties": {"name": z.get("name", ""), "tier": z.get("tier", ""), "stage": z.get("stage", ""),
                                     "stage_date": z.get("stage_date", ""), "kind": z.get("kind", ""), "gu": z.get("gu", ""),
                                     "color": list(STAGE_COLORS.get(z.get("tier"), DEFAULT_COLOR))}})
    return {"type": "FeatureCollection", "features": feats}


MOBILE_UA = re.compile(r"iPhone|iPod|Android.*Mobile|Mobile.*Safari|Windows Phone", re.I)
MOBILE_COLS = ["상태", "입주권단계", "소재지", "최저가", "매각기일"]  # 휴대폰 화면 폭에 맞춘 열


def is_mobile(user_agent) -> bool:
    """User-Agent로 휴대폰 여부. 아이패드는 데스크톱처럼 보고(iPadOS는 Macintosh로 위장), 화면 설정에서 바꿀 수 있게 한다."""
    return bool(user_agent) and bool(MOBILE_UA.search(user_agent)) and "iPad" not in user_agent


def batch_time(batch: str):
    """'재개발매칭_20261205_2322' → datetime. 못 읽으면 None."""
    m = re.search(r"(\d{8})_(\d{4})", batch or "")
    if not m:
        return None
    try:
        return pd.to_datetime(m.group(1) + m.group(2), format="%Y%m%d%H%M").to_pydatetime()
    except ValueError:
        return None


def zone_info(props: dict) -> str:
    """지도에서 누른 정비구역 한 곳의 설명(마크다운)."""
    stage = props.get("stage") or "단계 정보 없음"
    date = f" (확인 {props['stage_date']})" if props.get("stage_date") else ""
    kind = f" · {props['kind']}" if props.get("kind") else ""
    gu = f"{props['gu']} · " if props.get("gu") else ""
    return f"**{props.get('name', '')}**  \n{gu}입주권단계 **{props.get('tier', '')}** · 사업단계 {stage}{date}{kind}"


COMPARE_COLS = ["상태", "사건번호", "소재지", "용도", "대지권평", "최저가", "최저가율%", "대지평당최저가(만원)", "유찰수", "매각기일"]


def same_zone(df: pd.DataFrame, sel) -> pd.DataFrame:
    """선택한 물건과 같은 구역(구역명이 같고 비어 있지 않음)에 있는 모든 물건. 필터와 무관하게 전체에서 찾는다.
    판정이 해당없음인 물건은 제외하고, 대지평당최저가가 싼 순으로 정렬한다."""
    name = str(sel["구역명"]).strip()
    if not name:
        return df.iloc[0:0]
    d = df[(df["구역명"].str.strip() == name) & (df["판정"] != "해당없음")]
    return d.sort_values("대지평당최저가(만원)", na_position="last")


def compare_summary(group: pd.DataFrame, key) -> dict:
    """같은 구역 안에서 이 물건의 위치. rank는 대지평당최저가가 싼 순(1이 가장 쌈)."""
    p = pd.to_numeric(group["대지평당최저가(만원)"], errors="coerce")
    mine = p[group["key"] == key]
    if p.dropna().empty or mine.empty or pd.isna(mine.iloc[0]):
        return {"count": len(group), "median": None, "mine": None, "rank": None}
    return {"count": len(group), "median": float(p.median()), "mine": float(mine.iloc[0]),
            "rank": int((p.dropna() < mine.iloc[0]).sum()) + 1}
