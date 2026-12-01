import { CYCLE, HOME, WORLD, RECIPES, ITEMS, clamp, distance, nightAmount } from './config.js';
import { createRandom } from './random.js';

/** Seeded ecology, survival rules, inventory, building and combat. Rendering has no authority. */
export function createWorld(seed = 7) {
  let random;
  const state = {};
  function reset() {
    random = createRandom(seed);
    Object.assign(state, {
      seed, time: 12, elapsed: 0, day: 1, player: { ...HOME, health: 100, hunger: 100, warmth: 100, facing: 1, walk: 0, hurt: 0, attack: 0, cooldown: 0 },
      inventory: { wood: 0, stone: 0, berries: 0, meat: 0, torch: 0, axe: 1, fish: 0 },
      raining: false, won: false, footprints: [], footTimer: 0, wildlife: [
        {kind:'deer',x:1430,y:1170,homeX:1430,homeY:1170,facing:1,phase:0},
        {kind:'rabbit',x:1250,y:1140,homeX:1250,homeY:1140,facing:1,phase:2},
      ], resources: [], decor: [], structures: [], wolves: [], drops: [], particles: [],
      fishing: null, fishFlash: 0, cooking: null, roastFish: 0, resting: false, score: 0, kills: 0, gathered: 0, selected: 5, target: null, progress: 0,
      titleView: false, camera: null,
      fallenTree: { x:1810, y:1060 },
      buildOpen: false, placing: null, pointer: { x: HOME.x + 65, y: HOME.y + 45 },
      toast: 'The wild is quiet. Gather before dusk.', toastLife: 5, spawnTimer: 0, nightIndex: -1, over: false,
      pond: { x: 1595, y: 930, rx: 166, ry: 136 },
    });
    // The starting grove is part of the generator: every seed has a fair first day.
    const starter = [
      ['tree', 1080, 885], ['tree', 1110, 1035], ['rock', 1225, 1010],
      ['bush', 1330, 875], ['tree', 1315, 715], ['rock', 995, 1030],
      ['tree', 1000, 1098], ['tree', 1660, 1098], ['tree', 1000, 1200], ['tree', 1660, 1200],
    ];
    for (const [kind, x, y] of starter) addResource(kind, x, y);
    for (let i = 0; i < 180; i++) {
      const x = 65 + random() * (WORLD.width - 130), y = 65 + random() * (WORLD.height - 130);
      if (distance({ x, y }, HOME) < 340 || inPond(x, y, 60)) continue;
      addResource(i % 8 < 5 ? 'tree' : i % 8 < 7 ? 'rock' : 'bush', x, y);
    }
    for (const a of state.wildlife) { freeAnimal(a); a.homeX=a.x; a.homeY=a.y; }
    for (let i = 0; i < 6500; i++) {
      const x = random() * WORLD.width, y = random() * WORLD.height;
      if (!inPond(x, y, 5)) state.decor.push({ x, y, kind: ['flower', 'grass', 'grass', 'leaf', 'pebble', 'soil'][Math.floor(random() * 6)], r: random(), size: 2 + random() * 5 });
    }
  }
  function addResource(kind, x, y) {
    state.resources.push({ kind, x, y, id: state.resources.length, stock: kind === 'tree' ? 24 : 16, variant: random(), shake: 0 });
  }
  function inPond(x, y, margin = 0) {
    const p = state.pond;
    return ((x - p.x) / (p.rx + margin)) ** 2 + ((y - p.y) / (p.ry + margin)) ** 2 < 1;
  }
  function toast(message) { state.toast = message; state.toastLife = 3.5; }
  function float(text, x, y, color = '#ffe3a0') { state.particles.push({ text, x, y, life: 1.8, color }); }
  function nearestResource() {
    let found = null, best = 89;
    for (const r of state.resources) {
      const d = distance(r, state.player);
      if (r.stock > 0 && d < best) { found = r; best = d; }
    }
    return found;
  }
  function blocked(x, y, radius = 15) {
    if (x < 25 || y < 25 || x > WORLD.width - 25 || y > WORLD.height - 25 || inPond(x, y, radius)) return true;
    if (state.resources.some(r => r.stock > 0 && r.kind !== 'bush' && distance(r, {x,y}) < radius + (r.kind === 'tree' ? 19 : 29))) return true;
    return state.structures.some(s => s.kind === 'wall' && Math.abs(x - s.x) < 38 + radius && Math.abs(y - s.y) < 13 + radius);
  }
  function animalBlocked(x,y,radius=10) {
    return blocked(x,y,radius) || state.structures.some(s => s.kind === 'tent' && Math.abs(x-s.x)<100+radius && Math.abs(y-s.y)<60+radius);
  }
  function freeAnimal(a) {
    if(!animalBlocked(a.x,a.y)) return;
    const origin={x:a.x,y:a.y};
    for(let radius=12;radius<400;radius+=12) for(let i=0;i<16;i++) {
      const x=origin.x+Math.cos(i*Math.PI/8)*radius,y=origin.y+Math.sin(i*Math.PI/8)*radius;
      if(!animalBlocked(x,y)) {a.x=x;a.y=y;return;}
    }
  }
  function move(entity, dx, dy, radius = 15, avoidTent = false) {
    const solid = (x,y) => blocked(x,y,radius) || (avoidTent && state.structures.some(s => s.kind === 'tent' && Math.abs(x-s.x)<100+radius && Math.abs(y-s.y)<60+radius));
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy)/8));
    for (let i=0;i<steps;i++) {
      if (!solid(entity.x + dx/steps, entity.y)) entity.x += dx/steps;
      if (!solid(entity.x, entity.y + dy/steps)) entity.y += dy/steps;
    }
  }
  function underTent(entity = state.player) {
    return state.structures.some(s => s.kind === 'tent' && Math.abs(entity.x-s.x)<100 && Math.abs(entity.y-s.y)<60);
  }
  function fireLit(fire) { return fire?.kind === 'campfire' && fire.lit === true && !state.raining; }
  function isSheltered() { return underTent() || (!state.raining && state.structures.some(s => fireLit(s) && distance(s,state.player)<170)); }
  function updateWeather() {
    const phase = state.time % CYCLE;
    const rain = (phase >= 75 && phase < 101) || (state.elapsed >= 130 && state.elapsed < 157);
    if (rain !== state.raining) {
      state.raining = rain;
      toast(rain ? 'RAIN / Fires extinguished. Take cover under a tent.' : 'CLEARING / Press E near cold logs to relight your fire.');
    }
    if (rain) {
      for (const s of state.structures) if (s.kind === 'campfire') s.lit = false;
      state.cooking = null;
    }
  }
  function eat(item) {
    state.selected = ITEMS.indexOf(item);
    if (!['berries', 'meat', 'fish'].includes(item)) return false;
    const roasted = item === 'fish' && state.roastFish > 0;
    if (!roasted && state.inventory[item] < 1) { toast('No food in this slot. Gather berries with E.'); return false; }
    if (state.player.hunger > 98 && state.player.health > 98) { toast('You are already well fed.'); return false; }
    if (roasted) state.roastFish--; else state.inventory[item]--;
    const hunger = roasted ? 48 : item === 'meat' ? 36 : item === 'fish' ? 30 : 18;
    state.player.hunger = Math.min(100, state.player.hunger + hunger);
    state.player.health = Math.min(100, state.player.health + (roasted || item === 'meat' ? 9 : 4));
    float('+' + hunger + ' Hunger', state.player.x, state.player.y - 60, '#c8ee9d');
    return true;
  }
  function atFishingSpot() { return distance(state.player, { x: state.pond.x - state.pond.rx - 38, y: state.pond.y }) < 70; }
  function nearbyFire() { return state.structures.find(s => s.kind === 'campfire' && distance(s, state.player) < 110); }
  function interact() {
    if (underTent()) {
      state.fishing=null;state.cooking=null;state.resting=true;
      toast('RESTING / Your shelter restores health.');return true;
    }
    const fire = nearbyFire();
    if (fire && !fireLit(fire)) {
      if (state.raining) { toast('RAIN / Wet logs cannot burn. Shelter under the tent.'); return true; }
      fire.lit = true; toast('Fire relit. Warmth returns.'); return true;
    }
    if (fire && fireLit(fire) && state.inventory.fish > 0) {
      if (!state.cooking) {
        state.fishing = null; state.resting = false;
        state.cooking = { fire, timer: 0 };
        toast('COOKING / Roast your catch over the embers.');
      }
      return true;
    }
    if (atFishingSpot()) {
      if (!state.fishing) { state.fishing = { timer: 0 }; toast('FISHING / Wait for a bite…'); }
      return true;
    }
    return false;
  }
  function chooseBuild(kind) {
    const recipe = RECIPES.find(r => r.kind === kind);
    if (!recipe) return false;
    if (!Object.entries(recipe.cost).every(([item, count]) => state.inventory[item] >= count)) { toast('Gather more supplies for ' + recipe.name + '.'); return false; }
    state.placing = kind; state.buildOpen = false;
    toast('Choose clear ground nearby · click to build · Esc cancels');
    return true;
  }
  function canPlace(kind, x, y) {
    return Number.isFinite(x) && Number.isFinite(y) && (kind !== 'wall' || distance(state.player,{x,y})>65) && distance(state.player, { x, y }) < 180 && !blocked(x, y, 24) &&
      !state.structures.some(s => distance(s, { x, y }) < (kind === 'wall' && s.kind === 'wall' ? 63 : 60)) &&
      !state.resources.some(r => r.stock > 0 && distance(r, { x, y }) < (kind==='tent'?100:40));
  }
  function place(x, y) {
    const kind = state.placing, recipe = RECIPES.find(r => r.kind === kind);
    if (!recipe) return false;
    if (!canPlace(kind, x, y)) { toast('Find clear ground within the dashed circle.'); return false; }
    if (!Object.entries(recipe.cost).every(([k, v]) => state.inventory[k] >= v)) return false;
    for (const [k, v] of Object.entries(recipe.cost)) state.inventory[k] -= v;
    if (kind === 'torch') state.inventory.torch++;
    else state.structures.push({ kind, x, y, builtAt: state.elapsed, ...(kind === 'campfire' ? {lit: !state.raining} : {}) });
    state.placing = null; state.score += 40;
    toast('Built: ' + recipe.name);
    float('Built: ' + recipe.name, x, y - 35);
    return true;
  }
  function attack() {
    const p = state.player;
    if (p.cooldown > 0) return;
    p.cooldown = .48; p.attack = .28;
    for (const w of state.wolves) {
      if (w.health <= 0 || distance(w, p) > 92) continue;
      w.health--; w.hurt = .25;
      const d = distance(w, p) || 1;
      move(w, (w.x - p.x) / d * 45, (w.y - p.y) / d * 45, 10, true);
      float('−1', w.x, w.y - 30, '#ffb6a2');
      if (w.health <= 0) {
        state.kills++; state.score += 70;
        state.drops.push({ kind: 'meat', x: w.x, y: w.y });
        toast('Wolf driven back. Collect its meat.');
      }
    }
    state.wolves = state.wolves.filter(w => w.health > 0);
  }
  function spawnWolf(index) {
    const angles = [-.2, .55, 3.5, 4.6, 2.4];
    const p = state.player;
    let a = angles[index % angles.length] + random() * .12, x, y;
    for (let tries = 0; tries < 32; tries++, a -= .24) {
      x = clamp(p.x + Math.cos(a) * 360, 45, WORLD.width - 45);
      y = clamp(p.y + Math.sin(a) * 330, 45, WORLD.height - 45);
      if (!animalBlocked(x, y, 18)) break;
    }
    if(animalBlocked(x,y,18)) return;
    state.wolves.push({ x, y, health: 3, bite: 0, hurt: 0, phase: random() * 6, facing: -1 });
  }
  function step(dt, input = {}) {
    if (state.over) return;
    state.time += dt; state.elapsed += dt; state.day = Math.min(3, Math.floor(state.elapsed / CYCLE) + 1);
    updateWeather();
    const p = state.player, night = nightAmount(state.time);
    p.hurt = Math.max(0, p.hurt - dt); p.attack = Math.max(0, p.attack - dt); p.cooldown = Math.max(0, p.cooldown - dt);
    state.toastLife = Math.max(0, state.toastLife - dt);
    state.fishFlash = Math.max(0, state.fishFlash - dt);
    const warm = isSheltered();
    p.warmth = clamp(p.warmth + dt * (state.raining && !underTent() ? -2.4 : warm ? 8 : 1.5), 0, 100);
    if (state.raining && !underTent() && p.warmth <= 0) p.health -= dt * 1.6;
    if (state.resting && !underTent()) state.resting = false;
    p.hunger = Math.max(0, p.hunger - dt * (night > .5 ? .55 : .34) * (warm ? .55 : 1));
    if (p.hunger <= 0) p.health -= dt * 4;
    else if (p.hunger > 65 && p.health < 100) p.health = Math.min(100, p.health + dt * .35);
    let dx = input.x || 0, dy = input.y || 0;
    const magnitude = Math.hypot(dx, dy);
    const gathering = input.gather && !magnitude;
    if (magnitude) { state.fishing = null; state.resting = false; state.cooking = null;
      dx /= magnitude; dy /= magnitude;
      const ox=p.x, oy=p.y;
      move(p, dx * 155 * dt, dy * 155 * dt);
      state.footTimer -= dt;
      if (distance(p,{x:ox,y:oy})>.1 && state.footTimer<=0) {
        state.footTimer=.16;
        state.footprints.push({x:p.x-dx*17+dy*Math.sin(p.walk)*6,y:p.y-dy*17-dx*Math.sin(p.walk)*6,angle:Math.atan2(dy,dx),life:7});
      }
      p.walk += dt * 11; if (dx) p.facing = Math.sign(dx);
    }
    const atFire = nearbyFire();
    if (gathering && fireLit(atFire) && state.inventory.fish > 0 && !state.cooking) interact();
    if (gathering && !state.cooking && atFishingSpot() && !state.fishing) interact();
    if (gathering && !state.cooking && !atFishingSpot() && !nearestResource()) interact();
    if (state.cooking && (!fireLit(state.cooking.fire) || distance(p,state.cooking.fire)>=110)) state.cooking=null;
    if (state.cooking) {
      state.cooking.timer += dt;
      if (state.cooking.timer >= 3) {
        if (state.inventory.fish > 0) {
          state.inventory.fish--; state.roastFish++; state.score += 10;
          toast('+1 Roast Fish / Press 7 to restore 48 hunger.');
          float('+1 Roast Fish', p.x, p.y - 60, '#ffd393');
        }
        state.cooking = null;
      }
    }
    if (state.resting) p.health = Math.min(100, p.health + dt * 6);
    if (state.fishing && !atFishingSpot()) state.fishing=null;
    if (state.fishing) {
      state.fishing.timer += dt;
      if (state.fishing.timer >= 2.4) {
        state.inventory.fish++; state.score += 15; state.fishFlash = 1.5;
        float('+1 Fish', p.x + 130, p.y - 130, '#fff2bd');
        toast('+1 Fish / Press 7 to eat and restore 30 hunger.');
        state.fishing.timer = 0;
      }
    }
    const previousTarget=state.target;
    state.target = nearestResource();
    if(previousTarget?.id!==state.target?.id) state.progress=0;
    if (gathering && state.target && !state.fishing && !state.cooking && !(fireLit(atFire) && state.inventory.fish > 0)) {
      state.progress += dt;
      const resource = state.target;
      resource.shake = .12;
      if (state.progress >= .72) {
        state.progress -= .72; resource.stock--;
        const item = resource.kind === 'tree' ? 'wood' : resource.kind === 'rock' ? 'stone' : 'berries';
        state.inventory[item]++; state.gathered++; state.score += 8;
        float('+1 ' + item[0].toUpperCase() + item.slice(1), resource.kind==='tree'?resource.x-100:p.x+14, resource.kind==='tree'?resource.y-145:p.y-58, item === 'berries' ? '#ffd2d2' : '#ffe7a8');
      }
    } else state.progress = 0;
    if (input.attack) attack();
    for (const r of state.resources) r.shake = Math.max(0, r.shake - dt);
    if (night > .7) {
      const index = Math.floor(state.time / CYCLE);
      if (state.nightIndex !== index) {
        state.nightIndex = index;
        for (let i = 0; i < Math.min(3 + index, 7); i++) spawnWolf(i);
        toast('Nightfall. Stay close to the fire.');
      }
      state.spawnTimer += dt;
      if (state.spawnTimer > 28 && state.wolves.length < 6) { spawnWolf(state.wolves.length); state.spawnTimer = 0; }
    }
    for (const w of state.wolves) {
      w.bite -= dt; w.hurt = Math.max(0, w.hurt - dt);
      const d = distance(w, p) || 1;
      let vx = (p.x - w.x) / d, vy = (p.y - w.y) / d;
      for (const fire of state.structures.filter(fireLit)) {
        const fd = distance(w, fire) || 1;
        if (fd < 155) { vx += (w.x - fire.x) / fd * 1.65; vy += (w.y - fire.y) / fd * 1.65; }
      }
      if (night < .25) { vx *= -1; vy *= -1; }
      const speed = night < .25 ? 65 : 47 + state.day * 4;
      const ox = w.x, oy = w.y;
      move(w, vx * speed * dt, vy * speed * dt, 13, true);
      if (Math.hypot(w.x - ox, w.y - oy) < dt * 6) move(w, -vy * speed * dt, vx * speed * dt, 13, true);
      w.facing = vx < 0 ? -1 : 1; w.phase += dt * 9;
      if (!underTent() && d < 36 && w.bite <= 0 && p.hurt <= 0) {
        p.health -= 12; p.hurt = .75; w.bite = 1.3;
        float('−12 Health', p.x, p.y - 60, '#ff9f93');
      }
    }
    if (night < .15) state.wolves = state.wolves.filter(w => distance(w, p) < 550);
    state.drops = state.drops.filter(drop => {
      if (distance(drop, p) > 45) return true;
      state.inventory.meat++; float('+1 Meat', p.x, p.y - 50); return false;
    });
    for (const a of state.wildlife) {
      freeAnimal(a);
      const d=distance(a,p), flee=d<165;
      a.wanderTimer=(a.wanderTimer||0)-dt;
      if(a.wanderTimer<=0 || !a.target || distance(a,a.target)<10) {
        for(let tries=0;tries<16;tries++) {
          const angle=random()*Math.PI*2,radius=70+random()*110;
          a.target={x:clamp(a.homeX+Math.cos(angle)*radius,50,WORLD.width-50),y:clamp(a.homeY+Math.sin(angle)*radius,50,WORLD.height-50)};
          if(!blocked(a.target.x,a.target.y,10)) break;
        }
        a.wanderTimer=3+random()*4;
      }
      let angle=flee?Math.atan2(a.y-p.y,a.x-p.x):Math.atan2(a.target.y-a.y,a.target.x-a.x);
      const speed=flee?(a.kind==='deer'?155:180):22;
      // Look ahead and choose an open heading before moving into an obstacle.
      // Remember a detour briefly so an animal cannot jitter in a concave corner.
      if(a.detourUntil>state.elapsed) angle=a.detourAngle;
      let open=false;
      for(const offset of [0,.45,-.45,.9,-.9,1.57,-1.57,2.4,-2.4,Math.PI]) {
        const heading=angle+offset;
        if(!animalBlocked(a.x+Math.cos(heading)*25,a.y+Math.sin(heading)*25)) {
          angle=heading;open=true;
          if(offset) {a.detourAngle=heading;a.detourUntil=state.elapsed+.65;}
          break;
        }
      }
      if(open) move(a,Math.cos(angle)*speed*dt,Math.sin(angle)*speed*dt,10,true);
      else {a.wanderTimer=0;freeAnimal(a);}
      a.facing=Math.cos(angle)<0?-1:1; a.phase+=dt*(flee?10:3);
    }
    for (const f of state.footprints) f.life-=dt;
    state.footprints=state.footprints.filter(f=>f.life>0).slice(-60);
    for (const particle of state.particles) { particle.life -= dt; particle.y -= dt * 19; }
    state.particles = state.particles.filter(part => part.life > 0);
    p.health = clamp(p.health, 0, 100);
    if (state.elapsed >= CYCLE*3 && p.health>0) { state.won=true; state.over=true; state.day=3; }
    if (p.health <= 0) { p.health = 0; state.over = true; }
  }
  reset();
  return { state, reset, step, eat, attack, chooseBuild, canPlace, place, toast, nearestResource, blocked, interact, atFishingSpot, underTent, isSheltered, fireLit };
}
