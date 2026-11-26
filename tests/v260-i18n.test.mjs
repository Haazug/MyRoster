import assert from 'node:assert/strict'
import { V260 } from '../lib/i18n-v260.ts'

const langs = ['en', 'pt', 'it', 'fr', 'es']
const keys = Object.keys(V260.en).sort()
for (const l of langs) {
  assert.deepEqual(Object.keys(V260[l]).sort(), keys, `${l} has the same keys as en`)
  for (const k of keys) assert.ok(V260[l][k] && V260[l][k].trim().length > 0, `${l}.${k} is not empty`)
}
for (const l of langs) {
  assert.ok(V260[l]['share.solo'].includes('{scan}'), `${l} share.solo keeps {scan}`)
  assert.ok(V260[l]['share.duo'].includes('{scan}'), `${l} share.duo keeps {scan}`)
}
console.log('v260-i18n ok')
