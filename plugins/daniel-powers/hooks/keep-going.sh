#!/usr/bin/env bash
# daniel-powers — Stop hook. Keep-going: continue agreed work toward the
# confirmed main goal without pausing to ask "shall I proceed?".
#
# OPT-IN. Silent on every Stop UNLESS a goal-lock marker for the current
# project dir is armed (the keep-going skill says how to arm, drop and check
# it). This hook disarms it on the done sentinel or a cap. No armed marker ->
# the stop is allowed.
# Why: a blanket Stop block nagged every quick question for zero benefit.
#      Gating on the armed marker makes the firing condition match the
#      precondition that makes it safe: a confirmed, locked goal.
# It does NOT authorize commits / pushes / deploys. Bash 3.2 safe.
# Self-guards: any parse failure -> allow the stop (the opt-in default).
#
# Ownership: the marker is keyed by project dir only, never by session, so a
# marker that outlived its own session would re-arm keep-going for every later,
# unrelated session in the same dir. A marker armed before this chat's first
# transcript row belongs to a dead session and is ignored. State and file
# times only, never prompt or reply text. Markers older than 24h are swept.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"

cwd=$(json_field "$input" cwd)
session=$(json_field "$input" session_id); [ -n "$session" ] || session="default"
transcript=$(json_field "$input" transcript_path)

# Opt-in gate: no armed goal-lock marker for this dir -> allow the stop.
[ -n "$cwd" ] || exit 0
sha16=$(printf '%s' "$(cd "$cwd" 2>/dev/null && /bin/pwd -P)" | shasum 2>/dev/null | cut -c1-16)
marker="${TMPDIR:-/tmp}/powers-keepgoing-active-${sha16}"

# Sweep dead state (>24h old). Pure cleanup; a failing find never fails the hook.
for pat in 'powers-keepgoing-active-*' 'powers-keepgoing-*.count' \
           'powers-keepgoing-*.total' 'powers-keepgoing-*.refuse' \
           'powers-keepgoing-*.gate' 'powers-keepgoing-closeout-*'; do
  find "${TMPDIR:-/tmp}" -maxdepth 1 -name "$pat" -mmin +1440 -delete 2>/dev/null
done

[ -f "$marker" ] || exit 0

# Ownership: a marker armed before this chat began is a dead session's. Compare
# the marker's mtime with the transcript's first timestamped row. No transcript
# or no timestamp counts as owned.
if [ -n "$transcript" ] && [ -f "$transcript" ]; then
  owner=$(/usr/bin/python3 - "$transcript" "$marker" <<'PY' 2>/dev/null
import sys, json, os
from datetime import datetime
first = None
with open(sys.argv[1], errors="replace") as fh:
    for line in fh:
        try:
            obj = json.loads(line)
        except Exception:
            continue
        ts = obj.get("timestamp")
        if ts:
            first = datetime.fromisoformat(str(ts).replace("Z", "+00:00")).timestamp()
            break
if first is not None:
    print("OWN" if os.path.getmtime(sys.argv[2]) >= first else "STALE")
PY
)
  [ "$owner" = STALE ] && exit 0
fi

safe_session=$(printf '%s' "$session" | tr -c 'A-Za-z0-9_-' '_')
counter_file="${TMPDIR:-/tmp}/powers-keepgoing-${safe_session}.count"
total_file="${TMPDIR:-/tmp}/powers-keepgoing-${safe_session}.total"
refuse_file="${TMPDIR:-/tmp}/powers-keepgoing-${safe_session}.refuse"
closeout_marker="${TMPDIR:-/tmp}/powers-keepgoing-closeout-${sha16}"
gate_file="${TMPDIR:-/tmp}/powers-keepgoing-${safe_session}.gate"         # done refusals

# Close-out already injected on a prior <keep-going:done>: this Stop ENDS the
# close-out turn. Disarm everything + allow the stop. Inject-once -> no loop.
if [ -f "$closeout_marker" ]; then
  rm -f "$counter_file" "$total_file" "$refuse_file" "$marker" "$closeout_marker" "$gate_file"
  exit 0
fi

