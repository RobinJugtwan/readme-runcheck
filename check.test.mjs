import test from 'node:test'
import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { check } from './check.mjs'

const scripts = { build: 'exit 99', 'test:ci': 'exit 1' }
for (const manager of ['npm', 'yarn', 'pnpm', 'bun']) {
  test(manager + ' checks inline scripts and shell blocks', () => {
    const md = 'Use `'+manager+' run test:ci`.\r\n~~~bash\r\n$ '+manager+' run buid -- --watch\r\n~~~'
    assert.deepEqual(check(md, scripts), {
      checked: 2, issues: [{line: 3, manager, script: 'buid', suggestion: 'build'}]
    })
  })
}

test('skip unsupported shell contexts and optional commands', () => {
  const md = ['```sh','npm run nope --workspace a','npm run nope --if-present',
    'npm run nope && echo ok','npm run $VAR','npm install','```'].join('\n')
  assert.equal(check(md).checked, 0)
})
test('long fences contain nested samples', () => {
  assert.equal(check('````md\n```bash\nnpm run missing\n```\n````').checked, 0)
})
test('two examples on one line', () => {
  assert.equal(check('`npm run one` then `bun run two`').issues.length, 2)
})
test('no suggestion for ties or unrelated names', () => {
  const result = check('`npm run cat` `npm run publish`', { bat:'', mat:'' })
  assert.deepEqual(result.issues.map(i => i.suggestion), [null, null])
})
test('inherited keys are not scripts', () => {
  assert.equal(check('`npm run constructor`').issues.length, 1)
})
test('invalid scripts are rejected', () => assert.throws(() => check('', [])))
const cli = (...args) => spawnSync(process.execPath, ['cli.mjs', ...args], {encoding:'utf8'})
test('CLI checks project docs', () => {
  const result = cli('--json','README.md','CONTRIBUTING.md')
  assert.equal(result.status, 0, result.stderr)
  assert.ok(JSON.parse(result.stdout).checked >= 2)
})
test('CLI reports example location and exits 1', () => {
  const result = cli('--package','example/package.json','example/README.md')
  assert.equal(result.status, 1)
  assert.match(result.stdout, /README.md:4 .*npm run build/)
})
test('CLI exits 2 on unreadable input', () => assert.equal(cli('absent.md').status, 2))
test('CLI exits 2 on invalid JSON', () => assert.equal(cli('--package','README.md').status, 2))
