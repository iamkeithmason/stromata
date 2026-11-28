import { test } from 'node:test'
import assert from 'node:assert/strict'
import { insertEditorNote, nextEditorLabel, noteProblemMessage, noteProblems } from './notes'

const BODY = 'The same teachers.[^1] More.\n\nTrue philosophy,[^2] here.\n\n[^1]: Androgathius.\n[^2]: An expression.'

test('a body whose markers and definitions match has no problems', () => {
  assert.equal(noteProblemMessage(BODY), null)
  assert.equal(noteProblemMessage('No notes at all, and a bracket [1].'), null)
})

test('a marker with no definition, and a definition with no marker, are both caught', () => {
  const p = noteProblems('Text.[^1] Text.[^ed1]\n\n[^1]: One.\n[^3]: Orphan.')
  assert.deepEqual(p.undefinedRefs, ['ed1'])
  assert.deepEqual(p.unusedDefs, ['3'])
  assert.equal(noteProblemMessage('Text.[^1]'), 'Notes: no definition for [^1].')
})

test('a label defined twice is caught', () => {
  assert.deepEqual(noteProblems('A.[^1]\n\n[^1]: x\n[^1]: y').duplicateDefs, ['1'])
})

test("editor's notes count up from the highest ed label, ignoring the translator's numbers", () => {
  assert.equal(nextEditorLabel(BODY), 'ed1')
  assert.equal(nextEditorLabel('A.[^ed1] B.[^ed4]\n\n[^ed1]: x\n[^ed4]: y'), 'ed5')
})

test('inserting puts the marker at the cursor and an empty definition after the others', () => {
  const at = BODY.indexOf(' More.')
  const out = insertEditorNote(BODY, at)
  assert.equal(out.label, 'ed1')
  assert.ok(out.body.startsWith('The same teachers.[^1][^ed1] More.'))
  assert.ok(out.body.endsWith('[^2]: An expression.\n[^ed1]: '))
  assert.equal(out.cursor, out.body.length)
  // Once the note is typed, the body is consistent.
  assert.equal(noteProblemMessage(out.body + 'Our note.'), null)
})

test('inserting into a body with no notes starts a definitions block after a blank line', () => {
  const out = insertEditorNote('One paragraph.\n', 3)
  assert.equal(out.body, 'One[^ed1] paragraph.\n\n[^ed1]: ')
})

test('an inserted note left empty is caught', () => {
  const out = insertEditorNote('One paragraph.', 3)
  assert.equal(noteProblemMessage(out.body), 'Notes: nothing written for [^ed1].')
})
