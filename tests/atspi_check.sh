#!/usr/bin/env bash
# Run Road Ready in real Firefox, through the Sona launcher, on a hidden
# screen with its own private accessibility bus, so a running Linda never
# hears it. Then read it with AT-SPI like Linda does.
cd "$(dirname "$0")/.."
exec nix-shell -p xvfb-run at-spi2-core python3Packages.pyatspi python3Packages.pygobject3 dbus --run '
  T=$(mktemp -d)
  export XDG_DATA_HOME=$T/data GNOME_ACCESSIBILITY=1 NO_AT_BRIDGE=0
  dbus-run-session -- xvfb-run -a -s "-screen 0 1280x900x24" bash -c "
    $(dirname $(dirname $(command -v at-spi-bus-launcher 2>/dev/null || echo /x/x)))/libexec/at-spi-bus-launcher --launch-immediately >/dev/null 2>&1 &
    for p in \$(nix-build \"<nixpkgs>\" -A at-spi2-core --no-out-link 2>/dev/null); do \$p/libexec/at-spi-bus-launcher --launch-immediately >/dev/null 2>&1 & done
    sleep 2
    python3 sona/road-ready >/dev/null 2>&1 &
    sleep 4
    python3 tests/atspi_check.py; r=\$?
    pkill -f \"profile \$XDG_DATA_HOME\" ; sleep 1
    exit \$r"'
