#!/bin/zsh
# iOS simulator QA (no network side effects beyond the test ads): installs the Debug build on one simulator and starts it with its console written to a file.
# Usage: scripts/ios-qa/launch-device.sh <simulator udid> <log file>
set -e
UDID="$1"; LOG="$2"; APP="$(cd "$(dirname "$0")/../.." && pwd)/ios/build-test/dd-sim/Build/Products/Debug-iphonesimulator/App.app"
xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl terminate "$UDID" it.politicando2026.app 2>/dev/null || true
xcrun simctl install "$UDID" "$APP"
( xcrun simctl launch --console-pty "$UDID" it.politicando2026.app > "$LOG" 2>&1 & )
echo "launched on $UDID"
