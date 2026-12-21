## What this changes

<!-- New rule? Name its id and the issue it closes: "Adds npm-foo-bar, closes #12" -->

## Checklist for new rules

- [ ] `rules/<ecosystem>/<id>.yaml`, with `id` matching the file name
- [ ] `fixtures/<id>/bad/` triggers the rule, `fixtures/<id>/good/` looks like a real project and does not
- [ ] Fixtures are harmless: only `example.invalid` URLs, no real payloads or binaries
- [ ] `npm test -- --rule <id>` passes
- [ ] I scanned at least one real project in this ecosystem and the rule did not fire on legitimate code
