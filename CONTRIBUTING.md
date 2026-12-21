# Contributing

Thanks for helping. Most contributions are a single detection rule, and you do not need to know TypeScript to write one.

## Add a rule (about an evening)

1. **Pick an issue** labelled `good first issue` or `rule`, and comment that you are taking it. If you have your own idea, open a "New rule" issue first so nobody duplicates it.
2. **Copy the template:** `rules/_template.yaml` to `rules/<ecosystem>/<id>.yaml`. The `id` is kebab-case and must match the file name.
3. **Add fixtures:**
   - `fixtures/<id>/bad/`: the smallest files that should trigger the rule.
   - `fixtures/<id>/good/`: a realistic, normal project that should **not** trigger it. This is what keeps false positives down, so make it look like real code (for example, Laravel's default `composer.json` scripts).
4. **Test from the `safe-takehome` repository root:** use Node.js 20 or later. Run `npm ci --ignore-scripts` to install dependencies from the lockfile without running install scripts, then `npm test -- --rule <id>`. Replace `<id>` with the rule ID.
5. **Open a PR** using the template. A maintainer replies within 48 hours.

The full format is in [docs/rule-format.md](docs/rule-format.md).

## Fixture safety rules

Fixtures are checked into a public repo and scanned by antivirus tools. They must be harmless.

- Use `example.invalid` (or a subdomain of it) for every URL. The test suite fails on other hosts.
- Never paste a real payload, real malware, real wallet addresses or real credentials. A fixture only needs the *shape* that the rule matches.
- No real binaries. A file named `helper.exe` containing plain text is enough.
- Do not run `npm install` or `composer install` inside a fixture folder.

## Writing a good rule

- **One signal per rule.** Two ideas means two rules (and two PRs).
- **Prefer precision.** A rule that fires on popular, legitimate projects will be ignored. Before opening the PR, scan two or three real projects in that ecosystem: `npm run scan -- path/to/project`.
- **Severity:** `high` = runs automatically and fetches or hides code; `medium` = unusual and worth reading before install; `low` = a weak hint.
- **`why`** is shown to the user. Say what runs, when, and what a normal project would do instead.
- **References:** link a public write-up of the technique when one exists.

## Other contributions

- **Report a trap you have seen:** use the "Report a trap" issue form. Strip anything that identifies a victim.
- **Engine changes** (new match types, output formats, the planned container mode): open an issue to discuss first.
- **Translations of docs** are welcome.

## Code of conduct

See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md). To report a vulnerability in safe-takehome itself, see [SECURITY.md](SECURITY.md).
