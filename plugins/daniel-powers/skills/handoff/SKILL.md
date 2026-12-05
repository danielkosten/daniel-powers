---
name: handoff
description: Save a handoff and paste-ready prompts so a fresh agent can pick up mid-stream. Use for handoff, clear and continue, clear and brief me, or moving unfinished work into a new session. Use session-cleanup for finished work.
argument-hint: "[continue | brief] [optional focus for the next session]"
---

# Handoff

## Write the handoff

1. Capture the user's objective and current mode, decisions, constraints, completed work, exact verification state, and the next actionable step or decision. Include the absolute working directory, branch if relevant, and paths to existing artifacts. Reference durable plans instead of restating them.
2. Use `mktemp "${TMPDIR:-/tmp}/handoff-XXXXXX"` to create a private file. Read it before writing if the edit tool requires it. Write the handoff and verify that it is readable and nonempty.
3. Always return the file link and these two copyable kickoff prompts with the actual absolute paths filled in. Place each in its own plain text code block, with no placeholders.

   **Continue**

   > Read the handoff at <absolute file path>. Work from <absolute working directory>. Verify the current state, then continue from the next actionable step. Preserve the decisions and constraints in the handoff.

   **Brief me**

   > Read the handoff at <absolute file path>. Work from <absolute working directory>. Brief me on what is done, what remains, and the next decision or action. Stop after the brief and wait for my direction.

## Start a fresh Codex chat

With no launch mode, prepare the handoff and prompts. In Codex CLI, tell the user they can run `/clear` and paste one prompt into the fresh composer. An optional focus shapes the handoff without selecting a launch mode.

When the user explicitly selects `continue` or `brief` as a launch mode, or asks to clear and continue or clear and brief, start a fresh Codex chat with that prompt on surfaces that support it. In CMUX, open a fresh terminal tab in the current pane, preserving the previous tab for reference:

- Use `cmux identify --json` to resolve the calling window, workspace, pane and old surface. Use the caller, since the user's focus can move during the handoff.
- Build the initial command as `codex -C <working directory> <kickoff prompt>`, using shell-safe quoting for each argument. Use the Codex executable from PATH or its verified absolute path.
- Pass that single command string to `cmux new-surface --type terminal --window <window ref> --workspace <workspace ref> --pane <pane ref> --working-directory <working directory> --command <command string> --focus true`. Verify the returned new surface and report which mode was sent. Keep the saved handoff and both prompts available.
- If CMUX is unavailable or launch fails, report what happened and return the paste-ready prompts. If a surface was created but startup is uncertain, inspect it before attempting another launch.

### Optional old-tab close

Keep the old tab open by default. If the user asks to close it after the handoff, include the captured old window, workspace and surface refs in the new chat's kickoff, together with a request to help with a manual close after the old agent finishes. Offer a manual close from the new tab only after the new chat has visibly acknowledged the kickoff and the old agent has finished writing its handoff and response. Confirm that the old Codex session is available to resume; a new surface existing, a timer, or text sent to a terminal does not establish those conditions. Give the user the captured old surface and a fully targeted `cmux close-surface --window <old window> --workspace <old workspace> --surface <old surface>` command, with the actual refs filled in. Never target the focused or current surface by default. If the old surface identity, completion, or transcript recovery is uncertain, leave it open and say why. Do not have the old agent close its own tab or run an unattended close.
