/**
 * tufte-config.mjs — one entry per translation staged by `tufte-to-markdown.mjs`.
 *
 * Andrew S. Jacobs's translations are CC BY-NC 4.0, not public domain. Every entry therefore sets
 * `license`, and the prospect carries Keith's `copyright_ruling` (scripts/lib/copyright.mjs, ground
 * 4). Non-commercial means web only: none of these goes into a Stromata print edition without
 * Jacobs's written permission.
 */
const JACOBS_ATTRIBUTION = (work) =>
  `${work}, translated by Andrew S. Jacobs (andrewjacobs.org), licensed under CC BY-NC 4.0.`

export default {
  'teaching-of-jacob-newly-baptized': {
    url: 'https://andrewjacobs.org/translations/doctrina.html',
    author: 'Anonymous (Carthage, 7th century)',
    genre: 'Dialogue',
    themes: ['christology', 'scripture', 'eschatology', 'sacraments'],
    license: 'cc-by-nc-4.0',
    sourceAttribution: JACOBS_ATTRIBUTION('Teaching of Jacob Newly Baptized (Doctrina Jacobi nuper baptizati)') +
      ' From the Greek text edited by Vincent Déroche, "Doctrina Jacobi," Travaux et Mémoires 11 (1991): 71–219.',
    provenanceNotes:
      'Text from Andrew S. Jacobs\'s translation at andrewjacobs.org, accessed December 2026. Bracketed numbers are page ' +
      'numbers in Déroche\'s edition; the book, chapter and section numbers are Déroche\'s. The section titles and meeting ' +
      'markers are Jacobs\'s own, printed in his margins and set here as headings in sentence case. His notes are kept as ' +
      'the translator\'s notes, renumbered within each book. His introduction is not reproduced; it is on his page.',
    translationNotes:
      'Andrew S. Jacobs, modern translation, offered under the Creative Commons Attribution-NonCommercial 4.0 licence. ' +
      'Used with attribution on the website only; not for any print or commercial edition.',
    books: [
      {
        slug: 'teaching-of-jacob-book-1', title: 'Teaching of Jacob, Book I',
        note_draft: 'Carthage, summer 634. The emperor Heraclius has ordered the Jews of the city baptized by force, and a travelling merchant named Jacob is caught up in it. In prison he turns to the Scriptures and comes out persuaded. Now he meets his fellow converts in a hidden house on the Sabbath and argues, text by text, that the Messiah has already come. It is a Christian work in an anti-Jewish genre, and it does not hide the coercion it begins from. Read it for its strings of prophecy and for the frightened, candid voices around them, one of whom is secretly taking notes.',
      },
      {
        slug: 'teaching-of-jacob-book-2', title: 'Teaching of Jacob, Book II',
        note_draft: 'The second meeting takes up the hardest objection: that God cannot have a son. Jacob answers with a vision and a run of Psalms and prophets, then turns to the end of the Jewish priesthood and to worship of the Trinity. The book closes on an arrival. Justus, a Jew who was never baptized, comes to the house, and the dialogue gains a real opponent. Read it as the hinge of the work, where instruction among the already persuaded gives way to argument with someone who is not.',
      },
      {
        slug: 'teaching-of-jacob-book-3', title: 'Teaching of Jacob, Book III',
        note_draft: 'Justus and Jacob meet head on. Over three gatherings the argument moves from the rejection of the Jews to Daniel\'s four beasts, and from there to the claim that sets this dialogue apart: that the Roman Empire is visibly shrinking, and its fall will herald Christ\'s return. The world of the 630s presses in, with Persian wars and circus factions in the background. By the end Justus has begun to waver. Read it for the politics as much as the proof-texts.',
      },
      {
        slug: 'teaching-of-jacob-book-4', title: 'Teaching of Jacob, Book IV',
        note_draft: 'The shortest book, and the most personal. At the sixth meeting Jacob presses the case that Christ is the Anointed One, and Justus answers not with an argument but with memory: signs he saw before he came to Carthage, which he now reads differently. Read it as the turning point of Justus\'s story, a quiet stretch between the debates on either side.',
      },
      {
        slug: 'teaching-of-jacob-book-5', title: 'Teaching of Jacob, Book V',
        note_draft: 'The last meetings turn to the end of the world: the Antichrist, the resurrection, the second coming. Then comes a passage historians prize. A letter from Palestine reports a prophet appearing "with the Saracens", proclaiming a coming Messiah; it may be the earliest mention of Muhammad by a non-Muslim writer. The dialogue ends with the instruction and departure of Justus, and Jacob\'s own leaving of Carthage. Read it for its sense of a world ending, written while it seemed to be.',
      },
    ],
  },
}
