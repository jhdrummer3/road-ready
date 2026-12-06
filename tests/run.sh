#!/usr/bin/env bash
# Run the game tests in hidden browsers. Example: tests/run.sh firefox
cd "$(dirname "$0")/.."
exec nix-shell -p python3Packages.playwright playwright-driver.browsers --run "
  export PLAYWRIGHT_BROWSERS_PATH=\$(nix-build '<nixpkgs>' -A playwright-driver.browsers --no-out-link)
  export PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=true
  python3 tests/test_game.py $*"
