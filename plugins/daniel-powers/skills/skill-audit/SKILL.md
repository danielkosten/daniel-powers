---
name: skill-audit
description: Audit the plugin's skill set for skill debt — flag skills gone stale (long unedited), bloated (SKILL.md well over ~100 lines), with weak or oversized descriptions, missing from the README, or overlapping another skill. Use when you want a skill audit or periodic skill review, or asks "audit my skills", "are any skills stale", "skill debt", or "which skills should I cut".
---


# skill-audit

Every skill is maintenance owed — "skill debt". This finds the skills not
paying rent: stale, bloated, mis-described, orphaned, or overlapping.

## Quick start

```bash
bash "<this-skill-dir>/scripts/scan_skills.sh" > /tmp/skill-audit.tsv
```

The script scans every sibling skill's `SKILL.md` and emits one TSV row each:
`name  last_commit  days_old  lines  desc_chars  in_readme`. It is deterministic
file/git inspection only — the judgement below is yours.

## Workflow

1. **Run the script.** Read the TSV.
2. **Flag each skill against these thresholds:**
   - **Stale** — `days_old` high (no edit in many weeks). Stale ≠ bad for a
     stable practice skill; judge whether it still matches the codebase.
   - **Bloated** — `lines` over ~120. `write-a-skill` targets under 100; a big
     SKILL.md should be trimmed or split into reference files.
   - **Weak description** — `desc_chars` under ~120 (no real triggers) or over
     1024 (past the hard cap).
   - **Orphan** — `in_readme` = `no`. Either add it to `skills/README.md` or it
     should not exist.
3. **Overlap check.** Read the descriptions. Two skills triggering on the same
   words blur which one fires — consolidate them or sharpen the boundary.
4. **Contradiction check.** Spot-read flagged skills against the project's rules
   and `CLAUDE.md` — a skill that contradicts a rule is worse than no skill.
5. **Report.** A table: `skill | issue | action` where action is one of
   *trim · split · merge · document · cut · keep*. Recommend plainly — do not
   ask "A or B?". A skill that has not earned its place gets **cut**.

## Verdict lens

Simplicity over complexity, YAGNI. The goal is a small, sharp set (Boris
Cherny runs ~7) — not a large one. Bias toward cut and merge over keep.
