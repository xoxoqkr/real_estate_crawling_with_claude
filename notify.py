"""ntfy 푸시 알림. .env.credential의 NTFY_TOPIC(추측하기 어려운 비밀 이름)으로 보낸다. 없으면 보내지 않는다.

보내는 내용은 단계 이름·건수 같은 상태 문구뿐이다(주소·사건번호 등은 보내지 않는다).
폰에 ntfy 앱을 설치하고 같은 주제를 구독하면 받는다. 사용: python notify.py "제목" "내용" [--priority high]
"""
from __future__ import annotations

import os
import sys

NTFY_URL = "https://ntfy.sh/"


def send(title: str, message: str, priority: str = "default", tags: str = "", session=None) -> bool:
    """보냈으면 True. 주제가 없거나 실패하면 False (알림 실패가 주간 실행을 막지 않도록 예외는 삼킨다)."""
    topic = os.getenv("NTFY_TOPIC", "").strip()
    if not topic:
        print("NTFY_TOPIC이 없어 알림을 보내지 않습니다.")
        return False
    body = {"topic": topic, "title": title, "message": message, "priority": {"min": 1, "low": 2, "default": 3, "high": 4, "max": 5}.get(priority, 3)}
    if tags:
        body["tags"] = [t.strip() for t in tags.split(",") if t.strip()]
    try:
        import requests
        r = (session or requests).post(NTFY_URL, json=body, timeout=15)
        r.raise_for_status()
        return True
    except Exception as e:  # noqa: BLE001
        print(f"알림 전송 실패: {type(e).__name__}: {e}")
        return False


def main():
    from pathlib import Path
    from dotenv import load_dotenv
    load_dotenv(Path(__file__).resolve().parent / ".env.credential")
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    pr = sys.argv[sys.argv.index("--priority") + 1] if "--priority" in sys.argv else "default"
    args = [a for a in args if a != pr]
    if len(args) < 2:
        raise SystemExit('사용: python notify.py "제목" "내용" [--priority high]')
    print("보냄" if send(args[0], args[1], pr) else "못 보냄")


if __name__ == "__main__":
    main()
