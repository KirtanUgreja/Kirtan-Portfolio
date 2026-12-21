#!/bin/sh
# Prints resume.html to the PDF the site links to (needs Google Chrome).
cd "$(dirname "$0")" || exit 1
"/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --disable-gpu --user-data-dir="$(mktemp -d)" \
  --no-pdf-header-footer --print-to-pdf="$PWD/../public/kirtan-ugreja-resume.pdf" "file://$PWD/resume.html"
