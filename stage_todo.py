"""사업단계를 못 찾은 구역('단계미확인')을 모아 확인할 일 목록으로 만든다.

최신 결과 엑셀의 구역안·구역걸침 물건 중 입주권단계가 단계미확인인 구역을 구역별로 묶어, 무엇을 어디서 확인할지 적는다.
확인한 결과는 data/zone_stage.csv에 한 줄 추가하면 다음 실행부터 반영된다(자치구, 구역키워드, 단계, 확인일, 출처 '수동').
사용: python stage_todo.py  →  data/output/단계미확인_구역.csv
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent


def categorize(name: str) -> tuple:
    """(분류, 확인 방법)"""
    n = str(name)
    years = [int(y) for y in re.findall(r"고시 ?(\d{4})", n)]
    if "재정비촉진지구" in n or "재정비 촉진지구" in n or "관리지역" in n:
        return ("지구 전체 면", "지구 안 개별 구역과 겹친 것이 아니라 지구 면에만 걸린 물건. 개별 구역 안인지 확인하고, 아니면 제외 검토")
    if re.match(r"\(이름 없음\)", n) and "/" not in n:
        m = re.search(r"고시 (\d{4}-\d+)", n)
        return ("이름 없음(고시번호)", f"구청 고시공고에서 제{m.group(1) if m else ''}호 검색 → 구역명·단계 확인")
    if years and max(years) < 2010:
        return ("오래된 구역", "고시가 2010년 이전. 이미 준공·이전고시된 곳일 수 있음 → 구청·정비사업 정보몽땅에서 현재 상태 확인")
    return ("구역명 있음", "구역명으로 구청 고시공고·서울시 정비사업 추진현황에서 단계 확인")


def build(df: pd.DataFrame) -> pd.DataFrame:
    u = df[(df["입주권단계"] == "단계미확인") & df["판정"].isin(["구역안", "구역걸침"])]
    if u.empty:
        return pd.DataFrame(columns=["구", "구역명", "물건수", "분류", "확인방법", "사건번호"])
    g = u.groupby(["구", "구역명"]).agg(물건수=("key", "size"), 사건번호=("사건번호", lambda s: ", ".join(list(s)[:3]))).reset_index()
    cat = g["구역명"].map(categorize)
    g["분류"], g["확인방법"] = [c[0] for c in cat], [c[1] for c in cat]
    return g.sort_values(["분류", "물건수"], ascending=[True, False])[["구", "구역명", "물건수", "분류", "확인방법", "사건번호"]]


def main():
    out_dir = ROOT / "data" / "output"
    files = sorted(out_dir.glob("재개발매칭_*.xlsx"))
    if not files:
        raise SystemExit("결과 엑셀이 없습니다.")
    import stage
    df = pd.read_excel(files[-1], sheet_name="전체")
    # 단계 규칙을 고친 뒤 다시 매겨 본다 (매칭은 다시 하지 않음)
    df = stage.attach(df.drop(columns=[c for c in ("사업단계", "단계확인일", "입주권단계") if c in df.columns]), ROOT / "data" / "zone_stage.csv")
    todo = build(df)
    path = out_dir / "단계미확인_구역.csv"
    todo.to_csv(path, index=False, encoding="utf-8-sig")
    print(f"단계미확인 구역 {len(todo)}곳, 물건 {int(todo['물건수'].sum()) if len(todo) else 0}건 → {path}")
    print(todo.groupby("분류")["물건수"].agg(["count", "sum"]).to_string())


if __name__ == "__main__":
    sys.exit(main())
