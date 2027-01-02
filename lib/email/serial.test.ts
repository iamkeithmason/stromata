/**
 *   npx tsx --test lib/email/serial.test.ts
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { KIT_FORM_ACTION, signupAction } from './signup'
import { SERIALS, serialForText } from './serial'

test('only a serial part has a serial box', () => {
  assert.equal(serialForText('eben-ezer-part-one-okeley')?.button, 'Tell me about part two')
  assert.equal(serialForText('confession'), null)
})

test('a serial never posts to the new-texts list', () => {
  const listAction = signupAction(KIT_FORM_ACTION)
  for (const s of SERIALS) {
    if (s.formAction === null) continue
    assert.ok(signupAction(s.formAction), `${s.textSlug}: not a Kit address`)
    assert.notEqual(signupAction(s.formAction), listAction)
  }
})
