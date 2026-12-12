---
name: handoff
description: Writes one handoff doc that carries the whole session plus two paste-ready prompts that both carry on the work (one briefs first), so a fresh agent loses nothing. Use when the user says "hand off", "handoff", "pick this up in a fresh agent", "continue in a new session", or similar. Not session-cleanup, which closes a finished session; handoff is for work that continues elsewhere.
argument-hint: "What will the next session focus on?"
---

# handoff

Mid-stream transfer to a fresh agent. This conversation ends; another picks up
exactly where it stopped, without losing anything the user said. If the session
is finishing rather than moving, use [session-cleanup](../session-cleanup/SKILL.md)
instead.

The goal is **nothing lost**. A handoff that forgot one of the user's requests,
or a decision they made, costs more than a long handoff. Completeness comes from
pointers (a path, a hash, a command), not from re-telling: the next agent can
open a file, but it cannot recover a request nobody wrote down.

## When not to hand off

**Handoff only buys portability: something outside this window must pick the
work up** (a new chat, a new directory, a colleague, a side task forked
mid-phase). It pays for that by throwing away every primary source (diffs, tool
outputs, thinking) and re-telling them as prose. If the work stays here,
`/compact`. If nothing here matters next, `/clear`. If it is one scoped chunk,
use a subagent.

**Decide at a boundary, never mid-phase.** A phase is a chunk of work inside a
session: the grilling, the implementation, the QA. Mid-phase, continue or split
the remainder into subagents.

## Workflow

Copy this checklist and tick it off; the steps run in order.

```
- [ ] 1 digest the whole chat      - [ ] 2 every request + focus
- [ ] 3 record decisions           - [ ] 4 gather pointers
- [ ] 5 redact                     - [ ] 6 path
- [ ] 7 write (template below)     - [ ] 8 completeness check
- [ ] 9 report path                - [ ] 10 two prompts in chat
```

1. **Digest the whole chat, not what is left in context.** After `/compact` the
   early turns are gone from your context but still on disk. Run exactly:
   ```bash
   python3 <this-skill-dir>/scripts/session-digest.py
   ```
   (Python 3 standard library only; run it from the repo the session worked in;
   pass the transcript path if it picks the wrong session.) It prints every
   message the user typed, in order and including the ones sent mid-turn, every
   file written or edited (helper agents included), each repo touched with its
   branch, uncommitted count, unpushed count and commits since the session
   began, and the helper agents started. Read all of it.

