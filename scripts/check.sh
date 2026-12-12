#!/usr/bin/env bash
# Checks this plugin the way a new user would meet it. Runs on every push
# (.github/workflows/check.yml) and locally: bash scripts/check.sh
#   1. manifests and hooks.json parse
#   2. every hook script and bin helper passes bash -n; hook tests pass
#   3. every skill has frontmatter: name equals its folder, a description
#      under 1,024 characters
#   4. every relative link in a skill resolves
#   5. nothing personal-shaped: absolute home paths, email addresses,
#      credential shapes
#   6. the README skill table matches the skills
#   7. claude plugin validate passes (when the claude CLI is installed)
set -uo pipefail
cd "$(dirname "$0")/.."
fail=0
say()  { printf '  %s %s\n' "$1" "$2"; }
bad()  { say "✗" "$1"; fail=1; }

echo "== manifests =="
for j in .claude-plugin/marketplace.json plugins/daniel-powers/.claude-plugin/plugin.json plugins/daniel-powers/hooks/hooks.json; do
  python3 -m json.tool "$j" >/dev/null 2>&1 && say "✓" "$j" || bad "$j does not parse"
done

echo "== scripts =="
while IFS= read -r f; do
  bash -n "$f" 2>/dev/null || bad "bash -n $f"
done < <(find plugins/daniel-powers/hooks plugins/daniel-powers/bin plugins/daniel-powers/skills -type f \( -name '*.sh' -o -path '*/bin/*' \))
say "✓" "bash -n on every hook, helper and skill script"
if [ -f plugins/daniel-powers/hooks/tests/hooks.test.sh ]; then
  bash plugins/daniel-powers/hooks/tests/hooks.test.sh >/dev/null 2>&1 && say "✓" "hook tests" || bad "hook tests (run: bash plugins/daniel-powers/hooks/tests/hooks.test.sh)"
fi

echo "== skills =="
n=0
for d in plugins/daniel-powers/skills/*/; do
  s=$(basename "$d"); f="$d/SKILL.md"; n=$((n + 1))
  [ -f "$f" ] || { bad "$s has no SKILL.md"; continue; }
  name=$(awk '/^---$/{c++; next} c==1 && /^name:/{sub(/^name: */,""); print; exit}' "$f")
  [ "$name" = "$s" ] || bad "$s: frontmatter name is '$name'"
  desc=$(awk '/^---$/{c++; next} c==1' "$f" | awk '/^description:/{p=1} p && /^[a-z-]+:/ && !/^description:/{p=0} p' | tr '\n' ' ')
  [ -n "$desc" ] || bad "$s: no description"
  [ "${#desc}" -le 1040 ] || bad "$s: description over 1,024 characters"
  # relative markdown links resolve, from the file that holds them; links
  # inside code blocks and inline code are examples, not links
  while IFS= read -r md; do
    while IFS= read -r link; do
      target="${link%%#*}"; [ -z "$target" ] && continue
      [ -e "$(dirname "$md")/$target" ] || bad "$s: broken link $link in ${md#$d}"
    done < <(awk '/^[[:space:]]*(```|~~~)/{f=!f; next} !f{gsub(/`[^`]*`/,""); print}' "$md" |
             grep -oE '\]\([^)#: ]+(#[^)]*)?\)' | sed -E 's/^\]\(//; s/\)$//' | grep -vE '^(https?|mailto):' | sort -u)
  done < <(find "$d" -name '*.md')
done
say "✓" "$n skills checked"
bash scripts/skill-table.sh --check >/dev/null 2>&1 && say "✓" "README skill table current" || bad "README skill table out of date (run: bash scripts/skill-table.sh)"

echo "== nothing personal-shaped =="
hits=$(grep -rnIE '/Use[r]s/[A-Za-z]|/hom[e]/[a-z]+/|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|gh[pousr]_[A-Za-z0-9]{20,}|sk-[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY' \
  --exclude-dir=.git --exclude=check.sh . | grep -v 'noreply@anthropic.com' || true)
[ -z "$hits" ] && say "✓" "no home paths, emails or credential shapes" || { printf '%s\n' "$hits" | sed 's/^/      /'; bad "personal-shaped text found"; }

echo "== claude plugin validate =="
if command -v claude >/dev/null 2>&1; then
  claude plugin validate . >/dev/null 2>&1 && say "✓" "marketplace" || bad "claude plugin validate ."
  claude plugin validate plugins/daniel-powers >/dev/null 2>&1 && say "✓" "plugin" || bad "claude plugin validate plugins/daniel-powers"
else
  say "-" "skipped: claude CLI not installed"
fi

echo
[ "$fail" -eq 0 ] && echo "check: all passed" || { echo "check: failed"; exit 1; }
