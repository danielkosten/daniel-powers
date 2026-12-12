#!/usr/bin/env bash
# Mentor Mode — UserPromptSubmit hook. Re-anchors the classify-and-challenge
# habit. Fires ONLY when the prompt looks like a new
# initiative — a continuation or a quick question stays silent, to cut
# per-prompt noise. See the mentor-mode skill for the full rules.
#
# OPT-IN: this hook adds text to prompts, which costs tokens. It does nothing
# unless the environment variable POWERS_MENTOR=1 is set.

input=$(cat)
[ "${POWERS_MENTOR:-}" = "1" ] || exit 0
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
prompt=$(json_field "$input" prompt)

lc=$(printf '%s' "$prompt" | tr '[:upper:]' '[:lower:]')

# New-initiative signals — openings that tend to hide a real fork.
if printf '%s' "$lc" | grep -qiE "let'?s |should (we|i) |shall we |i want|i'?d like|i would like|new (skill|project|feature|idea|tool|hook|agent|plugin|repo)|build (a|an|the|out|me)|create (a|an|the)|set ?up |what if |thinking (of|about)|i'?m thinking|propose|wanna |want to (build|make|create|add|do)|brainstorm|frame this|shape this"; then
  cat <<'EOF'
<mentor-mode-reminder>
This prompt may open a new initiative. Classify: (a) continuing work · (b) new thing · (c) a question.
On (b): invoke the `shape` skill before building — it inspects the system, grills the fork, and locks the main goal. On a real fork, also run the Mentor Dialogue.
Challenge only a real fork — don't kick in open doors. (Mentor Mode)
</mentor-mode-reminder>
EOF
fi
exit 0
