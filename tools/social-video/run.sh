#!/bin/sh
# Start the two static servers if they are not up, then render.
up(){ curl -s -o /dev/null --max-time 2 "http://127.0.0.1:$1/" ; [ $? -eq 0 ] || [ $? -eq 22 ]; }
curl -s -o /dev/null --max-time 2 http://127.0.0.1:5801/lesson-player/index.html || \
  (setsid python3 -m http.server 5801 --directory "${CGPA_ROOT:-$(cd "$(dirname "$0")/../.." && pwd)}"/static >/dev/null 2>&1 &)
curl -s -o /dev/null --max-time 2 http://127.0.0.1:5802/q.html || \
  (setsid python3 -m http.server 5802 --directory "$(cd "$(dirname "$0")" && pwd)"/q >/dev/null 2>&1 &)
sleep 2
exec "$@"
