---
name: skill-audit
description: "Audits a set of skills for skill debt: flags skills gone stale (long unedited), bloated (SKILL.md body over 500 lines), with weak or oversized descriptions, missing from the README, or overlapping another skill. Use for a periodic skill review, or when the user asks \"audit my skills\", \"are any skills stale\", \"skill debt\", or \"which skills should I cut\"."
---

# skill-audit

Every skill is maintenance owed: "skill debt". This finds the skills not paying
rent: stale, bloated, mis-described, orphaned, or overlapping.

## Quick start

Run the scan on the folder that holds the skills. It takes the folder as its one
argument and defaults to the current directory:

```bash
bash <this-skill-dir>/scripts/scan_skills.sh <skills-folder> > skill-audit.tsv
```

Needs only bash and git; it runs on macOS and Linux. The script finds every
`SKILL.md` under the folder (a plugin's `skills/` folder, or a repo root that
holds several plugins) and emits one TSV row each:
`plugin  name  last_commit  days_old  lines  desc_chars  in_readme`. It is
deterministic file and git inspection only; the judgement below is yours.

## Workflow

1. **Run the script.** Read the TSV.
2. **Flag each skill against these thresholds:**
   - **Stale**: `days_old` high (no edit in many weeks). Stale is not bad for a
     stable practice skill; judge whether it still matches the codebase.
   - **Bloated**: `lines` over 500, the recommended limit for a SKILL.md body
     (https://platform.claude.com/docs/en/agents-and-tools/agent-skills/best-practices).
     Split the detail into reference files linked from SKILL.md.
   - **Weak description**: `desc_chars` under about 120 (no real triggers) or
     over 1024 (past the hard cap).
   - **Orphan**: `in_readme` is `no`. Either add it to the plugin's README or it
     should not exist.
3. **Overlap check.** Read the descriptions. Two skills triggering on the same
   words blur which one fires: consolidate them or sharpen the boundary.
4. **Rules check.** Read [skill-rules.md](references/skill-rules.md) and hold each
   flagged skill against it: shape, degrees of freedom, checklists,
   dependencies, writing, frontmatter.
5. **Contradiction check.** Spot-read flagged skills against the project's rules
   and `AGENTS.md` / `CLAUDE.md`. A skill that contradicts a rule is worse than
   no skill.
6. **Report.** A table: `plugin | skill | issue | action` where action is one of
   *trim, split, merge, document, cut, keep*. Recommend plainly; do not ask
   "A or B?". A skill that has not earned its place gets **cut**.

## Verdict lens

Simplicity over complexity, YAGNI. The goal is a small, sharp set, not a large
one. Bias toward cut and merge over keep. To write or rewrite a skill that
failed the audit, use [write-a-skill](../write-a-skill/SKILL.md).
