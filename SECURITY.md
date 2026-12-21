# Security policy

## Reporting a vulnerability in safe-takehome

If you find a way to make safe-takehome itself execute code from a scanned repo, read files outside it, or hide a known pattern from a rule (a bypass), please report it privately through GitHub: **Security → Report a vulnerability** on this repository. Do not open a public issue.

You will get a reply within 72 hours. Rule bypasses that are not specific to safe-takehome (for example, "obfuscated code avoids all regexes") are better filed as normal issues.

## Reporting a malicious repository

This project does not take down repositories. Report malicious repos to GitHub (`Report repository` on the repo page) and malicious packages to the registry (npm: `npm report`, Packagist: contact the Packagist team). If you want a rule for the technique, use the "Report a trap" issue form and leave out anything that identifies a victim.
