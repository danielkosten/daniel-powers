#!/usr/bin/env bash
# daniel-powers — PreToolUse(Bash) hook.
# SPEC (one line): on `git commit`, warn if staged code files add a hardcoded UUID
#   literal — so you confirm it is not a leaked record ID or a stray test fixture.
# Why warn, not block: UUIDs are legitimate in migrations and fixtures; blocking
#   would be noise. This surfaces the line and lets the commit proceed.
# Fires only on `git commit`; silent otherwise. Bash 3.2 safe.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
cmd=$(json_field "$input" command)

# Match `git commit` regardless of intervening flags like `git -C <path> commit`.
# Require both a `git` token and a `commit` subcommand token — not merely the
# word "commit" inside an unrelated command.
case "$cmd" in *git*) ;; *) exit 0 ;; esac
case "$cmd" in *commit*) ;; *) exit 0 ;; esac
# Guard: `commit` token must stand alone (not e.g. "commitlint") — and the
# command must actually look like a git invocation.
printf '%s' "$cmd" | grep -qE '(^|[[:space:]])git([[:space:]]|-C[[:space:]])' || exit 0
printf '%s' "$cmd" | grep -qE '(^|[[:space:]])commit([[:space:]]|$)' || exit 0
git rev-parse --git-dir >/dev/null 2>&1 || exit 0

UUID_RE='[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'
hits=""
while IFS= read -r f; do
  [ -n "$f" ] || continue
  case "$f" in
    *.py|*.ts|*.tsx|*.js|*.jsx|*.go|*.sql) ;;
    *) continue ;;
  esac
  case "$f" in *test*|*fixture*|*migration*) continue ;; esac
  m=$(git diff --cached -U0 -- "$f" 2>/dev/null | grep -nE "^\+.*$UUID_RE" | head -3)
  [ -n "$m" ] && hits="${hits}${f}
${m}
"
done < <(git diff --cached --name-only 2>/dev/null)

if [ -n "$hits" ]; then
  echo "<uuid-check>"
  echo "Staged changes add hardcoded UUID literal(s). Confirm each is intentional —"
  echo "not a leaked real record ID, not a stray test fixture. If it belongs, proceed."
  echo ""
  printf '%s' "$hits"
  echo "</uuid-check>"
fi
exit 0
