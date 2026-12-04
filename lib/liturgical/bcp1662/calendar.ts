/**
 * The 1662 Book of Common Prayer calendar: what a given day is.
 *
 * Pure date arithmetic, no database. Given a date it says which Sunday or
 * holy day it is, which black-letter commemoration the calendar prints
 * against it, whether it is a vigil or a fast, and which day of the 30-day
 * psalter is read. `lessonsFor` (lessons.ts) turns the answer into readings.
 *
 * Sources and rulings, so a later reader can check rather than trust:
 *
 * - Days, vigils, fasts and the psalter follow the 1662 book's own tables
 *   ("A Table of all the Feasts", "A Table of the Vigils, Fasts, and Days of
 *   Abstinence", "The Order how the Psalter is appointed to be read").
 * - The black-letter names are as printed in the 1880 SPCK Prayer Book whose
 *   calendar the lessons were checked against (lessons-1871.json `_source`).
 * - When two holy days collide, the 1928 proposed book's "Rules to order the
 *   Service" decide (Keith, 4 Dec 2026). Rule 2 lets a red-letter day on an
 *   ordinary Sunday either replace the Sunday or move to the Tuesday; we take
 *   the first, so the feast is kept on its own date.
 * - The day turns over at midnight UK time (Keith, 4 Dec 2026): `londonDate`.
 *
 * Everything works in UTC midnight, as `year.ts` does, so a day is a day.
 */

import { adventSunday, ashWednesday, easterSunday, pentecost } from '../year'

const DAY_MS = 86_400_000

export function utc(year: number, month1: number, day: number): Date {
  return new Date(Date.UTC(year, month1 - 1, day))
}
export function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * DAY_MS)
}
function sameDay(a: Date, b: Date): boolean {
  return a.getTime() === b.getTime()
}
function daysBetween(from: Date, to: Date): number {
  return Math.round((to.getTime() - from.getTime()) / DAY_MS)
}
/** 'MM-DD', the key the lessons table is stored under. */
export function mmdd(d: Date): string {
  return `${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`
}

/**
 * The calendar date in the UK at a given instant, as UTC midnight. The page
 * turns over at midnight London time, BST or GMT, wherever the reader is.
 */
export function londonDate(instant: Date = new Date()): Date {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/London', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts(instant)
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value)
  return utc(get('year'), get('month'), get('day'))
}

// ── Red-letter days: the holy days with their own collect and lessons ────────

export type RedLetterKey =
  | 'andrew' | 'thomas' | 'christmas' | 'stephen' | 'john' | 'innocents' | 'circumcision'
  | 'epiphany' | 'conversion_paul' | 'purification' | 'matthias' | 'annunciation' | 'mark'
  | 'philip_james' | 'barnabas' | 'john_baptist' | 'peter' | 'james' | 'bartholomew'
  | 'matthew' | 'michael' | 'luke' | 'simon_jude' | 'all_saints'

export const RED_LETTER: Record<RedLetterKey, { date: [number, number]; name: string; vigil: boolean }> = {
  circumcision: { date: [1, 1], name: 'The Circumcision of Christ', vigil: false },
  epiphany: { date: [1, 6], name: 'The Epiphany', vigil: false },
  conversion_paul: { date: [1, 25], name: 'The Conversion of Saint Paul', vigil: false },
  purification: { date: [2, 2], name: 'The Presentation of Christ in the Temple, commonly called the Purification of Saint Mary the Virgin', vigil: true },
  matthias: { date: [2, 24], name: 'Saint Matthias the Apostle', vigil: true },
  annunciation: { date: [3, 25], name: 'The Annunciation of the Blessed Virgin Mary', vigil: true },
  mark: { date: [4, 25], name: 'Saint Mark the Evangelist', vigil: false },
  philip_james: { date: [5, 1], name: 'Saint Philip and Saint James, Apostles', vigil: false },
  barnabas: { date: [6, 11], name: 'Saint Barnabas the Apostle', vigil: false },
  john_baptist: { date: [6, 24], name: 'The Nativity of Saint John Baptist', vigil: true },
  peter: { date: [6, 29], name: 'Saint Peter the Apostle', vigil: true },
  james: { date: [7, 25], name: 'Saint James the Apostle', vigil: true },
  bartholomew: { date: [8, 24], name: 'Saint Bartholomew the Apostle', vigil: true },
  matthew: { date: [9, 21], name: 'Saint Matthew the Apostle', vigil: true },
  michael: { date: [9, 29], name: 'Saint Michael and All Angels', vigil: false },
  luke: { date: [10, 18], name: 'Saint Luke the Evangelist', vigil: false },
  simon_jude: { date: [10, 28], name: 'Saint Simon and Saint Jude, Apostles', vigil: true },
  all_saints: { date: [11, 1], name: "All Saints' Day", vigil: true },
  andrew: { date: [11, 30], name: 'Saint Andrew the Apostle', vigil: true },
  thomas: { date: [12, 21], name: 'Saint Thomas the Apostle', vigil: true },
  christmas: { date: [12, 25], name: 'The Nativity of our Lord, commonly called Christmas Day', vigil: true },
  stephen: { date: [12, 26], name: "Saint Stephen's Day", vigil: false },
  john: { date: [12, 27], name: "Saint John the Evangelist's Day", vigil: false },
  innocents: { date: [12, 28], name: "The Innocents' Day", vigil: false },
}

