"""최신 매칭 결과(엑셀 '전체' 시트)를 웹 저장소(Supabase)에 올립니다. 주간 실행 끝에 부릅니다.

환경변수(.env.credential): SUPABASE_URL, SUPABASE_KEY. 없으면 로컬 파일(data/state/web_local.json)에 씁니다.
사용: python web_publish.py [엑셀경로]
"""
from __future__ import annotations

import os
import sys
from pathlib import Path

import pandas as pd

sys.path.insert(0, str(Path(__file__).resolve().parent / "web"))
from webstore import make_store  # noqa: E402

KEEP_SHEET = "전체"


def latest_excel(out_dir: Path) -> Path:
    files = sorted(out_dir.glob("재개발매칭_*.xlsx"))
    if not files:
        raise SystemExit(f"{out_dir}에 재개발매칭_*.xlsx가 없습니다.")
    return files[-1]


def main():
    from dotenv import load_dotenv
    for name in (".env.normal", ".env.credential"):
        load_dotenv(Path(__file__).resolve().parent / name)
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else latest_excel(Path(__file__).resolve().parent / "data" / "output")
    df = pd.read_excel(path, sheet_name=KEEP_SHEET)
    df = df.drop(columns=[c for c in ("원본파일", "구역속성", "지오코딩주소") if c in df.columns])
    store = make_store(None, os.environ)
    n = store.replace_auctions(df, batch=path.stem)
    print(f"{path.name}: {n}건을 {type(store).__name__}에 올렸습니다.")
    try:  # 정비구역 폴리곤은 지도 보조 자료라 실패해도 물건 업로드는 이미 끝났다
        from web_zones import build_zone_records
        root = Path(__file__).resolve().parent
        zones = build_zone_records(df, root / "data" / "zones", root / "data" / "zone_stage.csv")
        print(f"정비구역 {store.replace_zones(zones, batch=path.stem)}개를 올렸습니다.")
    except Exception as e:  # noqa: BLE001
        print(f"정비구역 폴리곤 업로드 실패(물건 데이터는 올라감): {type(e).__name__}: {e}")


if __name__ == "__main__":
    main()
