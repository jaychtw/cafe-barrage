// Run with node test/simulation.cjs. No DOM, networking or packages required.
'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');
const source = ['boss', 'combat'].map(name =>
  readFileSync(join(__dirname, '..', 'src', name + '.js'), 'utf8')).join('\n');
// Isolate a repeatable pickup scatter without touching the host's random stream.
const localMath = Object.create(Math);
let seed = 99;
localMath.random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
const Game = vm.runInThisContext('Math => {\n' + source + '\nreturn Game; }')(localMath);

function rescue(g, payload) {
  const drone = g.spawn(6, 270, 116, 0, 0, {payload});
  g.damage(drone, 200);
}
function jumbo(type) {
  const game = new Game();
  [(type+2)%4, (type+1)%4, type, type, type].forEach(p => rescue(game, p));
  assert.equal(game.pets.length, 1);
  assert.equal(game.pets[0].type, type);
  assert.ok(game.pets[0].jumbo);
  game.drops.length = 0;
  game.petsStep(.12);
  return game;
}

// Rotate the oldest slot before a match. Each fusion has a distinct ability.
const roster = new Game();
[0, 1, 2, 3].forEach(p => rescue(roster, p));
assert.deepEqual(roster.pets.map(p => p.type), [1, 2, 3]);
const bear = jumbo(0), guard = bear.pets[0];
bear.invuln = 0;
bear.bullet(guard.x + 95, guard.y, 0, 0);
bear.boss = {ready:true, laserHit:()=>true};
bear.bulletsStep(1/60);
assert.equal(bear.bullets.length, 0);
assert.equal(bear.lives, 4);
assert.equal(guard.shield, 5); // One distant pellet and one laser absorbed.
const bunny = jumbo(1);
assert.equal(bunny.shots.length, 2);
assert.ok(bunny.shots.every(s => s.pierce));
const cat = jumbo(2);
cat.drop(12, 25);
cat.dropsStep(1/60);
assert.ok(cat.drops[0].magnet);
cat.chain = cat.score = 0;
cat.drop(cat.x, cat.y);
cat.dropsStep(1/60);
assert.equal(cat.score, Math.round(120 * 1.5 * (1 + 1/22)));
const capy = jumbo(3);
assert.ok(capy.shots[0].cluster);
capy.hitShot(capy.shots[0], capy.spawn(0, 260, 220));
assert.equal(capy.shots.length, 7);

// Only a brooch hit costs a life. A near miss counts once, then Rush lasts eight seconds.
const player = new Game(0, 0);
player.schedule = []; player.invuln = 0;
player.bullet(player.x + 22, player.y, 0, 0);
player.update(.2);
assert.equal(player.grazes, 1);
for (let i=0; i<9; i++) player.bullet(player.x - 22, player.y, 0, 0);
player.update(1/60);
assert.ok(player.rush > 7.95 && player.bullets.length === 0);
for (let i=0; i<481; i++) player.update(1/60);
assert.equal(player.rush, 0);
player.lives = 1;
player.bullet(player.x, player.y, 0, 0);
player.update(1/60);
assert.ok(player.dead);
const checkpoint = player.t;
player.continue();
assert.ok(!player.dead && player.t === checkpoint && player.score === 0 && player.invuln > 0);

// Sweep through waves, switching to focused fire for each boss. This tests
// reachability and phase ordering, not how a human player would dodge.
for (let maid=0; maid<5; maid++) {
  const events = [];
  const g = new Game(maid, maid % 3, {event:(id,v) => events.push([id,v])});
  g.seed = 0;
  g.startStage();
  for (let stage=0; stage<5; stage++) {
    events.length = 0;
    for (let frame=0; frame<3600 && !g.cleared; frame++) {
      if (g.dead) g.continue();
      const tx = g.boss?.ready ? g.boss.x - 18 : 270 + 168 * Math.sin(g.t * 1.47);
      g.update(1/30, {tx, ty:670, focus:!!g.boss, bomb:frame%485===245});
      assert.ok(Number.isFinite(g.x + g.y + g.score + g.t));
      assert.ok(g.pets.length <= 3 && g.power <= 5 && g.bombs >= 0);
    }
    assert.ok(g.cleared, 'Stalled on maid ' + maid + ', stage ' + stage);
    assert.equal(events.filter(([id])=>id==='ufo').length, 5);
    assert.ok(events.some(([id])=>id==='fusion'), 'No three-of-a-kind on the route');
    const phases=events.filter(([id])=>id==='phase').map(([,phase])=>phase);
    assert.deepEqual(phases, stage===4 ? [1,2,3] : [1,2]);
    assert.equal(events.at(-1)[0], stage===4 ? 'victory' : 'stageClear');
    if (stage<4) g.nextStage();
  }
  assert.ok(g.rescues >= 3);
}
console.log('Passed 25 stage clears, all boss phases, four Jumbo abilities, grazing, Rush and continue.');