# Waiting is not stopping early: if background work was launched but its
# task-notification has not landed yet, this Stop is the harness idling until a
# notification re-invokes the agent. Blocking it just injects "keep going" at a
# moment with nothing to do. Allow the stop.
# STRUCTURAL scan: launches are counted ONLY inside tool_result blocks carrying
# the launch phrase, notifications ONLY in user message text, so a pasted
# "agentId: x" in prose cannot poison the set. A last-message keep-going
# sentinel bypasses this path so done/blocked/slice-done handling below always
# wins. A launch counts only in the result of an Agent call or a
# run_in_background Bash. TaskStop/KillShell close an id. Fail-open.
if [ -n "$transcript" ] && [ -f "$transcript" ]; then
  pending=$(/usr/bin/python3 - "$transcript" <<'PY' 2>/dev/null
import sys, json, re
launch_res = [
    re.compile(r'Async agent launched successfully.*?agentId: ([A-Za-z0-9]{6,})', re.S),
    re.compile(r'Command running in background with ID: ([A-Za-z0-9]{6,})'),
]
notif_re  = re.compile(r'<task-id>\s*([A-Za-z0-9]{6,})\s*</task-id>')
status_re = re.compile(r'<status>\s*([a-z_]+)\s*</status>')
# Any status but these closes the id (seen 30 days: completed failed killed
# stopped running), so an unknown final status cannot hold the stop open.
RUNNING_STATUS = ("running", "in_progress", "pending", "queued", "started")
# A user row that is NOT the human: hook feedback, reminders, task notifications.
NOT_HUMAN = ("<task-notification", "Stop hook feedback", "<system-reminder",
             "<command-name>", "Caveat:")
# A background Bash that never ends (dev server, watcher) must not hold the stop
# open: an idle session writes no rows to expire it, so an unattended build halts.
LONG_RUNNING = re.compile(r'npm run dev|pnpm dev|yarn dev|next dev|\bvite\b|\bserve\b|http\.server'
                          r'|--watch|\bwatch |tail -f|nodemon|uvicorn|flask run|docker compose up'
                          r'|sleep [0-9]{3,}', re.I)
launchers = {}      # tool_use id -> command ("" for Agent): only these launch
STALE_SECS = 1200   # a launch silent this long (vs newest row) is not "pending"
def ts_of(obj):
    from datetime import datetime
    try:
        return datetime.fromisoformat(str(obj.get("timestamp")).replace("Z", "+00:00")).timestamp()
    except Exception:
        return None
def note(text, notified):
    for chunk in text.split("<task-notification>")[1:]:
        m = notif_re.search(chunk)
        if not m:
            continue
        st = status_re.search(chunk)
        if st is None or st.group(1) not in RUNNING_STATUS:   # no status -> old behaviour
            notified.add(m.group(1))
def texts_of(c):
    out = []
    if isinstance(c, str):
        out.append(c)
    elif isinstance(c, list):
        for p in c:
            if isinstance(p, dict):
                if isinstance(p.get("text"), str):
                    out.append(p["text"])
                out.extend(texts_of(p.get("content")))
    return out
launched, notified = {}, set()
newest = None
last_assistant = ""
try:
    with open(sys.argv[1], errors="replace") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            try:
                obj = json.loads(line)
            except Exception:
                continue
            msg = obj.get("message") or obj
            role, content = msg.get("role"), msg.get("content")
            ts = ts_of(obj)
            if ts is not None:
                newest = ts if newest is None else max(newest, ts)
            if role == "user":
                human = [t for t in texts_of(content)
                         if t.strip() and not t.lstrip().startswith(NOT_HUMAN)]
                is_result = isinstance(content, list) and any(
                    isinstance(p, dict) and p.get("type") == "tool_result" for p in content)
                if (human and not is_result and not obj.get("isMeta")
                        and not obj.get("isCompactSummary")):
                    launched.clear(); notified.clear()   # new real user turn
                if isinstance(content, list):
                    for p in content:
                        if isinstance(p, dict) and p.get("type") == "tool_result":
                            cmd = launchers.get(p.get("tool_use_id"))
                            if cmd is None or LONG_RUNNING.search(cmd):
                                continue   # not a launch, or never-ending by design
                            for t in texts_of(p.get("content")):
                                for rx in launch_res:
                                    for m in rx.finditer(t):
                                        launched[m.group(1)] = ts
                        elif isinstance(p, dict) and isinstance(p.get("text"), str):
                            note(p["text"], notified)
                elif isinstance(content, str):
                    note(content, notified)
            elif role == "assistant":
                if isinstance(content, list):
                    for p in content:
                        if not (isinstance(p, dict) and p.get("type") == "tool_use"
                                and isinstance(p.get("input"), dict)):
                            continue
                        if p.get("name") in ("Agent", "Task"):
                            launchers[p.get("id")] = ""
                        elif p.get("name") == "Bash" and p["input"].get("run_in_background"):
                            launchers[p.get("id")] = str(p["input"].get("command", ""))
                    for p in content:   # TaskStop / KillShell = finished
                        if (isinstance(p, dict) and p.get("type") == "tool_use"
                                and p.get("name") in ("TaskStop", "KillShell")
                                and isinstance(p.get("input"), dict)):
                            for k in ("task_id", "shell_id", "id"):
                                if isinstance(p["input"].get(k), str):
                                    notified.add(p["input"][k])
                t = "\n".join(texts_of(content)).strip()
                if t:
                    last_assistant = t
    if "<keep-going:" in last_assistant:
        print(0)          # sentinel turn -> normal handling below decides
    else:
        print(sum(1 for i, t in launched.items() if i not in notified and not (
            t is not None and newest is not None and newest - t > STALE_SECS)))
except Exception:
    print(0)
PY
)
  case "$pending" in ''|*[!0-9]*) pending=0 ;; esac
  [ "$pending" -gt 0 ] && exit 0