/** These three may not move to a Tuesday under the 1928 rule 2; we never move them anyway. */
const NEVER_DISPLACED: RedLetterKey[] = ['christmas']

/**
 * The red-letter day's date in a year. In a leap year the 1662 calendar keeps
 * St Matthias on 25 February ("in every Leap-year … the Feast of Saint Matthias
 * on the five and twentieth day").
 */
export function redLetterDate(key: RedLetterKey, year: number): Date {
  const [m, d] = RED_LETTER[key].date
  const leap = (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0
  if (key === 'matthias' && leap) return utc(year, 2, 25)
  return utc(year, m, d)
}

// ── Black-letter days: commemorations printed in the calendar ────────────────
// As printed in the 1880 SPCK book (leaves 19–30). They have no collect or
// lessons of their own; the day's lessons are the ordinary ones.

export const BLACK_LETTER: Record<string, string> = {
  '01-08': 'Lucian, Priest and Martyr', '01-13': 'Hilary, Bishop and Confessor',
  '01-18': 'Prisca, Virgin and Martyr', '01-20': 'Fabian, Bishop and Martyr',
  '01-21': 'Agnes, Virgin and Martyr', '01-22': 'Vincent, Deacon and Martyr',
  '02-03': 'Blasius, Bishop and Martyr', '02-05': 'Agatha, Virgin and Martyr',
  '02-14': 'Valentine, Bishop and Martyr',
  '03-01': 'David, Archbishop', '03-02': 'Chad, Bishop', '03-07': 'Perpetua, Martyr',
  '03-12': 'Gregory, Bishop', '03-18': 'Edward, King of the West Saxons', '03-21': 'Benedict, Abbot',
  '04-03': 'Richard, Bishop', '04-04': 'Saint Ambrose, Bishop', '04-19': 'Alphege, Archbishop',
  '04-23': 'Saint George, Martyr',
  '05-03': 'Invention of the Cross', '05-06': 'Saint John the Evangelist, ante Portam Latinam',
  '05-19': 'Dunstan, Archbishop', '05-26': 'Augustine, Archbishop', '05-27': 'The Venerable Bede, Presbyter',
  '06-01': 'Nicomede, Martyr', '06-05': 'Boniface, Bishop and Martyr', '06-17': 'Saint Alban, Martyr',
  '06-20': 'Translation of Edward, King of the West Saxons',
  '07-02': 'Visitation of the Blessed Virgin Mary', '07-04': 'Translation of Saint Martin, Bishop',
  '07-15': 'Swithun, Bishop, Translation', '07-20': 'Margaret, Virgin and Martyr',
  '07-22': 'Saint Mary Magdalene', '07-26': 'Saint Anne',
  '08-01': 'Lammas Day', '08-06': 'Transfiguration of our Lord', '08-07': 'Name of Jesus',
  '08-10': 'Saint Lawrence, Martyr', '08-28': 'Saint Augustine, Bishop',
  '08-29': 'Saint John Baptist beheaded',
  '09-01': 'Giles, Abbot and Confessor', '09-07': 'Evurtius, Bishop',
  '09-08': 'Nativity of the Blessed Virgin Mary', '09-14': 'Holy Cross Day',
  '09-17': 'Lambert, Bishop and Martyr', '09-26': 'Saint Cyprian, Archbishop',
  '09-30': 'Saint Jerome, Priest and Confessor',
  '10-01': 'Remigius, Bishop', '10-06': 'Faith, Virgin and Martyr', '10-09': 'Saint Denys, Bishop and Martyr',
  '10-13': 'Translation of King Edward, Confessor', '10-17': 'Etheldreda, Virgin', '10-25': 'Crispin, Martyr',
  '11-06': 'Leonard, Confessor', '11-11': 'Saint Martin, Bishop and Confessor', '11-13': 'Britius, Bishop',
  '11-15': 'Machutus, Bishop', '11-17': 'Hugh, Bishop of Lincoln', '11-20': 'Edmund, King and Martyr',
  '11-22': 'Cecilia, Virgin and Martyr', '11-23': 'Saint Clement, Bishop', '11-25': 'Catherine, Virgin and Martyr',
  '12-06': 'Nicolas, Bishop', '12-08': 'Conception of the Blessed Virgin Mary',
  '12-13': 'Lucy, Virgin and Martyr', '12-16': 'O Sapientia', '12-31': 'Silvester, Bishop',
}

// ── Moveable days ────────────────────────────────────────────────────────────

export type MoveableKey =
  | 'ash_wednesday' | 'monday_before_easter' | 'tuesday_before_easter' | 'wednesday_before_easter'
  | 'maundy_thursday' | 'good_friday' | 'easter_even' | 'easter_monday' | 'easter_tuesday'
  | 'ascension' | 'whit_monday' | 'whit_tuesday'

const MOVEABLE: Record<MoveableKey, { offset: number; name: string }> = {
  ash_wednesday: { offset: -46, name: 'The First Day of Lent, commonly called Ash Wednesday' },
  monday_before_easter: { offset: -6, name: 'Monday before Easter' },
  tuesday_before_easter: { offset: -5, name: 'Tuesday before Easter' },
  wednesday_before_easter: { offset: -4, name: 'Wednesday before Easter' },
  maundy_thursday: { offset: -3, name: 'Thursday before Easter' },
  good_friday: { offset: -2, name: 'Good Friday' },
  easter_even: { offset: -1, name: 'Easter Even' },
  easter_monday: { offset: 1, name: 'Monday in Easter Week' },
  easter_tuesday: { offset: 2, name: 'Tuesday in Easter Week' },
  ascension: { offset: 39, name: 'The Ascension Day' },
  whit_monday: { offset: 50, name: 'Monday in Whitsun Week' },
  whit_tuesday: { offset: 51, name: 'Tuesday in Whitsun Week' },
}

// ── Sundays ──────────────────────────────────────────────────────────────────

const ORDINALS = ['', 'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth',
  'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth',
  'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first', 'Twenty-second', 'Twenty-third',
  'Twenty-fourth', 'Twenty-fifth', 'Twenty-sixth', 'Twenty-seventh']

export type SundayInfo = {
  /** Key into the Sunday table of lessons (lessons-1871.json `sundays`). */
  key: string
  name: string
}

/** Which Sunday a Sunday is. `date` must be a Sunday. */
export function sundayOf(date: Date): SundayInfo {
  const y = date.getUTCFullYear()
  const easter = easterSunday(y)
  const e = daysBetween(easter, date)
  const advent = adventSunday(y)

  if (date >= advent) {
    const n = daysBetween(advent, date) / 7 + 1
    if (n <= 4) return { key: `advent${n}`, name: `The ${ORDINALS[n]} Sunday in Advent` }
    return { key: 'christmas1', name: 'The First Sunday after Christmas' }  // 26–31 Dec
  }
  const m = date.getUTCMonth() + 1
  const d = date.getUTCDate()
  if (m === 1 && d === 1) return { key: 'christmas1', name: 'The First Sunday after Christmas' }
  if (m === 1 && d <= 5) return { key: 'christmas2', name: 'The Second Sunday after Christmas' }
  if (e < -63) {
    if (m === 1 && d === 6) return { key: 'epiphany', name: 'The Epiphany' }
    const n = Math.ceil(daysBetween(utc(y, 1, 6), date) / 7)
    return { key: `epiphany${n}`, name: `The ${ORDINALS[n]} Sunday after the Epiphany` }
  }
  const lent: Record<number, SundayInfo> = {
    [-63]: { key: 'septuagesima', name: 'The Sunday called Septuagesima, or the Third Sunday before Lent' },
    [-56]: { key: 'sexagesima', name: 'The Sunday called Sexagesima, or the Second Sunday before Lent' },
    [-49]: { key: 'quinquagesima', name: 'The Sunday called Quinquagesima, or the Next Sunday before Lent' },
    [-42]: { key: 'lent1', name: 'The First Sunday in Lent' },
    [-35]: { key: 'lent2', name: 'The Second Sunday in Lent' },
    [-28]: { key: 'lent3', name: 'The Third Sunday in Lent' },
    [-21]: { key: 'lent4', name: 'The Fourth Sunday in Lent' },
    [-14]: { key: 'lent5', name: 'The Fifth Sunday in Lent' },
    [-7]: { key: 'lent6', name: 'The Sunday next before Easter' },
    0: { key: 'easter', name: 'Easter Day' },
    7: { key: 'easter1', name: 'The First Sunday after Easter' },
    14: { key: 'easter2', name: 'The Second Sunday after Easter' },
    21: { key: 'easter3', name: 'The Third Sunday after Easter' },
    28: { key: 'easter4', name: 'The Fourth Sunday after Easter' },
    35: { key: 'easter5', name: 'The Fifth Sunday after Easter' },
    42: { key: 'ascension1', name: 'The Sunday after Ascension Day' },
    49: { key: 'whitsunday', name: 'Whitsunday' },
    56: { key: 'trinity', name: 'Trinity Sunday' },
  }
  if (lent[e]) return lent[e]
  const n = (e - 56) / 7
  // The 1871 table: the lessons for the 27th Sunday after Trinity are always
  // read on the Sunday next before Advent.
  if (sameDay(addDays(date, 7), advent)) {
    return { key: 'trinity27', name: `The ${ORDINALS[n]} Sunday after Trinity, the Sunday next before Advent` }
  }
  return { key: `trinity${n}`, name: `The ${ORDINALS[n]} Sunday after Trinity` }
}

// ── Holy days and the 1928 rules for collisions ──────────────────────────────

export type HolyDay = {
  key: RedLetterKey | MoveableKey
  name: string
  /** Set when the 1928 rules moved the feast here from its own date. */
  transferredFrom?: Date
}

/** The red-letter day on its own date this year, if any. */
function redLetterOn(date: Date): RedLetterKey | null {
  const y = date.getUTCFullYear()
  for (const key of Object.keys(RED_LETTER) as RedLetterKey[]) {
    if (sameDay(redLetterDate(key, y), date)) return key
  }
  return null
}

function moveableOn(date: Date): MoveableKey | null {
  const e = daysBetween(easterSunday(date.getUTCFullYear()), date)
  for (const key of Object.keys(MOVEABLE) as MoveableKey[]) {
    if (MOVEABLE[key].offset === e) return key
  }
  return null
}

/**
 * Where the 1928 rule 1 sends a red-letter day that falls in a protected
 * stretch of the year, or null when it stays put. Rule 1: a greater holy day on
 * Ash Wednesday moves to the Friday after; on Passion Sunday (Lent 5) to the
 * Tuesday after; on Palm Sunday or the fourteen days following to the Tuesday
 * after Easter 1; on Ascension Day to the Friday after; on Whitsunday or the
 * seven days following to the Tuesday after Trinity Sunday. When Easter falls
 * on 22, 24 or 25 April, St Philip and St James go to the Tuesday of the week
 * after Easter 1 and St Mark to the Thursday. The Annunciation moves only out
 * of Passion Sunday and Palm Sunday-plus-fourteen.
 */
export function transferTarget(key: RedLetterKey, own: Date): Date | null {
  if (NEVER_DISPLACED.includes(key)) return null
  const y = own.getUTCFullYear()
  const easter = easterSunday(y)
  const ash = ashWednesday(y)
  const passion = addDays(easter, -14)
  const palm = addDays(easter, -7)
  const ascension = addDays(easter, 39)
  const whitsun = pentecost(y)
  const easterDay = easter.getUTCDate()
  const easterInApril = easter.getUTCMonth() === 3
  const e = daysBetween(easter, own)

  if (easterInApril && [22, 24, 25].includes(easterDay)) {
    if (key === 'philip_james' && e >= -7 && e <= 7) return addDays(easter, 9)
    if (key === 'mark' && e >= -7 && e <= 7) return addDays(easter, 11)
  }
  if (sameDay(own, passion)) return addDays(passion, 2)
  if (e >= -7 && e <= 7) return addDays(easter, 9)
  if (key === 'annunciation') return null
  if (sameDay(own, ash)) return addDays(ash, 2)
  if (sameDay(own, ascension)) return addDays(ascension, 1)
  if (daysBetween(whitsun, own) >= 0 && daysBetween(whitsun, own) <= 7) return addDays(whitsun, 9)
  return null
}

/**
 * The holy day kept on a date: a moveable feast, a red-letter day on its own
 * date that the rules leave there, or one the rules moved here.
 */
export function holyDayOn(date: Date): HolyDay | null {
  const moveable = moveableOn(date)
  if (moveable) return { key: moveable, name: MOVEABLE[moveable].name }

  const y = date.getUTCFullYear()
  // A feast moved here from elsewhere in the year (rule 1 only moves forward,
  // and never more than a fortnight, so checking this year's dates suffices).
  for (const key of Object.keys(RED_LETTER) as RedLetterKey[]) {
    const own = redLetterDate(key, y)
    const target = transferTarget(key, own)
    if (target && sameDay(target, date)) {
      return { key, name: RED_LETTER[key].name, transferredFrom: own }
    }
  }
  const own = redLetterOn(date)
  if (own && !transferTarget(own, date)) return { key: own, name: RED_LETTER[own].name }
  return null
}

// ── Vigils and fasts ─────────────────────────────────────────────────────────

/** The feasts with a vigil, as days from Easter (the moveable ones). */
const MOVEABLE_VIGILS: Array<{ feast: string; offset: number }> = [
  { feast: 'Easter Day', offset: 0 },
  { feast: 'The Ascension Day', offset: 39 },
  { feast: 'Whitsunday', offset: 49 },
]

/**
 * The vigil kept on a date, named by its feast. A vigil is the eve of the
 * feast; "if any of these Feast-days fall upon a Monday, then the Vigil or
 * Fast-day shall be kept upon the Saturday, and not upon the Sunday next
 * before it." Vigils follow the feast's own date, not a 1928 transfer.
 */
export function vigilOn(date: Date): string | null {
  const y = date.getUTCFullYear()
  const candidates: Array<{ feast: string; day: Date }> = []
  for (const key of Object.keys(RED_LETTER) as RedLetterKey[]) {
    if (!RED_LETTER[key].vigil) continue
    for (const yr of [y, y + 1]) candidates.push({ feast: RED_LETTER[key].name, day: redLetterDate(key, yr) })
  }
  for (const v of MOVEABLE_VIGILS) candidates.push({ feast: v.feast, day: addDays(easterSunday(y), v.offset) })
  for (const { feast, day } of candidates) {
    const eve = day.getUTCDay() === 1 ? addDays(day, -2) : addDays(day, -1)
    if (sameDay(eve, date)) return feast
  }
  return null
}

/** The Ember Days: Wednesday, Friday and Saturday after the four anchor days. */
export function emberDaysOf(year: number): Date[] {
  const wednesdayAfter = (d: Date) => addDays(d, ((3 - d.getUTCDay() + 7) % 7) || 7)
  const anchors = [
    addDays(easterSunday(year), -42),  // the First Sunday in Lent
    pentecost(year),
    utc(year, 9, 14),                  // Holy Cross Day
    utc(year, 12, 13),                 // St Lucy
  ]
  return anchors.flatMap((a) => {
    const wed = wednesdayAfter(a)
    return [wed, addDays(wed, 2), addDays(wed, 3)]
  })
}

export type Fast = 'lent' | 'ember' | 'rogation' | 'friday' | 'vigil'

/**
 * Why a date is a day of fasting or abstinence, per the 1662 table: the forty
 * days of Lent, the Ember Days, the three Rogation Days, every Friday except
 * Christmas Day, and the vigils. Sundays are never fasts.
 */
export function fastsOn(date: Date): Fast[] {
  if (date.getUTCDay() === 0) return []
  const y = date.getUTCFullYear()
  const easter = easterSunday(y)
  const out: Fast[] = []
  if (date >= ashWednesday(y) && date < easter) out.push('lent')
  if (emberDaysOf(y).some((d) => sameDay(d, date))) out.push('ember')
  const e = daysBetween(easter, date)
  if (e >= 36 && e <= 38) out.push('rogation')
  if (date.getUTCDay() === 5 && mmdd(date) !== '12-25') out.push('friday')
  if (vigilOn(date)) out.push('vigil')
  return out
}

// ── The psalter ──────────────────────────────────────────────────────────────

/** Morning and Evening psalms for each day of the month, 1–30. */
const PSALTER: Array<[string, string]> = [
  ['1-5', '6-8'], ['9-11', '12-14'], ['15-17', '18'], ['19-21', '22-23'], ['24-26', '27-29'],
  ['30-31', '32-34'], ['35-36', '37'], ['38-40', '41-43'], ['44-46', '47-49'], ['50-52', '53-55'],
  ['56-58', '59-61'], ['62-64', '65-67'], ['68', '69-70'], ['71-72', '73-74'], ['75-77', '78'],
  ['79-81', '82-85'], ['86-88', '89'], ['90-92', '93-94'], ['95-97', '98-101'], ['102-103', '104'],
  ['105', '106'], ['107', '108-109'], ['110-113', '114-115'], ['116-118', '119:1-32'],
  ['119:33-72', '119:73-104'], ['119:105-144', '119:145-176'], ['120-125', '126-131'],
  ['132-135', '136-138'], ['139-141', '142-143'], ['144-146', '147-150'],
]

export type Psalms = { morning: string; evening: string; proper: boolean }

/**
 * The day's psalms. The psalter is read through once a month; on the 31st the
 * psalms of the 30th are read again, and February simply stops at the 28th or
 * 29th. Proper psalms replace the course on six days (lessons.ts supplies them).
 */
export function psalterFor(date: Date): Psalms {
  const day = Math.min(date.getUTCDate(), 30)
  const [morning, evening] = PSALTER[day - 1]
  return { morning, evening, proper: false }
}

// ── The whole day ────────────────────────────────────────────────────────────

export type BcpDay = {
  date: Date
  /** The Sunday, when the date is one (even if a holy day displaces it). */
  sunday: SundayInfo | null
  holyDay: HolyDay | null
  /** The black-letter commemoration printed against the date, if any. */
  commemoration: string | null
  vigil: string | null
  fasts: Fast[]
  /** The day's title: the holy day, else the Sunday, else the weekday. */
  title: string
  /** The Sunday whose week this is ("in the week of …"). */
  week: SundayInfo
}

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

export function resolveBcpDay(date: Date): BcpDay {
  const dow = date.getUTCDay()
  const sunday = dow === 0 ? sundayOf(date) : null
  const holyDay = holyDayOn(date)
  const week = sunday ?? sundayOf(addDays(date, -dow))
  const lapses = lesserLapses(date, sunday)
  const black = BLACK_LETTER[mmdd(date)] ?? null
  const commemoration = black && !holyDay && !lapses ? black : null
  const title = holyDay?.name ?? sunday?.name ?? `${WEEKDAYS[dow]}`
  return { date, sunday, holyDay, commemoration, vigil: vigilOn(date), fasts: fastsOn(date), title, week }
}

/**
 * 1928 rule 4: a lesser holy day lapses on any Sunday, Ash Wednesday, Palm
 * Sunday and the fourteen days following, Ascension Day, and Whitsunday and
 * the seven days following.
 */
function lesserLapses(date: Date, sunday: SundayInfo | null): boolean {
  if (sunday) return true
  const y = date.getUTCFullYear()
  const e = daysBetween(easterSunday(y), date)
  if (sameDay(date, ashWednesday(y))) return true
  if (e >= -7 && e <= 7) return true
  if (e === 39) return true
  if (e >= 49 && e <= 56) return true
  return false
}

/** The next red-letter day (or moveable feast) after a date, for a countdown. */
export function nextHolyDay(date: Date): { day: HolyDay; date: Date; inDays: number } {
  for (let i = 1; i <= 120; i++) {
    const d = addDays(date, i)
    const h = holyDayOn(d)
    if (h) return { day: h, date: d, inDays: i }
  }
  throw new Error('no holy day within 120 days')
}
