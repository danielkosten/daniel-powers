#!/usr/bin/env bash
# daniel-powers — hook tests. Pipes sample hook JSON into the hooks and checks
# the allow / block / no-op result. Exits non-zero on any failure.
# Run: bash plugins/daniel-powers/hooks/tests/hooks.test.sh
here="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
fail=0
pass=0
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

check() { # name, expected, actual
  if [ "$2" = "$3" ]; then pass=$((pass+1)); echo "ok   $1"
  else fail=$((fail+1)); echo "FAIL $1 (expected $2, got $3)"; fi
}
bash_json() { /usr/bin/python3 -c 'import json,sys; print(json.dumps({"tool_name":"Bash","tool_input":{"command":sys.argv[1]}}))' "$1"; }

# every hook parses
for h in "$here"/*.sh "$here"/lib/*.sh; do
  bash -n "$h" 2>/dev/null; check "bash -n $(basename "$h")" 0 $?
done

# git-guardrails: exit 2 = block, 0 = allow
gg() { printf '%s' "$1" | bash "$here/git-guardrails.sh" >/dev/null 2>&1; echo $?; }
check "git-guardrails blocks force push"      2 "$(gg "$(bash_json 'git push --force origin main')")"
check "git-guardrails blocks clustered -fu"   2 "$(gg "$(bash_json 'git push -fu origin main')")"
check "git-guardrails blocks +refspec"        2 "$(gg "$(bash_json 'git push origin +main')")"
check "git-guardrails blocks branch delete"   2 "$(gg "$(bash_json 'git push origin --delete old')")"
check "git-guardrails blocks reset --hard"    2 "$(gg "$(bash_json 'git reset --hard HEAD~1')")"
wrapped=$(printf 'git push \\\n  --force origin main')
check "git-guardrails blocks a wrapped force" 2 "$(gg "$(bash_json "$wrapped")")"
check "git-guardrails blocks checkout ."      2 "$(gg "$(bash_json 'git checkout .')")"
check "git-guardrails blocks malformed input" 2 "$(gg '{"tool_input":{"command":null}}')"
check "git-guardrails allows plain push"      0 "$(gg "$(bash_json 'git push origin main')")"
check "git-guardrails allows push then rm -f" 0 "$(gg "$(bash_json 'git push origin main && rm -f x.txt')")"
check "git-guardrails allows non-git command" 0 "$(gg "$(bash_json 'ls -la')")"
check "git-guardrails honours the allow token" 0 "$(gg "$(bash_json 'git reset --hard HEAD~1 # GUARDRAILS_ALLOW')")"

# keep-going: no marker -> silent allow; armed marker -> block JSON
export TMPDIR="$tmp"
proj="$tmp/proj"; mkdir -p "$proj"
kg_in=$(/usr/bin/python3 -c 'import json,sys; print(json.dumps({"cwd":sys.argv[1],"session_id":"t1"}))' "$proj")
out=$(printf '%s' "$kg_in" | bash "$here/keep-going.sh" 2>/dev/null)
check "keep-going without a marker is a no-op" "" "$out"
sha=$(printf '%s' "$(cd "$proj" && /bin/pwd -P)" | shasum | cut -c1-16)
touch "$tmp/powers-keepgoing-active-$sha"
out=$(printf '%s' "$kg_in" | bash "$here/keep-going.sh" 2>/dev/null)
case "$out" in *'"decision":"block"'*) r=block ;; *) r="$out" ;; esac
check "keep-going with an armed marker blocks the stop" block "$r"
# done sentinel in the transcript -> close-out (block once), then disarm
tr="$tmp/t.jsonl"
printf '%s\n' '{"message":{"role":"assistant","content":[{"type":"text","text":"All shipped.\n<keep-going:done>"}]}}' > "$tr"
kg_done=$(/usr/bin/python3 -c 'import json,sys; print(json.dumps({"cwd":sys.argv[1],"session_id":"t1","transcript_path":sys.argv[2]}))' "$proj" "$tr")
printf '%s' "$kg_done" | bash "$here/keep-going.sh" >/dev/null 2>&1
out=$(printf '%s' "$kg_done" | bash "$here/keep-going.sh" 2>/dev/null)
check "keep-going allows the stop after close-out" "" "$out"
[ -f "$tmp/powers-keepgoing-active-$sha" ]; check "keep-going disarms the marker" 1 $?
unset TMPDIR

# mentor-classifier: no-op unless POWERS_MENTOR=1
mp='{"prompt":"let us build a new skill"}'
out=$(printf '%s' "$mp" | env -u POWERS_MENTOR bash "$here/mentor-classifier.sh" 2>/dev/null)
check "mentor-classifier is a no-op by default" "" "$out"
out=$(printf '%s' "$mp" | POWERS_MENTOR=1 bash "$here/mentor-classifier.sh" 2>/dev/null)
case "$out" in *mentor-mode-reminder*) r=reminder ;; *) r="$out" ;; esac
check "mentor-classifier speaks with POWERS_MENTOR=1" reminder "$r"
out=$(printf '%s' '{"prompt":"what time is it"}' | POWERS_MENTOR=1 bash "$here/mentor-classifier.sh" 2>/dev/null)
check "mentor-classifier is silent on a plain question" "" "$out"

echo; echo "$pass passed, $fail failed"
[ "$fail" -eq 0 ]
