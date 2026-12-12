---
name: keep-going
description: Manual control of the keep-going goal-lock. Arms it, drops it, or checks whether it is armed for this directory, using plain shell commands on the hook's marker file. Use when the user says "keep going on", "keep going off", "stop keeping going", "drop the loop", "is keep-going on?", or wants an autonomous build to stop looping without waiting for a sentinel or a cap.
---

# keep-going

The user's own switch on the autonomous loop. Everything else that arms or
disarms it (`shape`, `architect`, the sentinels, the caps) belongs to the
agent. This belongs to the user.

## Why it exists

keep-going is opt-in: the Stop hook (`hooks/keep-going.sh`) is silent unless a
goal-lock marker is armed for the current directory. `shape` arms it when it
locks a goal, `architect` when a plan starts. Turning it off had no owner: the
only exits were `<keep-going:done>`, a valid `<keep-going:blocked:CLASS>`, or a
cap, all emitted by the agent. This skill is the manual switch.

## The marker

The marker is an empty file in the temp directory, one per project directory:

```
${TMPDIR:-/tmp}/powers-keepgoing-active-<id>
```

`<id>` is the first 16 hex characters of the SHA-1 of the directory's physical
path. Work out the file name once, then reuse it:

```bash
dir="${1:-$PWD}"
id=$(printf '%s' "$(cd "$dir" && /bin/pwd -P)" | shasum | cut -c1-16)
marker="${TMPDIR:-/tmp}/powers-keepgoing-active-$id"
```

Nothing in the repo is touched. Markers older than 24 hours are swept by the
hook itself.

## Check

```bash
[ -f "$marker" ] && echo "keep-going: ARMED for $dir" || echo "keep-going: off for $dir"
[ -f "$marker.plan" ] && echo "plan: $(cat "$marker.plan")"
```

## Arm

```bash
touch "$marker"
# Optional: point it at a plan file with a "## Slices" checklist. The hook then
# treats "no unchecked - [ ] boxes left" as done, and refuses <keep-going:done>
# while boxes remain.
printf '%s\n' "/absolute/path/to/plan.md" > "$marker.plan"
```

Arm it only for a goal the user has confirmed. It never authorizes commit,
push, deploy or delete: those still need an explicit ask.

## Drop

```bash
rm -f "$marker" "$marker.plan" "${TMPDIR:-/tmp}/powers-keepgoing-closeout-$id"
```

The next Stop is allowed and the loop ends where it stands. The per-session
counters (`powers-keepgoing-<session>.count`, `.total`, `.refuse`, `.gate`)
are harmless and expire on their own.

Dropping is not a rollback. Work already done stays done and uncommitted: offer
`session-cleanup` (or `handoff` if the build is unfinished) rather than leaving
the session mid-slice.

## How the loop ends

While armed, every Stop is blocked with a "keep going" reminder until one of:

| Exit | What happens |
|---|---|
| `<keep-going:done>` as the last line | one close-out turn (see `../session-cleanup/SKILL.md`), then the marker is removed |
| `<keep-going:slice-done>` | the per-slice counter resets and the next slice starts |
| `<keep-going:blocked:CLASS>` | the stop is allowed; the marker stays armed and resumes when the user answers |
| 3 continuations on one slice | marker removed (a stuck slice means a bad contract or wrong goal) |
| 15 continuations in total | marker removed (runaway backstop) |
| every plan box ticked | marker removed |

A sentinel counts only as the last non-blank line of the message, so quoting a
token while explaining it does not fire it.

## The five blocked classes

When the loop does need the user, the agent ends its turn with a typed token.
An untyped one is refused: in practice bare blocks were requests for
permission, not real gates, and many already stated the agent's own
recommendation before asking. After two refusals the hook fails open so the
agent is never trapped.

| Token | Means |
|---|---|
| `<keep-going:blocked:gate-red>` | a test, build, lint or typecheck gate is red and the agent cannot get it green |
| `<keep-going:blocked:irreversible>` | next step is commit, push, deploy to prod, merge to main, delete, or a write to shared infra |
| `<keep-going:blocked:credential>` | needs a secret, token or auth it does not have |
| `<keep-going:blocked:missing-input>` | a fact only the user holds, not derivable or measurable |
| `<keep-going:blocked:design-fork>` | two defensible paths, no evidence separates them |

**The test the agent applies first:** if it can write "I would do X", it is a
decision, not a fork. It does X, records it as reversible, names it in the
summary, and keeps going.

Stops are also allowed while background agents or commands have been launched
and have not reported back yet: the harness is idling until their notification
wakes it, and blocking then would only inject noise.
