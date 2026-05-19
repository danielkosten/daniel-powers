#!/usr/bin/env bash
# daniel-powers — shared hook helper. Sourced by daniel-powers hooks.
# Extracts one field from a hook's stdin JSON (already captured into a string).
# Tries the top-level key first, then tool_input.<key> — so one helper serves
# both event fields (session_id, cwd, prompt, hook_event_name, tool_name) and
# tool-call fields (file_path, command). Replaces the ~6-line python one-liner
# that was copy-pasted across every hook (audit U30). Bash 3.2 safe.
# Usage:  . "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
#         value=$(json_field "$input_json" file_path)
json_field() {
  printf '%s' "$1" | /usr/bin/python3 -c '
import sys, json
key = sys.argv[1]
try:
    d = json.load(sys.stdin)
except Exception:
    sys.exit(0)
if not isinstance(d, dict):
    sys.exit(0)
v = d.get(key)
if v is None:
    ti = d.get("tool_input")
    if isinstance(ti, dict):
        v = ti.get(key)
print(v if v is not None else "")
' "$2" 2>/dev/null
}
