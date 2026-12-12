#!/usr/bin/env bash
# daniel-powers — SessionStart hook.
# What: nudge to scaffold docs when starting in a real-work folder that has none.
# Why:  the shape flow only works if it is offered. A folder with no project
#       contract is either real work missing its docs, or a scratch dir — this
#       hook detects the first case and asks.
# Silent in a scratch folder. Never blocks. At most once per day per folder, so
# the same nudge does not repeat on every session start.

dir="${CLAUDE_PROJECT_DIR:-$PWD}"

# Temp and scratch folders are never a project (agent scratchpads live there).
case "$dir" in
  /tmp/*|/private/tmp/*|/var/folders/*|/private/var/folders/*) exit 0 ;;
esac

# Already scaffolded — a project contract present means nothing to do.
# AGENTS.md and docs/adr/ both count: some repos carry AGENTS.md (the
# cross-agent spine) instead of CLAUDE.md — keying on CLAUDE.md alone would
# false-fire every session in those repos.
for f in CLAUDE.md AGENTS.md; do
  [ -f "$dir/$f" ] && exit 0
done
[ -d "$dir/docs/adr" ] && exit 0

# Is this real work? Inside a folder named code under your home folder, OR a
# git repo, OR holds a build manifest or source files within a couple of
# levels — not just the top dir, so a project laid out under src/ is not
# misclassified as scratch.
real=0
case "$dir" in
  "$HOME"/code/*|"$HOME"/Code/*) real=1 ;;
esac
[ -d "$dir/.git" ] && real=1
if [ "$real" -eq 0 ]; then
  for m in pyproject.toml package.json go.mod Cargo.toml; do
    [ -f "$dir/$m" ] && { real=1; break; }
  done
fi
if [ "$real" -eq 0 ]; then
  found=$(find "$dir" -maxdepth 3 -type f \
    \( -name '*.py' -o -name '*.ts' -o -name '*.go' -o -name '*.js' -o -name '*.rs' \) \
    2>/dev/null | head -1)
  [ -n "$found" ] && real=1
fi
[ "$real" -eq 1 ] || exit 0

# Once a day per folder: the marker holds the date it last spoke.
today=$(date +%Y-%m-%d)
mkey=$(printf '%s' "$dir" | shasum 2>/dev/null | cut -c1-16)
marker="${TMPDIR:-/tmp}/powers-newproject-${mkey}"
[ "$(cat "$marker" 2>/dev/null)" = "$today" ] && exit 0
printf '%s\n' "$today" > "$marker" 2>/dev/null

cat <<'EOF'
<new-project>
This folder has no project contract (CLAUDE.md / AGENTS.md). The daniel-powers
flow funnels new work through `shape`: it inspects the system, grills the fork,
then routes to either an issue lane (one surgical slice) or a PRD lane (larger
work). `project-setup` is a one-time repo gate, not a recurring station.
Before writing code here, offer the user `shape` (frame what's being built) and
`project-setup` (scaffold CONTEXT.md / CLAUDE.md / docs/adr). If the user says
it's a scratch / one-off, skip the docs and proceed — do not nag twice.
</new-project>
EOF
exit 0
