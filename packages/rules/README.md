# @safe-takehome/rules

Plain-data rules for spotting traps in an unfamiliar repository before anything runs: install hooks that fetch code, editor tasks that run on folder open, odd registries, obfuscated code.

```js
import { rules } from '@safe-takehome/rules';
import { validateRule } from '@safe-takehome/rules/validate';
```

Each rule is the parsed form of a YAML file in [`rules/`](../../rules). The format is described in [`docs/rule-format.md`](../../docs/rule-format.md) and [`schema/rule.schema.json`](../../schema/rule.schema.json). Any scanner may use these rules; the reference implementation is the [`safe-takehome`](../cli) CLI.

License: MIT.
