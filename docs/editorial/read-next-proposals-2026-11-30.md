# Read-next proposals — 30 Nov 2026

Card: Hand-curated next reads for top landing texts

The second round. The first (`read-next-proposals-2026-11-19.md`, PR #239) was approved by Keith and entered
on 19 Nov. This file proposes editorial picks (`texts.read_next_text_id` + `read_next_note`) for the landing
texts of the last two weeks that still have none. Nothing here has been written to the database. Approve, edit
or strike each row, then enter it in the text edit form (`/admin/texts/[id]/edit`), or tell a session to write
the approved rows as on 19 Nov.

## How the landers were chosen

Umami entry pages, 16–30 Nov 2026 (14 days), filtered to `/texts/*`; picks read from Supabase on 30 Nov. Every
pick below was checked to be published and outside the lander's own collection, and each reason was checked
against the body of both texts.

| # | Lander | Entries | Has a pick? |
|---|---|---|---|
| 1 | treatise-on-the-practical-life | 24 | yes (→ Cassian, Conference 1) |
| 2 | psychomachia-prudentius | 14 | yes (→ Evagrius, round 1) |
| 3 | letters-109697-to-trajan-on-the-christians | 14 | yes (→ the Didache) |
| 4 | address-on-vainglory-and-how-to-bring-up-children | 12 | withdrawn; all 12 before the 26 Nov release, since when it redirects to Homily 21 (6 entries 26–30 Nov), which has a pick |
| 5 | secular-authority-luther | 8 | **none** |
| 6 | homily-21-on-ephesians-on-children-and-parents | 8 | yes (→ Basil, round 1) |
| 7 | sermon-of-the-wolf-to-the-english | 7 | yes (→ Institutes of Polity, round 1) |
| 8 | the-first-epistle-of-clement-to-the-corinthians | 6 | **none** |
| 9 | address-to-young-men-on-the-right-use-of-greek-literature | 5 | yes (→ Clement, Stromata I) |
| 10 | epistle-73-to-jubaianus-carthage | 5 | yes (→ Seventh Council, round 1) |
| 11 | conference-2 | 5 | **none** (Cassian's Conferences; has prev/next) |
| 12 | examination-of-william-thorpe | 4 | **none** |
| 13 | practice-of-prelates-tyndale | 4 | yes (→ Hus, round 1) |
| 14 | conference-with-john-feckenham | 4 | **none** (Lady Jane Grey's letters; has prev/next) |
| 15 | on-the-soul-and-the-resurrection | 3 | **none** |

Below these, at 3 entries or fewer, are collection members that already have prev/next (`de-principiis-book-iii`,
`contra-celsum-book-i`, `the-paedagogus-book-ii`); left for a later round.

## Proposals

| Lander | Proposed pick | Reason (as the reader sees it) | Alternate |
|---|---|---|---|
| secular-authority-luther | open-letter-christian-nobility-ch1-three-walls | Three years earlier Luther had called on the German princes to reform the Church; here he tells them where their power ends. | de-ecclesia-the-church-hus-20-obedience-not-always-to-be-rendered-to-t |
| the-first-epistle-of-clement-to-the-corinthians | epistle-of-polycarp-to-the-philippians | Clement defends presbyters a church had thrown out; a generation later Polycarp grieves over a presbyter who failed, and asks Philippi not to treat him as an enemy. | the-didache |
| conference-2 | pastoral-rule-gregory-part-3 | Abba Moses teaches the monk to keep the royal road between too much and too little; Gregory teaches the pastor to give each soul the counsel its temper needs. | treatise-on-the-practical-life |
| examination-of-william-thorpe | how-the-office-of-curates-is-ordained-of-god | Thorpe told the archbishop he had learned his faith from Wycliffe; here is Wycliffe's own charge sheet against priests who chased tithes and left the gospel unpreached. | a-short-rule-of-life |
| conference-with-john-feckenham | examination-of-william-thorpe | A century and a half before Jane Grey, a Lollard priest was questioned by the Archbishop of Canterbury on the same sacrament, and gave no more ground than she did. | sermon-good-works-annexed-unto-faith |
| on-the-soul-and-the-resurrection | the-city-of-god-book-xxii | Macrina reasons about the resurrection on her deathbed; forty years later Augustine closed the City of God by asking what the risen body will be. | on-the-resurrection-of-the-flesh-tertullian |

## Why each was chosen

- **Luther, Secular Authority → To the Christian Nobility, ch. 1.** *Secular Authority* (1523) limits what princes
  may command in matters of faith ("we are not baptised unto kings, princes…"); the *Open Letter to the Christian
  Nobility* (1520) is where he had asked those same princes to act against Rome. The first chapter, the "three
  walls", is the part that makes the case for lay authority. Alternate: Hus on when obedience to prelates is not
  owed, the same question a century earlier, asked of the Church rather than the state.
- **1 Clement → Polycarp, Philippians.** Clement's letter answers the Corinthians' deposing of their presbyters.
  Polycarp's ch. 11 is "grieved for Valens, who was once a presbyter among you", and ends "do not count such as
  enemies". Both letters are about a church and its presbyters; the reason states only what each text says.
  Alternate: the Didache, on choosing bishops and deacons.
- **Conference 2 → Pastoral Rule, Part III.** Moses calls discretion "the mother of all virtues", the faculty that
  "teaches a monk always to walk along the royal road" between excess on either side. Part III of the *Pastoral
  Rule* is Gregory's long list of how differently each kind of person must be admonished, the same virtue applied
  by a pastor rather than a monk. Alternate: Evagrius's *Practical Life*, the desert teaching Cassian drew on (its
  own pick points to Conference 1, so this would close a loop rather than open a path).
- **Thorpe → Wycliffe, Office of Curates.** In the *Examination* Thorpe names "master John Wycliffe" as the man
  from whom "especially … I took the learning that I have", and the archbishop calls Wycliffe "your author". One of
  the Shrewsbury charges was preaching against priests' tithes; Wycliffe's tract lists, as the curates' "fifth
  default", that they "leave the preaching of the gospel, and cry fast after tithes". Alternate: Wycliffe's *Short
  Rule of Life*, much shorter.
- **Jane Grey, Conference with Feckenham → Thorpe.** Feckenham's questions turn on the sacraments (two or seven,
  and what the Supper is); the Archbishop's to Thorpe turn on "the sacrament of the altar" and material bread.
  1407 to 1554 is 147 years, hence "a century and a half". Feckenham was not an archbishop, so the reason names
  only Thorpe's examiner. This pick is also a lander (row 12), so it chains on to Wycliffe if row 12 is approved.
  Alternate: Cranmer's homily on good works annexed to faith, the doctrine Jane defends ("the faith we have only
  in Christ's blood … saveth").
- **On the Soul and the Resurrection → City of God XXII.** Gregory's dialogue (c. 380) is set at the deathbed of his
  sister Macrina, who leads it. Book XXII (finished c. 426) is Augustine's account of the resurrection of the body,
  including what the risen saints' bodies will be like (chs. 12–20). Alternate: Tertullian's *On the Resurrection
  of the Flesh*, the older Latin defence.

## Not proposed

- **address-on-vainglory-and-how-to-bring-up-children** is withdrawn and redirects to Homily 21, which has its
  pick. The entries counted for it all fall before the 26 Nov release; the redirect is working.
- Collection members at 3 entries or fewer (Origen's *De Principiis* III and *Contra Celsum* I, Clement's
  *Paedagogus* II): they have prev/next inside their collection already, so a pick matters less there.
