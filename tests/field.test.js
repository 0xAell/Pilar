import test from "node:test";
import assert from "node:assert/strict";
import { homeStep, fromSnapshot, sample, grassLean, patch } from "../public/src/field.js";

const home = { x: -9, y: 4 };
const at = (x, y) => ({ home, fid:"a", x, y });

test("compass returns home one cardinal step at a time even outside the plot radius", () => {
  for (const x of [-70, -9, 61]) for (const y of [-66, 4, 74]) {
    const p = at(x, y);
    let n = Math.abs(x - home.x) + Math.abs(y - home.y);
    while (n > 0) {
      const step = homeStep(p);
      assert.equal(step.distance, n--);
      assert.equal(Math.abs(step.dx) + Math.abs(step.dy), 1);
      p.x += step.dx;
      p.y += step.dy;
    }
    assert.deepEqual([p.x, p.y], [-9, 4]);
    assert.equal(homeStep(p).distance, 0);
  }
});

test("a fast turn continues from the drawn position, duplicate snapshots do not restart travel", () => {
  const start = fromSnapshot(null, at(0, 0), 10);
  const walk = fromSnapshot(start, at(1, 0), 100);
  const mid = sample(walk, 180);
  assert(mid.x > 0 && mid.x < 1 && mid.lift > 0);
  assert.equal(fromSnapshot(walk, at(1, 0), 180), walk);
  const turn = fromSnapshot(walk, at(1, -1), 180);
  assert.equal(sample(turn, 180).x, mid.x);
  assert.equal(sample(turn, 180).lift, mid.lift);
  assert.equal(sample(turn, 500).y, -1);
  assert.equal(sample(turn, 500).lift, 0);
  assert.equal(sample(turn, 6000).wave, 0);
  const jump = fromSnapshot(turn, at(50, 0), 250);
  assert.equal(sample(jump, 250).x, 50);
  assert.equal(sample(jump, 350).wave, 0);
  assert.equal(sample(fromSnapshot(turn, { ...at(2,-1), fid:"b" }, 225), 240).x, 2);
});

test("reduced motion removes travel and contact, and the field is stable at negative coordinates", () => {
  const move = fromSnapshot(fromSnapshot(null,at(0,0),0), at(1,0), 100);
  assert.deepEqual(sample(move,150,true), { x:1, y:0, lift:0, wave:0 });
  assert.equal(grassLean(0, 0, 8, 12, 200, true), 0);
  assert.deepEqual(patch(-5,-8), patch(-5,-8));
  assert.notDeepEqual(patch(-5,-8), patch(-5,8));
  assert(grassLean(1,0,0,0,0,false) > grassLean(1,0,15,0,0,false));
});
