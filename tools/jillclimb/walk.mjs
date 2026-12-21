// Verify the same path with motion enabled and reduced. Repeated snapshots
// model the state received after a build or another action between steps.
// File loading stays in the host. No browser state enters the VM.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as field from '../../public/src/field.js'
import { asScript, replay } from './engine.mjs'

function walk(pair, still, lib) {
  const actor = { x: pair[0], y: pair[1], home: { x: 0, y: 0 }, fid:'visitor' }
  let at = 0
  let leg = lib.fromSnapshot(null, actor, 0)
  const frames = []
  const quant = n => Math.round(n * 10000)
  for (let n = 0; n < 140; n++) {
    const step = lib.homeStep(actor)
    if (!step.distance) break
    actor.x += step.dx
    actor.y += step.dy
    at += n % 3 === 0 ? 245 : 110
    leg = lib.fromSnapshot(leg, actor, at)
    if (lib.fromSnapshot(leg, actor, at + 30) !== leg) throw Error('duplicate state')
    const foot = lib.sample(leg, at + 83, still)
    const p = lib.patch(Math.floor(foot.x / 4), Math.floor(foot.y / 4))
    const lean = lib.grassLean(p.x,p.y,foot.x,foot.y,at * 0.001,still)
    frames.push([step.distance,quant(foot.x),quant(foot.y),quant(foot.lift),quant(lean),p.kind])
  }
  return [actor.x,actor.y,frames]
}

const paths = [[0,0],[-1,1],[2,0],[24,-12],[-40,40],[41,-41],[-68,64]]
const setup = [asScript(readFileSync(new URL('../../public/src/field.js',import.meta.url),'utf8')),
  String(walk),
  'const lib={homeStep,fromSnapshot,sample,patch,grassLean}; let path=null; function go(p){if(path)throw Error("residue");path=p;return walk(path,false,lib)}']
const branches = paths.map(p => ({name:p.join('/'),expr:'go(' + JSON.stringify(p) + ')',then:'walk(path,true,lib)'}))
const result = replay({setup, branches})
assert.deepEqual(result, replay({setup,branches}))
assert.equal(result.rows.length, paths.length)
let steps = 0
result.rows.forEach(({value, next},i) => {
  const pair = paths[i]
  assert.deepEqual(value, walk(pair,false,field))
  assert.deepEqual(next, walk(pair,true,field))
  assert.deepEqual(value.slice(0,2), [0,0])
  const length = Math.abs(pair[0])+Math.abs(pair[1])
  assert.equal(value[2].length, length)
  next[2].forEach(([d,x,y,z,lean],n) => assert.deepEqual([d,Math.abs(x)+Math.abs(y),z,lean],[length-n,(d-1)*10000,0,0]))
  steps += length
})
console.log(JSON.stringify({paths:paths.length,stepsPerMode:steps,plan:result.planHash,engine:result.engineHash,fuel:result.totalFuel}))
