# Threat model

## What `scan` is for

A person or an AI agent is about to install, build, test or open in an editor a repository they did not write: a recruiter's coding test, a stranger's PR, a project found online. Several files in that repo can make code run **before anyone reads it**:

| Entry point | Runs when |
| --- | --- |
| `package.json` preinstall / install / postinstall / prepare | `npm install`, `npm ci` |
| `composer.json` event scripts | `composer install`, `composer update` |
| `.vscode/tasks.json` with `runOn: folderOpen` | the folder is opened and trusted in VS Code or a fork of it |
| `.devcontainer` lifecycle commands | the dev container is built or started (`initializeCommand` runs on the host) |
| git hooks installed by Husky and similar tools | the next commit |
| `.npmrc`, lockfile URLs, git dependencies | they change *where* code is downloaded from |

`scan` reads these files statically and reports known risky patterns, so the person can read the right files before running anything.

## What `scan` does

- Reads files. Never executes, imports, or installs anything from the scanned repo.
- Does not follow symbolic links.
- Skips `.git`, `node_modules` and `vendor`.
- Makes no network requests.

## What `scan` does not do

- **It does not prove a repo is safe.** It finds known patterns. Malicious code can live in ordinary source files that run when you start the app or run the tests, and it can be written to avoid any pattern list.
- It does not analyse what the dependencies themselves do. Use a package scanner (for example GuardDog, Socket, or `npm audit` for known vulnerabilities) for that.
- It does not deobfuscate code. `js-very-long-line` only hints that something is packed.

A clean scan is a reason to keep reading, not a reason to stop.

## Safer habits that complement the scan

- Open unknown repos in a disposable environment: a VM, a cloud dev environment, or a container without your home folder mounted.
- Keep real credentials (SSH keys, cloud credentials, `gh` tokens, browser profiles, wallet extensions) off that environment.
- Install with scripts disabled first (`npm install --ignore-scripts`, `composer install --no-scripts`) and read what the scripts would do.
- In VS Code, keep Workspace Trust on and choose "Don't trust" (Restricted Mode) for unknown folders.

## Planned: `install` (v0.2)

Runs the install inside a disposable container with no host mounts, no network except the package registry, dropped capabilities, and decoy credentials, then reports which files and connections the install touched. A container is a weaker boundary than a VM; this mode will document its limits per platform before release.
