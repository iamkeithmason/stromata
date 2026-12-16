/**
 * tufte-config.mjs — one entry per translation staged by `tufte-to-markdown.mjs`.
 *
 * Andrew S. Jacobs's translations are CC BY-NC 4.0, not public domain. Every entry therefore sets
 * `license`, and the prospect carries Keith's `copyright_ruling` (scripts/lib/copyright.mjs, ground
 * 4). Non-commercial means web only: none of these goes into a Stromata print edition without
 * Jacobs's written permission.
 */
const JACOBS_TERMS =
  'Andrew S. Jacobs, modern translation, offered under the Creative Commons Attribution-NonCommercial 4.0 licence. ' +
  'Used with attribution on the website only; not for any print or commercial edition.'

const JACOBS_ATTRIBUTION = (work) =>
  `${work}, translated by Andrew S. Jacobs (andrewjacobs.org), licensed under CC BY-NC 4.0.`

export default {
  'teaching-of-jacob-newly-baptized': {
    url: 'https://andrewjacobs.org/translations/doctrina.html',
    parse: { prefaceAt: /^Translation$/i, startAt: /^BOOK I\b/, splitAt: /^BOOK\b/ },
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
  'on-changing-names-chrysostom': {
    url: 'https://andrewjacobs.org/translations/names.html',
    parse: { startAt: /^HOMILY ONE/, splitAt: /^HOMILY/ },
    title: 'On Changing Names',
    author: 'John Chrysostom',
    genre: 'Homily',
    themes: ['scripture', 'preaching', 'repentance', 'vocation', 'humility'],
    license: 'cc-by-nc-4.0',
    sourceAttribution: JACOBS_ATTRIBUTION('John Chrysostom, On Changing Names (De mutatione nominum), four homilies') +
      ' From the Greek text in Patrologia Graeca 51:113–57.',
    provenanceNotes:
      'Text from Andrew S. Jacobs\'s translation at andrewjacobs.org, accessed December 2026. Numbers in brackets are ' +
      'columns of the Patrologia Graeca. The subject headings are Jacobs\'s own, printed in his margins and set here as ' +
      'headings in sentence case. His notes are kept as the translator\'s notes, renumbered within each homily. His ' +
      'introduction is not reproduced; it is on his page.',
    translationNotes: JACOBS_TERMS,
    books: [
      { slug: 'on-changing-names-homily-1', title: 'On Changing Names, Homily 1',
        note_draft: 'Chrysostom opens with a complaint any preacher will recognise: the city is full and the church is empty. From there he turns to the question that runs through all four homilies: why Saul became Paul, and why the Bible bothers to change anyone\'s name. Here he only clears the ground, insisting that Paul\'s past as a persecutor matters more than his later triumphs. Read it for the preacher scolding and coaxing his congregation in real time, and for the question he leaves hanging.' },
      { slug: 'on-changing-names-homily-2', title: 'On Changing Names, Homily 2',
        note_draft: 'The shortest of the four, and the most theoretical. Chrysostom apologises for long sermons, then sets out why God names people at all: Abraham, Sarah, Israel, Peter. A name, he argues, is a reminder written on the person, a lesson to carry about. Read it as the key to the series, where the puzzle of Paul\'s name widens into a theology of naming.' },
      { slug: 'on-changing-names-homily-3', title: 'On Changing Names, Homily 3',
        note_draft: 'Chrysostom returns to Paul\'s worst days, the persecutor on the road to Damascus, and asks how a voice from heaven could leave a man free to choose. Moses, biblical names and Paul\'s last evil deeds all pass under review. It is the longest homily and the most searching. Read it for its argument that grace calls without compelling.' },
      { slug: 'on-changing-names-homily-4', title: 'On Changing Names, Homily 4',
        note_draft: 'The last homily turns on one word from the opening of Romans: Paul "called" to be an apostle. Chrysostom asks what the calling means, then takes a detour through Corinth and a man named Cletus to teach humility. Read it as the series\' quiet close, where a long inquiry into names ends in a plain lesson about how to hold a vocation.' },
    ],
  },
  'life-of-thecla': {
    url: 'https://andrewjacobs.org/translations/thecla.html',
    parse: { startAt: /^The Deeds$/, splitAt: null },
    author: 'Pseudo-Basil of Seleucia',
    genre: 'Hagiography',
    themes: ['suffering', 'vocation', 'prayer', 'virtue', 'marriage'],
    license: 'cc-by-nc-4.0',
    sourceAttribution: JACOBS_ATTRIBUTION('Life of Thecla (Ps.-Basil of Seleucia)') +
      ' From the Greek text edited by Gilbert Dagron, Vie et miracles de Sainte Thècle, Subsidia Hagiographica 62 (Brussels: Société des Bollandistes, 1978), 168–282.',
    provenanceNotes:
      'Text from Andrew S. Jacobs\'s translation at andrewjacobs.org, accessed December 2026. Chapter numbers follow ' +
      'Dagron; bracketed references point to parallel scenes in the Acts of Thecla (J. K. Elliott\'s numbering). The ' +
      'headings naming each invented speech are Jacobs\'s own, printed in his margins and set here as headings in ' +
      'sentence case. His notes are kept as the translator\'s notes. His introduction is not reproduced; it is on his page.',
    translationNotes: JACOBS_TERMS,
    books: [
      { slug: 'life-of-thecla', title: 'Life of Thecla',
        note_draft: 'Around 445 a devotee of Thecla\'s shrine at Seleucia took the old Acts of Thecla, the story of a young woman who leaves her betrothed to follow Paul and survives fire and wild beasts, and retold it at length. His great addition is the speeches: Paul preaching purity, Thecla\'s mother pleading, Thecla praying in the arena. Each is invented, and the translator marks every one. Read it for a saint\'s legend rebuilt for the fifth century, and for the voices given to people the first telling left almost silent.' },
    ],
  },
  'letter-8-maximus-the-confessor': {
    url: 'https://andrewjacobs.org/translations/maximos.html',
    parse: { startAt: /^Translation by/, splitAt: null },
    author: 'Maximus the Confessor',
    genre: 'Letter',
    themes: ['sacraments', 'conscience', 'justice'],
    license: 'cc-by-nc-4.0',
    sourceAttribution: JACOBS_ATTRIBUTION('Maximus the Confessor, Letter 8 (end), on the forced conversion of Jews and Samaritans') +
      ' From Robert Devreesse, "La fin inédite d\'une lettre de saint Maxime," Revue des sciences religieuses 17.1 (1937): 34–35.',
    provenanceNotes:
      'Text from Andrew S. Jacobs\'s translation at andrewjacobs.org, accessed December 2026. The letter survives only in ' +
      'this closing fragment. Jacobs\'s notes are kept as the translator\'s notes; his introduction is not reproduced.',
    translationNotes: JACOBS_TERMS,
    books: [
      { slug: 'letter-8-on-forced-baptism-maximus', title: 'Letter 8: On the Forced Baptism of Jews and Samaritans',
        note_draft: 'Carthage, Pentecost 632. On the emperor\'s orders, every Jew and Samaritan in Africa has been baptized, and Maximus, a monk living in the city, writes to his fathers that he shudders at it. His fears are threefold: that the sacrament has been insulted, that the souls compelled into it are in danger, and that the Church itself will be unsettled. Only the end of the letter survives. Read it beside the Teaching of Jacob, the other witness to the same event, for a contemporary who would not call coercion a victory.' },
    ],
  },
  'against-false-asceticism-amphilochius': {
    url: 'https://andrewjacobs.org/translations/asceticism.html',
    parse: { startAt: /little foxes/, splitAt: null, headingsInText: true, marginnotes: 'note' },
    author: 'Amphilochius of Iconium',
    genre: 'Treatise',
    themes: ['fasting', 'creation', 'sacraments', 'scripture', 'tradition'],
    license: 'cc-by-nc-4.0',
    sourceAttribution: JACOBS_ATTRIBUTION('Amphilochius of Iconium, Against the Heretics (Against False Asceticism)') +
      ' From the Greek text edited by Cornelius Datema, Amphilochii Iconiensis Opera, Corpus Christianorum Series Graeca 3 (1978), 181–214.',
    provenanceNotes:
      'Text from Andrew S. Jacobs\'s translation at andrewjacobs.org, accessed December 2026. The opening of the treatise is ' +
      'lost. Numbers in square brackets are Datema\'s pages; numbers in angle brackets are the pages of Ficker\'s earlier ' +
      'edition; paragraph numbers are Datema\'s. The subheadings are Jacobs\'s own. His marginal notes giving variant readings ' +
      'from Bonis\'s 1979 edition are kept among the translator\'s notes, numbered with the rest. His introduction is not ' +
      'reproduced; it is on his page.',
    translationNotes: JACOBS_TERMS,
    books: [
      { slug: 'against-false-asceticism', title: 'Against False Asceticism',
        note_draft: 'Some Christians of the late fourth century refused wine, even at the Eucharist, would not eat meat, and called the ordinary churches unclean. Amphilochius, bishop of Iconium and friend of Basil and Gregory of Nazianzus, answers them as "little foxes" in the vineyard. His weapons are Scripture, often quoted from memory, and the world itself: seed, harvest and the goodness of what God made. The opening is lost. Read it for an early argument that holiness does not require despising creation.' },
    ],
  },

}