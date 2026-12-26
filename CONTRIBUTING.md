# Contributing

Use Node 22 or newer. No installation step is needed.

1. Reproduce the issue with a small Markdown snippet and a minimal scripts object. Remove tokens and private data.
2. Add a regression case to check.test.mjs. For syntax changes include a similar line that should be ignored.
3. Run `npm run test` and `npm run check` from the root.
4. Describe the previous and new output in your pull request. Document any change to matching rules.

Keep the scanner read-only. Never execute examples or package scripts during analysis.
For a bug report, include the OS, Node version, command, expected result and actual output.

