"""웹 화면의 저장소: 경매 물건(주간 결과)과 검토 상태(여럿이 함께 쓰는 값).

두 가지 백엔드
  SupabaseStore  Supabase(PostgREST) 표 두 개 auctions, reviews. 배포용. 표준 라이브러리 외에 requests만 쓴다.
  LocalStore     JSON 파일 하나. 로컬 실행과 테스트용.
"""
from __future__ import annotations

import json
import math
from datetime import datetime, timezone
from pathlib import Path

import pandas as pd

STATUSES = ["미확인", "확인 완료", "검토 불필요", "제외"]  # '미확인'은 저장하지 않는 기본값
PAGE = 1000


def now_iso() -> str:
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _clean(v):
    if isinstance(v, (pd.Timestamp, datetime)):
        return None if pd.isna(v) else v.strftime("%Y-%m-%d")
    if hasattr(v, "item"):  # numpy 스칼라
        v = v.item()
    if isinstance(v, float) and (math.isnan(v) or math.isinf(v)):
        return None
    if v is pd.NaT:
        return None
    return v


def to_records(df: pd.DataFrame) -> list:
    """DataFrame을 JSON으로 보낼 수 있는 dict 목록으로 (NaN은 None, 날짜는 문자열)."""
    return [{str(k): _clean(v) for k, v in rec.items()} for rec in df.to_dict("records")]


class LocalStore:
    def __init__(self, path):
        self.path = Path(path)

    def _read(self) -> dict:
        if self.path.exists():
            return json.loads(self.path.read_text(encoding="utf-8"))
        return {"auctions": {}, "reviews": {}, "batch": ""}

    def _write(self, d: dict):
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self.path.write_text(json.dumps(d, ensure_ascii=False), encoding="utf-8")

    def replace_auctions(self, df: pd.DataFrame, batch: str) -> int:
        d = self._read()
        d["auctions"] = {r["key"]: r for r in to_records(df)}
        d["batch"] = batch
        self._write(d)
        return len(d["auctions"])

    def load_auctions(self) -> pd.DataFrame:
        return pd.DataFrame(list(self._read()["auctions"].values()))

    def replace_zones(self, zones: list, batch: str) -> int:
        d = self._read()
        d["zones"] = zones
        self._write(d)
        return len(zones)

    def load_zones(self) -> list:
        return self._read().get("zones", [])

    def latest_batch(self) -> str:
        return self._read().get("batch", "")

    def load_reviews(self) -> dict:
        return self._read()["reviews"]

    def save_review(self, key: str, status: str, memo: str, by: str):
        d = self._read()
        d["reviews"][key] = {"key": key, "status": status, "memo": memo, "updated_by": by, "updated_at": now_iso()}
        self._write(d)


class SupabaseStore:
    """표 만들기 SQL은 docs/웹_배포.md 참고."""

    def __init__(self, url: str, key: str, session=None):
        import requests
        self.base = url.rstrip("/") + "/rest/v1"
        self.s = session or requests.Session()
        self.h = {"apikey": key, "Authorization": f"Bearer {key}"}

    def _get_all(self, table: str, select: str = "*") -> list:
        rows, start = [], 0
        while True:
            r = self.s.get(f"{self.base}/{table}", params={"select": select},
                           headers={**self.h, "Range-Unit": "items", "Range": f"{start}-{start + PAGE - 1}"}, timeout=60)
            r.raise_for_status()
            part = r.json()
            rows += part
            if len(part) < PAGE:
                return rows
            start += PAGE

    def _replace(self, table: str, recs: list, batch: str) -> int:
        rows = [{"key": r["key"], "batch": batch, "data": r} for r in recs]
        for i in range(0, len(rows), 200):
            r = self.s.post(f"{self.base}/{table}", params={"on_conflict": "key"}, json=rows[i:i + 200], timeout=120,
                            headers={**self.h, "Prefer": "resolution=merge-duplicates,return=minimal"})
            r.raise_for_status()
        # 이번 회차에 없는 행(낙찰·취하 등)은 지운다. 검토 상태(reviews)는 그대로 남는다
        r = self.s.delete(f"{self.base}/{table}", params={"batch": f"neq.{batch}"}, headers=self.h, timeout=60)
        r.raise_for_status()
        return len(rows)

    def replace_auctions(self, df: pd.DataFrame, batch: str) -> int:
        return self._replace("auctions", to_records(df), batch)

    def replace_zones(self, zones: list, batch: str) -> int:
        return self._replace("zones", [{**z, "key": z["key"]} for z in zones], batch)

    def latest_batch(self) -> str:
        try:
            r = self.s.get(f"{self.base}/auctions", params={"select": "batch", "limit": 1}, headers=self.h, timeout=30)
            r.raise_for_status()
            rows = r.json()
            return rows[0]["batch"] if rows else ""
        except Exception:  # noqa: BLE001
            return ""

    def load_zones(self) -> list:
        try:
            return [r["data"] for r in self._get_all("zones", "data")]
        except Exception:  # noqa: BLE001  zones 표를 아직 안 만들었으면 폴리곤 없이 보여 준다
            return []

    def load_auctions(self) -> pd.DataFrame:
        return pd.DataFrame([r["data"] for r in self._get_all("auctions", "data")])

    def load_reviews(self) -> dict:
        return {r["key"]: r for r in self._get_all("reviews")}

    def save_review(self, key: str, status: str, memo: str, by: str):
        row = {"key": key, "status": status, "memo": memo, "updated_by": by, "updated_at": now_iso()}
        r = self.s.post(f"{self.base}/reviews", params={"on_conflict": "key"}, json=row, timeout=30,
                        headers={**self.h, "Prefer": "resolution=merge-duplicates,return=minimal"})
        r.raise_for_status()


def make_store(secrets=None, env=None, local_path="data/state/web_local.json"):
    """secrets(Streamlit) 또는 환경변수에 SUPABASE_URL/SUPABASE_KEY가 있으면 Supabase, 없으면 로컬 파일."""
    env = env or {}
    get = (lambda k: (secrets or {}).get(k) or env.get(k))
    url, key = get("SUPABASE_URL"), get("SUPABASE_KEY")
    return SupabaseStore(url, key) if url and key else LocalStore(local_path)
