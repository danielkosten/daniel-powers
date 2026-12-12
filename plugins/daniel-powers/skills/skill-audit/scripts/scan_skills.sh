#!/usr/bin/env bash
# skill-audit: scan every SKILL.md under a skills folder, emit one TSV row each.
# Usage: scan_skills.sh [skills-dir]     (default: the current directory)
# Columns: plugin  name  last_commit  days_old  lines  desc_chars  in_readme
# Deterministic git/file inspection only. Needs bash and git; runs on macOS and Linux.
set -uo pipefail

dir="${1:-.}"
if [ ! -d "$dir" ]; then
  echo "scan_skills.sh: not a directory: $dir" >&2
  exit 2
fi
dir="$(cd "$dir" && pwd)"
today_epoch="$(date "+%s")"

printf 'plugin\tname\tlast_commit\tdays_old\tlines\tdesc_chars\tin_readme\n'

find "$dir" -maxdepth 5 -name SKILL.md -not -path '*/node_modules/*' -print | sort | while IFS= read -r skill_md; do
  [ -f "$skill_md" ] || continue
  skill_dir="$(dirname "$skill_md")"
  name="$(basename "$skill_dir")"
  parent="$(dirname "$skill_dir")"

  # Layout: <plugin>/skills/<name>/SKILL.md names the plugin; a flat skills
  # folder (or any other layout) has none.
  if [ "$(basename "$parent")" = "skills" ]; then
    plugin="$(basename "$(dirname "$parent")")"
  else
    plugin="-"
  fi

  # A README that lists the skill by name: next to the skills folder, in the
  # folder above it, or in the folder that was scanned.
  in_readme="no"
  for readme in "$parent/README.md" "$(dirname "$parent")/README.md" "$dir/README.md"; do
    if [ -f "$readme" ] && grep -q "\`$name\`" "$readme" 2>/dev/null; then
      in_readme="yes"
      break
    fi
  done

  last_commit="$(git -C "$skill_dir" log -1 --format=%cs -- "$skill_md" 2>/dev/null || echo "")"
  last_epoch="$(git -C "$skill_dir" log -1 --format=%ct -- "$skill_md" 2>/dev/null || echo "")"
  if [ -n "$last_commit" ] && [ -n "$last_epoch" ]; then
    days_old=$(( (today_epoch - last_epoch) / 86400 ))
  else
    last_commit="uncommitted"
    days_old=0
  fi

  lines="$(wc -l < "$skill_md" | tr -d ' ')"

  # description: handle both single-line and folded (`>-` / `|`) YAML. Capture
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

  printf '%s\t%s\t%s\t%s\t%s\t%s\t%s\n' \
    "$plugin" "$name" "$last_commit" "$days_old" "$lines" "$desc_chars" "$in_readme"
done
