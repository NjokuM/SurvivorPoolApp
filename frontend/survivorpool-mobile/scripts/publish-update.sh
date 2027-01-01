#!/bin/sh
# Publish an EAS Update to everyone on the App Store / Play builds
# (Michael, 2026-12-22). Usage, from frontend/survivorpool-mobile on main:
#   npm run update:prod -- "Fix the table arrows"
#
# Code-only changes only: anything native (new library, permission, Expo
# SDK, icon, splash) needs a store build with a new "version" in app.json.
# Updates only reach builds with the same "version" (runtimeVersion policy
# "appVersion").
set -e
MESSAGE="$1"
if [ -z "$MESSAGE" ]; then
  echo "Say what the update does: npm run update:prod -- \"Fix the table arrows\"" >&2
  exit 1
fi
BRANCH=$(git rev-parse --abbrev-ref HEAD)
if [ "$BRANCH" != "main" ]; then
  echo "Publish from main (you're on $BRANCH)." >&2
  exit 1
fi
# app.config.js reads APP_ENV when the update is built: it must be prod, or
# everyone's app would point at the wrong server.
APP_ENV=prod npx eas-cli update --channel production --environment production --message "$MESSAGE" --non-interactive
