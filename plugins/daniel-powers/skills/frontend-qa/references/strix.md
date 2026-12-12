# Attack test for apps with logins

Strix (github.com/usestrix/strix, Apache-2.0) runs AI agents that attack a
running app the way a hacker would: they log in, try to see other users' data,
inject input, and prove each finding with a working exploit. A code reviewer
reads code; this tests the live app. Read in full before the first run.

## When

- The app takes logins or holds user data, and it is about to launch for the
  first time, or a change touched login, sessions or who can see what.
- Not for static pages, read-only dashboards behind an access proxy, or
  every small change. One run per launch or per auth change.

## Hard limits

- **Never a live or client-facing URL without the user's yes in this session.**
  Strix sends real attack traffic and can write, delete and send mail as the
  test accounts. Its own instructions tell its agents that the target list is
  "a starting scope, not a ceiling", so the only real fence is which URL you
  give it and what its network reaches.
- **Never point it at the real project folder.** A local folder is mounted
  into its sandbox writable, and the agents edit the files. Give it a
  throwaway copy: `git worktree add /tmp/strix-<app> HEAD`, or a `cp -R`.
- **Test accounts only, fake data only.** A local run or a staging copy with
  two or more seeded users, so it can try to read one user's data as the other.
- **Run it on a machine you can spare** (it needs Docker and runs for a while),
  not the machine you are working on.

## Model and key

- Check the model provider's rules: some providers' safety filters block
  most attack steps unless the account is enrolled in a security-testing
  programme. Use a model the Strix docs list as working for this.
- Use a separate API key for this, kept in your secret store and passed to the
  one command. Never export it in a shell startup file.
- `STRIX_TELEMETRY=0` turns off its anonymous usage reporting.

## Install and run

Install with `pipx install strix-agent==<version>` and pin the version you
tested. Never the `curl | bash` installer.

```bash
STRIX_TELEMETRY=0 strix -n \
  -t http://localhost:3000 -t /tmp/strix-<app> \
  --scan-mode quick --max-budget 10 --fail-on high \
  --instruction-file /tmp/strix-<app>-accounts.txt
```

- `--max-budget` is the spend cap in USD, checked after each answer, so it
  can run slightly over. Start with `quick` and 10; go `deep` only after a
  quick run is clean and the user agrees on the cost.
- The accounts file names the two test users and what each may and may not
  see. Delete it after the run.
- Results land in `strix_runs/<run>/`; `strix view` opens them.

## After the run

- Every finding is a claim. Reproduce it yourself before calling it real;
  its agents can lock onto false alarms.
- A real finding gets the normal fix loop: a failing test that shows the hole,
  then the fix, then rerun the same scan.
- Report in plain words: what an attacker could do, to whose data, and whether
  it is fixed. Never paste exploit payloads or tokens.
