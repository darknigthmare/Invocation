import test from 'node:test'
import assert from 'node:assert/strict'
import { letter, packet, openLetter, description } from './src/duplex-wire.js'

const id = 'abcde123'.repeat(4)
const offer = { kind: 'call', id, clue: 'Où s’endort la lune ? ☽', stock: 3 }

test('A duet letter round-trips UTF-8 but does not forward the first choice or private data', () => {
  for (const data of [
    offer,
    { kind: 'reply', id, need: 'moon' },
    { kind: 'receipt', id, need: 'moon', stock: 2, outcome: 'correct' },
  ]) {
    const more = { ...data, note: 'secret', name: 'A', charm: 'sun', save: 'local', uid: 'private' }
    assert.deepEqual(packet(more), data)
    assert.deepEqual(openLetter(letter(more)), data)
  }
})
test('Bounded, typed cards reject malformed replies and cannot be interpreted as invitations', () => {
  for (const change of [
    { stock: false },
    { id: null },
    { id: 'a' },
    { clue: 'a'.repeat(250) },
    { clue: '\n' },
    { kind: 'command' },
    { kind: 'receipt', outcome: 'correct', need: 'none' },
    { kind: 'reply', need: false },
  ])
    assert.throws(() => packet({ ...offer, ...change }))
  assert.throws(() => openLetter('DUO1.' + 'a'.repeat(500)))
  assert.throws(() => openLetter('VERRE1.' + 'a'.repeat(2401)))
  assert.throws(() => description(letter(offer), 'offer'))
})
test('Only WebRTC data channel descriptions are accepted, without media', () => {
  const text = (sdp) => 'DUO1.' + btoa(JSON.stringify({ type: 'offer', sdp }))
  const line = 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel\r\n'
  assert.equal(description(text(line), 'offer').sdp, line)
  for (const other of ['m=audio 9 UDP/DTLS/RTP/SAVPF 0', 'm=video 9 UDP/DTLS/RTP/SAVPF 0', line])
    assert.throws(() => description(text(line + other), 'offer'))
  assert.throws(() => description(text(line), 'answer'))
})
