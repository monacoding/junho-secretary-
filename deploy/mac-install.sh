#!/bin/bash
# macOS 에서 junho(한준호) 봇을 백그라운드 상시 실행으로 등록한다.
#  - 로그인 시 자동 시작 (RunAtLoad)
#  - 꺼지면 자동 재시작 (KeepAlive)
#  - 절전은 ~/.config/mac-server-mode (뚜껑 닫힘 10분 후 잠자기) 가 담당
#
# 사용: bash deploy/mac-install.sh             # 기본: claude-telegram (비서 봇 한준호)
#       BOT=coupang-telegram bash deploy/mac-install.sh  # 쿠팡 텔레그램 봇으로 등록
set -e

DIR="$(cd "$(dirname "$0")/.." && pwd)"        # 프로젝트 루트
NODE="$(command -v node)"
GROK="$(command -v grok || true)"
[ -z "$GROK" ] && [ -x "$HOME/.grok/bin/grok" ] && GROK="$HOME/.grok/bin/grok"
CLAUDE="$(command -v claude || true)"
ENTRY="${BOT:-claude-telegram}"                  # claude-telegram | coupang-telegram | coupang-bot
LABEL="com.junho.${ENTRY}"
PLIST="$HOME/Library/LaunchAgents/${LABEL}.plist"
LOG="$HOME/Library/Logs/junho-${ENTRY}.log"

if [ -z "$NODE" ]; then
  echo "❌ node 를 찾을 수 없습니다. Node.js(20+)를 먼저 설치하세요."; exit 1
fi
if [ -z "$GROK" ]; then
  echo "⚠️  'grok' CLI 를 PATH 에서 못 찾았습니다. 텔레그램 릴레이에 grok 이 필요해요."
  echo "    grok 설치 후 다시 실행하거나, .env 에 GROK_BIN=/grok/절대경로 를 넣어주세요."
fi
if [ ! -f "$DIR/.env" ]; then
  echo "⚠️  $DIR/.env 가 없습니다. 토큰을 먼저 설정하세요 (cp .env.example .env)."
fi

# grok/claude 가 있는 디렉터리도 PATH 에 넣는다. launchd 는 login PATH 를 안 물려받아서
# homebrew 경로만 넣어두면 봇이 통째로 먹통이 된다.
EXTRA_DIR=""
[ -n "$GROK" ] && EXTRA_DIR="${EXTRA_DIR}:$(dirname "$GROK")"
[ -n "$CLAUDE" ] && EXTRA_DIR="${EXTRA_DIR}:$(dirname "$CLAUDE")"
EXTRA_DIR="${EXTRA_DIR}:$HOME/.grok/bin"

mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>${NODE}</string>
    <string>${DIR}/src/${ENTRY}.js</string>
  </array>
  <key>WorkingDirectory</key><string>${DIR}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$(dirname "$NODE")${EXTRA_DIR}</string>
    <key>GROK_BIN</key><string>${GROK}</string>
    <key>LLM_PROVIDER</key><string>grok</string>
  </dict>
  <key>RunAtLoad</key><true/>
  <key>KeepAlive</key><true/>
  <key>StandardOutPath</key><string>${LOG}</string>
  <key>StandardErrorPath</key><string>${LOG}</string>
</dict>
</plist>
EOF

launchctl unload "$PLIST" 2>/dev/null || true
launchctl load "$PLIST"

echo "✅ 등록 완료: ${LABEL}"
echo "   실행: ${ENTRY}.js (자동 시작 + 자동 재시작)"
echo "   로그: tail -f \"$LOG\""
echo "   끄기: bash deploy/mac-uninstall.sh${BOT:+ (BOT=$BOT)}"
echo
echo "ℹ️  절전 정책: ~/.config/mac-server-mode/install-lid-sleep.sh"
echo "    → 뚜껑 닫힘 10분 후 잠자기, 잠자기 중 WiFi/셀룰러 유지"
