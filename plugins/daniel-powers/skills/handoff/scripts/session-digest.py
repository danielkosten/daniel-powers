#!/usr/bin/env python3
"""Digest a Claude Code session transcript for a handoff.

Why: after /compact (or in a long chat) the agent writing the handoff no longer
holds the early turns in context. The transcript on disk still does. This pulls
out what a handoff must not lose: every message the user typed, including the
ones sent mid-turn; every file written or edited; every commit; every subagent.

Usage:
  python3 session-digest.py                 # newest transcript for this folder
  python3 session-digest.py <transcript.jsonl>

Stdlib only. Exits 1 with a reason when no transcript is found.
"""

import json
import os
import re
import subprocess
import sys
from pathlib import Path

# A pasted wall of text (logs, transcripts) keeps its head; the next agent can
# open the transcript for the rest. 1,500 chars holds a full spoken instruction.
MAX_CHARS = 1500
NOISE_PREFIXES = ("<task-notification>", "<system-reminder>", "Stop hook feedback")
GIT_DIR_RE = re.compile(r"(?:\bcd|git -C)\s+['\"]?([/~][^\s'\";&|]+)")
COMMIT_RE = re.compile(r"^\[[\w./-]+(?: \([^)]*\))? ([0-9a-f]{7,40})\] (.*)$", re.M)


def find_transcript(arg):
    if arg:
        p = Path(arg).expanduser()
        if not p.is_file():
            sys.exit(f"session-digest: no transcript at {p}")
        return p
    # Claude Code names a project folder after the cwd, every non-alphanumeric
    # character turned into "-". The session being handed off is the newest file.
    slug = re.sub(r"[^A-Za-z0-9]", "-", os.getcwd())
    folder = Path.home() / ".claude" / "projects" / slug
    files = sorted(folder.glob("*.jsonl"), key=lambda f: f.stat().st_mtime)
    if not files:
        sys.exit(f"session-digest: no transcripts in {folder}; pass the .jsonl path")
    return files[-1]


def text_of(content):
    if isinstance(content, str):
        return content
    parts = [
        c.get("text", "")
        for c in content
        if isinstance(c, dict) and c.get("type") == "text"
    ]
    return "\n".join(p for p in parts if p)


def clip(text):
    text = text.strip()
    if len(text) <= MAX_CHARS:
        return text
    return f"{text[:MAX_CHARS]}\n[... {len(text) - MAX_CHARS} chars cut, full text in the transcript]"


def scan(path, own_chat, acc):
    """Read one transcript. own_chat=False for a subagent log: keep its work, not its words."""
    for line in path.open(encoding="utf-8", errors="replace"):
        try:
            d = json.loads(line)
        except json.JSONDecodeError:
            continue
        if own_chat and d.get("isSidechain"):
            continue  # a subagent's own chat, not the user's
        stamp = (d.get("timestamp") or "")[:16].replace("T", " ")
        if own_chat and stamp and not acc["start"]:
            acc["start"] = d["timestamp"]
        att = d.get("attachment") or {}
        msg = d.get("message") or {}
        content = msg.get("content")
        if own_chat and att.get("type") == "queued_command" and att.get("commandMode") == "prompt":
            acc["said"].append((stamp, clip(str(att.get("prompt", "")))))
        if own_chat and d.get("type") == "user" and content and not d.get("isMeta"):
            t = text_of(content)
            if t.strip() and not t.lstrip().startswith(NOISE_PREFIXES):
                acc["said"].append((stamp, clip(t)))
        if d.get("type") == "user" and isinstance(content, list):
            for c in content:
                if isinstance(c, dict) and c.get("type") == "tool_result":
                    body = c.get("content")
                    body = body if isinstance(body, str) else text_of(body or [])
                    acc["commits"] += COMMIT_RE.findall(body)
        if d.get("type") == "assistant" and isinstance(content, list):
            for c in content:
                if not isinstance(c, dict) or c.get("type") != "tool_use":
                    continue
                inp = c.get("input") or {}
                if c.get("name") in ("Write", "Edit", "NotebookEdit") and inp.get("file_path"):
                    acc["files"].append(inp["file_path"] + ("" if own_chat else " (subagent)"))
                elif c.get("name") == "Bash" and re.search(r"git (commit|push)", inp.get("command", "")):
                    # A repo changed through shell edits has no Edit record; the
                    # commit command still names it (cd <repo> or git -C <repo>).
                    acc["repos"] += GIT_DIR_RE.findall(inp["command"])
                elif own_chat and c.get("name") == "Agent":
                    acc["agents"].append(inp.get("description", "(no description)"))


def git(repo, *args):
    r = subprocess.run(["git", "-C", repo, *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""


def repo_state(files, repos, since):
    """Git is the truth for commits: a quiet commit prints no hash to scrape."""
    roots = {}
    for f in [os.getcwd()] + [os.path.expanduser(r) for r in repos] + [f.split(" (subagent)")[0] for f in files]:
        d = f if os.path.isdir(f) else os.path.dirname(f)
        while d and not os.path.isdir(d):
            d = os.path.dirname(d)
        top = git(d, "rev-parse", "--show-toplevel") if d else ""
        if top:
            roots[top] = True
    out = []
    for top in roots:
        branch = git(top, "rev-parse", "--abbrev-ref", "HEAD")
        dirty = len([l for l in git(top, "status", "--short").splitlines() if l.strip()])
        ahead = git(top, "rev-list", "--count", "@{u}..HEAD") or "?"
        out += [f"### `{top}`", "",
                f"Branch `{branch}`, {dirty} uncommitted paths, {ahead} commits not pushed.", ""]
        log = git(top, "log", f"--since={since}", "--format=- `%h` %ad %s", "--date=format:%m-%d %H:%M") if since else ""
        out += (log.splitlines() if log else ["- no commits since the session began"]) + [""]
    return out


def main():
    path = find_transcript(sys.argv[1] if len(sys.argv) > 1 else None)
    acc = {"said": [], "files": [], "commits": [], "agents": [], "repos": [], "start": ""}
    scan(path, True, acc)
    subs = sorted((path.parent / path.stem / "subagents").glob("*.jsonl"))
    for sub in subs:
        scan(sub, False, acc)
    files = list(dict.fromkeys(acc["files"]))

    out = ["# Session digest", "", f"Transcript: `{path}`",
           f"Subagent logs: {len(subs)} in `{path.parent / path.stem / 'subagents'}`", "",
           f"## What the user said ({len(acc['said'])} messages, in order)", ""]
    for i, (stamp, t) in enumerate(acc["said"], 1):
        out += [f"### {i}. {stamp}".rstrip(), "", t, ""]
    out += [f"## Files written or edited ({len(files)})", ""]
    out += [f"- `{f}`" for f in files] or ["- none"]
    out += ["", "## Repos touched (git log since the session began; other sessions' commits included)", ""]
    out += repo_state(files, acc["repos"], acc["start"])
    out += [f"## Commit hashes printed in tool output ({len(acc['commits'])})", ""]
    out += [f"- `{h}` {s}" for h, s in acc["commits"]] or ["- none"]
    out += ["", f"## Subagents started ({len(acc['agents'])})", ""]
    out += [f"- {a}" for a in acc["agents"]] or ["- none"]
    print("\n".join(out))


if __name__ == "__main__":
    main()