fi

# The final assistant message is flushed to the transcript JSONL slightly after
# the Stop hook fires — a race. A short pause lets the flush land (well within
# timeout=10) so the done-sentinel is not missed.
[ -n "${CORE_FLOW_STOP_FLUSHED:-}" ] || sleep 1

cap=3         # max continuations WITHIN ONE SLICE -> stuck-slice guard. A
              # <keep-going:slice-done> resets this, so a multi-slice build is
              # bounded by per-slice grind, not by total build length.
cap_total=15  # absolute backstop across ALL slices -> runaway protection for
              # long unattended multi-slice builds. Never resets while armed.
# Measured over 30 days of transcripts, no re-prompt after the 3rd in a slice
# produced a commit or a passing test; 2-3 automatic continuations on one task
# is the useful range. 15 = 5 slices x 3.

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
# LAST NON-BLANK LINE only, never the whole message. Every sentinel's contract
# is "end the message with the token on its own line", so the last line is the
# whole signal. Substring-matching the full text made the hook self-triggering:
# the moment a turn QUOTES a token (explaining the blocked classes, reviewing
# this hook, writing its docs) the quote fired the sentinel.
for line in reversed(text.splitlines()):
    if line.strip():
        print(line.strip())
        break
PY
)
fi

# Slice-state check (STATE not text, hooks.json:2). If the armed marker has a
# sidecar recording the plan doc path (written by the architect skill once
# the plan is known), read the plan's `## Slices` checklist as ground truth
# instead of trusting the model's prose. Zero unchecked `- [ ]` boxes left ->
# the build is genuinely done -> disarm + allow the stop even if this turn's
# message forgot the <keep-going:done> sentinel. Any unchecked box, or any
# read failure (missing marker/plan file, unreadable, no Slices section) ->
# fall through unchanged to the normal sentinel/cap handling below — fail OPEN.
plan_marker="${marker}.plan"
unchecked=-1
if [ -f "$plan_marker" ]; then
  plan_file=$(cat "$plan_marker" 2>/dev/null)
  if [ -n "$plan_file" ] && [ -f "$plan_file" ]; then
    unchecked=$(/usr/bin/python3 - "$plan_file" <<'PY' 2>/dev/null
import sys, re
try:
    text = open(sys.argv[1], errors="replace").read()
except Exception:
    print(-1); raise SystemExit
m = re.search(r'(?ms)^##\s*Slices\s*$(.*?)(?=^##\s|\Z)', text)
if not m:
    print(-1); raise SystemExit
print(len(re.findall(r'^- \[ \] ', m.group(1), re.M)))
PY
)
    case "$unchecked" in ''|*[!0-9-]*) unchecked=-1 ;; esac
    # Only when the message forgot <keep-going:done>: a done goes on to the done
    # gate and close-out below (this shortcut used to swallow both).
    case "$last_msg" in *"<keep-going:done>"*) ;; *)
      if [ "$unchecked" = "0" ]; then
        rm -f "$counter_file" "$total_file" "$refuse_file" "$marker" "$plan_marker" "$gate_file"
        exit 0
      fi ;;
    esac
  fi