2. **Account for every request.** Each of the user's messages in the digest
   becomes a row in the Status table: done (with the commit or file that proves
   it), in progress, blocked (with the reason), not started, or dropped (with
   their words dropping it). A request that maps to no row is the exact loss
   this skill exists to prevent.

   **Name work in the user's words.** A label they never typed ("Track B",
   "Phase 2", "S3", a plan's slice id) does not appear in the doc, the slug or
   the prompts; write what they asked for instead ("check the video pipeline and
   the data"). Why: a handoff that invented a label for a task left the user
   asking what it meant.

   **Set the focus.** With text after `/handoff`, that text is the focus: shape
   Goal, Next actions and the continue prompt around it, and still account for
   every other request. With nothing after `/handoff` (the common case), the
   focus is the work in flight: the latest request that is not done, else the
   last thing being worked on. Write `Focus (inferred): ...` in the Goal section
   so the next agent knows nobody stated it. Never ask the user for a focus; the
   digest holds it.

3. **Record decisions where they live, then list them.** For each decision made
   this session (a choice the user made, or one you made and they did not
   reverse):
   - the project keeps a decision log or ledger (`DECISIONS.md`, `docs/adr/`, a
     tracker): add it there, in that file's format, with a check that proves the
     decision is in place if the format has one;
   - otherwise the handoff's Decisions table is the record.
   Never write decisions into a glossary file (`CONTEXT.md`): it holds words
   only. The handoff's Decisions table names each decision, the user's words,
   and where it is recorded.

4. **Gather pointers, do not restate.** Docs, plans, ADRs, scripts, commands,
   commits, branches, worktrees, running background jobs, published URLs,
   reports: reference each by absolute path, hash or URL. Copy the project's
   open decision or task rows verbatim under Open. List skills the next agent
   should read, with their paths.

5. **Redact everywhere.** No API keys, tokens, passwords, connection strings or
   personal data in the doc, the prompts or the chat reply. Name a secret by its
   variable (`REDIS_URL`), never its value, not even to warn that it needs
   rotating.

6. **Pick the path: `<repo-root>/tmp/handoffs/YYYY-MM-DD-<kebab-slug>.md`.**
   `<repo-root>` from `git rev-parse --show-toplevel`; slug is a 2 to 5 word focus
   summary; the date is today unless stated.
   - `tmp/` is gitignored, so the file stays out of history. Ensure `.gitignore`
     has `tmp/` before writing; if missing, add the line under a `# Transient`
     header.
   - A handoff another repo, issue or PR must cite by path goes to
     `docs/_spent/<year>/YYYY-MM-DD-<slug>.md` and is committed.
   - Never `docs/handoffs/` (it rots: the folder fills with handoffs for shipped
     work), never `/tmp` or `/var/folders/` (unpastable and cleaned without
     warning). Not in a git repo: a `handoffs/` folder in the user's home
     directory.

7. **Write the doc from the template below.** Up to 400 lines, and every line a
   fact or a pointer, never narration. Over 400 means re-telling what a file
   already holds: replace it with the path.

8. **Completeness check.** Walk the digest's message list once more against the
   doc. Every request has a Status row, every decision a Decisions row, every repo
   in the digest a line under Where things are. If one is missing, return to
   step 2.

9. **Report the path, absolute**, so it is clickable in any terminal.

10. **Print the two prompts in chat, last thing in the reply, always.** Nothing
    after the second fenced block: the paste block is the end of the screen
    (shape below). Any short status note goes above the prompts in this one
    reply.

## The doc template

```markdown
# Handoff: <focus> (<YYYY-MM-DD>)

## Goal and mode
<What the session set out to do, in the user's words where possible. The mode:
mid-implementation of X / debugging Y / grilling Z / auditing W.>
Done when: <the finish line: a number or check that says the work is over,
e.g. "every class >= 0.85 on the held-out set". The user's if they set one, else
your recommendation marked as the agent's call.>

## Status
| Request (user's words, short) | State | Proof or reason |
|---|---|---|
| ... | done / in progress / blocked / not started / dropped | commit `abc123`, file, or why |

## Decisions
| Decision | User's words | Recorded at |
|---|---|---|

## Open questions for the user
<Only what they alone can answer. Each one sentence, with the recommended answer.>

## Next actions, in order
1. <Concrete: file path or exact command. The first one is what "go" starts.>

## Where things are
- Repos: <path, branch, uncommitted / unpushed counts, from the digest>
- Docs, plans, ADRs: <paths>
- Scripts and commands: <exact commands that run or verify the work>
- Running or scheduled: <background jobs, timers, deploys>
- Published: <URLs, PRs, branches pushed>

## Verify the current state
<Commands whose output proves what Status claims, e.g. a test run, a count.>

## Dead ends, do not revisit
<What was tried and failed, and why.>

## Skills to read
<name: absolute SKILL.md path>

## Source
Transcript: <path from the digest>. For anything this doc missed, run
`python3 <this-skill-dir>/scripts/session-digest.py <transcript>` or grep it.
```

## The two prompts

**One file per handoff, and the prompts are never in it.** The prompts go in
chat, the state goes in the file. Putting the next chat's prompt in a second
handoff file instead of in the reply is the failure to avoid.

The user picks which one to paste. **Both build.** The first gives a short brief
and then gets on with the work; neither one stops to wait for a go. A brief
prompt that says "write nothing until I say go" makes every fresh chat brief,
stop, and need a second paste.

````
**Brief me, then build:**
```
Read <absolute-path-to-handoff>.md. That is the full state of the last session.
Brief me in a few lines: where we are, what was decided, what is open. Then
check the finish line (<the finish line>): if it is met, stop and report.
Otherwise do next action 1: <the concrete action>, then carry on down the list,
under this repo's rules. Stop only for an action that needs the user's say-so
(sending to a person, a live deploy, money, deleting data); an open question
that is not one of those gets your recommended answer, logged as the agent's
call.
Read these skills first: <a>, <b>.
```

**Continue** (starts the next action):
```
Read <absolute-path-to-handoff>.md. That is the full state.
We're <mode>. Done when: <the finish line>. Check it first: if it is met, stop,
report, and start no new round. Otherwise do next action 1: <the concrete
action, with path or command>, then carry on down the list.
Read these skills first: <a>, <b>.
```
````

Rules for both:

- **Absolute path** to the handoff doc, so it resolves from any folder.
- **Paste-ready.** No placeholders left for the user to fill in.
- **Fenced**, each in its own block, so the terminal gives a clean copy.
- **Next action 1 is work, never "wait for the user's yes".** A choice they have
  not made, that needs no say-so, goes in as the agent's call under Decisions and
  the next action builds on it.
- Both prompts name the finish line and one concrete first action. A continuation
  may be sent with nobody watching, and without a finish line an open-ended job
  (raise accuracy, find more) never stops. Why: an accuracy-raising chain
  auto-continued across 13 sessions over three days with no finish line.

## Sweep

Gitignore keeps stale handoffs out of history but never clears the folder.
[session-cleanup](../session-cleanup/SKILL.md) runs the sweep:

```bash
find tmp/handoffs -name '*.md' -mtime +14 -delete
```

After 14 days a handoff describes work either shipped or abandoned; git and the
changelog hold the truth.
