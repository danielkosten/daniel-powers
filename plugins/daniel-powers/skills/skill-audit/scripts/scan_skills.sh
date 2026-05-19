#!/usr/bin/env bash
# skill-audit — scan every sibling skill's SKILL.md, emit one TSV row each.
# Columns: name  last_commit  days_old  lines  desc_chars  in_readme
# Deterministic git/file inspection only. Bash 3.2 safe (macOS), git + coreutils.
set -uo pipefail

# This script: skills/skill-audit/scripts/scan_skills.sh → skills dir is two up.
script_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
skills_dir="$(cd "$script_dir/../.." && pwd)"
readme="$skills_dir/README.md"
today_epoch="$(date "+%s")"

printf 'name\tlast_commit\tdays_old\tlines\tdesc_chars\tin_readme\n'

for skill_md in "$skills_dir"/*/SKILL.md; do
  [ -f "$skill_md" ] || continue
  name="$(basename "$(dirname "$skill_md")")"

  last_commit="$(git -C "$skills_dir" log -1 --format=%cs -- "$skill_md" 2>/dev/null || echo "")"
  if [ -n "$last_commit" ]; then
    lc_epoch="$(date -j -f "%Y-%m-%d" "$last_commit" "+%s" 2>/dev/null || echo "$today_epoch")"
    days_old=$(( (today_epoch - lc_epoch) / 86400 ))
  else
    last_commit="uncommitted"
    days_old=0
  fi

  lines="$(wc -l < "$skill_md" | tr -d ' ')"

  # description: handle both single-line and folded (`>-` / `|`) YAML — capture
  # from `description:` to the next top-level key or the closing `---`.
  desc="$(awk '
    /^---[[:space:]]*$/ { fm++; next }
    fm!=1 { next }
    /^description:/ {
      cap=1; s=$0
      sub(/^description:[[:space:]]*/, "", s)
      sub(/^[>|][+-]?[[:space:]]*$/, "", s)
      buf=s; next
    }
    cap && /^[A-Za-z_][A-Za-z0-9_-]*:/ { cap=0 }
    cap { l=$0; sub(/^[[:space:]]+/, "", l); buf=(buf=="" ? l : buf " " l) }
    END { print buf }
  ' "$skill_md")"
  desc_chars="${#desc}"

  if [ -f "$readme" ] && grep -q "\`$name\`" "$readme" 2>/dev/null; then
    in_readme="yes"
  else
    in_readme="no"
  fi

  printf '%s\t%s\t%s\t%s\t%s\t%s\n' \
    "$name" "$last_commit" "$days_old" "$lines" "$desc_chars" "$in_readme"
done
