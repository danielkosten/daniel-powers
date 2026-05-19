#!/usr/bin/env bash
# daniel-powers — PreToolUse(Bash) + PreToolUse(Edit|Write) hook.
# What: keep parallel-agent work out of the shared PRIMARY checkout.
#   - Bash `git switch -c` / `git checkout -b` in the primary worktree -> BLOCK.
#     Branching = starting a parallel stream; it must happen in its own worktree
#     (`wt new <topic>`), or two agents swap HEAD under each other.
#   - Edit/Write while the primary worktree is on the default branch -> WARN,
#     once per session. A direct default-branch edit is sometimes legit (this is
#     also a config repo), so it is a nudge, not a block.
# Why: N agents share one working tree -> they stomp branch, index, and each
#   other's uncommitted edits. Worktrees isolate them; this hook makes the
#   worktree the path of least resistance. See docs/parallel-agents.md.
# Linked worktrees are never touched — they are already isolated.
# `git worktree add` is the GOOD path and is never blocked, even with `-b`.
# Self-guards: not a git repo, no git, parse failure -> allow (exit 0). Bash 3.2.
# Mechanism: exit 2 + stderr blocks the call; exit 0 (with stdout) allows it.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
tool=$(json_field "$input" tool_name)

# Resolve the directory this tool call acts on.
case "$tool" in
  Bash)       dir=$(json_field "$input" cwd) ;;
  Edit|Write) fp=$(json_field "$input" file_path); dir=$(dirname "$fp" 2>/dev/null) ;;
  *)          exit 0 ;;
esac
[ -n "$dir" ] && [ -d "$dir" ] || exit 0
command -v git >/dev/null 2>&1 || exit 0

# Primary vs linked worktree. A linked worktree's git-dir lives under
# <main>/.git/worktrees/<name>; the primary worktree's git-dir is plain `.git`.
gd=$(git -C "$dir" rev-parse --absolute-git-dir 2>/dev/null) || exit 0
case "$gd" in
  */.git/worktrees/*) exit 0 ;;   # linked worktree — already isolated, allow
esac

block_branch() {
  echo "BLOCKED by worktree-tripwire: creating a branch in the PRIMARY checkout." >&2
  echo "Parallel agents share this working tree — branch + index + edits collide." >&2
  echo "Spin an isolated worktree instead:" >&2
  echo "    wt new <topic>      # own dir, own branch off origin/main" >&2
  echo "Then cd into ../<repo>-<topic> and work there." >&2
  echo "Already changed files here? git stash -> wt new <topic> -> cd -> git stash pop." >&2
  echo "If this is genuinely intended, run the command yourself in a terminal." >&2
  exit 2
}

# --- Bash: block branch creation in the primary worktree --------------------
if [ "$tool" = "Bash" ]; then
  cmd=$(json_field "$input" command)
  [ -n "$cmd" ] || exit 0
  case "$cmd" in *git*) ;; *) exit 0 ;; esac
  # Strip quoted strings so a branch name or commit message that merely mentions
  # `switch -c` never false-blocks; only a real invocation does.
  stripped=$(printf '%s' "$cmd" | sed 's/"[^"]*"//g; s/'"'"'[^'"'"']*'"'"'//g')
  # `git worktree add [-b ...]` is the path we WANT — never block it.
  case "$stripped" in *worktree*) exit 0 ;; esac
  # `git switch -c|-C|--create` and `git checkout -b|-B` — all create a branch.
  if printf '%s' "$stripped" | grep -qE '(^|[[:space:]])switch([[:space:]]|$)' \
     && printf '%s' "$stripped" | grep -qE '[[:space:]](-c|-C|--create)([[:space:]]|$)'; then
    block_branch
  fi
  if printf '%s' "$stripped" | grep -qE '(^|[[:space:]])checkout([[:space:]]|$)' \
     && printf '%s' "$stripped" | grep -qE '[[:space:]](-b|-B)([[:space:]]|$)'; then
    block_branch
  fi
  exit 0
fi

# --- Edit/Write: warn once per session if the primary worktree is on default -
branch=$(git -C "$dir" symbolic-ref --short HEAD 2>/dev/null) || exit 0
defbr=$(git -C "$dir" symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null | sed 's@^origin/@@')
[ -n "$defbr" ] || defbr=main
[ "$branch" = "$defbr" ] || exit 0

# Warn at most once per session — a warn on every edit would be pure noise.
sid=$(json_field "$input" session_id); [ -n "$sid" ] || sid=default
safe_sid=$(printf '%s' "$sid" | tr -c 'A-Za-z0-9_-' '_')
warned="${TMPDIR:-/tmp}/dp-wt-warned-${safe_sid}"
[ -f "$warned" ] && exit 0
touch "$warned" 2>/dev/null

echo "<worktree-tripwire>"
echo "Editing the PRIMARY checkout on '$branch'. Fine for a quick direct fix —"
echo "but a PR-sized change collides with any parallel agent here. Prefer an"
echo "isolated worktree:  wt new <topic>  then work in ../<repo>-<topic>."
echo "(warned once per session)"
echo "</worktree-tripwire>"
exit 0
