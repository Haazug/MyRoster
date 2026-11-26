import assert from 'node:assert/strict'
import { memoryNote, MEMORY_LIMIT } from '../lib/copilot-memory.ts'

assert.equal(memoryNote('lembra-te que moro em Luanda'), 'moro em Luanda')
assert.equal(memoryNote('Remember that I like the A330'), 'I like the A330')
assert.equal(memoryNote('ricorda che preferisco TAP'), 'preferisco TAP')
assert.equal(memoryNote('souviens-toi que j’aime Air France'), 'j’aime Air France')
assert.equal(memoryNote('recuerda que vivo en Luanda'), 'vivo en Luanda')
assert.equal(memoryNote('lembrar-me de algo'), null, 'a different verb form is not a memory command')
assert.equal(memoryNote('remember'), null)
assert.equal(memoryNote('quais voos vão de Luanda a Lisboa?'), null)
assert.equal(memoryNote('remember ' + 'x'.repeat(500)).length, 200)
assert.equal(MEMORY_LIMIT, 20)
console.log('v260-copilot ok')
