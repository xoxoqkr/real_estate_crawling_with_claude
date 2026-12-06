#!/bin/bash
# 구청 고시로 사업 단계 최신화 → 스피드옥션 수집 + 정비구역 매칭을 한 번 실행합니다. (run_weekly.bat의 맥 버전)
# launchd가 매주 월요일에 부릅니다: ./install_launchd.sh
cd "$(dirname "$0")" || exit 1
if [ -x .venv/bin/python ]; then PY=.venv/bin/python; else PY=python3; fi
export PYTHONIOENCODING=utf-8
{
  echo "=== $(date '+%Y-%m-%d %H:%M:%S') 주간 실행 시작"
  $PY stage_notice.py;  echo "--- stage_notice 종료코드 $?"
  $PY sa_collect.py;    echo "--- sa_collect 종료코드 $?"
  $PY web_publish.py;   echo "--- web_publish 종료코드 $?"
  echo "=== $(date '+%Y-%m-%d %H:%M:%S') 주간 실행 끝"
} >> collect.log 2>&1
