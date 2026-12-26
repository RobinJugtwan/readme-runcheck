// Recognize standalone examples, never interpret a shell expression.
function* examples(markdown) {
  let fence
  for (const [index, line] of markdown.split(/\r?\n/).entries()) {
    const marker = line.match(/^ {0,3}(`{3,}|~{3,})(.*)$/)
    if (fence) {
      if (marker && marker[1][0] === fence.char && marker[1].length >= fence.size && !marker[2].trim()) {
        fence = undefined
      } else if (fence.shell) yield [index + 1, line.trim()]
    } else if (marker) {
      fence = {
        char: marker[1][0], size: marker[1].length,
        shell: /^(?:sh|shell|bash|zsh|console|powershell|pwsh|cmd|terminal)?$/i.test(marker[2].trim())
      }
    } else {
      for (const match of line.matchAll(/(?<!`)`([^`]+)`(?!`)/g)) yield [index + 1, match[1].trim()]
    }
  }
}

function suggestion(name, scripts) {
  // Bounded edit distance keeps suggestions useful even with large manifests.
  if (name.length > 64) return null
  let best = Math.min(3, Math.ceil(name.length / 3))
  let result = null
  for (const key of scripts) {
    if (Math.abs(key.length - name.length) > best) continue
    let row = Array.from({ length: name.length + 1 }, (_, i) => i)
    for (const ch of key) {
      const next = [row[0] + 1]
      for (let i = 0; i < name.length; i++) {
        next.push(Math.min(row[i+1]+1, next[i]+1, row[i]+Number(ch !== name[i])))
      }
      row = next
    }
    const distance = row.at(-1)
    if (distance <= best) {
      result = distance === best && result !== null ? '' : key
      best = distance
    }
  }
  return result || null
}

export function check(markdown, scripts = {}) {
  if (!scripts || typeof scripts !== 'object' || Array.isArray(scripts) ||
      Object.values(scripts).some(value => typeof value !== 'string')) {
    throw new Error('Expected a scripts object with string values')
  }
  const names = new Set(Object.keys(scripts))
  const issues = []
  let checked = 0
  for (const [line, text] of examples(markdown)) {
    const command = text.replace(/^\$\s+/, '')
    if (/[;&|<>`$]/.test(command) || /\s(?:--(?:if-present|workspace[s]?|prefix|cwd|filter|dir|recursive)|-[wCrF])(?:=|\s|$)/.test(command)) continue
    const match = command.match(/^(npm|pnpm|yarn|bun)\s+run\s+([a-zA-Z0-9_][\w.:-]*)(?:\s+.*)?$/)
    if (!match) continue
    checked++
    const [, manager, script] = match
    if (!names.has(script)) issues.push({ line, manager, script, suggestion: suggestion(script, names) })
  }
  return { checked, issues }
}
