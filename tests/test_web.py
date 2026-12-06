"""웹 화면의 저장소·필터 로직 (Streamlit 없이)."""
import json
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "web"))
import webstore as ws  # noqa: E402
import weblogic as wl  # noqa: E402


def sample():
    return pd.DataFrame([
        {"key": "a|1", "구": "관악구", "판정": "구역안", "입주권단계": "A", "신규": "신규", "소재지": "서울 관악구 봉천동 1", "구역명": "봉천4",
         "사건번호": "2026타경1", "특수조건": "", "최저가": 100, "매각기일": "2026-12-10", "경도": 126.9, "위도": 37.4},
        {"key": "b|1", "구": "동작구", "판정": "경계근접(<50m)", "입주권단계": "단계미확인", "신규": "", "소재지": "서울 동작구 상도동 2", "구역명": "상도15",
         "사건번호": "2026타경2", "특수조건": "선순위임차권", "최저가": 500, "매각기일": "2026-12-20", "경도": float("nan"), "위도": float("nan")},
        {"key": "c|1", "구": "관악구", "판정": "해당없음", "입주권단계": "재개발외", "신규": "", "소재지": "서울 관악구 신림동 3", "구역명": "",
         "사건번호": "2026타경3", "특수조건": "", "최저가": 900, "매각기일": "2026-12-30", "경도": 126.95, "위도": 37.48},
    ])


def test_to_records_cleans_nan_and_numpy():
    recs = ws.to_records(sample())
    assert recs[1]["경도"] is None and isinstance(recs[0]["최저가"], int)
    json.dumps(recs)  # JSON 직렬화 가능


def test_local_store_roundtrip_and_reviews(tmp_path):
    st = ws.LocalStore(tmp_path / "s.json")
    assert st.replace_auctions(sample(), "b1") == 3
    assert len(st.load_auctions()) == 3 and st.load_reviews() == {}
    st.save_review("a|1", "확인 완료", "현장 확인", "me@x")
    st.replace_auctions(sample().iloc[:2], "b2")  # 다음 주 결과에서 한 건이 빠져도
    r = st.load_reviews()["a|1"]
    assert r["status"] == "확인 완료" and r["memo"] == "현장 확인" and r["updated_by"] == "me@x"  # 상태는 유지
    assert len(st.load_auctions()) == 2


def test_make_store_picks_backend(tmp_path):
    assert isinstance(ws.make_store({}, {}, tmp_path / "x.json"), ws.LocalStore)
    s = ws.make_store({"SUPABASE_URL": "https://p.supabase.co", "SUPABASE_KEY": "k"}, {})
    assert isinstance(s, ws.SupabaseStore) and s.base == "https://p.supabase.co/rest/v1"


class _R:
    def __init__(self, data=None):
        self.data = data or []

    def raise_for_status(self):
        pass

    def json(self):
        return self.data


class _Sess:
    def __init__(self):
        self.calls = []

    def post(self, url, **kw):
        self.calls.append(("POST", url, kw))
        return _R()

    def delete(self, url, **kw):
        self.calls.append(("DELETE", url, kw))
        return _R()

    def get(self, url, **kw):
        self.calls.append(("GET", url, kw))
        return _R([{"data": {"key": "a"}}])


def test_supabase_replace_upserts_then_deletes_old_batch():
    sess = _Sess()
    st = ws.SupabaseStore("https://p.supabase.co", "KEY", session=sess)
    assert st.replace_auctions(sample(), "2026w49") == 3
    assert [c[0] for c in sess.calls] == ["POST", "DELETE"]
    post, delete = sess.calls
    assert post[2]["params"] == {"on_conflict": "key"} and post[2]["json"][0]["batch"] == "2026w49"
    assert delete[2]["params"] == {"batch": "neq.2026w49"}  # 이번 회차가 아닌 행만 삭제
    assert delete[2]["headers"]["apikey"] == "KEY"
    st.save_review("a|1", "제외", "", "me")
    assert sess.calls[-1][1].endswith("/reviews") and sess.calls[-1][2]["json"]["status"] == "제외"
    assert list(st.load_auctions()["key"]) == ["a"]


def test_prepare_merge_and_filters():
    df = wl.merge_reviews(wl.prepare(sample()), {"a|1": {"status": "제외", "memo": "소유자 불명", "updated_by": "me"}})
    assert df.loc[df.key == "a|1", "상태"].iloc[0] == "제외" and df.loc[df.key == "b|1", "상태"].iloc[0] == "미확인"
    assert set(wl.apply_filters(df, verdicts=["경계근접*"]).key) == {"b|1"}  # 접두 일치
    assert set(wl.apply_filters(df, gus=["관악구"], statuses=["미확인", "확인 완료"]).key) == {"c|1"}
    assert set(wl.apply_filters(df, stages=["A", "단계미확인"]).key) == {"a|1", "b|1"}
    assert set(wl.apply_filters(df, only_new=True).key) == {"a|1"}
    assert set(wl.apply_filters(df, text="소유자").key) == {"a|1"}  # 메모도 검색
    assert set(wl.apply_filters(df, date_range=("2026-12-15", "2026-12-31")).key) == {"b|1", "c|1"}
    assert set(wl.apply_filters(df, max_price=500).key) == {"a|1", "b|1"}


