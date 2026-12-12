#!/usr/bin/env bash
# session-digest.py must recover what a compacted chat forgot: every message
# the user typed (also the ones sent mid-turn), every file written, every commit.
# Run: bash skills/handoff/scripts/session-digest.test.sh
set -uo pipefail

here="$(cd "$(dirname "$0")" && pwd)"
tmp="$(mktemp -d)"; trap 'rm -rf "$tmp"' EXIT
fail=0
check() { if grep -qF -- "$2" "$tmp/out.md"; then echo "  ok   $1"; else echo "  FAIL $1 (missing: $2)"; fail=1; fi; }
absent() { if grep -qF -- "$2" "$tmp/out.md"; then echo "  FAIL $1 (should be absent: $2)"; fail=1; else echo "  ok   $1"; fi; }

long="$(python3 -c 'print("x" * 3000)')"
cat > "$tmp/s.jsonl" <<EOF
{"type":"user","isSidechain":false,"timestamp":"2026-10-05T09:00:00Z","message":{"role":"user","content":"Fix the importer and land the contacts"}}
{"type":"attachment","isSidechain":false,"timestamp":"2026-10-05T09:05:00Z","attachment":{"type":"queued_command","commandMode":"prompt","prompt":"also check the dedupe rule"}}
{"type":"attachment","isSidechain":false,"attachment":{"type":"queued_command","commandMode":"task-notification","prompt":"<task-notification>noise</task-notification>"}}
{"type":"user","isSidechain":false,"message":{"role":"user","content":"<task-notification><task-id>x</task-id></task-notification>"}}
{"type":"user","isSidechain":false,"isMeta":true,"message":{"role":"user","content":"Stop hook feedback: hook text"}}
{"type":"user","isSidechain":true,"message":{"role":"user","content":"subagent brief, not the user"}}
{"type":"user","isSidechain":false,"message":{"role":"user","content":[{"type":"text","text":"decision: keep the old table"}]}}
{"type":"user","isSidechain":false,"message":{"role":"user","content":"$long"}}
{"type":"assistant","isSidechain":false,"message":{"content":[{"type":"tool_use","id":"t1","name":"Write","input":{"file_path":"/repo/src/import.py","content":"x"}},{"type":"tool_use","id":"t2","name":"Edit","input":{"file_path":"/repo/README.md"}},{"type":"tool_use","id":"t3","name":"Bash","input":{"command":"git commit -m fix && git push"}},{"type":"tool_use","id":"t4","name":"Agent","input":{"description":"Audit repos","prompt":"..."}}]}}
{"type":"user","isSidechain":false,"message":{"role":"user","content":[{"type":"tool_result","tool_use_id":"t3","content":"[main 020152d] fix importer\n 2 files changed"}]}}
EOF

# A subagent's own log sits next to the transcript; its file edits are real work.
mkdir -p "$tmp/s/subagents"
echo '{"type":"assistant","isSidechain":true,"message":{"content":[{"type":"tool_use","id":"s1","name":"Edit","input":{"file_path":"'"$tmp"'/repo/skill.md"}}]}}' > "$tmp/s/subagents/agent-1.jsonl"

# A repo a file lives in: commits made after the session started are listed,
# even when the commit ran quiet (git commit -q prints no hash).
git init -q "$tmp/repo" && echo a > "$tmp/repo/skill.md"
git -C "$tmp/repo" add . && git -C "$tmp/repo" -c user.name=t -c user.email=t@t commit -q -m "quiet commit after start"

# A repo changed only through shell commands (sed, then git -C <repo> commit)
# has no Edit record; the commit command still names it.
git init -q "$tmp/shellrepo" && echo b > "$tmp/shellrepo/f"
git -C "$tmp/shellrepo" add . && git -C "$tmp/shellrepo" -c user.name=t -c user.email=t@t commit -q -m "shell-only commit"
echo '{"type":"assistant","isSidechain":true,"message":{"content":[{"type":"tool_use","id":"s2","name":"Bash","input":{"command":"cd '"$tmp"'/shellrepo && git add f && git commit -q -m x"}}]}}' >> "$tmp/s/subagents/agent-1.jsonl"

# Red first: the script must exist and run.
if ! python3 "$here/session-digest.py" "$tmp/s.jsonl" > "$tmp/out.md" 2>"$tmp/err"; then
  echo "  FAIL script did not run: $(head -3 "$tmp/err")"; exit 1
fi

check  "typed message kept"            "Fix the importer and land the contacts"
check  "mid-turn message kept"         "also check the dedupe rule"
check  "text-part message kept"        "decision: keep the old table"
absent "task notifications dropped"    "<task-notification>"
absent "hook feedback dropped"         "Stop hook feedback"
absent "subagent brief dropped"        "subagent brief, not the user"
check  "long paste truncated"          "chars cut"
check  "written file listed"           "/repo/src/import.py"
check  "edited file listed"            "/repo/README.md"
check  "commit hash found"             "020152d"
check  "subagent listed"               "Audit repos"
check  "transcript path printed"       "$tmp/s.jsonl"
check  "subagent edit listed"          "$tmp/repo/skill.md (subagent)"
check  "repo commit found via git"     "quiet commit after start"
check  "shell-only repo found"         "shell-only commit"

# A missing transcript fails loudly, never prints an empty digest.
if python3 "$here/session-digest.py" "$tmp/nope.jsonl" >/dev/null 2>&1; then
  echo "  FAIL missing transcript exited 0"; fail=1
else
  echo "  ok   missing transcript fails"
fi

exit "$fail"
