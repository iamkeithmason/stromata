/**
 * The /traditions index: order, and one line on each tradition. Editor's copy,
 * not the database's: `traditions.description` is the longer text for a
 * tradition's own page, and is empty for all twelve today.
 *
 * Keyed by NAME, and the names shown come from the database, so the rename Keith
 * decided on 2 Dec 2026 (STR-268: Imperial becomes Greek East, and Latin West,
 * Church of the East and Witness are added) brings its own line and place with it
 * whether or not the slug changes. A tradition with no entry here still shows,
 * last and without a line.
 */
const LINES: [name: string, line: string][] = [
  ['Witness', 'Writing from outside the church that bears on its story.'],
  ['Early Church (pre-Nicene)', 'Christian writing before the Council of Nicaea in 325.'],
  ['Patristic', 'The Fathers of the fourth to sixth centuries, chiefly Greek and Latin.'],
  ['Imperial', 'The church under Christian emperors and kings, sixth century to eleventh.'],
  ['Greek East', 'The Greek-speaking church under the emperors of Constantinople.'],
  ['Latin West', 'The Western church from 600 to the schism of 1054.'],
  ['Church of the East', 'The East Syriac church, in Persia and beyond.'],
  ['Oriental Orthodox', 'The Syriac fathers and their sister churches in Egypt, Armenia and Ethiopia.'],
  ['Eastern Orthodox', 'John of Damascus and the Orthodox East.'],
  ['Roman Catholic', 'From Anselm and the medieval schools to Chesterton.'],
  ['Anglican', 'The Church of England, its divines and its poets.'],
  ['Reformed', 'Zwingli and Calvin, the English Puritans and their heirs.'],
  ['Lutheran', 'Luther, Melanchthon and the churches of the Augsburg Confession.'],
  ['Radical Reformation', 'The Anabaptists, who went further than Luther.'],
  ['Methodist', 'John Wesley and the revival he led.'],
  ['Ecumenical', 'Writing that belongs to no single church.'],
]

export type TraditionRow = { slug: string; name: string }
export type TraditionEntry = TraditionRow & { count: number; line: string | null }

/** The traditions that hold texts, in order of age, each with its line. */
export function traditionEntries(rows: TraditionRow[], counts: Record<string, number>): TraditionEntry[] {
  const place = (name: string) => {
    const i = LINES.findIndex(([n]) => n === name)
    return i < 0 ? LINES.length : i
  }
  return rows
    .filter(r => counts[r.slug])
    .sort((a, b) => place(a.name) - place(b.name) || a.name.localeCompare(b.name))
    .map(r => ({ ...r, count: counts[r.slug], line: LINES[place(r.name)]?.[1] ?? null }))
}