fi

# Goal met (sentinel present) -> this is the WHOLE build done (last slice
# shipped), not a single slice. First done for this locked goal -> run
# close-out ONCE. Arm closeout marker, reset counters (close-out turn must not
# burn cap), KEEP active marker armed, BLOCK the stop with the close-out
# instruction. Next Stop hits the closeout-marker early-exit above -> full
# disarm. Loop is impossible.
#
# DONE GATE: done is refused while the plan still has unchecked slice boxes.
# After 2 refusals it fails open, like an untyped blocked.
# refuse_gate <reason>: block the stop unless the refusal budget is spent.
refuse_gate() {
  refused=0
  [ -f "$gate_file" ] && refused=$(cat "$gate_file" 2>/dev/null || echo 0)
  case "$refused" in ''|*[!0-9]*) refused=0 ;; esac
  [ "$refused" -lt 2 ] || return 0
  echo $((refused + 1)) > "$gate_file"
  /usr/bin/python3 -c 'import json,sys; print(json.dumps({"decision":"block","reason":sys.argv[1]}, separators=(",", ":")))' "$1"
  exit 0
}
case "$last_msg" in
  *"<keep-going:done>"*)
    if [ -n "${plan_file:-}" ] && [ -f "$plan_file" ]; then
      missing=""
      if [ "$unchecked" -gt 0 ] 2>/dev/null; then
        missing="$unchecked unchecked slice box(es) in the plan ($plan_file): tick the ones that shipped, carry on with the rest and end each with <keep-going:slice-done>"
      fi
      [ -z "$missing" ] || refuse_gate "done refused: missing: $missing. Run what is missing, then emit <keep-going:done> again. If a gate stays red, end with <keep-going:blocked:gate-red>."
    fi
    rm -f "$gate_file"
    : > "$closeout_marker"
    rm -f "$counter_file" "$total_file" "$refuse_file"
    plugin_root="${CLAUDE_PLUGIN_ROOT:-$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && /bin/pwd -P)}"
    skill_md="${plugin_root}/skills/session-cleanup/SKILL.md"
    # Policy lives in ONE place (the session-cleanup skill); this string only
    # points at it and names what a hook must enforce: run it once, start nothing new.
    printf '{"decision":"block","reason":"Goal complete (keep-going:done). Run the session close-out ONCE now, then stop -- start no new work. Read %s and follow its numbered workflow exactly Its Apply-vs-propose table and its report shape are authoritative -- default is to ACT, finish the work rather than hand the user a to-do list, and keep the final report to a few sentences. Emit no keep-going token."}\n' "$skill_md"
    exit 0
    ;;
esac

