#!/usr/bin/env bash
# daniel-powers — PreToolUse(Bash) hook.
# What: block irreversible git commands before they run.
# Why:  force-push, hard-reset, clean, and whole-tree discard destroy work with
#       no undo. Secure-by-default — a guardrail beats a postmortem.
# Mechanism: exit 2 + stderr blocks the call; exit 0 allows it. Patterns tolerate
#       `git -C <path>` and `--` separators, and match a bare-`.` whole-tree
#       argument in any flag position — but never a specific path like
#       `.github/ci.yml` (audit U18 + re-review hardening).

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
cmd=$(json_field "$input" command)
[ -n "$cmd" ] || exit 0
case "$cmd" in *git*) ;; *) exit 0 ;; esac

block() {
  echo "BLOCKED by git-guardrails: $1" >&2
  echo "If this is genuinely intended, run it yourself in a terminal." >&2
  exit 2
}
# has_unquoted: grep the command with double- and single-quoted strings
# stripped — so a destructive phrase inside a commit message or an `echo`
# argument never false-blocks; only a real invocation does.
has_unquoted() {
  cmd_stripped=$(printf '%s' "$cmd" | sed 's/"[^"]*"//g; s/'"'"'[^'"'"']*'"'"'//g')
  printf '%s' "$cmd_stripped" | grep -qE "$1"
}

# Force-push — a `push` subcommand plus a force flag. Checked on the unquoted
# command so a flag mentioned inside a commit message does not trigger.
# `git -C <path> push --force` (no `git push` adjacency) is still caught.
if has_unquoted '(^|[[:space:]])push([[:space:]]|$)' \
   && has_unquoted '(--force|--force-with-lease|[[:space:]]-f([[:space:]]|$))'; then
  block "force-push overwrites remote history"
fi

# Hard reset — checked unquoted so the phrase inside a commit message or an
# `echo` string does not false-block.
if has_unquoted '(^|[[:space:]])reset([[:space:]]|$)' \
   && has_unquoted '[[:space:]]--hard([[:space:]]|$)'; then
  block "'git reset --hard' discards uncommitted work irreversibly"
fi

# git clean with a force / dir / ignored flag — `-f` `-d` `-x`, clustered
# (`-fdx`), or `--force`. Unquoted so a quoted mention does not false-block.
if has_unquoted '(^|[[:space:]])clean([[:space:]]|$)' \
   && has_unquoted '(--force|[[:space:]]-[A-Za-z]*[fdx])'; then
  block "'git clean' deletes untracked files irreversibly"
fi

# Whole-tree discard — a bare `.` argument to checkout / restore, in any flag
# position: `git checkout .`, `git checkout -- .`, `git restore --worktree .`,
# `git -C repo restore .`. A specific path (`.github/x`, `.gitignore`) has the
# `.` glued to more characters, so it does not match the bare-`.` token.
if has_unquoted '(^|[[:space:]])(checkout|restore)([[:space:]]|$)' \
   && has_unquoted '[[:space:]]\.([[:space:]]|$)'; then
  block "discards all uncommitted changes in the tree"
fi
exit 0
