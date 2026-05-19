#!/usr/bin/env bash
# daniel-powers — PostToolUse(Edit|Write) hook.
# What: format the file just written, with the formatter the project already uses.
# Why:  formatting drift creates noisy diffs. Auto-formatting on write keeps the
#       tree clean without the model spending tokens on it.
# Runs synchronously inside the hook's 5s timeout — formatting one file is
# sub-second, and a detached `&` raced the agent's next read/edit (audit U8).
# Best-effort: never blocks, silent if no formatter is available.

input=$(cat)
. "$(dirname "${BASH_SOURCE[0]}")/lib/json-field.sh"
path=$(json_field "$input" file_path)

[ -n "$path" ] && [ -f "$path" ] || exit 0

case "$path" in
  *.py)
    command -v ruff >/dev/null 2>&1 && ruff format "$path" >/dev/null 2>&1
    ;;
  *.go)
    command -v gofmt >/dev/null 2>&1 && gofmt -w "$path" >/dev/null 2>&1
    ;;
  *.ts|*.tsx|*.js|*.jsx|*.json|*.css|*.md)
    if command -v biome >/dev/null 2>&1; then
      biome format --write "$path" >/dev/null 2>&1
    elif command -v prettier >/dev/null 2>&1; then
      prettier --write "$path" >/dev/null 2>&1
    fi
    ;;
esac
exit 0
