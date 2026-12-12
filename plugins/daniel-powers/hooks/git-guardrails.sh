#!/usr/bin/env bash
# daniel-powers — PreToolUse(Bash) hook.
# What: block irreversible git commands before they run.
# Why:  force-push, hard-reset, clean, and whole-tree discard destroy work with
#       no undo. Secure-by-default — a guardrail beats a postmortem.
# Mechanism: exit 2 + stderr blocks the call; exit 0 allows it. Patterns tolerate
#       `git -C <path>` and `--` separators, and match a bare-`.` whole-tree
#       argument in any flag position — but never a specific path like
#       `.github/ci.yml`.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"

block() {
  echo "BLOCKED by git-guardrails: $1" >&2
  # Addressed to the agent, not the user. Telling it to "run it yourself in a
  # terminal" reads as an instruction to hand the command over, and measurably
  # produced exactly that. The escape hatch leads instead.
  echo "If the user already asked for this, re-run the SAME command with a trailing" >&2
  echo "'# GUARDRAILS_ALLOW' comment — that signals deliberate intent and proceeds." >&2
  echo "If they did not, say in one sentence what you would run and why, and stop." >&2
  echo "Do NOT hand the command to the user to paste; either you have intent or you ask for it." >&2
  exit 2
}

# Fail CLOSED on unparseable/malformed input: empty stdin, non-JSON, and a
# `command` field present but not a string (null, a JSON array, ...) used to
# fall through json_field's exception handler to "" and exit 0 silently. A
# blocker that fails open on garbage is the wrong default. This hook is only
# wired for the Bash matcher (see hooks.json), so a real Bash tool call always
# carries tool_input.command; a genuinely absent command field (no such key
# anywhere) is treated as "not this hook's event" and passed through, so other
# tools' schemas are never broken by this check.
if ! printf '%s' "$input" | /usr/bin/python3 -c '
import sys, json
try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(1)
if not isinstance(d, dict):
    sys.exit(1)
has_top = "command" in d
v = d.get("command")
ti = d.get("tool_input")
has_ti = isinstance(ti, dict) and "command" in ti
if v is None and isinstance(ti, dict):
    v = ti.get("command")
if not has_top and not has_ti:
    sys.exit(0)
if not isinstance(v, str):
    sys.exit(1)
sys.exit(0)
' 2>/dev/null; then
  block "unparseable or malformed tool input — failing closed"
fi

cmd=$(json_field "$input" command)
[ -n "$cmd" ] || exit 0
case "$cmd" in *git*) ;; *) exit 0 ;; esac

# has_unquoted: grep the command with double- and single-quoted strings
# stripped — so a destructive phrase inside a commit message or an `echo`
# argument never false-blocks; only a real invocation does.
has_unquoted() {
  cmd_stripped=$(printf '%s' "$cmd" | sed 's/"[^"]*"//g; s/'"'"'[^'"'"']*'"'"'//g')
  printf '%s' "$cmd_stripped" | grep -qE "$1"
}