# Paused for input -> the agent hit a genuine fork, a failing gate, or a decision
# only the user can make. Allow the stop so the turn can pause for them, but KEEP
# the marker armed: keep-going resumes on the next Stop once they have answered.
# Reset the counter so the pause does not burn the cap.
# Why: the injected instruction tells the agent to stop on a fork, but the hook
# blocks every Stop while armed -> without this exit the agent looped to the cap.
# <keep-going:done> = goal met (disarm); :blocked:<class> = paused.
#
# TYPED: a bare `blocked` was measurably a request for permission, not a real
# gate (prose cannot gate a token). So the token carries its reason CLASS and
# the hook parses it. An untyped or unknown-class blocked is treated as what it
# is: a confirmation request. It is refused and the agent is told to take its
# own recommendation.
#
# FAIL-OPEN, always: after 2 refusals on one slice the stop is allowed anyway.
# The agent must never be trapped behind a token it cannot spell. A VALID class
# is never budgeted or refused.
case "$last_msg" in
  *"<keep-going:blocked:gate-red>"*|\
  *"<keep-going:blocked:irreversible>"*|\
  *"<keep-going:blocked:credential>"*|\
  *"<keep-going:blocked:missing-input>"*|\
  *"<keep-going:blocked:design-fork>"*)
    rm -f "$counter_file" "$refuse_file"
    exit 0
    ;;
  *"<keep-going:blocked"*)
    refused=0
    [ -f "$refuse_file" ] && refused=$(cat "$refuse_file" 2>/dev/null || echo 0)
    case "$refused" in ''|*[!0-9]*) refused=0 ;; esac
    if [ "$refused" -ge 2 ]; then
      rm -f "$counter_file" "$refuse_file"
      exit 0
    fi
    echo $((refused + 1)) > "$refuse_file"
    cat <<'EOF'
{"decision":"block","reason":"That was not a valid block -- it was a request for permission, and permission for in-scope steps was already given when the goal was locked. <keep-going:blocked> now requires a reason CLASS, one of exactly these five: <keep-going:blocked:gate-red> a test/build/lint/typecheck gate is actually RED and you cannot get it green | <keep-going:blocked:irreversible> the next step is commit / push / deploy to prod / merge to main / delete / a write to shared infra | <keep-going:blocked:credential> you need a secret, token, or auth you do not have | <keep-going:blocked:missing-input> a fact only the user holds, that you cannot derive, measure, or look up | <keep-going:blocked:design-fork> two defensible paths and NO evidence separates them. THE TEST: if you can write the sentence 'I would do X' -- then it is not a fork, it is a decision. DO X. Take your own recommendation, record it as a decision made (reversible; name it in your final summary so the user can revert it), and continue the build. Do not re-ask, do not re-phrase the same question, do not offer a menu of options you could pick from yourself. If your pause genuinely fits one of the five classes, re-emit the token WITH that class on its own line and the turn will stop immediately."}
EOF
    exit 0
    ;;
esac

# Slice boundary (sentinel present) -> one slice verified, more slices remain.
# Reset the per-slice counter so `cap` guards a STUCK slice, not the total build
# length; keep the marker armed AND the total backstop intact; then fall through
# to the block below so the loop proceeds into the next slice. This is the step
# that lets a multi-slice build actually reach "finished" unattended.
#
case "$last_msg" in
  *"<keep-going:slice-done>"*)
    echo 0 > "$counter_file"
    rm -f "$refuse_file" "$gate_file"
    ;;
esac

# Absolute runaway backstop -> across ALL slices. Independent of per-slice resets
# so an unattended build can never loop forever. Disarm + allow stop at the cap.
total=0
[ -f "$total_file" ] && total=$(cat "$total_file" 2>/dev/null || echo 0)
case "$total" in ''|*[!0-9]*) total=0 ;; esac
if [ "$total" -ge "$cap_total" ]; then
  rm -f "$counter_file" "$total_file" "$refuse_file" "$marker"
  exit 0
fi

# Per-slice backstop -> after `cap` continuations on ONE slice, disarm + allow
# stop (a stuck slice = bad contract or wrong goal, not a stubborn bug).
count=0
[ -f "$counter_file" ] && count=$(cat "$counter_file" 2>/dev/null || echo 0)
case "$count" in ''|*[!0-9]*) count=0 ;; esac
if [ "$count" -ge "$cap" ]; then
  rm -f "$counter_file" "$total_file" "$refuse_file" "$marker"
  exit 0
fi
echo $((count + 1)) > "$counter_file"
echo $((total + 1)) > "$total_file"

# Otherwise: block the stop and continue — anchored, not blank.
cat <<'EOF'
{"decision":"block","reason":"Keep going: do the next in-scope step toward the locked goal; if nothing changed, say nothing new. If you drifted off the goal, say so. If you can write 'I would do X', do X and name it in your summary. Commit, push, deploy and delete still need the user's explicit ask. Stop only with one token on its own last line: <keep-going:blocked:gate-red> | <keep-going:blocked:irreversible> | <keep-going:blocked:credential> | <keep-going:blocked:missing-input> | <keep-going:blocked:design-fork>. Slice verified, more remain: re-run architect for the next slice, end with <keep-going:slice-done>. Last slice shipped: summary, then <keep-going:done>. A full-feeling context is not a reason to stop."}
EOF
exit 0
