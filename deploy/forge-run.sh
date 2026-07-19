#!/usr/bin/env bash
# 패턴포지 총괄 '한소연' 텔레그램 봇 실행 래퍼 — 같은 코드/두뇌를, 다른 봇 토큰·데이터폴더·페르소나로 기동.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

# 한소연 전용 비밀/설정은 .env.forge 에 둔다(형이 봇 토큰·chat id 채움). 없으면 안내 후 종료.
if [ ! -f "$ROOT/.env.forge" ]; then
  echo "❌ $ROOT/.env.forge 가 없어. .env.forge.example 을 복사해 봇 토큰을 채워줘:" >&2
  echo "   cp .env.forge.example .env.forge" >&2
  exit 1
fi

# .env.forge 를 프로세스 환경으로 로드 → config.js 가 .env 보다 이 값을 우선 사용(이미 있는 key 는 안 덮음).
set -a
# shellcheck disable=SC1090
. "$ROOT/.env.forge"
set +a

# 데이터·페르소나 격리 (지정 안 하면 기본값). 개인비서 대화/메모리/할일과 완전 분리.
export SECRETARY_DIR="${SECRETARY_DIR:-$ROOT/secretary-forge}"
export RELAY_PERSONA_FILE="${RELAY_PERSONA_FILE:-$ROOT/secretary-forge/PERSONA.md}"
# 개인 일정 기반 자동 브리핑은 회사봇엔 불필요 — 명시 안 하면 끈다.
export DAILY_BRIEF_TIME="${DAILY_BRIEF_TIME:-}"

echo "🏭 패턴포지 총괄 '한소연' 봇 기동 (SECRETARY_DIR=$SECRETARY_DIR)"
exec node "$ROOT/src/claude-telegram.js"