# has_unquoted_segment: same quote-stripping as has_unquoted, then split on
# shell command separators and require BOTH patterns in the same segment.
# `git push origin main && rm -f x.txt` was false-blocked because
# `push` and `-f` were matched anywhere in the whole command line.
#
# A raw newline IS a shell command separator, so the read loop below treating
# every line as its own segment is correct — EXCEPT for a backslash line
# continuation, which is one command the shell has merely wrapped. Joining
# those first is load-bearing, not tidiness: without it
#   git push \
#     --force origin main
# puts `push` and `--force` in different segments, neither segment matches
# both patterns, and the force-push guard silently passes. Same hole for
# reset/clean/checkout.
has_segment_match() {
  # a lone `&` (backgrounding / job control) is a shell command
  # separator too, same as `&&`/`;`/`|`. `git push origin main & rm -f x.txt` false-blocked
  # because `push` and `-f` landed in one segment. The `&&` substitution runs
  # first and consumes every `&&` into a newline, so by the time the lone-`&`
  # rule runs below, no `&&` survives to be mis-split.
  local text="$1" left_re="$2" right_re="$3" segments segment
  # in the fail-closed raw pass, command-substitution closers are
  # shell boundaries; otherwise `$(git reset --hard)` hides `--hard` before `)`.
  case "$text" in
    *'$('*|*'`'*) text=$(printf '%s' "$text" | sed 's/[`)]/\
/g') ;;
  esac
  segments=$(printf '%s' "$text" | sed '
s/[[:space:]]*&&[[:space:]]*/\
/g
s/[[:space:]]*&[[:space:]]*/\
/g
s/[[:space:]]*||[[:space:]]*/\
/g
s/[[:space:]]*;[[:space:]]*/\
/g
s/[[:space:]]*|[[:space:]]*/\
/g
')
  # ONE awk pass over all segments, not a bash read-loop spawning
  # two greps per segment. The loop was O(segments x checks) subprocesses: a
  # 12k-char heredoc command splits into ~200 segments, x2 greps x6 guards =
  # ~2,400 forks, which blew past the hook's 5s timeout on 49 of 151 Bash
  # calls (every one of them a long multi-line
  # heredoc that merely CONTAINED the word "git"). Patterns are passed through
  # the environment, never `awk -v`, because -v processes backslash escapes and
  # would turn the `[[:space:]]\+` literal-plus refspec guard into a quantifier.
  GG_L="$left_re" GG_R="$right_re" awk '
    BEGIN { l = ENVIRON["GG_L"]; r = ENVIRON["GG_R"]; found = 0 }
    $0 != "" && $0 ~ l && $0 ~ r { found = 1; exit }
    END { exit found ? 0 : 1 }
  ' <<EOF
$segments
EOF
}

has_external_interpreter_invocation() {
  local text="$1" left_re="$2" right_re="$3" interpreter_re
  interpreter_re='(^|[[:space:]])((eval|source)([[:space:]]|$)|[.][[:space:]]|((ba|z)?sh)[[:space:]]+-c([[:space:]]|$))'
  has_segment_match "$text" "$interpreter_re" "$left_re" \
    && has_segment_match "$text" "$interpreter_re" "$right_re"
}

has_unquoted_segment() {
  local left_re="$1" right_re="$2" cmd_joined cmd_stripped cmd_raw raw_scan
  # Strip carriage returns first: on CRLF input a continuation line ends
  # `\` + CR, so the `\$` test below misses and the join never happens —
  # `git push \<CR><LF> --force` slipped through. CR carries no meaning in a
  # shell command, so dropping it is free.
  cmd_joined=$(printf '%s' "$cmd" | tr -d '\r')
  # Join backslash-continued lines into one logical command before splitting.
  # Splice with NOTHING, not a space — that is what bash actually does, and a
  # continuation may fall mid-token. Inserting a space leaves `git pu\<newline>
  # sh --force` reading as `pu sh`, which matches no subcommand and slips past,
  # while bash runs `push` regardless.
  cmd_joined=$(printf '%s' "$cmd_joined" | sed -e ':a' -e '/\\$/{N; s/\\\n//; ta' -e '}')
  # quote-strip after CR/join so a quoted string split by
  # backslash-newline is stripped as one shell argument, not two fragments.
  cmd_stripped=$(printf '%s' "$cmd_joined" | sed 's/"[^"]*"//g; s/'"'"'[^'"'"']*'"'"'//g')
  # Raw fail-closed scan keeps quoted contents, but quote delimiters are shell
  # word boundaries; turn only the delimiters into spaces so `--hard"` still
  # matches the existing `--hard` boundary check.
  cmd_raw=$(printf '%s' "$cmd_joined" | sed 's/["'"'"']/ /g')
  if has_segment_match "$cmd_stripped" "$left_re" "$right_re"; then
    return 0
  fi
  # command substitutions execute even inside double quotes; if a
  # quoted `$()` / backtick hides a destructive git call, fail closed on raw text.
  # quoting is not inertness when eval/bash -c/sh -c/zsh -c/source/.
  # re-parse a string; the quote-stripper hides live commands in that class too.
  raw_scan=0
  case "$cmd_joined" in
    *'$('*|*'`'*) raw_scan=1 ;;
  esac
  if [ "$raw_scan" -eq 0 ] \
     && has_external_interpreter_invocation "$cmd_raw" "$left_re" "$right_re"; then
    raw_scan=1
  fi
  if [ "$raw_scan" -eq 1 ] \
     && has_segment_match "$cmd_raw" "$left_re" "$right_re"; then
    return 0
  fi
  return 1
}
# ── Explicit opt-in escape hatch ────────────────────────────────────────────
# Added so a trusted agent can run a
# DELIBERATE irreversible git command without a human re-running it. A command
# carrying the literal token GUARDRAILS_ALLOW — conventionally as a trailing
# `# GUARDRAILS_ALLOW` comment (the shell ignores the comment; this hook still
# sees it in the command string) — signals intent and skips the blocks below.
# Secure-by-default is preserved: any destructive command WITHOUT the token
# still blocks, so an accidental paste, a subagent slip, or a model mistake is
# still caught. This is an INTENT SIGNAL, not a security boundary — it stops
# accidents, not a determined actor. `has_unquoted` so the token inside a
# quoted string (e.g. an echo/commit-message) does not trip the bypass.
if has_unquoted 'GUARDRAILS_ALLOW'; then exit 0; fi

