import {insideVillage,settlement,residents,perimeter,atHouse,aliveVillagers} from './village.js';
import { CYCLE, HOME, WORLD, RECIPES, ITEMS, clamp, distance, nightAmount } from './config.js';
import { createRandom } from './random.js';
import { signal, banner, stepFeel } from './feel.js';
import { stepParticles } from './particles.js';
import { UPGRADES, TOOLS, dawnChoices, gatherSpeed, hasRoom, packCapacity, packUsed } from './progression.js';
import { hero, HEROES, JOBS, costs, attackRange, attackDamage, damageScale } from './heroes.js';
import { WALL_HP,isWall,wallAt } from './defense.js';
import { burst } from './particles.js';
import { updateQuests } from './quests.js';

/** Seeded ecology, survival rules, inventory, building and combat. Rendering has no authority. */
export function createWorld(seed = 7) {
  let random;
  const state = {};
  function reset() {
    random = createRandom(seed);
    Object.assign(state, {
      seed, hero: 'warrior', job: 'woodcutter', time: 12, elapsed: 0, day: 1, player: { ...HOME, maxHealth:110, health: 110, hunger: 100, warmth: 100, facing: 1, walk: 0, hurt: 0, attack: 0, cooldown: 0 },
      inventory: { wood: 0, stone: 0, berries: 0, meat: 0, torch: 0, axe: 1, fish: 0,iron:0,pelt:0 },
      upgrades:{axe:0,hide:0,pockets:0,warm:0,fish:0,speed:0},tools:{stoneaxe:false,ironaxe:false,spear:false,cloak:false,lantern:false},
      villageRewarded:false,dawns:0,pendingDraft:null,questDone:Array(10).fill(false),craftTab:'camp',craftPage:0,alphaSpawned:false,alphaDefeated:false,
      monsters:[],projectiles:[],blasts:[],demonSpawned:false,demonDefeated:false,crown:false,hordeNight:0,
      driedBerries:0,boars:[{x:1850,y:1280,homeX:1850,homeY:1280,health:5,bite:0,phase:0,facing:-1,mode:'roam',timer:0,vx:0,vy:0}],lightSafe:false,
      effects:[],fxSeed:seed+712,fxClock:0,events:[],eventSerial:0,feel:{shake:0,flash:0,banner:null},audioOn:false,
      stats:{wood:0,chops:0,fish:0,catches:0,roasted:0,monsters:0,streak:0,bestStreak:0},
      raining: false, won: false, footprints: [], footTimer: 0, wildlife: [
        {kind:'deer',x:1430,y:1170,homeX:1430,homeY:1170,facing:1,phase:0},
        {kind:'rabbit',x:1250,y:1140,homeX:1250,homeY:1140,facing:1,phase:2},
      ], resources: [], decor: [], structures: settlement(), villagers:residents(), guard:{x:1360,y:828,cooldown:1,attack:0}, wolves: [], drops: [], particles: [],
      fishing: null, fishFlash: 0, cooking: null, roastFish: 0, resting: false, score: 0, kills: 0, gathered: 0, selected: 5, target: null, progress: 0,
      titleView: false, camera: null,
      fallenTree: { x:1810, y:1060 },
      buildOpen: false, placing: null, pointer: { x: HOME.x + 65, y: HOME.y + 45 },
      toast: 'Protect the villagers. E repairs walls; the east gate opens for you.', toastLife: 5, spawnTimer: 0, nightIndex: -1, over: false,
      pond: { x: 1595, y: 930, rx: 166, ry: 136 },
    });
    // The starting grove is part of the generator: every seed has a fair first day.
    const starter = [
      ['tree',490,950],['tree',480,1260],['rock',1500,1190],
      ['bush',1430,1280],['tree',1510,650],['rock',450,1080],
      ['tree',420,1500],['tree',1930,1350],['tree',400,1400],['tree',1900,1500],
    ];
    for (const [kind, x, y] of starter) addResource(kind, x, y);
    // A recognizable ore vein makes the iron tier an exploration and mining goal.
    addResource('iron',500,1140);
    for (let i = 0; i < 180; i++) {
      const x = 65 + random() * (WORLD.width - 130), y = 65 + random() * (WORLD.height - 130);
      if (insideVillage({x,y},90) || distance({ x, y }, HOME) < 340 || inPond(x, y, 60)) continue;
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
  function blocked(x, y, radius = 15, player=false) {
    if (x < 25 || y < 25 || x > WORLD.width - 25 || y > WORLD.height - 25 || inPond(x, y, radius)) return true;
    if (state.resources.some(r => r.stock > 0 && r.kind !== 'bush' && distance(r, {x,y}) < radius + (r.kind === 'tree' ? 19 : 29))) return true;
    return !!wallAt(state.structures,x,y,radius,player);
  }
  function animalBlocked(x,y,radius=10) {
    return blocked(x,y,radius) || state.structures.some(s => s.kind === 'house' && Math.abs(x-s.x)<75+radius && Math.abs(y-s.y)<40+radius);
  }
  function freeAnimal(a) {
    if(!animalBlocked(a.x,a.y)) return;
    const origin={x:a.x,y:a.y};
    for(let radius=12;radius<400;radius+=12) for(let i=0;i<16;i++) {
      const x=origin.x+Math.cos(i*Math.PI/8)*radius,y=origin.y+Math.sin(i*Math.PI/8)*radius;
      if(!animalBlocked(x,y)) {a.x=x;a.y=y;return;}
    }
  }
  function lightDepth(x,y){
    let depth=0;
    for(const f of state.structures)if(fireLit(f))depth=Math.max(depth,155-distance(f,{x,y}));
    const portable=state.tools.lantern?125:state.inventory.torch>0&&!state.raining?85:0;
    if(portable)depth=Math.max(depth,portable-distance(state.player,{x,y}));return depth;
  }
  function move(entity, dx, dy, radius = 15, avoidHouse = false, avoidLight=false) {
    const solid = (x,y) => blocked(x,y,radius,entity===state.player) || (avoidHouse && state.structures.some(s => s.kind === 'house' && Math.abs(x-s.x)<75+radius && Math.abs(y-s.y)<40+radius)) || (avoidLight&&lightDepth(x,y)>0&&lightDepth(x,y)>=lightDepth(entity.x,entity.y));
    const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy)/8));
    for (let i=0;i<steps;i++) {
      if (!solid(entity.x + dx/steps, entity.y)) entity.x += dx/steps;
      if (!solid(entity.x, entity.y + dy/steps)) entity.y += dy/steps;
    }
  }
  function attackWall(e,dx,dy,dt){
    e.wallCooldown=Math.max(0,(e.wallCooldown||0)-dt);
    const d=Math.hypot(dx,dy)||1;
    const wall=wallAt(state.structures,e.x+dx/d*29,e.y+dy/d*29,16);
    if(!wall)return false;
    e.facing=dx<0?-1:1;
    if(e.wallCooldown<=0){
      wall.maxHp??=WALL_HP[wall.kind];wall.hp=(wall.hp??wall.maxHp)-1;e.wallCooldown=1;
      signal(state,'wallhit',{x:wall.x,y:wall.y});
      if(wall.hp<=0){state.structures=state.structures.filter(s=>s!==wall);burst(state,wall.x,wall.y-20,'rubble',24);signal(state,'wallbreak',{x:wall.x,y:wall.y});toast('WALL BREACHED / Repair your perimeter.');}
    }
    return true;
  }
  function underHouse(entity = state.player) { return atHouse(state,entity); }
  function fireLit(fire) { return fire?.kind === 'campfire' && fire.lit === true && !state.raining; }
  function isSheltered() { return underHouse() || (!state.raining && state.structures.some(s => fireLit(s) && distance(s,state.player)<170)); }
  function updateWeather() {
    const phase = state.time % CYCLE;
    const rain = (phase >= 75 && phase < 101) || (state.elapsed >= 130 && state.elapsed < 157);
    if (rain !== state.raining) {
      state.raining = rain;
      signal(state,'rain');
      toast(rain ? 'RAIN / Fires extinguished. Take cover in a village house.' : 'CLEARING / Press E near cold logs to relight your fire.');
    }
    if (rain) {
      for (const s of state.structures) if (s.kind === 'campfire') s.lit = false;
      state.cooking = null;
    }
  }
  function eat(item) {
    if(state.pendingDraft||state.over)return false;
    state.selected = ITEMS.indexOf(item);
    if (!['berries', 'meat', 'fish'].includes(item)) return false;
    const roasted = item === 'fish' && state.roastFish > 0, dried=item==='berries'&&state.driedBerries>0;
    if (!roasted && !dried && state.inventory[item] < 1) { toast('No food in this slot. Gather berries with E.'); return false; }
    if (state.player.hunger > 98 && state.player.health > state.player.maxHealth-2) { toast('You are already well fed.'); return false; }
    if (roasted) state.roastFish--; else if(dried)state.driedBerries--;else state.inventory[item]--;
    signal(state,'eat');
    const hunger = roasted ? (state.job==='cook'?60:48) : dried?(state.job==='cook'?40:32):item === 'meat' ? 36 : item === 'fish' ? 30 : 18;
    state.player.hunger = Math.min(100, state.player.hunger + hunger);
    state.player.health = Math.min(state.player.maxHealth, state.player.health + (roasted || item === 'meat' ? 9 : 4));
    float('+' + hunger + ' Hunger', state.player.x, state.player.y - 60, '#c8ee9d');
    return true;
  }
  function atFishingSpot() { return distance(state.player, { x: state.pond.x - state.pond.rx - 38, y: state.pond.y }) < 70; }
  function nearbyFire() { return state.structures.find(s => s.kind === 'campfire' && distance(s, state.player) < 110); }
  function interact(withdraw=false) {
    if(state.pendingDraft||state.over)return false;
    const repair=state.structures.find(w=>isWall(w)&&w.hp<w.maxHp&&distance(w,state.player)<100);
    if(repair){if(state.inventory.wood>=2&&state.inventory.stone>=2){state.inventory.wood-=2;state.inventory.stone-=2;repair.hp=Math.min(repair.maxHp,repair.hp+35);signal(state,'build');toast('WALL REPAIRED / +35 HP · 2 wood + 2 stone');}else toast('REPAIR / Need 2 wood + 2 stone for +35 HP');return true;}
    if (underHouse()) {
      state.fishing=null;state.cooking=null;state.resting=true;
      toast('RESTING / Your shelter restores health.');return true;
    }
    const utility=state.structures.filter(s=>['chest','rack','snare','spike'].includes(s.kind)&&distance(s,state.player)<75).sort((a,b)=>distance(a,state.player)-distance(b,state.player))[0];
    if(utility){
      if(utility.kind==='chest'){
        let moved=0;for(const k of ['wood','stone','berries','meat','fish','iron','pelt']){
          if(withdraw){while(utility.storage[k]>0&&hasRoom(state)){utility.storage[k]--;state.inventory[k]++;moved++;}}
          else{utility.storage[k]=(utility.storage[k]??0)+state.inventory[k];moved+=state.inventory[k];state.inventory[k]=0;}
        }
        toast(moved?`${withdraw?'WITHDREW':'STORED'} ${moved} supplies / E store · Shift+E withdraw`:'CHEST / E stores supplies · Shift+E withdraws');if(moved)signal(state,'gather');return true;
      }
      if(utility.kind==='rack'){
        if(utility.ready&&hasRoom(state)){utility.ready=false;state.driedBerries++;toast('+1 Dried Berries / Press 3 for '+(state.job==='cook'?40:32)+' hunger.');signal(state,'gather');}
        else if(!utility.ready&&!utility.timer&&state.inventory.berries>0){state.inventory.berries--;utility.timer=6;toast('DRYING / Return in six seconds.');signal(state,'build');}
        else toast(utility.ready?'Pack full. Make room for dried food.':utility.timer?'Berries are drying.':'Bring a berry to dry.');return true;
      }
      if(utility.kind==='snare'){if(utility.ready&&hasRoom(state)){utility.ready=false;state.inventory.meat++;signal(state,'gather');toast('+1 Meat / Snare reset.');}else toast('SNARE / Leave it near rabbit paths, away from your footsteps.');return true;}
      if(utility.kind==='spike'){if(utility.charges<3&&state.inventory.wood>=2){state.inventory.wood-=2;utility.charges=3;signal(state,'build');toast('SPIKE TRAP / Three charges restored.');}else toast('SPIKE TRAP / 2 wood repairs three charges.');return true;}
    }
    const fire = nearbyFire();
    if (fire && !fireLit(fire)) {
      if (state.raining) { toast('RAIN / Wet logs cannot burn. Shelter in a village house.'); return true; }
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
    if(state.pendingDraft || state.over)return false;
    const recipe = RECIPES.find(r => r.kind === kind);
    if (!recipe) return false;
    if (!Object.entries(costs(state,recipe.cost)).every(([item, count]) => state.inventory[item] >= count)) { toast('Gather more supplies for ' + recipe.name + '.'); return false; }
    state.placing = kind; state.buildOpen = false;
    toast('Choose clear ground nearby · click to build · Esc cancels');
    return true;
  }
  function canPlace(kind, x, y) {
    if(kind==='concrete'&&perimeter().some(p=>distance(p,{x,y})<2&&!state.structures.some(w=>w.kind==='concrete'&&distance(w,p)<5)))return distance(state.player,{x,y})>65&&distance(state.player,{x,y})<180;
    return Number.isFinite(x) && Number.isFinite(y) && (!isWall({kind}) || distance(state.player,{x,y})>65) && distance(state.player, { x, y }) < 180 && !blocked(x, y, 24) &&
      !state.structures.some(s => distance(s, { x, y }) < (isWall({kind}) && isWall(s) ? 63 : 60)) &&
      !state.resources.some(r => r.stock > 0 && distance(r, { x, y }) < (kind==='house'?100:40));
  }
  function place(x, y) {
    if(state.pendingDraft||state.over)return false;
    const kind = state.placing, recipe = RECIPES.find(r => r.kind === kind);
    if (!recipe) return false;
    const slot=kind==='concrete'?perimeter().find(p=>distance(p,{x,y})<40&&!state.structures.some(w=>w.kind==='concrete'&&distance(w,p)<5)):null;
    if(slot){x=slot.x;y=slot.y;}
    if (!canPlace(kind, x, y)) { toast('Find clear ground within the dashed circle.'); return false; }
    if (!Object.entries(costs(state,recipe.cost)).every(([k, v]) => state.inventory[k] >= v)) return false;
    for (const [k, v] of Object.entries(costs(state,recipe.cost))) state.inventory[k] -= v;
    if (kind === 'torch') state.inventory.torch++;
    else if(kind==='lantern')state.tools.lantern=true;
    else state.structures.push({ kind, x, y, builtAt: state.elapsed, ...(slot?{...slot,perimeter:true}:{}), ...(WALL_HP[kind]?{hp:WALL_HP[kind],maxHp:WALL_HP[kind]}:{}), ...(kind === 'campfire' ? {lit: !state.raining} : {}),...(kind==='chest'?{storage:{}}:{}),...(['snare','rack'].includes(kind)?{ready:false,timer:0}:{}),...(kind==='spike'?{charges:3,cooldown:0}:{}) });
    state.placing = null; state.score += 40;
    signal(state,'build',{x,y});
    if(WALL_HP[kind]){banner(state,'WALL RAISED','The pack must break it to reach you.');toast('Wall ring + lit campfire = safe camp.');}else toast('Built: ' + recipe.name);
    float('Built: ' + recipe.name, x, y - 35);
    return true;
  }
  function chooseHero(id){
    if(state.elapsed>0||!HEROES.some(h=>h.id===id))return false;
    state.hero=id;state.player.maxHealth=hero(state).hp;state.player.health=hero(state).hp;return true;
  }
  function chooseJob(id){if(state.elapsed>0||!JOBS.some(j=>j.id===id))return false;state.job=id;return true;}
  function enemies(){return [...state.wolves,...state.boars,...state.monsters].filter(e=>e.health>0);}
  function hurtPlayer(amount){
    const damage=amount*damageScale(state);state.player.health-=damage;state.player.hurt=.75;
    signal(state,'bite');float('−'+Number(damage.toFixed(2))+' Health',state.player.x,state.player.y-285,'#ff9f93');
    if(state.hero==='knight'){state.player.shieldFlash=.4;float('ARMOR',state.player.x+60,state.player.y-175,'#d9efff');}
  }
  function damageEnemy(e,damage,critical=false){
    if(e.health<=0)return;
    if(state.wolves.includes(e)){damageWolf(e,damage);}
    else {
      e.health-=damage;e.hurt=.25;signal(state,'hit',{x:e.x,y:e.y});float('−'+Number(damage.toFixed(2)),e.x,e.y-110);
      if(state.boars.includes(e)){e.mode='stunned';e.timer=.6;if(e.health<=0){state.drops.push({kind:'meat',count:state.job==='hunter'?2:1,x:e.x,y:e.y});state.score+=50;}}
      else if(e.health<=0){
        state.stats.monsters++;state.score+=e.kind==='demon'?500:45;
        if(e.kind==='demon'){
          state.demonDefeated=true;state.crown=true;state.drops.push({kind:'crown',x:e.x,y:e.y});state.won=true;state.over=true;
          villageReward();banner(state,'DEMON KING SLAIN — TRUE VICTORY',`${aliveVillagers(state)}/5 villagers survived · The Demon Crown is yours.`);signal(state,'upgrade');
          updateQuests(state,q=>signal(state,'quest'));
        }
      }
    }
    if(critical)float('CRIT −'+Number(damage.toFixed(2)),e.x-35,e.y-155,'#ffdd77');
  }
  function attack(aim){
    if(state.pendingDraft || state.over)return;
    const p=state.player,h=hero(state);if(p.cooldown>0)return;
    p.cooldown=h.cooldown;p.attack=.28;
    const range=attackRange(state),targets=enemies().filter(e=>distance(e,p)<=range).sort((a,b)=>distance(a,aim||p)-distance(b,aim||p));
    const critical=state.hero==='assassin'&&random()<.25,damage=attackDamage(state,critical);
    if(state.hero==='archer'){
      const target=targets[0],point=target||aim||{x:p.x+p.facing*range,y:p.y};
      const d=distance(p,point)||1;state.projectiles.push({x:p.x,y:p.y,dx:(point.x-p.x)/d,dy:(point.y-p.y)/d,left:range,target,damage,critical});signal(state,'arrow');
    }else if(state.hero==='wizard'){
      const target=targets[0];let point=target||aim||{x:p.x+p.facing*range,y:p.y};const d=distance(p,point)||1;
      if(d>range)point={x:p.x+(point.x-p.x)/d*range,y:p.y+(point.y-p.y)/d*range};
      state.blasts.push({x:point.x,y:point.y,radius:120,life:.45});signal(state,'magic');
      for(const e of enemies())if(distance(e,point)<=120)damageEnemy(e,damage);
    }else for(const e of targets)damageEnemy(e,damage,critical);
    state.boars=state.boars.filter(b=>b.health>0);state.wolves=state.wolves.filter(w=>w.health>0);state.monsters=state.monsters.filter(m=>m.health>0);
  }
  function damageWolf(w,damage,origin=state.player){
      if(w.health<=0)return;
      w.health-=damage; w.hurt = .25;
      signal(state,'hit',{x:w.x,y:w.y});
      const d = distance(w, origin) || 1;
      move(w, (w.x - origin.x) / d * 45, (w.y - origin.y) / d * 45, 10, true, true);
      float('−'+Number(damage.toFixed(2)), w.x, w.y - 115, '#ffb6a2');
      if (w.health <= 0) {
        state.kills++; state.score += 70;
        state.stats.streak++;state.stats.bestStreak=Math.max(state.stats.bestStreak,state.stats.streak);
        state.drops.push({ kind: w.alpha?'pelt':'meat', count:state.job==='hunter'&&!w.alpha?2:1, x: w.x, y: w.y });
        if(w.alpha&&state.job==='hunter')state.drops.push({kind:'meat',count:1,x:w.x+12,y:w.y});
        if(w.alpha){state.alphaDefeated=true;banner(state,'ALPHA DEFEATED','Claim its pelt. Craft the Warm Cloak.');signal(state,'upgrade');}
        toast(w.alpha?'Alpha Pelt dropped / Pick it up to craft the Warm Cloak.':'Wolf driven back. Collect its meat.');
      }
  }
  function spawnWolf(index) {
    const angles = [-.85, .55, 1.4, 4.6, 2.4];
    const p = {x:1020,y:1032};
    let a = angles[index % angles.length] + random() * .12, x, y;
    for (let tries = 0; tries < 32; tries++, a -= .24) {
      x = clamp(p.x + Math.cos(a) * 600, 45, WORLD.width - 45);
      y = clamp(p.y + Math.sin(a) * 560, 45, WORLD.height - 45);
      if (!animalBlocked(x, y, 18)&&!insideVillage({x,y},65)) break;
    }
    if(animalBlocked(x,y,18)||insideVillage({x,y},65)) return;
    state.wolves.push({ x, y, health: 3, bite: 0, hurt: 0, phase: random() * 6, facing: -1 });
  }
  // Horde ecology shares the wolves' collision and Last Light boundaries.
  const monsterRules={goblin:{hp:2,speed:70,damage:8},skeleton:{hp:3,speed:45,damage:10},slime:{hp:4,speed:30,damage:6},demon:{hp:30,speed:35,damage:25}};
  function spawnMonster(kind,index=0,origin={x:1020,y:1032}){
    const rule=monsterRules[kind];let x,y;
    for(let t=0;t<128;t++){
      const angle=([.1,.65,-.65,1.15,-1.15,.4,-.4,1.45,-1.45][index%9])+t*2.399963;
      x=clamp(origin.x+Math.cos(angle)*(origin.kind?320:kind==='demon'?660:620),45,WORLD.width-45);
      y=clamp(origin.y+Math.sin(angle)*(origin.kind?260:580),45,WORLD.height-45);
      if(!animalBlocked(x,y,18)&&!insideVillage({x,y},65)&&lightDepth(x,y)<=0)break;
    }
    if(animalBlocked(x,y,18)||insideVillage({x,y},65))return;
    state.monsters.push({kind,x,y,health:rule.hp,maxHealth:rule.hp,bite:0,hurt:0,phase:index,facing:-1,summon:20,slam:0,slamCooldown:3,slamPoint:null});
  }
  function spawnHorde(index){
    state.hordeNight=index+1;
    const types=index===1?['goblin','goblin','goblin','goblin','skeleton','skeleton']:['goblin','goblin','goblin','goblin','skeleton','skeleton','skeleton','slime','slime'];
    types.forEach((kind,i)=>spawnMonster(kind,i));
    banner(state,'THE HORDE APPROACHES',`NIGHT ${index+1} · Goblins, skeletons${index>1?' and slimes':''} at the treeline`);
  }
  function siegeTarget(e){
    const living=(state.villagers||[]).filter(v=>v.health>0);
    if(!living.length||distance(e,state.player)<180)return state.player;
    return living.reduce((a,b)=>distance(e,a)<distance(e,b)?a:b);
  }
  function villageReward(){if(!state.villageRewarded){state.score+=aliveVillagers(state)*150;state.villageRewarded=true;}}
  function stepVillage(dt,night){
    for(const v of state.villagers){
      if(v.health<=0)continue;v.hurt=Math.max(0,v.hurt-dt);v.phase+=dt*3;
      const x=v.homeX+Math.sin(state.elapsed*.22+v.id)*30,y=v.homeY+Math.cos(state.elapsed*.27+v.id)*24;
      move(v,(x-v.x)*dt*.6,(y-v.y)*dt*.6,10,true);
      v.x=clamp(v.x,600,1300);v.y=clamp(v.y,650,1410);v.facing=x<v.x?-1:1;
      const e=enemies().find(e=>distance(e,v)<44);
      if(e&&v.hurt<=0){v.health=Math.max(0,v.health-10);v.hurt=1;signal(state,'bite',{x:v.x,y:v.y});float('VILLAGER −10',v.x,v.y-80,'#ffad9b');
        if(v.health===0){state.score-=200;banner(state,'A VILLAGER HAS FALLEN',`${aliveVillagers(state)}/5 remain · Seal the breach!`);}}
    }
    const g=state.guard;if(!g)return;g.cooldown-=dt;g.attack=Math.max(0,g.attack-dt);
    const post=state.structures.find(w=>w.kind==='concrete'&&Math.abs(w.x-g.x)<2&&Math.abs(w.y-g.y)<2);
    if(!post||night<.25)return;
    const target=enemies().filter(e=>!insideVillage(e)&&distance(e,g)<400).sort((a,b)=>distance(a,g)-distance(b,g))[0];
    if(target&&g.cooldown<=0){const d=distance(g,target);g.facing=target.x<g.x?-1:1;g.attack=.4;g.cooldown=1.4;
      state.projectiles.push({x:g.x,y:g.y,dx:(target.x-g.x)/d,dy:(target.y-g.y)/d,left:d+35,total:d+35,damage:1,guard:true});signal(state,'arrow');}
  }
  function stepHorde(dt,night){
    if(state.elapsed>=330&&!state.demonSpawned){state.demonSpawned=true;spawnMonster('demon',3);banner(state,'RAJA IBLIS — THE DEMON KING','FINAL BOSS · Break his crown before the third dawn');signal(state,'alpha');}
    for(const arrow of state.projectiles){
      const step=Math.min(arrow.left,520*dt);arrow.x+=arrow.dx*step;arrow.y+=arrow.dy*step;arrow.left-=step;
      const victim=enemies().find(e=>distance(e,arrow)<24);
      if(victim){damageEnemy(victim,arrow.damage,arrow.critical);if(arrow.guard){state.particles.pop();float('ARROW −1',victim.x+35,victim.y-155,'#c5f3b7');}arrow.left=0;}
    }
    state.projectiles=state.projectiles.filter(a=>a.left>0);
    for(const blast of state.blasts)blast.life-=dt;state.blasts=state.blasts.filter(b=>b.life>0);
    // New summons start moving next tick; mutation cannot extend this iteration.
    for(const m of [...state.monsters]){
      if(m.health<=0)continue;const r=monsterRules[m.kind],p=siegeTarget(m),d=distance(m,p)||1;
      m.bite-=dt;m.hurt=Math.max(0,m.hurt-dt);m.phase+=dt*7;
      if(m.kind==='demon'){
        m.summon-=dt;m.slamCooldown-=dt;
        if(m.summon<=0){spawnMonster('goblin',state.stats.monsters+1,m);spawnMonster('goblin',state.stats.monsters+3,m);m.summon+=20;banner(state,'THE KING SUMMONS','Two goblins answer the crown.');}
        if(m.slam>0){
          m.slam=Math.max(0,m.slam-dt);
          if(m.slam===0){state.blasts.push({...m.slamPoint,radius:120,life:.5,enemy:true});signal(state,'slam');if(distance(p,m.slamPoint)<120&&!underHouse()&&lightDepth(p.x,p.y)<=0)hurtPlayer(15);m.slamPoint=null;m.slamCooldown=5;}
          continue;
        }
        if(p===state.player&&d<120&&m.slamCooldown<=0&&!wallAt(state.structures,m.x+(p.x-m.x)/d*29,m.y+(p.y-m.y)/d*29,16)){m.slam=.7;m.slamPoint={x:m.x,y:m.y};continue;}
      }
      let angle=Math.atan2(p.y-m.y,p.x-m.x);if(night<.2&&m.kind!=='demon')angle+=Math.PI;
      if(attackWall(m,Math.cos(angle),Math.sin(angle),dt))continue;
      for(const offset of [0,.5,-.5,1,-1,1.57,-1.57,2.4,-2.4,Math.PI]){
        const a=angle+offset,nx=m.x+Math.cos(a)*25,ny=m.y+Math.sin(a)*25;
        if(!animalBlocked(nx,ny,14)&&(!lightDepth(nx,ny)||lightDepth(nx,ny)<lightDepth(m.x,m.y))){angle=a;break;}
      }
      move(m,Math.cos(angle)*r.speed*dt,Math.sin(angle)*r.speed*dt,14,true,true);m.facing=Math.cos(angle)<0?-1:1;
      for(const trap of state.structures)if(trap.kind==='spike'&&trap.charges>0&&trap.cooldown<=0&&distance(m,trap)<45){trap.charges--;trap.cooldown=.9;damageEnemy(m,2);}
      if(p===state.player&&m.health>0&&distance(m,p)<38&&m.bite<=0&&p.hurt<=0&&!underHouse()&&lightDepth(p.x,p.y)<=0){hurtPlayer(r.damage);m.bite=1.3;}
    }
    state.monsters=state.monsters.filter(m=>m.health>0&&(m.kind==='demon'||night>=.15||distance(m,state.player)<550));
    if(!state.monsters.length)state.hordeNight=0;
    state.wolves=state.wolves.filter(w=>w.health>0);state.boars=state.boars.filter(b=>b.health>0);
  }
  function craft(kind){
    if(state.pendingDraft||state.over)return false;
    const recipe=TOOLS.find(t=>t.kind===kind);
    if(!recipe || state.tools[kind])return false;
    if(recipe.requires==='stoneaxe'&&!state.tools.stoneaxe){toast('Forge a Stone Axe first.');return false;}
    if(kind==='ironaxe'&&!state.structures.some(s=>s.kind==='workbench')){toast('Build a Workbench to unlock iron forging.');return false;}
    if(recipe.requires==='alpha'&&!state.alphaDefeated){toast('Defeat the Alpha Wolf and collect its pelt.');return false;}
    if(!Object.entries(costs(state,recipe.cost,true)).every(([k,v])=>state.inventory[k]>=v)){toast('Gather supplies for '+recipe.name+'.');return false;}
    for(const [k,v]of Object.entries(costs(state,recipe.cost,true)))state.inventory[k]-=v;
    state.tools[kind]=true;state.score+=80;signal(state,'build');banner(state,recipe.name.toUpperCase()+' CRAFTED',recipe.detail);return true;
  }
  function chooseUpgrade(index){
    const draft=state.pendingDraft;if(!draft || !Number.isInteger(index) || index<0 || index>=draft.choices.length)return false;
    const id=draft.choices[index],upgrade=UPGRADES.find(u=>u.id===id);
    state.upgrades[id]++;state.pendingDraft=null;signal(state,'upgrade');banner(state,upgrade.name.toUpperCase(),upgrade.detail);return true;
  }
  function step(dt, input = {}) {
    if (state.over || state.pendingDraft) return;
    const previousDay=state.day;
    state.time += dt; state.elapsed += dt; state.day = Math.min(3, Math.floor(state.elapsed / CYCLE) + 1);
    if(state.day>previousDay){state.dawns++;state.pendingDraft={day:state.day,choices:dawnChoices(state.seed,state.day)};state.progress=0;banner(state,`DAWN ${state.day} — CHOOSE YOUR EDGE`,'Pick one upgrade. The wild waits for your choice.');updateQuests(state,q=>signal(state,'quest'));return;}
    stepFeel(state,dt);stepParticles(state,dt);
    updateWeather();
    const p = state.player, night = nightAmount(state.time);
    p.hurt = Math.max(0, p.hurt - dt); p.attack = Math.max(0, p.attack - dt); p.cooldown = Math.max(0, p.cooldown - dt);p.shieldFlash=Math.max(0,(p.shieldFlash||0)-dt);
    state.toastLife = Math.max(0, state.toastLife - dt);
    state.fishFlash = Math.max(0, state.fishFlash - dt);
    const warm = isSheltered();
    state.lightSafe=lightDepth(p.x,p.y)>0;
    const chill=!underHouse()&&!state.tools.cloak?((state.raining?2.4:0)+(night>.5&&!state.lightSafe?.7:0)):0;
    p.warmth = clamp(p.warmth + dt * (chill>0?-chill*Math.pow(.5,state.upgrades.warm)*hero(state).warmth:warm||state.tools.cloak?8:1.5), 0, 100);
    if (!underHouse() && p.warmth <= 0) p.health -= dt * 1.6;
    if (state.resting && !underHouse()) state.resting = false;
    p.hunger = Math.max(0, p.hunger - dt * (night > .5 ? .55 : .34) * (warm ? .55 : 1));
    if (p.hunger <= 0) p.health -= dt * 4;
    else if (p.hunger > 65 && p.health < p.maxHealth) p.health = Math.min(p.maxHealth, p.health + dt * .35);
    let dx = input.x || 0, dy = input.y || 0;
    const magnitude = Math.hypot(dx, dy);
    const gathering = input.gather && !magnitude;
    if (magnitude) { state.fishing = null; state.resting = false; state.cooking = null;
      dx /= magnitude; dy /= magnitude;
      const ox=p.x, oy=p.y;
      move(p, dx * 155 * hero(state).speed * (1+state.upgrades.speed*.15) * dt, dy * 155 * hero(state).speed * (1+state.upgrades.speed*.15) * dt);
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
    if (gathering && !state.cooking && !atFishingSpot() && !nearestResource() && !state.structures.some(s=>['chest','rack','snare','spike'].includes(s.kind)&&distance(s,p)<75)) interact();
    if (state.cooking && (!fireLit(state.cooking.fire) || distance(p,state.cooking.fire)>=110)) state.cooking=null;
    if (state.cooking) {
      state.cooking.timer += dt;
      if (state.cooking.timer >= (state.job==='cook'?2:3)) {
        if (state.inventory.fish > 0) {
          state.inventory.fish--; state.roastFish++; state.score += 10;
          state.stats.roasted++;signal(state,'cook');
          toast('+1 Roast Fish / Press 7 to restore '+(state.job==='cook'?60:48)+' hunger.');
          float('+1 Roast Fish', p.x, p.y - 60, '#ffd393');
        }
        state.cooking = null;
      }
    }
    if (state.resting) p.health = Math.min(p.maxHealth, p.health + dt * 6);
    if (state.fishing && !atFishingSpot()) state.fishing=null;
    if (state.fishing) {
      state.fishing.timer += dt;
      if (state.fishing.timer >= 2.4*Math.pow(.65,state.upgrades.fish)*(state.job==='fisher'?.6:1)) {
        if(!hasRoom(state)){toast('Pack full / Eat or craft to free a supply slot.');state.fishing=null;}else {
        state.stats.catches++;const bonus=state.job==='fisher'&&state.stats.catches%3===0?1:0;
        const amount=Math.min(1+bonus,Math.max(0,packCapacity(state)-packUsed(state)));state.inventory.fish+=amount; state.score += 15; state.fishFlash = 1.5;
        state.stats.fish+=amount;signal(state,'fish');
        float('+'+amount+' Fish', p.x + 130, p.y - 130, '#fff2bd');
        toast('+'+amount+' Fish / Press 7 to eat and restore 30 hunger.');
        state.fishing.timer = 0;
        }
      }
    }
    const previousTarget=state.target;
    state.target = nearestResource();
    if(previousTarget?.id!==state.target?.id) state.progress=0;
    if (gathering && state.target && !state.fishing && !state.cooking && !(fireLit(atFire) && state.inventory.fish > 0)) {
      state.progress += dt*gatherSpeed(state,state.target.kind);
      const resource = state.target;
      resource.shake = .12;
      if (state.progress >= .72 && hasRoom(state)) {
        state.progress -= .72; resource.stock--;
        const item = resource.kind === 'tree' ? 'wood' : resource.kind === 'rock' ? 'stone' : resource.kind==='iron'?'iron':'berries';
        state.inventory[item]++; state.gathered++; state.score += 8;
        if(item==='wood'){state.stats.chops++;state.stats.wood++;if(state.job==='woodcutter'&&state.stats.chops%5===0&&hasRoom(state)){state.inventory.wood++;state.stats.wood++;state.gathered++;float('BONUS +1 Wood',resource.x-110,resource.y-185);}}
        signal(state,item==='wood'?'chop':'gather',{x:resource.x,y:resource.y});
        float('+1 ' + item[0].toUpperCase() + item.slice(1), resource.kind==='tree'?resource.x-100:p.x+14, resource.kind==='tree'?resource.y-145:p.y-58, item === 'berries' ? '#ffd2d2' : '#ffe7a8');
      }
      if(!hasRoom(state)){state.progress=0;toast('Pack full / Eat or craft to make space.');}
    } else state.progress = 0;
    if (input.attack) attack();
    for(const structure of state.structures){
      if(structure.kind==='rack'&&structure.timer>0){structure.timer=Math.max(0,structure.timer-dt);if(!structure.timer)structure.ready=true;}
      if(structure.kind==='spike')structure.cooldown=Math.max(0,structure.cooldown-dt);
      if(structure.kind==='snare'&&!structure.ready){const rabbit=state.wildlife.find(a=>a.kind==='rabbit'&&!a.caught&&distance(a,structure)<65);if(rabbit){rabbit.caught=true;rabbit.respawn=24;structure.ready=true;signal(state,'gather',{x:structure.x,y:structure.y});}}
    }
    for (const r of state.resources) r.shake = Math.max(0, r.shake - dt);
    if (night > .85) {
      const index = Math.floor(state.time / CYCLE);
      if (state.nightIndex !== index) {
        state.nightIndex = index;
        const firstSpawn=state.wolves.length;
        for (let i = 0; i < Math.min(3 + index, 7); i++) spawnWolf(i);
        if(index>=2&&!state.alphaSpawned){
          // The Alpha replaces one ordinary spawn: a named final-night encounter.
          const boss=state.wolves[firstSpawn];if(boss){boss.alpha=true;boss.health=10;boss.maxHealth=10;state.alphaSpawned=true;signal(state,'alpha');}
        }
        toast('Nightfall. Stay close to the fire.');
        banner(state,index===2?'DAY 3 — THE LAST NIGHT':`NIGHT ${index+1} — THE PACK GROWS`,'Keep a fire alive. Watch the treeline.');signal(state,'growl');
        if(index>=1){spawnHorde(index);}
        if(index>=2&&!state.alphaDefeated)banner(state,'ALPHA WOLF APPROACHES','NIGHT 3 HORDE · Defeat the pack leader for its pelt.');
      }
      state.spawnTimer += dt;
      if (state.spawnTimer > 28 && state.wolves.length < 6) { spawnWolf(state.wolves.length); state.spawnTimer = 0; }
    }
    for (const w of state.wolves) {
      w.bite -= dt; w.hurt = Math.max(0, w.hurt - dt);
      const target=siegeTarget(w),d=distance(w,target)||1;
      let vx=(target.x-w.x)/d,vy=(target.y-w.y)/d;
      for (const fire of state.structures.filter(fireLit)) {
        const fd = distance(w, fire) || 1;
        if (fd < 155) { vx += (w.x - fire.x) / fd * 1.65; vy += (w.y - fire.y) / fd * 1.65; }
      }
      if (night < .25) { vx *= -1; vy *= -1; }
      if(attackWall(w,vx,vy,dt))continue;
      // Look ahead around trunks and house corners, including while retreating at dawn.
      const heading=Math.atan2(vy,vx),magnitude=Math.hypot(vx,vy);
      for(const offset of [0,.6,-.6,1.2,-1.2,1.57,-1.57,2.4,-2.4,Math.PI]){
        const a=heading+offset;
        const nx=w.x+Math.cos(a)*28,ny=w.y+Math.sin(a)*28;
        if(!animalBlocked(nx,ny,14)&&(!lightDepth(nx,ny)||lightDepth(nx,ny)<lightDepth(w.x,w.y))){vx=Math.cos(a)*magnitude;vy=Math.sin(a)*magnitude;break;}
      }
      const speed = night < .25 ? 65 : (w.alpha?58:47) + state.day * 4;
      const ox = w.x, oy = w.y;
      move(w, vx * speed * dt, vy * speed * dt, 13, true, true);
      if (Math.hypot(w.x - ox, w.y - oy) < dt * 6) move(w, -vy * speed * dt, vx * speed * dt, 13, true, true);
      w.facing = vx < 0 ? -1 : 1; w.phase += dt * 9;
      for(const trap of state.structures)if(trap.kind==='spike'&&trap.charges>0&&trap.cooldown<=0&&distance(w,trap)<45){trap.charges--;trap.cooldown=.9;damageWolf(w,2,trap);}
      if(w.health<=0)continue;
      if (target===p && !underHouse() && d < 36 && w.bite <= 0 && p.hurt <= 0) {
        hurtPlayer(w.alpha?20:12);w.bite=1.3;
      }
    }
    state.wolves=state.wolves.filter(w=>w.health>0);
    for(const boar of state.boars){
      boar.bite=Math.max(0,boar.bite-dt);boar.timer-=dt;boar.phase+=dt*7;
      const bd=distance(boar,p)||1;
      if(attackWall(boar,boar.mode==='charge'?boar.vx:(p.x-boar.x)/bd,boar.mode==='charge'?boar.vy:(p.y-boar.y)/bd,dt))continue;
      if(boar.mode==='stunned'){if(boar.timer<=0)boar.mode='roam';continue;}
      if(boar.mode==='windup'&&boar.timer<=0){boar.mode='charge';boar.timer=.8;signal(state,'growl');}
      if(boar.mode==='charge'){
        const before={x:boar.x,y:boar.y};move(boar,boar.vx*280*dt,boar.vy*280*dt,15,true);
        if(distance(boar,p)<42&&boar.bite<=0&&!underHouse()){hurtPlayer(15);boar.bite=1.5;}
        if(boar.timer<=0||distance(boar,before)<dt*10){boar.mode='stunned';boar.timer=1.1;}
      }else if(boar.mode==='roam'){
        const d=distance(boar,p);if(night<.3&&d<230&&d>45){boar.mode='windup';boar.timer=.7;boar.vx=(p.x-boar.x)/d;boar.vy=(p.y-boar.y)/d;banner(state,'BOAR CHARGE','Sidestep the warning. Strike after it rushes past.');}
        else move(boar,Math.sin(state.elapsed*.3)*18*dt,Math.cos(state.elapsed*.3)*12*dt,15,true);
      }boar.facing=boar.vx<0?-1:1;
    }
    if (night < .15) state.wolves = state.wolves.filter(w => distance(w, p) < 550);
    state.drops = state.drops.filter(drop => {
      if (distance(drop, p) > 45 || !hasRoom(state)) return true;
      if(drop.kind==='crown')return true;
      const amount=Math.min(drop.count||1,packCapacity(state)-packUsed(state));state.inventory[drop.kind]+=amount;drop.count=(drop.count||1)-amount;float(drop.kind==='pelt'?'+1 Alpha Pelt':'+'+amount+' Meat',p.x,p.y-170);signal(state,'gather');return drop.count>0;
    });
    stepVillage(dt,night);stepHorde(dt,night);
    for (const a of state.wildlife) {
      if(a.caught){a.respawn-=dt;if(a.respawn<=0){a.caught=false;a.x=a.homeX;a.y=a.homeY;}else continue;}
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
    p.health = clamp(p.health, 0, p.maxHealth);
    if (state.elapsed >= CYCLE*3 && p.health>0) { state.won=true; state.over=true; state.day=3;villageReward(); }
    if (p.health <= 0) { p.health = 0; state.over = true; }
    updateQuests(state,q=>{signal(state,'quest');toast('QUEST COMPLETE / '+q.name);});
  }
  reset();
  return { state, reset, step, eat, attack, chooseBuild, canPlace, place, toast, nearestResource, blocked, interact, atFishingSpot, underHouse, isSheltered, fireLit,craft,chooseUpgrade,lightDepth,chooseHero,chooseJob };
}
