#!/bin/bash
# aithread 봇 상시 실행 등록을 해제한다.
# 사용: bash deploy/mac-uninstall.sh        # autobot 해제
#       BOT=bot bash deploy/mac-uninstall.sh # bot 해제
ENTRY="${BOT:-autobot}"
LABEL="com.aithread.${ENTRY}"
PLIST="$HOME/Library/LaunchAgents/${LABEL}.plist"

launchctl unload "$PLIST" 2>/dev/null || true
rm -f "$PLIST"
echo "🗑  해제 완료: ${LABEL}"
