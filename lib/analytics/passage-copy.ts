/**
 * passage-copy: a reader copied part of a text (Cmd/Ctrl+C, right-click Copy, or the
 * phone's Copy). Asked for by Keith on 2 Dec 2026 as a signal for highlights and saved
 * passages. The event records how much was copied and where, never the words.
 */

/** Words in a selection, counted the way a reader would (whitespace-separated). */
export function copiedWordCount(selection: string): number {
  const t = selection.trim()
  return t ? t.split(/\s+/).length : 0
}

/** At most this many copy events per session, so one busy reader can't swamp the count. */
export const PASSAGE_COPY_SESSION_CAP = 20
