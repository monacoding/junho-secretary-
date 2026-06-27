#!/bin/bash
# macOS 에서 aithread 봇을 백그라운드 상시 실행으로 등록한다.
#  - 로그인 시 자동 시작 (RunAtLoad)
#  - 꺼지면 자동 재시작 (KeepAlive)
#  - 도는 동안 절전 방지 (caffeinate -i)
#
# 사용: bash deploy/mac-install.sh        # 기본: coupang-telegram (쿠팡 텔레그램 봇)
#       BOT=coupang bash deploy/mac-install.sh  # 쿠팡 자동 반복 봇으로 등록
set -e

DIR="$(cd "$(dirname "$0")/.." && pwd)"        # 프로젝트 루트
NODE="$(command -v node)"
CLAUDE="$(command -v claude || true)"
ENTRY="${BOT:-coupang-telegram}"                 # coupang-telegram | coupang-bot
LABEL="com.aithread.${ENTRY}"
PLIST="$HOME/Library/LaunchAgents/${LABEL}.plist"
LOG="$HOME/Library/Logs/aithread-${ENTRY}.log"

if [ -z "$NODE" ]; then
  echo "❌ node 를 찾을 수 없습니다. Node.js(20+)를 먼저 설치하세요."; exit 1
fi
if [ -z "$CLAUDE" ]; then
  echo "⚠️  'claude' CLI 를 PATH 에서 못 찾았습니다. 글 작성에 claude 가 필요해요."
  echo "    npm install -g @anthropic-ai/claude-code  후 다시 실행하거나,"
  echo "    .env 에 CLAUDE_BIN=/claude/절대경로 를 넣어주세요."
fi
if [ ! -f "$DIR/.env" ]; then
  echo "⚠️  $DIR/.env 가 없습니다. 토큰을 먼저 설정하세요 (cp .env.example .env)."
fi

mkdir -p "$HOME/Library/LaunchAgents" "$HOME/Library/Logs"

cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key><string>${LABEL}</string>
  <key>ProgramArguments</key>
  <array>
    <string>/usr/bin/caffeinate</string>
    <string>-i</string>
    <string>${NODE}</string>
    <string>${DIR}/src/${ENTRY}.js</string>
  </array>
  <key>WorkingDirectory</key><string>${DIR}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key><string>/usr/local/bin:/opt/homebrew/bin:/usr/bin:/bin:$(dirname "$NODE")</string>
    <key>CLAUDE_BIN</key><string>${CLAUDE}</string>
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
echo "   실행: ${ENTRY}.js (자동 시작 + 자동 재시작 + 절전 방지)"
echo "   로그: tail -f \"$LOG\""
echo "   끄기: bash deploy/mac-uninstall.sh${BOT:+ (BOT=$BOT)}"
echo
echo "ℹ️  맥북이면 '뚜껑을 닫으면' 절전됩니다(caffeinate 로도 못 막음)."
echo "    → 뚜껑 열어두거나, 시스템 설정 > 배터리 > '디스플레이 꺼져도 잠자기 방지' 켜기."