def test_map_points_skip_missing_coords_and_gray_excluded():
    df = wl.merge_reviews(wl.prepare(sample()), {"a|1": {"status": "제외"}})
    pts = wl.map_points(df, selected_key="c|1")
    assert set(pts.key) == {"a|1", "c|1"}  # 좌표 없는 b는 제외
    assert pts.loc[pts.key == "a|1", "color"].iloc[0] == list(wl.GRAY)
    assert pts.loc[pts.key == "c|1", "radius"].iloc[0] > pts.loc[pts.key == "a|1", "radius"].iloc[0]


def test_zone_geojson_colors_and_filter():
    zs = [{"key": "z1", "name": "상도15", "tier": "A", "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}},
          {"key": "z2", "name": "x", "tier": "재건축", "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}}]
    gj = wl.zone_geojson(zs)
    assert gj["type"] == "FeatureCollection" and len(gj["features"]) == 2
    assert gj["features"][0]["properties"]["color"] == list(wl.STAGE_COLORS["A"])
    assert len(wl.zone_geojson(zs, tiers=["A"])["features"]) == 1


def test_local_store_zones_and_missing_zones_table(tmp_path):
    st = ws.LocalStore(tmp_path / "s.json")
    assert st.load_zones() == []
    assert st.replace_zones([{"key": "z1"}], "b1") == 1 and st.load_zones() == [{"key": "z1"}]

    class Boom(_Sess):
        def get(self, url, **kw):
            raise RuntimeError("404 zones 없음")
    assert ws.SupabaseStore("https://p.supabase.co", "K", session=Boom()).load_zones() == []  # 표가 없어도 앱은 뜬다


def test_is_mobile_detects_phones_not_ipad():
    iphone = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    android = "Mozilla/5.0 (Linux; Android 14; SM-S918N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Mobile Safari/537.36"
    ipad = "Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1"
    mac = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15"
    assert wl.is_mobile(iphone) and wl.is_mobile(android)
    assert not wl.is_mobile(ipad) and not wl.is_mobile(mac) and not wl.is_mobile("") and not wl.is_mobile(None)


def test_batch_time_and_latest_batch(tmp_path):
    assert wl.batch_time("재개발매칭_20261205_2322").strftime("%Y-%m-%d %H:%M") == "2026-12-05 23:22"
    assert wl.batch_time("") is None and wl.batch_time("abc") is None and wl.batch_time("x_20261399_9999") is None
    st = ws.LocalStore(tmp_path / "s.json")
    assert st.latest_batch() == ""
    st.replace_auctions(sample(), "재개발매칭_20261205_2322")
    assert st.latest_batch() == "재개발매칭_20261205_2322"


def test_zone_info_text_and_properties_in_geojson():
    z = {"key": "z", "name": "상도15구역", "tier": "정비구역지정", "stage": "정비구역지정", "stage_date": "2026-11-26",
         "kind": "주택정비형 재개발", "gu": "동작구", "geometry": {"type": "Polygon", "coordinates": [[[0, 0], [1, 0], [1, 1], [0, 0]]]}}
    props = wl.zone_geojson([z])["features"][0]["properties"]
    assert props["stage_date"] == "2026-11-26" and props["gu"] == "동작구"
    text = wl.zone_info(props)
    assert "상도15구역" in text and "2026-11-26" in text and "주택정비형 재개발" in text and "동작구" in text
    assert "단계 정보 없음" in wl.zone_info({"name": "x", "tier": "단계미확인"})


def test_same_zone_and_compare_summary():
    base = {"판정": "구역안", "구역명": "봉천4", "최저가": 1}
    rows = [dict(base, key="k1", **{"대지평당최저가(만원)": 300.0}), dict(base, key="k2", **{"대지평당최저가(만원)": 100.0}),
            dict(base, key="k3", **{"대지평당최저가(만원)": 200.0}), dict(base, key="k4", **{"대지평당최저가(만원)": None}),
            dict(base, key="x1", **{"대지평당최저가(만원)": 5.0}, 판정="해당없음"),
            dict(base, key="y1", **{"대지평당최저가(만원)": 5.0}, 구역명="신림7"),
            dict(base, key="z1", **{"대지평당최저가(만원)": 5.0}, 구역명="")]
    df = wl.prepare(pd.DataFrame(rows))
    sel = df[df.key == "k1"].iloc[0]
    g = wl.same_zone(df, sel)
    assert list(g.key) == ["k2", "k3", "k1", "k4"]  # 같은 구역만, 싼 순, 값 없는 건 맨 뒤
    sm = wl.compare_summary(g, "k1")
    assert sm["count"] == 4 and sm["rank"] == 3 and sm["median"] == 200.0 and sm["mine"] == 300.0
    assert wl.compare_summary(g, "k4")["rank"] is None
    assert wl.same_zone(df, df[df.key == "z1"].iloc[0]).empty  # 구역명이 없으면 비교하지 않음
