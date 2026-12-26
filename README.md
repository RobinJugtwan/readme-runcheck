# readme-runcheck

Catch stale setup instructions before a contributor hits “Missing script”.

Runcheck compares script names in Markdown with the keys in a package.json.
It reads local files without installing dependencies, running scripts or calling a network service.

## See a failure in 10 seconds

From this checkout with Node.js 22 or newer, run

```sh
node cli.mjs --package example/package.json example/README.md
```

```text
example/README.md:4 Missing script "buid". Try "npm run build".
1 checked, 1 missing
```

The example deliberately exits with code 1. Change `buid` to `build` in a copy of the example and run again to see the check pass.

## Check your own project

Copy `cli.mjs` and `check.mjs` together into a folder called `tools/runcheck` in your project. From the project root, run

```sh
node tools/runcheck/cli.mjs
node tools/runcheck/cli.mjs --json README.md docs/setup.md
node tools/runcheck/cli.mjs --package apps/web/package.json apps/web/README.md
```

Paths are relative to the working directory. Defaults are `package.json` and `README.md`.
Each invocation uses one manifest. Run separately for each workspace.

| Exit | Meaning |
| --- | --- |
| 0 | All recognized names exist. Check the count since zero examples also passes. |
| 1 | At least one script is missing. |
| 2 | Input, JSON or argument error. See stderr. |

## Pull requests

After checking out your project and setting up Node, add this step to your workflow. Keep the two files together as shown above.

```yaml
- name: Check documented commands
  run: node tools/runcheck/cli.mjs README.md
```

For custom reporting, import `check(markdown, scripts)` from [check.mjs](check.mjs).
It returns the same report as `--json` with the file field omitted from each issue.

```json
{
  "checked": 1,
  "issues": [
    {"file":"example/README.md","line":4,"manager":"npm","script":"buid","suggestion":"build"}
  ]
}
```

## What gets checked?

- Explicit `run` commands for npm, pnpm, Yarn and Bun. Examples can use a leading dollar prompt, colon-separated script names and trailing arguments.
- Single-backtick inline code and standalone lines in unlabeled or shell fences, including PowerShell. Prose and JavaScript fences are ignored.
- Suggestions use edit distance. Ambiguous matches get no suggestion.

This is a small pattern matcher. It assumes a single package, ignores directory changes and does not parse full Markdown or shell syntax. Avoid chained commands, multiline examples, quoted names, workspace flags and package manager shorthand. Implicit defaults and executable fallbacks may be reported as missing. A match checks only the declared name. Script behavior and dependencies remain untested.

## Development

Run `npm run check` to validate this project's own docs and `npm run test` to run the tests. See [contributing](CONTRIBUTING.md) for how to report missed examples.

[MIT license](LICENSE)
