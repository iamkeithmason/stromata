/**
 * rehype plugin: turn remark-gfm's footnotes into notes that sit beside their markers.
 *
 * Bodies store notes as standard markdown footnotes (`[^1]` in the text, `[^1]: …` at the end;
 * editor's notes take an `ed` prefix, `[^ed1]`). remark-gfm renders those as a numbered
 * <sup><a> per reference and one endnotes <section> at the foot of the page. The reader wants
 * each note next to the words it glosses instead (card "Reader footnotes: show translators' notes
 * on text pages"): in the margin on a wide screen, in a sheet opened by the marker on a phone.
 *
 * So this plugin moves each definition out of the endnotes section to just after the first
 * reference to it, and drops the section. The marker becomes
 *   <sup data-note-ref="<id>" data-note-num="<n>">
 * and the note
 *   <span data-note="<id>" data-note-num="<n>" data-note-kind="translator|editor">…</span>
 * which MarkdownBody renders as a popover button and a popover. There is one copy of each note
 * in the page, and the same markup serves both widths; CSS decides which layout shows.
 *
 * The note is a <span> because it sits inside the paragraph: its own paragraphs become
 * <span class="note-para"> (a <p> inside a <p> would be broken up by the HTML parser), and the
 * "back to text" arrows are dropped, since a note never leaves the reader's place.
 *
 * Runs server-side (MarkdownBody is a server component), so the notes are in the cached page and
 * nothing is fetched.
 */
import type { Element, ElementContent, Root, RootContent } from 'hast'

/** gfm's id prefix for a definition's <li>, and the href of a reference to it. */
const DEF_ID = /^user-content-fn-(.+)$/

export type NoteKind = 'translator' | 'editor'

/** An `ed`-prefixed label (`[^ed1]`) is the editor's, never the translator's. */
export function noteKind(label: string): NoteKind {
  return /^ed/i.test(label) ? 'editor' : 'translator'
}

/** Does a markdown body carry any footnote reference? (Cheap test for mounting the note script.) */
export function hasFootnotes(body: string): boolean {
  return /\[\^[^\]\s]+\](?!:)/.test(body)
}

function isElement(n: unknown): n is Element {
  return !!n && typeof n === 'object' && (n as { type?: string }).type === 'element'
}

function textOf(n: ElementContent | RootContent): string {
  if (n.type === 'text') return n.value
  if ('children' in n) return (n.children as ElementContent[]).map(textOf).join('')
  return ''
}

/** A definition's body, made inline: backrefs dropped, block elements turned into spans. */
function inlineDefinition(children: ElementContent[]): ElementContent[] {
  const out: ElementContent[] = []
  for (const c of children) {
    if (!isElement(c)) {
      // gfm puts newline text nodes between a definition's blocks; they render as nothing.
      if (c.type === 'text' && !c.value.trim()) continue
      out.push(c)
      continue
    }
    if (c.tagName === 'a' && c.properties?.dataFootnoteBackref !== undefined) continue
    const kids = inlineDefinition(c.children)
    if (c.tagName === 'p' || c.tagName === 'div' || c.tagName === 'blockquote') {
      out.push({ type: 'element', tagName: 'span', properties: { className: ['note-para'] }, children: kids })
    } else if (c.tagName === 'ul' || c.tagName === 'ol' || c.tagName === 'li') {
      out.push({ type: 'element', tagName: 'span', properties: { className: ['note-para'] }, children: kids })
    } else {
      out.push({ ...c, children: kids })
    }
  }
  // A trailing space left where the backref was.
  const last = out[out.length - 1]
  if (last && last.type === 'text') last.value = last.value.replace(/\s+$/, '')
  return out
}

/** The id a reference points at, if this <sup> is a gfm footnote reference. */
function referenceOf(sup: Element): { id: string; num: string } | null {
  if (sup.tagName !== 'sup') return null
  const a = sup.children.find(isElement)
  if (!a || a.tagName !== 'a' || a.properties?.dataFootnoteRef === undefined) return null
  const href = String(a.properties?.href ?? '')
  const m = DEF_ID.exec(href.replace(/^#/, ''))
  if (!m) return null
  return { id: m[1], num: textOf(a).trim() }
}

export function rehypeNotes(options: { idPrefix?: string } = {}) {
  const prefix = options.idPrefix ?? 'note'
  return (tree: Root) => {
    // 1. Take the endnotes section out, keeping each definition by id.
    const defs = new Map<string, ElementContent[]>()
    const takeSection = (parent: Root | Element) => {
      parent.children = (parent.children as RootContent[]).filter(child => {
        if (isElement(child) && child.tagName === 'section' && child.properties?.dataFootnotes !== undefined) {
          const ol = child.children.find(c => isElement(c) && c.tagName === 'ol') as Element | undefined
          for (const li of ol?.children ?? []) {
            if (!isElement(li) || li.tagName !== 'li') continue
            const m = DEF_ID.exec(String(li.properties?.id ?? ''))
            if (m) defs.set(m[1], inlineDefinition(li.children))
          }
          return false
        }
        if (isElement(child)) takeSection(child)
        return true
      }) as typeof parent.children
    }
    takeSection(tree)
    if (defs.size === 0) return

    // 2. Mark each reference, and put its note right after the first one.
    const placed = new Set<string>()
    const walk = (parent: Root | Element) => {
      const kids = parent.children as RootContent[]
      for (let i = 0; i < kids.length; i++) {
        const child = kids[i]
        if (!isElement(child)) continue
        const ref = referenceOf(child)
        if (!ref) {
          walk(child)
          continue
        }
        const def = defs.get(ref.id)
        const domId = `${prefix}-${ref.id}`
        kids[i] = {
          type: 'element',
          tagName: 'sup',
          properties: { dataNoteRef: domId, dataNoteNum: ref.num, dataNoteKind: noteKind(ref.id) },
          children: [{ type: 'text', value: ref.num }],
        }
        if (def && !placed.has(ref.id)) {
          placed.add(ref.id)
          kids.splice(i + 1, 0, {
            type: 'element',
            tagName: 'span',
            properties: { dataNote: domId, dataNoteNum: ref.num, dataNoteKind: noteKind(ref.id) },
            children: def,
          })
          i++
        }
      }
    }
    walk(tree)
  }
}
