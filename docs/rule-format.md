# Rule format

A rule is one YAML file at `rules/<ecosystem>/<id>.yaml`. The machine-readable schema is [`schema/rule.schema.json`](../schema/rule.schema.json); editors with YAML schema support can use it for autocompletion.

```yaml
id: npm-install-script-remote-fetch       # kebab-case, same as the file name
title: An install script downloads or evaluates remote code
severity: high                            # high | medium | low
ecosystem: npm                            # npm | composer | editor | git | generic (= folder name)
match:
  files: ["package.json", "**/package.json"]
  json_path: [scripts.preinstall, scripts.postinstall]
  regex: '(curl|wget|https?://)'
  flags: i
why: >
  Shown to the user. What runs, when, and what a normal project does instead.
references:                               # optional
  - https://docs.npmjs.com/cli/v10/using-npm/scripts
author: "@your-github-handle"
```

## `match`

`files` (required) is a list of globs relative to the repo root. Dotfiles match. `**/` also matches the root. `exclude` (optional) is a list of globs to skip.

The folders `.git`, `node_modules` and `vendor` are never entered.

Then use **exactly one** of these:

| Field | Fires when | Example |
| --- | --- | --- |
| `regex` | any line of a matching file matches. One finding per hit, with line number | `.husky/**` containing `curl` |
| `json_path` | the path exists in a matching JSON file | `scripts.preinstall` exists at all |
| `json_path` + `regex` | the value at the path matches (non-strings are tested as JSON) | `dependencies.*` starting with `git+` |
| `path_exists: true` | a file matching `files` exists | `**/*.exe` |
| `line_length: N` | a line is at least N characters (N >= 200). One finding per file | packed JavaScript |

`json_path` is a dot path; `*` matches any key or array index. A list of paths is allowed. Files that are not valid JSON (for example JSON with comments) are skipped, so use `regex` for those, as `vscode-task-runs-on-folder-open` does.

`regex` is a JavaScript regular expression. In YAML, put it in single quotes so backslashes are kept: `'\bcurl\b'`. `flags` may contain `i`, `m`, `s`, `u`. Lookaheads are allowed, which is how "any host except X" is written: `'^(?!https://registry\.npmjs\.org/)'`.

Need a match type that does not exist? Open an issue: new match types are engine work, not rule work.

## Fixtures

```
fixtures/<id>/bad/    must produce at least one finding for this rule
fixtures/<id>/good/   must produce none
```

`npm test` checks both, for every rule, and rejects URLs to real hosts. See the safety rules in [CONTRIBUTING.md](../CONTRIBUTING.md#fixture-safety-rules).
