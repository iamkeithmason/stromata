import test from 'node:test'
import assert from 'node:assert/strict'
import { sentenceCase, marginHeadings, tufteToBooks } from './tufte-html.mjs'

// Shapes taken from andrewjacobs.org/translations/doctrina.html (Dec 2026).
const page = `<html><body>
<h3><strong>Introduction</strong></h3><p>Not part of the text.</p>
<h3><strong>Translation</strong></h3>
<p>[71] <bookquote>Teaching of Jacob, newly baptized.<label class="margin-toggle sidenote-number"></label><input class="margin-toggle" type="checkbox"> <span class="sidenote">This manuscript title, from <em>Paris Coislin 299</em>.</span></bookquote></p>
<p><em>Skip ahead to: <a href="#Book%20II">Book II</a></em></p>
<h3><a name="Book I"><em>BOOK I</em></a></h3>
<p><label class="margin-toggle">*</label><input type="checkbox"><span class="marginnote"><em><b>First Meeting</b></em></span>[71-75] Jacob arrives.</p>
<p>6. The Scripture says "<em>to the ground</em> [207] <em>and <i>slack</i></em>" (Jer 1:5).<label class="margin-toggle sidenote-number"></label><span class="sidenote"><em>biasmous</em>, i.e., diarrhea.</span> More.</p>
<h3> <a name="Book II">BOOK II </a></h3>
<p>1. <label class="margin-toggle"></label><span class="marginnote">THAT CHRIST IS THE SON OF GOD.
   Second meeting.</span> And after two days.<label class="margin-toggle sidenote-number"></label><span class="sidenote">Note one of Book II.</span></p>
<p><a rel="license" href="http://creativecommons.org/licenses/by-nc/4.0/">This work is licensed under a Creative Commons licence</a></p>
</body></html>`

test('margin titles are sentence-cased, keeping names', () => {
  assert.equal(sentenceCase('JUSTUS, AN UNBAPTIZED JEW, ARRIVES'), 'Justus, an unbaptized Jew, arrives')
  assert.equal(sentenceCase("ON CHRIST'S COMING"), "On Christ's coming")
})

test('a margin note carrying a meeting marker gives a ## meeting and a ### topic', () => {
  assert.deepEqual(marginHeadings('THAT CHRIST IS THE SON OF GOD.    Second meeting.'),
    ['## Second meeting', '### That Christ is the Son of God'])
  assert.deepEqual(marginHeadings('First Meeting'), ['## First meeting'])
})

test('a page becomes one body per book, with sidenotes as numbered notes', () => {
  const books = tufteToBooks(page, { base: 'https://andrewjacobs.org/translations/doctrina.html', prefaceAt: /^Translation$/i, startAt: /^BOOK I\b/, splitAt: /^BOOK\b/ })
  assert.equal(books.length, 2)
  const [one, two] = books.map(b => b.body)
  assert.match(one, /^\[71\] Teaching of Jacob, newly baptized\.\[\^1\]/, 'the title paragraph opens Book I')
  assert.doesNotMatch(one, /Introduction|Not part|Skip ahead/)
  assert.match(one, /## First meeting\n\n\[71-75\] Jacob arrives\./)
  assert.match(one, /^6\\\. The Scripture/m, 'a paragraph number is not a list')
  assert.match(one, /\*to the ground\* \[207\] \*and slack\*/, 'no nested or space-eaten italics')
  assert.match(one, /\[\^1\]: This manuscript title, from \*Paris Coislin 299\*\./)
  assert.match(one, /diarrhea\.\[\^2\]|Jer 1:5\)\.\[\^2\]/)
  assert.match(one, /\[\^2\]: \*biasmous\*, i\.e\., diarrhea\./)
  assert.match(two, /^## Second meeting\n\n### That Christ is the Son of God\n\n1\\\. And after two days\.\[\^1\]/, 'notes restart at 1 in each book')
  assert.doesNotMatch(two, /licensed/)
})
