---
name: write-a-skill
description: Creates a new agent skill with proper structure, progressive disclosure, and bundled resources. Use when the user wants to create, write, or build a new skill.
---

# Writing Skills

## Process

1. **Gather requirements** - ask the user about:
   - What task/domain does the skill cover?
   - What specific use cases should it handle?
   - Does it need executable scripts or just instructions?
   - Any reference materials to include?

2. **Draft the skill** - create:
   - SKILL.md with concise instructions
   - Additional reference files if content exceeds 500 lines
   - Utility scripts if deterministic operations needed

   Hold the draft against the rubric in
   [skill-rules.md](../skill-audit/references/skill-rules.md).

3. **Check the shape** - fix each failure and check again; go on only when all
   pass:
   - `name` equals the folder name; the description is under 1,024 characters.
   - `wc -l SKILL.md` is at most 500 lines.
   - Every file in `references/` is linked straight from SKILL.md, and a linked
     file over 100 lines opens with a contents list.
   - Every relative link in the skill resolves to a file that exists.

4. **Review with the user** - present the draft and ask:
   - Does this cover your use cases?
   - Anything missing or unclear?
   - Should any section be more/less detailed?

## Skill Structure

```
skill-name/
├── SKILL.md           # Main instructions (required)
├── REFERENCE.md       # Detailed docs (if needed)
├── EXAMPLES.md        # Usage examples (if needed)
└── scripts/           # Utility scripts (if needed)
    └── helper.js
```

## SKILL.md Template

```md
---
name: skill-name
description: Brief description of capability. Use when [specific triggers].
---

# Skill Name

## Quick start

[Minimal working example]

## Workflows

[Step-by-step processes with checklists for complex tasks]

## Advanced features

[Link to separate files: See [REFERENCE.md](REFERENCE.md)]
```

Add `disable-model-invocation: true` to the frontmatter only for a skill that
pushes, publishes or posts outside the machine, so it runs only when the user
asks for it by name.

## Description Requirements

The description is the only part of the skill the model sees before it decides
to load it. It also shows in the `/` menu, where the user picks from it.

**Goal**: Give the reader enough info to know:

1. What capability this skill provides
2. When/why to trigger it (specific keywords, contexts, file types)

**Format**:

- Max 1024 chars, no angle brackets
- Write in third person
- First sentence: what it does
- Second sentence: "Use when [specific triggers]"

**Good example**:

```
Extract text and tables from PDF files, fill forms, merge documents. Use when working with PDF files or when user mentions PDFs, forms, or document extraction.
```

**Bad example**:

```
Helps with documents.
```

The bad example gives no way to tell this skill from other document skills.

## When to Add Scripts

Add utility scripts when:

- Operation is deterministic (validation, formatting)
- Same code would be generated repeatedly
- Errors need explicit handling

Scripts save tokens and improve reliability vs generated code.

## When to Split Files

Split into separate files when:

- SKILL.md body nears 500 lines
- Content has distinct domains (finance vs sales schemas)
- Advanced features are rarely needed

## Review Checklist

After drafting, verify:

- [ ] Description includes triggers ("Use when...")
- [ ] SKILL.md body under 500 lines
- [ ] Install or run line next to every script the skill runs
- [ ] No time-sensitive info
- [ ] Consistent terminology
- [ ] Concrete examples included
- [ ] References one level deep
