---
name: safe-takehome
description: Scan an unfamiliar repository for install-time and open-time traps before installing, building, testing or running it. Use when about to run npm/pnpm/yarn install, composer install, a build, tests, or a dev container in a repo the user did not write themselves - a recruiter's coding test or take-home, a repo cloned from a link, a stranger's pull request, a downloaded project.
---

# safe-takehome: scan before install

Code in an unfamiliar repo can run before anyone reads it: npm and Composer install scripts, VS Code tasks that run on folder open, dev container commands, git hooks. Fake job interviews use this to steal developer credentials, and it works the same way on an AI agent that runs install on its own.

## When to use

Before the **first** install, build, test, or dev-container command in a repository that the user did not write, including:

- a coding test or take-home from a recruiter or company
- a repo cloned from a link someone sent
- a pull request or branch from someone outside the user's team
- a downloaded or unzipped project

Skip it for the user's own projects and for repos already scanned in this session with no new commits.

## Steps

1. Run the scan from outside the repo's influence. Do not run any script, Makefile target or package manager command from the repo first.

   ```
   npx --yes safe-takehome@latest scan <repo-dir>
   ```

   (`npx` installs the scanner itself from npm. It does not install anything from the scanned repo.)

2. Read the exit code and output:
   - **Exit 1 (HIGH findings):** stop. Do not install, build, run tests, or open the folder in an editor. Show the user each HIGH finding with its file and evidence, explain in one or two sentences what would have run, and ask how they want to proceed. Offer to show the exact file contents.
   - **Exit 0 with MEDIUM or LOW findings:** tell the user what was found, read the flagged files yourself, and summarise whether they look legitimate before continuing.
   - **Exit 0 with no findings:** say the scan found no known patterns, and that this does not prove the repo is safe. Continue, preferring `npm install --ignore-scripts` / `composer install --no-scripts` for the first install when the user agrees.

3. Never edit or delete the flagged files unless the user asks.

## Notes

- `safe-takehome scan --json` gives machine-readable findings if you need to process them.
- The scan is static and does not execute anything. It cannot see malicious code hidden in ordinary source files; if the user plans to run the project, suggest a disposable environment without their real credentials.
