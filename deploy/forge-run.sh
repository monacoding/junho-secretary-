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
export SECRETARY_DIR="${SECRETARY_DIR:-$HOME/soyeon}"
export RELAY_PERSONA_FILE="${RELAY_PERSONA_FILE:-$HOME/soyeon/PERSONA.md}"
# 부하 에이전트의 직속 상사(조직 총괄)를 한소연으로 — .env.forge 에 값이 없어도 보장.
export ORG_LEAD="${ORG_LEAD:-한소연}"
# 사용자(태형)를 부르는 호칭을 '오빠'로 — 한소연 봇의 하드코딩 문구가 '형' 대신 '오빠'로 나가게.
export USER_CALL="${USER_CALL:-오빠}"
# 봇 자신의 이름을 '한소연'으로 — 페르소나·프롬프트 자기지칭이 '한준호' 대신 '한소연'으로.
export BOT_NAME="${BOT_NAME:-한소연}"
# 한소연은 아직 클로드. 한준호 텔레그램만 그록으로 먼저 전환한다.
export LLM_PROVIDER="${LLM_PROVIDER:-claude}"
# 한소연 본인(릴레이·지휘자 분해/합성)은 fable 5 — 한준호(.env 의 grok)와 분리.
export CLAUDE_MODEL="${CLAUDE_MODEL:-claude-fable-5}"
# 부하 에이전트·익명 워커는 sonnet 유지.
export WORKER_MODEL="${WORKER_MODEL:-claude-sonnet-5}"
# 개인 일정 기반 자동 브리핑은 회사봇엔 불필요 — 명시 안 하면 끈다.
export DAILY_BRIEF_TIME="${DAILY_BRIEF_TIME:-}"

echo "🏭 패턴포지 총괄 '한소연' 봇 기동 (SECRETARY_DIR=$SECRETARY_DIR)"
exec node "$ROOT/src/claude-telegram.js"
