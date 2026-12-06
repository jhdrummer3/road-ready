#!/usr/bin/env bash
# Install Road Ready for just you, so you can try it on Sona before it
# becomes part of Sona itself. Run: sona/install-local.sh
# It appears in the Games section of the menu. To remove it, run:
# sona/install-local.sh remove
set -euo pipefail
cd "$(dirname "$0")/.."
SHARE=${XDG_DATA_HOME:-$HOME/.local/share}
APP=$SHARE/road-ready/app
BIN=$APP/road-ready

if [ "${1:-}" = remove ]; then
  rm -rf "$APP" "$SHARE/applications/road-ready.desktop" "$SHARE/icons/hicolor/512x512/apps/road-ready.png"
  echo "Road Ready removed. Your saved game is still in $SHARE/road-ready."
  exit 0
fi

rm -rf "$APP"
mkdir -p "$APP" "$SHARE/applications" "$SHARE/icons/hicolor/512x512/apps"
cp -r web "$APP/web"
install -m755 sona/road-ready "$BIN"
install -m644 web/icons/icon-512.png "$SHARE/icons/hicolor/512x512/apps/road-ready.png"
sed "s|^Exec=.*|Exec=$BIN|" sona/road-ready.desktop > "$SHARE/applications/road-ready.desktop"
command -v update-desktop-database >/dev/null && update-desktop-database "$SHARE/applications" 2>/dev/null || true
echo "Road Ready installed. Find it in the menu under Games, or run $BIN"
