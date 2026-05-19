#!/usr/bin/env bash
# daniel-powers — Stop hook. Keep-going: continue agreed work toward the
# confirmed main goal without pausing to ask "shall I proceed?".
#
# OPT-IN (ADR 0014, revised — see docs/keep-going-opt-in.md). Silent on every
# Stop UNLESS a goal-lock marker for the current project dir is armed. `shape`
# and `architect` arm it when they lock a multi-step goal; this hook disarms it
# on the done-sentinel or the cap. No armed marker -> the stop is allowed.
# Why: a blanket Stop block nagged every quick question for zero benefit. Gating
#      on the armed marker makes the firing condition match the precondition
#      ADR 0014 itself names as the source of safety — a confirmed locked goal.
# It does NOT authorize commits / pushes / deploys. Bash 3.2 safe.
# Self-guards: any parse failure -> allow the stop (the opt-in default).

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"

cwd=$(json_field "$input" cwd)
session=$(json_field "$input" session_id); [ -n "$session" ] || session="default"
transcript=$(json_field "$input" transcript_path)

# Opt-in gate: no armed goal-lock marker for this dir -> allow the stop.
[ -n "$cwd" ] || exit 0
marker="${TMPDIR:-/tmp}/powers-keepgoing-active-$(printf '%s' "$(cd "$cwd" 2>/dev/null && /bin/pwd -P)" | shasum 2>/dev/null | cut -c1-16)"
[ -f "$marker" ] || exit 0

# The final assistant message is flushed to the transcript JSONL slightly after
# the Stop hook fires — a race. A short pause lets the flush land (well within
# timeout=10) so the done-sentinel is not missed.
sleep 1

cap=8   # max consecutive auto-continuations before the hook lets the agent stop
safe_session=$(printf '%s' "$session" | tr -c 'A-Za-z0-9_-' '_')
counter_file="${TMPDIR:-/tmp}/powers-keepgoing-${safe_session}.count"

# The agent ends its message with this sentinel when the main goal is met.
last_msg=""
if [ -n "$transcript" ] && [ -f "$transcript" ]; then
  last_msg=$(/usr/bin/python3 - "$transcript" <<'PY' 2>/dev/null
import sys, json
text = ""
try:
    with open(sys.argv[1]) as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except Exception:
                continue
            msg = obj.get("message") or obj
            if msg.get("role") != "assistant":
                continue
            content = msg.get("content")
            # An assistant turn is logged as several JSONL lines — separate
            # thinking / tool_use / text blocks. Only the text block carries
            # the sentinel; thinking- and tool_use-only lines have no text.
            # Keep the last NON-EMPTY assistant text so a trailing tool_use
            # line cannot clobber the real closing message back to "".
            if isinstance(content, str):
                if content.strip():
                    text = content
            elif isinstance(content, list):
                joined = " ".join(
                    p.get("text", "")
                    for p in content
                    if isinstance(p, dict) and p.get("type") == "text"
                )
                if joined.strip():
                    text = joined
except Exception:
    pass
print(text)
PY
)
fi

# Goal met (sentinel present) -> disarm the marker, reset the counter, allow.
case "$last_msg" in
  *"<keep-going:done>"*)
    rm -f "$counter_file" "$marker"
    exit 0
    ;;
esac

# Paused for input (sentinel present) -> the agent hit a genuine fork, a failing
# gate, or a decision only the user can make. Allow the stop so the turn can pause
# for them, but KEEP the marker armed: keep-going resumes on the next Stop once
# they have answered. Reset the counter so the pause does not burn the cap.
# Why this exists: the injected instruction tells the agent to stop on a fork,
# but the hook blocks every Stop while armed -> without this exit the agent
# looped to the cap. <keep-going:done> = goal met (disarm); :blocked = paused.
case "$last_msg" in
  *"<keep-going:blocked>"*)
    rm -f "$counter_file"
    exit 0
    ;;
esac

# Loop backstop -> after `cap` continuations, disarm the marker and allow stop.
count=0
[ -f "$counter_file" ] && count=$(cat "$counter_file" 2>/dev/null || echo 0)
case "$count" in ''|*[!0-9]*) count=0 ;; esac
if [ "$count" -ge "$cap" ]; then
  rm -f "$counter_file" "$marker"
  exit 0
fi
echo $((count + 1)) > "$counter_file"

# Otherwise: block the stop and continue — anchored, not blank.
cat <<'EOF'
{"decision":"block","reason":"Keep going — continue toward the confirmed main goal of this task; do not pause to ask whether to proceed on steps already in scope. Stay anchored: (1) serve the main goal and the why fixed in shaping — if you have drifted off it, stop and say so rather than continuing; (2) follow every rule and standard in this repo — its CLAUDE.md / AGENTS.md and the project's CLAUDE.md Anchor; (3) stay critical and hold best practices — never lower quality to keep moving; (4) commit / push / deploy / delete and other irreversible or outward-facing actions still need an explicit request — keep-going does NOT authorize them; (5) if you hit a failing gate, a genuine design fork, a decision only the user can make, or a security concern, do NOT guess past it — surface it and end the message with the token <keep-going:blocked> on its own line so the turn stops for the user; keep-going stays armed and resumes when they answer. When the main goal is genuinely met, give your normal end-of-turn summary and end the message with the token <keep-going:done> on its own line, then stop."}
EOF
exit 0
