#!/usr/bin/env node
import { readFileSync } from 'node:fs'
import { check } from './check.mjs'

const usage = 'Usage: readme-runcheck [--json] [--package path] [README.md ...]'
const read = file => readFileSync(file, 'utf8').replace(/^\uFEFF/, '')

function main(args) {
  let manifest = 'package.json'
  let json = false
  const files = []
  while (args.length) {
    const arg = args.shift()
    if (arg === '--help') return console.log(usage)
    if (arg === '--json') json = true
    else if (arg === '--package' && args.length) manifest = args.shift()
    else if (arg.startsWith('-')) throw new Error(usage)
    else files.push(arg)
  }
  if (!files.length) files.push('README.md')
  const pkg = JSON.parse(read(manifest))
  if (!pkg || typeof pkg !== 'object' || Array.isArray(pkg)) throw new Error('Invalid package manifest')
  const report = { checked: 0, issues: [] }
  for (const file of files) {
    const result = check(read(file), pkg.scripts)
    report.checked += result.checked
    for (const issue of result.issues) report.issues.push({ file, ...issue })
  }
  if (json) console.log(JSON.stringify(report, null, 2))
  else {
    for (const { file, line, manager, script, suggestion } of report.issues) {
      const hint = suggestion ? ' Try ' + JSON.stringify(manager + ' run ' + suggestion) + '.' : ''
      console.log('%s:%d Missing script "%s".%s', file, line, script, hint)
    }
    console.log('%d checked, %d missing', report.checked, report.issues.length)
  }
  if (report.issues.length) process.exitCode = 1
}

try {
  main(process.argv.slice(2))
} catch (error) {
  console.error('readme-runcheck: %s', error.message)
  process.exitCode = 2
}
