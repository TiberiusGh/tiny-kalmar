#!/bin/sh
port="${1:-9444}"
profile="${TMPDIR:-/tmp}/tiny-planet-chrome-$port"
exec "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --remote-debugging-port="$port" \
  --user-data-dir="$profile" --no-first-run --use-angle=metal --enable-unsafe-swiftshader \
  --disable-background-timer-throttling --disable-renderer-backgrounding --disable-backgrounding-occluded-windows \
  --window-size=1280,800 about:blank
