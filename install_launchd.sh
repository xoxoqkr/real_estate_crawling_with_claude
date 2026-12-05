#!/bin/bash
# 맥에서 run_weekly.sh를 매주 월요일 09:00에 실행하도록 launchd에 등록합니다.
#   ./install_launchd.sh            등록 (다시 실행하면 갱신)
#   ./install_launchd.sh --remove   해제
#   ./install_launchd.sh --run-now  지금 한 번 실행해 봄
set -e
cd "$(dirname "$0")"
PROJECT="$(pwd)"
LABEL=com.realestate.weekly
DEST="$HOME/Library/LaunchAgents/$LABEL.plist"
DOMAIN="gui/$(id -u)"

case "${1:-}" in
  --remove)
    launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
    rm -f "$DEST"; echo "해제했습니다."; exit 0 ;;
  --run-now)
    launchctl kickstart -k "$DOMAIN/$LABEL"; echo "실행을 시작했습니다. 로그: $PROJECT/collect.log"; exit 0 ;;
esac

[ -x .venv/bin/python ] || { echo ".venv가 없습니다. python3 -m venv .venv && .venv/bin/pip install -r requirements.txt"; exit 1; }
[ -f .env.credential ] || { echo ".env.credential이 없습니다."; exit 1; }
if ! grep -qE '^VWORLD_KEY=.+' .env.credential; then
  echo "경고: .env.credential의 VWORLD_KEY가 비어 있습니다. 새 물건의 좌표 변환이 실패합니다. 키를 채운 뒤 쓰세요."
fi

mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"
sed -e "s|@PROJECT@|$PROJECT|g" -e "s|@HOME@|$HOME|g" launchd/$LABEL.plist.template > "$DEST"
plutil -lint "$DEST" >/dev/null
launchctl bootout "$DOMAIN/$LABEL" 2>/dev/null || true
launchctl bootstrap "$DOMAIN" "$DEST"
echo "등록했습니다: 매주 월요일 09:00 ($DEST)"
launchctl print "$DOMAIN/$LABEL" | grep -E "state|path|run interval|calendar" | head -5
