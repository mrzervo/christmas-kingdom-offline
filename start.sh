#!/bin/sh
set -eu
cd "$(dirname "$0")"
file="$PWD/Christmas_Kingdom_Offline.html"
case "$(uname -s)" in
  Darwin) exec open "$file" ;;
  *) exec xdg-open "$file" ;;
esac
