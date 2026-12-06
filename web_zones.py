"""웹 지도에 그릴 정비구역 폴리곤을 만든다 (주간 업로드 때 web_publish.py가 부름).

전체 3,600여 개 구역(약 4MB) 대신, 관련 물건(구역안·걸침·경계근접) 300m 안에 있는 구역만 단순화해서 보낸다(약 0.5MB).
"""
from __future__ import annotations

from pathlib import Path

import geopandas as gpd
import pandas as pd

import stage as st
from zones import METRIC_CRS, load_zones

NEAR_M = 300
SIMPLIFY_M = 3


def build_zone_records(df: pd.DataFrame, zone_dir: Path, stage_file: Path, zone_crs="EPSG:5186",
                       type_prefixes="UQ12,UQ18,UQ51,UQ64") -> list:
    """df: 업로드할 결과표(경도·위도·판정·구). 반환: [{key, name, stage, tier, kind, geometry(GeoJSON dict)}]"""
    pts = df.dropna(subset=["경도", "위도"])
    pts = pts[pts["판정"].astype(str) != "해당없음"]
    if pts.empty:
        return []
    zones = load_zones(zone_dir, zone_crs, type_prefixes)
    pg = gpd.GeoDataFrame(pts[["구"]].reset_index(drop=True),
                          geometry=gpd.points_from_xy(pts["경도"].values, pts["위도"].values), crs="EPSG:4326").to_crs(METRIC_CRS)
    near = gpd.GeoDataFrame(geometry=pg.geometry.buffer(NEAR_M), crs=METRIC_CRS)
    sel = zones[zones.geometry.intersects(near.union_all() if hasattr(near, "union_all") else near.unary_union)].copy()
    if sel.empty:
        return []
    # 구역이 속한 구: 구역과 겹치는 점들의 구 중 가장 많은 것 (키워드 매칭을 같은 구 행으로 좁히기 위함)
    sel = sel.reset_index(drop=True)
    joined = gpd.sjoin(pg, sel[["geometry"]], how="inner", predicate="dwithin", distance=NEAR_M)
    gu_of = joined.groupby("index_right")["구"].agg(lambda s: s.value_counts().index[0]).to_dict()
    rows = st.load_stage_table(stage_file)
    out = []
    for i, r in sel.iterrows():
        stage, date, kind = st.lookup(r["구역명"], rows, gu_of.get(i))
        if stage and "재건축" in kind:
            tier = st.REBUILD
        elif stage and st.OTHER_KIND.search(kind):
            tier = st.OTHER
        elif stage:
            tier = st.tier_of(stage)
        elif st.is_district_face_only(r["구역명"]):
            tier = st.DISTRICT_FACE
        else:
            tier = st.OTHER if st.OTHER_PATTERN.search(str(r["구역명"])) else st.UNKNOWN
        geom = gpd.GeoSeries([r.geometry], crs=METRIC_CRS).simplify(SIMPLIFY_M).to_crs(4326).iloc[0]
        out.append({"key": f"{r['구역출처']}:{i}", "name": r["구역명"], "stage": stage or "", "stage_date": date, "tier": tier,
                    "kind": kind, "gu": gu_of.get(i, ""), "geometry": geom.__geo_interface__})
    return out
