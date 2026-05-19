#!/usr/bin/env bash
# daniel-powers — SessionStart hook. Two worktree nudges, never blocks:
#   1. Clutter nag — 4+ linked worktrees -> remind to run `wt sweep`, so
#      abandoned worktrees + merged branches do not pile up.
#   2. Presence warn — when the session starts INSIDE a linked worktree, warn
#      if another agent session was recently active in that same worktree,
#      then claim it. Two agents in one worktree = the shared-checkout mess.
# Why: worktrees isolate parallel streams — but only while one worktree holds
#   one agent, and only while dead worktrees get cleared. See ADR 0017 +
#   docs/parallel-agents.md.
# Marker: ${TMPDIR}/dp-wt-active-<worktree-hash> holds "<session_id> <epoch>".
#   Stale markers (>12h) are swept by sync-pull.sh, same as keep-going markers.
# Self-guards: not a git repo / no git -> silent (exit 0). Bash 3.2 safe.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
cwd=$(json_field "$input" cwd)
session=$(json_field "$input" session_id); [ -n "$session" ] || session="default"

[ -n "$cwd" ] && [ -d "$cwd" ] || exit 0
command -v git >/dev/null 2>&1 || exit 0
git -C "$cwd" rev-parse --is-inside-work-tree >/dev/null 2>&1 || exit 0

# --- 1. Clutter nag — fires from anywhere in the repo or its worktrees. ------
linked=$(( $(git -C "$cwd" worktree list 2>/dev/null | wc -l) - 1 ))
if [ "$linked" -ge 4 ]; then
  echo "<worktree-presence>"
  echo "$linked linked worktrees — clutter risk. 'wt sweep' shows what is safe to"
  echo "drop (merged + clean); 'wt sweep --apply' removes it. Live work is never touched."
  echo "</worktree-presence>"
fi

# --- 2. Presence warn — only when the session is inside a linked worktree. --
gd=$(git -C "$cwd" rev-parse --absolute-git-dir 2>/dev/null) || exit 0
case "$gd" in
  */.git/worktrees/*) ;;            # linked worktree — proceed
  *) exit 0 ;;
esac

# The worktree root anchors the marker, so every session in this worktree —
# whatever its cwd within — maps to the same marker.
root=$(git -C "$cwd" rev-parse --show-toplevel 2>/dev/null) || exit 0
hash=$(printf '%s' "$root" | shasum 2>/dev/null | cut -c1-16)
[ -n "$hash" ] || exit 0
marker="${TMPDIR:-/tmp}/dp-wt-active-${hash}"

now=$(date +%s)
if [ -f "$marker" ]; then
  prev_session=$(cut -d' ' -f1 "$marker" 2>/dev/null)
  prev_epoch=$(cut -d' ' -f2 "$marker" 2>/dev/null)
  if [ -n "$prev_session" ] && [ "$prev_session" != "$session" ] \
     && [ -n "$prev_epoch" ] && [ $(( now - prev_epoch )) -lt 43200 ]; then
    age_min=$(( ( now - prev_epoch ) / 60 ))
    echo "<worktree-presence>"
    echo "Another agent session was active in this worktree ${age_min}m ago:"
    echo "  $root"
    echo "Two agents in one worktree collide just like a shared checkout."
    echo "Coordinate, or spin a fresh one for this stream: wt new <topic>."
    echo "</worktree-presence>"
  fi
fi

# Claim the worktree for this session.
printf '%s %s\n' "$session" "$now" > "$marker" 2>/dev/null
exit 0
