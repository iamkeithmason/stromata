# A tool that deletes text has to say how much

*The Stromata · 28 December 2026 · from the missing pages of Hus's* De Ecclesia
*([#322](https://github.com/iamkeithmason/stromata/pull/322)); written by the weekly review from the PR, the
22 December run log and the code, not by the session that found the fault*

## In one line

The footnote tool deleted about 7,100 words of a book's own text along with its notes, and nothing noticed,
because it counts the blocks it removes and nothing read the count. A step that deletes should report how much,
and something should compare that with what was expected.

## Where it came from

`footnote-deinterleave.mjs` lifts page-bottom footnotes out of scanned prose. To find where a page's notes began it
searched upwards for note 1. On a page with no notes the search ran past the top of the page, found the previous
page's note 1, and treated everything between as notes. Notes are dropped by default, so 18 passages of
*De Ecclesia* went with them. The tool was added on 18 August; the fault was found and fixed on 22 December, by
comparing the text with its scans.

## What we did

1. **Compared the text with three scans of the same edition** and restored the 18 passages, by majority reading, with
   doubtful places checked on the page images. Keith approved the write, and the old bodies were backed up first.
2. **Fixed the cause.** The search stops at the page break, a misread page number beside a running head counts as a
   break, and "1 Peter 2 : 18" at the start of a line is no longer taken for note 1. On that scan, body words lost
   fell from 9,798 to 0.
3. **Asked what else the fault had touched.** 24 other works were compared with their sources. One other book had been
   through the same tool, and it was whole.

## What worked

- **An outside copy settled it.** Nothing inside the damaged text says a page is missing: the prose reads on, and the
  chapter headings are all there.
- **Widening the comparison past the tool.** It turned up a shortened Ratramnus (7,088 words of 12,685) that had
  nothing to do with this fault, and a Jewel translation still in copyright.
- **Choosing which way to be wrong.** The tool now leaves three or four real notes in the text, where a reader can see
  them, instead of removing words nobody can see are gone.

## What didn't, and why

- **The header called the tool conservative.** It said a block counts as footnotes only under certain conditions. The
  search for the top of the block had no such condition. The comment described the intent.
- **The tool returned `removedBlocks` and no caller used it.** The evidence was computed and thrown away. It also counts
  blocks, not words, and a whole page counts as one block.
- **Dropping was the default, and silent.** Kept as endnotes, the lost pages would have shown up as very long notes.

## The principle, stated generally

Two kinds of fault come out of a cleaning step. Leftover rubbish is visible, so it gets reported. Missing content is
invisible, so it doesn't, and complaints alone will always push the tool towards deleting more. The step has to supply
the missing half itself: how much it removed, set against how much it should have, and checked at least once against a
copy it did not produce.

## Where else it fits

- Deduplication, spam filters and log scrubbing: anything whose mistakes are absences.
- Summaries and "clean this up" edits by a model, where a dropped paragraph reads perfectly well.
- Here, `source-chrome.mjs` and `strip-source-chrome.mjs`, which also delete from text bodies.

## Rules of thumb

- A step that deletes prints words in, words out and the longest single thing removed.
- Look at the longest removal first. A footnote as long as a page is a page.
- When unsure, leave it in: a visible fault gets fixed.
- After finding a deletion fault, list everything else that went through the same step.
- If a function returns a count that no caller reads, either check it or remove it.
