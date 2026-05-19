#!/usr/bin/env bash
# daniel-powers — PreToolUse(Edit|Write) hook.
# What: warn when editing a doc whose last-updated date is over 90 days old.
# Why:  docs that drift silently become wrong. Surfacing the stale date at edit
#       time prompts a re-read instead of a blind patch. Warn only — never blocks.
# Staleness signal priority:
#   1. Explicit **Last updated:** / **Last reviewed:** / last_reviewed: marker.
#   2. Git mtime — last commit touching the file (always current for maintained docs).
#   3. **Created:** marker — only if git is unavailable AND no updated marker.
# Git mtime prevents false-warns on actively-committed docs with no explicit marker.
# No usable signal -> silent (self-guard). Bash 3.2 safe.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
path=$(json_field "$input" file_path)

[ -n "$path" ] || exit 0
case "$path" in *.md) ;; *) exit 0 ;; esac
[ -f "$path" ] || exit 0

# --- 1. Explicit last-updated / last-reviewed marker (highest priority). ---
reviewed=$(grep -m1 -iE '(\*\*last (updated|reviewed):?\*\*|^last_reviewed:)' "$path" 2>/dev/null \
  | grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}' | head -1)

if [ -n "$reviewed" ]; then
  reviewed_epoch=$(date -j -f "%Y-%m-%d" "$reviewed" "+%s" 2>/dev/null) || exit 0
  age_days=$(( ( $(date "+%s") - reviewed_epoch ) / 86400 ))
  if [ "$age_days" -gt 90 ]; then
    echo "<doc-staleness>"
    echo "$path is dated $reviewed ($age_days days ago). Re-read it before patching —"
    echo "confirm it is still accurate, and bump its date marker if so."
    echo "</doc-staleness>"
  fi
  exit 0
fi

# --- 2. Git mtime — last commit epoch for this file. ---
git_epoch=$(git log -1 --format=%ct -- "$path" 2>/dev/null)
if [ -n "$git_epoch" ] && [ "$git_epoch" != "0" ]; then
  age_days=$(( ( $(date "+%s") - git_epoch ) / 86400 ))
  if [ "$age_days" -gt 90 ]; then
    git_date=$(date -j -f "%s" "$git_epoch" "+%Y-%m-%d" 2>/dev/null || echo "unknown")
    echo "<doc-staleness>"
    echo "$path last committed $git_date ($age_days days ago). Re-read it before patching —"
    echo "confirm it is still accurate, and add a **Last updated:** marker if so."
    echo "</doc-staleness>"
  fi
  exit 0
fi

# --- 3. Fallback: **Created:** marker (only when git unavailable). ---
created=$(grep -m1 -iE '\*\*created:?\*\*' "$path" 2>/dev/null \
  | grep -oE '[0-9]{4}-[0-9]{2}-[0-9]{2}' | head -1)
[ -n "$created" ] || exit 0
created_epoch=$(date -j -f "%Y-%m-%d" "$created" "+%s" 2>/dev/null) || exit 0
age_days=$(( ( $(date "+%s") - created_epoch ) / 86400 ))
if [ "$age_days" -gt 90 ]; then
  echo "<doc-staleness>"
  echo "$path was created $created ($age_days days ago) with no update marker. Re-read before patching —"
  echo "confirm it is still accurate, and add a **Last updated:** marker if so."
  echo "</doc-staleness>"
fi
exit 0
