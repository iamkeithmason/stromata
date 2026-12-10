/**
 * em-dash-check — finds em dashes in the words The Stromata writes itself
 * (Keith, 7 Dec 2026, after the jury review flagged them as a tell of
 * machine-written copy). The rule: in the site's own copy use a comma, colon,
 * brackets or an ellipsis; where a dash is truly needed, an en dash (–).
 *
 * Only user-facing strings count: string literals, template-literal text and
 * JSX text in .ts/.tsx. Regex literals and comments are never read, so code commentary may keep
 * its dashes. The historical texts and their translators' punctuation live in
 * the database, not in code, and are out of scope by construction.
 *
 * A string that must hold an em dash on purpose (a regex or replacement that
 * handles a source text's own dashes, say) is allowed by an `em-dash-ok`
 * comment on the same line or the line above, with the reason beside it.
 */
import ts from 'typescript'

export const EM_DASH = '—'

const STRING_KINDS = new Set([
  ts.SyntaxKind.StringLiteral,
  ts.SyntaxKind.NoSubstitutionTemplateLiteral,
  ts.SyntaxKind.TemplateHead,
  ts.SyntaxKind.TemplateMiddle,
  ts.SyntaxKind.TemplateTail,
  ts.SyntaxKind.JsxText,
])

const ALLOW = /em-dash-ok/

/** Em dashes in the user-facing strings of one source file. */
export function findEmDashes(source, file = 'file.tsx') {
  if (!source.includes(EM_DASH)) return []
  const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, kind)
  const lines = source.split('\n')
  const hits = []
  const visit = node => {
    if (STRING_KINDS.has(node.kind)) {
      const text = node.getText(sf)
      if (text.includes(EM_DASH)) {
        const start = node.getStart(sf)
        const offset = text.indexOf(EM_DASH)
        const line = sf.getLineAndCharacterOfPosition(start + offset).line
        const allowed = ALLOW.test(lines[line] ?? '') || ALLOW.test(lines[line - 1] ?? '')
        if (!allowed) hits.push({ file, line: line + 1, text: text.trim().replace(/\s+/g, ' ').slice(0, 120) })
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return hits
}
