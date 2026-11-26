import assert from 'node:assert/strict'
import { cleanEnv, missingPushEnv, PUSH_ENV } from '../lib/push-env.ts'

assert.equal(cleanEnv(' "abc" \n'), 'abc')
assert.equal(cleanEnv("'abc'"), 'abc')
assert.equal(cleanEnv('abc\n'), 'abc')
assert.equal(cleanEnv(undefined), '')
assert.equal(PUSH_ENV.length, 6)
assert.deepEqual(missingPushEnv({}), [...PUSH_ENV])
const full = Object.fromEntries(PUSH_ENV.map((k) => [k, 'x']))
assert.deepEqual(missingPushEnv(full), [])
assert.deepEqual(missingPushEnv({ ...full, PUSH_CRON_SECRET: '  ' }), ['PUSH_CRON_SECRET'])
console.log('push-env ok')
