#!/usr/bin/env bash
# Rebuilds the skill table in README.md from each skill's own description, so
# the README can never list a skill that is gone or miss one that was added.
#   bash scripts/skill-table.sh          rewrite README.md
#   bash scripts/skill-table.sh --check  exit 1 if README.md is out of date
set -uo pipefail
cd "$(dirname "$0")/.."
python3 - "${1:-}" <<'PY'
import pathlib, re, sys
root = pathlib.Path(".")
groups = {
  "Plan and build": ["shape", "spike", "prototype", "to-prd", "to-issues", "triage", "architect", "decision-grounds", "mentor-mode"],
  "Code quality": ["tdd", "blast-radius", "clean-codebase", "review", "self-review-before-reporting", "typescript-default", "python-automation", "go-services", "sql", "query-efficiency"],
  "Frontend and UX": ["product-ux", "frontend-qa", "ux-product-audit"],
  "Understand a codebase": ["how", "why", "create-verification-skill", "maintain-verification-skill"],
  "Finish and hand over": ["commit-pr", "session-cleanup", "handoff", "show-me-your-work", "keep-going", "project-setup"],
  "Skills about skills": ["write-a-skill", "skill-audit"],
  "Local models": ["gemma-local"],
  "Obsidian": ["obsidian", "obsidian-cli", "obsidian-markdown", "obsidian-bases", "json-canvas", "graphify", "vault-tidy"],
}
skills = {}
for f in sorted(root.glob("plugins/daniel-powers/skills/*/SKILL.md")):
    fm = f.read_text().split("---")[1]
    m = re.search(r"^description:\s*(.*?)(?=^\w[\w-]*:|\Z)", fm, re.S | re.M)
    d = re.sub(r"\s+", " ", m.group(1)).strip().strip('"').lstrip(">-| ").strip() if m else ""
    first = re.split(r"(?<=[.!?])\s", d)[0]
    skills[f.parent.name] = first
listed = {s for g in groups.values() for s in g}
missing = sorted(set(skills) - listed)
if missing: groups["Other"] = missing
out = [f"{len(skills)} skills. Type `/<name>` in Claude Code, or just describe the task: each skill loads itself when it fits.", ""]
for g, names in groups.items():
    names = [n for n in names if n in skills]
    if not names: continue
    out += [f"### {g}", "", "| Skill | What it does |", "|---|---|"]
    out += [f"| [`/{n}`](plugins/daniel-powers/skills/{n}/SKILL.md) | {skills[n].replace('|', '/')} |" for n in names]
    out.append("")
table = "\n".join(out).rstrip() + "\n"
readme = root / "README.md"
text = readme.read_text()
a, b = "<!-- skills:begin -->", "<!-- skills:end -->"
if a not in text:
    print("README.md has no skills markers", file=sys.stderr); sys.exit(1)
new = text[: text.index(a) + len(a)] + "\n" + table + text[text.index(b):]
if sys.argv[1:] == ["--check"]:
    if new != text:
        print("README skill table is out of date: run bash scripts/skill-table.sh", file=sys.stderr); sys.exit(1)
    print(f"README skill table current ({len(skills)} skills)")
else:
    readme.write_text(new); print(f"README skill table written ({len(skills)} skills)")
PY
