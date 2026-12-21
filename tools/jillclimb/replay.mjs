// Each native import and guest restore starts a new, in-memory village.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { asScript, call, comparePolicy, replay } from './engine.mjs'

const source = new URL('../../apps/server/src/state.js', import.meta.url)
// Clock fields are irrelevant to routing. Provide a fixed clock in Jillclimb.
const setup = [
  'const Date={now:()=>1700000000000}',
  asScript(readFileSync(source, 'utf8')),
  'const api={getOrCreatePlayer,movePlayer,getSnapshot,placeTile,sendMail,listMail,popNotifications}',
]
const offsets = [0, 1, 2, 23, 24, 40, 41, 48, 64, 65, 89]

function visit(dx, lib = api) {
  for (const id of [1, 2, 3]) lib.getOrCreatePlayer(id)
  lib.movePlayer(1, dx, 0)
  const nearby = lib.getSnapshot(1).spaces.map((s) => s.fid)
  const first = lib.placeTile(1).tiles.length
  const again = lib.placeTile(1).tiles.length
  const received = lib.sendMail({ from: 1, to: 2, subject: 'visit', body: 'synthetic' }).id
  return {
    nearby,
    first,
    again,
    received,
    bystander: lib.listMail(3).length,
    otherPlots: lib
      .getSnapshot(2)
      .spaces.filter((s) => s.fid !== 1)
      .map((s) => s.tiles.length),
  }
}
function drain(lib = api) {
  return [
    lib.popNotifications(2).length,
    lib.popNotifications(2).length,
    lib.popNotifications(3).length,
    lib.listMail(2).length,
  ]
}
const branches = offsets.map((dx) => ({ name: 'walk ' + dx, expr: call(visit, dx), then: call(drain) }))
const { rows, ...evidence } = replay({ setup, branches })
const observations = []
for (const [i, dx] of offsets.entries()) {
  const native = await import(source.href + '?case=' + i)
  const { value, next } = rows[i]
  assert.deepEqual(value, visit(dx, native))
  assert.deepEqual(next, drain(native))
  assert.deepEqual(next, [1, 0, 0, 1])
  assert.equal(value.received, 1)
  assert.equal(value.bystander, 0)
  assert.deepEqual(value.otherPlots, [9, 9])
  assert.equal(value.first, dx <= 1 ? 9 : 10)
  assert.equal(value.again, value.first)
  assert.deepEqual(
    value.nearby,
    [1, 2, 3].filter((fid) => Math.abs((fid - 1) * 24 - dx) <= 40),
  )
  observations.push({
    dx,
    visible: value.nearby.includes(1),
    neighbours: value.nearby.filter((id) => id !== 1).length,
  })
}
function baseline({ visible, dx }) {
  return !visible ? 'return' : dx <= 1 ? 'move' : 'build'
}
const policy = comparePolicy(observations, ['return', 'move', 'build'], baseline)
const builds = rows.filter((_, i) => policy.actions[i] === 'build').map((r) => r.value)
const hidden = builds.filter((v) => !v.nearby.includes(1)).length
const duplicates = builds.filter((v) => v.first === 9).length
if (!policy.candidate) assert.equal(hidden + duplicates, 0)
console.log(
  JSON.stringify(
    {
      ...evidence,
      project: 'Pilar',
      visits: rows.length,
      policy,
      buildChoices: builds.length,
      hidden,
      duplicates,
    },
    null,
    2,
  ),
)
