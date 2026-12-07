/**
 * The interest test ("fake doors"): two buttons on every text page for features that do
 * not exist yet, "Save this text" and "Follow a reading plan". A click records interest
 * and says honestly that the feature is not built. Keith chose it on 2 Dec 2026 to decide
 * which return lever to build first (plan: "Which return lever pulls hardest").
 *
 * The buttons show only inside this window, decided in the browser, so a release that
 * ships the code early cannot overlap the next-reads test (which closes Sun 20 Dec), and
 * the test ends by itself without another deploy.
 */
export const INTEREST_TEST_START = Date.UTC(2026, 11, 21) // Mon 21 Dec 2026, 00:00 UTC
export const INTEREST_TEST_END = Date.UTC(2027, 0, 18) // Mon 18 Jan 2027, 00:00 UTC (17 Jan is the last day)

export type InterestFeature = 'save' | 'reading-plan'
export const INTEREST_FEATURES: readonly InterestFeature[] = ['save', 'reading-plan']

export function interestTestOpen(now: number = Date.now()): boolean {
  return now >= INTEREST_TEST_START && now < INTEREST_TEST_END
}
