import { HOME, STEP, distance, nightAmount } from './config.js';

/** Saved moments of the real game. No inventory, clock or entities are injected. */
export function stageShot(name, world) {
  world.reset();
  const s = world.state;
  function tick(seconds, input = {}) {
    for (let n = 0; n < Math.ceil(seconds / STEP); n++) world.step(STEP, input);
  }
  function walk(x, y) {
    for (let n = 0; n < 1500 && distance(s.player, { x, y }) > 3; n++) world.step(STEP, { x: x - s.player.x, y: y - s.player.y });
    if (distance(s.player, { x, y }) > 8) throw new Error('Shot autopilot path blocked');
  }
  function gather(id, count) {
    const r = s.resources[id];
    walk(r.x + (r.kind === 'tree' ? 60 : -54), r.y + 14);
    const before = s.gathered;
    for (let n = 0; n < count * 60 + 100 && s.gathered < before + count; n++) world.step(STEP, { gather: true });
    if (s.gathered !== before + count) throw new Error('Shot gathering failed');
  }
  function build(kind, x, y) {
    if (!world.chooseBuild(kind) || !world.place(x, y)) throw new Error('Shot building failed: ' + kind);
  }
  if (name === 'title') { tick(.5); return { screen: 'title' }; }
  gather(0, name === 'day' ? 8 : name === 'build' ? 23 : 12);
  gather(2, 6);
  gather(3, 4);
  if (name === 'day') {
    walk(HOME.x, HOME.y);
    build('campfire', HOME.x + 76, HOME.y + 48);
    gather(1, 1); tick(.34, { gather: true });
    world.toast('CAMP ESTABLISHED  /  Gather before the pack arrives.');
    return { screen: 'play' };
  }
  walk(HOME.x, HOME.y);
  build('campfire', HOME.x + 76, HOME.y + 48);
  if (name === 'build') {
    build('wall', HOME.x - 75, HOME.y - 83);
    build('wall', HOME.x, HOME.y - 83);
    build('wall', HOME.x + 75, HOME.y - 83);
    tick(2); // Let the individual build labels rise away before surveying the finished camp.
    world.toast('Built: Campfire + 3 Wooden Walls');
    s.buildOpen = true;
    return { screen: 'play' };
  }
  while (nightAmount(s.time) < .98 && !s.over) tick(STEP);
  tick(3.6);
  world.toast('THE PACK IS CLOSE  /  Firelight keeps them at bay.');
  return { screen: 'play' };
}