# Force-push — a `push` subcommand plus a force flag. Checked on the unquoted
# command so a flag mentioned inside a commit message does not trigger.
# `git -C <path> push --force` (no `git push` adjacency) is still caught.
# broadened past bare `-f` to catch three more real force-push
# shapes (accident gap D1, no shell obfuscation needed):
#   - `-fu`/`-uf`/`-qf` etc. — clustered short flags; `-f` alone missed any
#     cluster where force isn't the only/first letter. Mirrors the clustered
#     style `git clean` already uses below (`-[A-Za-z]*[fdx]`).
#   - a `+`-prefixed refspec (`git push origin +main`, or the full
#     `+refs/heads/main:refs/heads/main` form) — force-pushes without ever
#     spelling `--force` or `-f`.
if has_unquoted_segment '(^|[[:space:]])push([[:space:]]|$)' \
   '(--force|--force-with-lease|[[:space:]]-[A-Za-z]*f[A-Za-z]*([[:space:]]|$)|[[:space:]]\+[^[:space:]])'; then
  block "force-push overwrites remote history"
fi

# Branch/ref deletion via push — `--delete`/`-d` (also clustered, e.g. `-df`)
# or a colon-prefixed refspec with an empty source (`git push origin :main`).
# This was fully unblocked before — no
# force flag involved at all, just a plain delete push.
if has_unquoted_segment '(^|[[:space:]])push([[:space:]]|$)' \
   '(--delete|[[:space:]]-[A-Za-z]*d[A-Za-z]*([[:space:]]|$)|[[:space:]]:[^[:space:]])'; then
  block "'git push' deletes the remote branch/ref"
fi

# Hard reset — checked unquoted so the phrase inside a commit message or an
# `echo` string does not false-block.
if has_unquoted_segment '(^|[[:space:]])reset([[:space:]]|$)' \
   '[[:space:]]--hard([[:space:]]|$)'; then
  block "'git reset --hard' discards uncommitted work irreversibly"
fi

# git clean with a force / dir / ignored flag — `-f` `-d` `-x`, clustered
# (`-fdx`), or `--force`. Unquoted so a quoted mention does not false-block.
if has_unquoted_segment '(^|[[:space:]])clean([[:space:]]|$)' \
   '(--force|[[:space:]]-[A-Za-z]*[fdx])'; then
  block "'git clean' deletes untracked files irreversibly"
fi

# Whole-tree discard — a bare `.` argument to checkout / restore, in any flag
# position: `git checkout .`, `git checkout -- .`, `git restore --worktree .`,
# `git -C repo restore .`. A specific path (`.github/x`, `.gitignore`) has the
# `.` glued to more characters, so it does not match the bare-`.` token.
if has_unquoted_segment '(^|[[:space:]])(checkout|restore)([[:space:]]|$)' \
   '[[:space:]]\.([[:space:]]|$)'; then
  block "discards all uncommitted changes in the tree"
fi

# checkout/restore --force / -f — discards local changes on the target path
# or branch switch, same blast radius as `reset --hard`, independent of the
# bare-`.` whole-tree check above (this fires even on `git checkout -f main`,
# no `.` argument at all).
if has_unquoted_segment '(^|[[:space:]])(checkout|restore)([[:space:]]|$)' \
   '(--force|[[:space:]]-[A-Za-z]*f[A-Za-z]*([[:space:]]|$))'; then
  block "'git checkout --force' discards uncommitted changes irreversibly"
fi
exit 0
