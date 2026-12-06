"""주간 실행이 끝난 뒤 결과를 점검하고 ntfy로 알린다. run_weekly.sh가 부른다.

실패로 보는 경우: 단계의 종료코드가 0이 아님 / 이번 실행에서 새 결과 엑셀이 없음 / 수집 대상 구의 파일이 없음 /
로그에 Traceback이 있음. 정상이면 건수 요약을 낮은 우선순위로 보낸다(NOTIFY_SUCCESS=0이면 생략).
사용: python weekly_report.py --start <시작 epoch초> --log collect.log --rc stage_notice=0 sa_collect=0 web_publish=0
"""
from __future__ import annotations

import argparse
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent


def problems(start: float, rc: dict, log_text: str, districts: list, input_dir: Path, out_dir: Path) -> list:
    """실패 항목 목록. 비어 있으면 정상."""
    out = []
    for step, code in rc.items():
        if code != 0:
            out.append(f"{step} 종료코드 {code}")
    if "Traceback" in log_text:
        out.append("로그에 오류(Traceback)가 있음")
    if "업로드 실패" in log_text:
        out.append("웹 업로드 일부 실패")
    fresh = [p for p in out_dir.glob("재개발매칭_*.xlsx") if p.stat().st_mtime >= start] if out_dir.exists() else []
    if not fresh:
        out.append("이번 실행에서 새 결과 엑셀이 만들어지지 않음")
    # 매칭이 끝나면 입력 파일이 하위 폴더(처리완료)로 옮겨지므로 하위까지 찾는다
    got = {p.name.split("_")[1] for p in input_dir.rglob("speed_*.html") if p.stat().st_mtime >= start} if input_dir.exists() else set()
    missing = [d for d in districts if d not in got]
    if missing:
        out.append("수집 누락 구: " + ", ".join(missing))
    return out


def summary(out_dir: Path, start: float) -> str:
    import pandas as pd
    fresh = sorted(p for p in out_dir.glob("재개발매칭_*.xlsx") if p.stat().st_mtime >= start)
    if not fresh:
        return ""
    df = pd.read_excel(fresh[-1], sheet_name="전체")
    ok = df["입주권단계"].isin(["A", "B", "C"]) & df["판정"].isin(["구역안", "구역걸침"])
    new = int((df["신규"].astype(str) == "신규").sum()) if "신규" in df.columns else 0
    return f"{len(df)}건 수집, 입주권 가능(A·B·C) {int(ok.sum())}건, 신규 {new}건"


def main():
    from dotenv import load_dotenv
    from match_auctions import load_config
    for name in (".env.normal", ".env.credential"):
        load_dotenv(ROOT / name)
    ap = argparse.ArgumentParser()
    ap.add_argument("--start", type=float, required=True)
    ap.add_argument("--log", default=str(ROOT / "collect.log"))
    ap.add_argument("--rc", nargs="*", default=[], help="단계=종료코드")
    a = ap.parse_args()
    rc = {k: int(v) for k, v in (x.split("=", 1) for x in a.rc)}
    cfg = load_config()
    log = Path(a.log)
    text = log.read_text(encoding="utf-8", errors="replace") if log.exists() else ""
    marker = text.rfind("주간 실행 시작")  # 이번 실행 구간만
    text = text[marker:] if marker >= 0 else text
    probs = problems(a.start, rc, text, cfg["districts"], cfg["input"], cfg["output"])
    import notify
    if probs:
        msg = "; ".join(probs) + " (자세한 내용: collect.log)"
        print("실패:", msg)
        notify.send("주간 실행 실패", msg, priority="high", tags="warning")
        return 1
    msg = summary(cfg["output"], a.start) or "정상 종료"
    print("정상:", msg)
    if os.getenv("NOTIFY_SUCCESS", "1") == "1":
        notify.send("주간 실행 완료", msg, priority="low", tags="white_check_mark")
    return 0


if __name__ == "__main__":
    sys.exit(main())
