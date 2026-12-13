#!/usr/bin/env bash
# Design guard rails (internal-docs/design/design-system.md section 5).
# Fails when app code uses:
#   - Alert.alert( or a bare alert(            (use toasts, inline errors, ConfirmSheet)
#   - hex colours in src/screens or src/components (use theme tokens)
#   - alpha concatenation like colors.x + '20'   (add a *Subtle token instead)
#   - emoji or the symbols ⚡ ✓ ✗ • in code       (use the Icon component)
# src/theme is exempt: it is where colours are defined.
#
# Usage: scripts/check-design.sh [--summary]
#   --summary  print counts per rule and file instead of every line
# Exit code 1 if anything is flagged.

set -u
cd "$(dirname "$0")/.." || exit 2

SUMMARY=0
[ "${1:-}" = "--summary" ] && SUMMARY=1

UI_PATHS=(src/screens src/components App.js)
ALERT_PATHS=(src App.js)
failed=0

# Drop comment lines (//, /* and * continuation) so notes don't trip rules.
strip_comments() {
  grep -vE '^[^:]+:[0-9]+:[[:space:]]*(//|/\*|\*)'
}

report() {
  local title="$1" matches="$2"
  [ -z "$matches" ] && return
  failed=1
  local count
  count=$(printf '%s\n' "$matches" | wc -l | tr -d ' ')
  echo "== $title ($count)"
  if [ "$SUMMARY" = 1 ]; then
    printf '%s\n' "$matches" | cut -d: -f1 | sort | uniq -c | sort -rn
  else
    printf '%s\n' "$matches"
  fi
  echo
}

alerts=$(grep -rnE --include='*.js' 'Alert\.alert\(|(^|[^a-zA-Z0-9_.])alert\(' "${ALERT_PATHS[@]}" | strip_comments)
report "Alert.alert / alert() - use a toast, inline error or ConfirmSheet" "$alerts"

hex=$(grep -rnE --include='*.js' "['\"\`]#[0-9a-fA-F]{3,8}['\"\`]" "${UI_PATHS[@]}" | strip_comments)
report "Hex colours outside src/theme - use a token from useTheme()" "$hex"

alpha=$(grep -rnE --include='*.js' "\+ *['\"\`][0-9a-fA-F]{2}['\"\`]" "${UI_PATHS[@]}" | strip_comments)
report "Alpha concatenation - add a Subtle token instead" "$alpha"

# Emoji blocks plus the specific symbols the design system bans. perl, not
# grep -P, so it works the same with BSD (macOS) and GNU grep.
emoji=$(find "${UI_PATHS[@]}" -name '*.js' -print0 \
  | xargs -0 perl -CSD -ne 'print "$ARGV:$.:$_" if /[\x{1F300}-\x{1FAFF}\x{2600}-\x{27BF}\x{2B50}\x{2B55}\x{2022}]/; close ARGV if eof' \
  | strip_comments)
report "Emoji or banned symbols (⚡ ✓ ✗ •) - use the Icon component" "$emoji"

if [ "$failed" = 0 ]; then
  echo "check-design: no problems found"
else
  echo "check-design: problems found (see above)"
fi
exit "$failed"
