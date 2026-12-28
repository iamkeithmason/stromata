import test from 'node:test'
import assert from 'node:assert/strict'
import { deinterleaveFootnotes } from './footnote-deinterleave.mjs'

// Lines from the Archive.org OCR of Huss, The Church (Schaff, 1915), whose import lost 18 passages to this function.

test('lifts a footnote block and its page number out of the prose', () => {
  const { text, notes } = deinterleaveFootnotes([
    'And although in the absence', 'of revelation, the pilgrim is not able clearly and with cer-', '',
    '1  Claudical, literally limps or falters; DuCange derives it from claudeo and', 'claudo.', '',
    '2  Referring to Prov. 8.', '', '160', '', 'THE CHURCH', '', 'tainty to determine who the holy pastor really is',
  ].join('\n'))
  assert.deepEqual(notes, ['1 Claudical, literally limps or falters; DuCange derives it from claudeo and claudo.', '2 Referring to Prov. 8.'])
  assert.match(text, /with cer-\s+tainty to determine/)
})

test('a page without footnotes keeps its text when the page before it had one', () => {
  const page = ['and at the close of the chapter it is stated how Barnabas led', 'Paul to Antioch and they were together for a whole year']
  const { text, notes } = deinterleaveFootnotes([
    'read: "The apostles and brethren which were in Judea,"', '1  Collecta. The Vulgate has coelecta with the Greek.', '',
    '64', '', 'THE CHURCH', '', ...page, '', '65', '', 'THE ROMAN CHURCH', '', 'haughtiness and self-assertion',
  ].join('\n'))
  for (const line of page) assert.ok(text.includes(line), line)
  assert.deepEqual(notes, ['1 Collecta. The Vulgate has coelecta with the Greek.'])
})

test("a chapter's last page keeps its text when only the page before had a footnote", () => {
  const last = 'which the church of Christ practises. Likewise it is to be noted'
  const { text } = deinterleaveFootnotes([
    'This faith is the foundation of the other virtues', '', '1  It would seem that Huss gets his expression from the Vulgate.', '',
    'FAITH', '', '69', '', last,
  ].join('\n'))
  assert.ok(text.includes(last))
})

test('a misread page number still ends the page when the running head is beside it', () => {
  const body = 'fire upon my altar in vain! I have no pleasure in you'
  const { text, notes } = deinterleaveFootnotes([
    'some text above', '', '1  Mistake for plerumque.', '', 'n6 THE CHURCH', '', body, '', '117', '', 'next page',
  ].join('\n'))
  assert.ok(text.includes(body))
  assert.deepEqual(notes, ['1 Mistake for plerumque.'])
})

test('a line opening with a Scripture reference is not a footnote', () => {
  const ref = '1  Peter  2  :  18.  These texts are to be understood only of'
  const { text, notes } = deinterleaveFootnotes([
    'but also to the froward,"', '', ref, 'those things which apply to servile acts', '', '184', '', 'THE CHURCH', '', 'next',
  ].join('\n'))
  assert.ok(text.includes(ref))
  assert.deepEqual(notes, [])
})
