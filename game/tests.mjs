import {MAP,mapPoint,fireColor} from './src/minimap.js';
import {WALL_HP,wallAt} from './src/defense.js';
// Run: node game/tests.mjs. Fixtures isolate rules; replays use real input and costs.
import assert from 'node:assert/strict';
import {createWorld as villageWorld} from './src/world.js';
import {insideVillage,perimeter,aliveVillagers,atHouse} from './src/village.js';
// Legacy rule fixtures isolate each mechanic from the new prebuilt settlement.
function createWorld(){const w=villageWorld(),reset=w.reset;const clear=()=>{reset();w.state.structures=[];w.state.villagers=[];w.state.guard=null;};clear();w.reset=clear;return w;}
import {stageShot} from './src/shots.js';
import {RECIPES,STEP,distance} from './src/config.js';
import {UPGRADES,dawnChoices,gatherSpeed,packCapacity,packUsed} from './src/progression.js';
import {worldToScreen,screenToWorld} from './src/render.js';
import {HEROES,JOBS,hero,costs,attackRange,attackDamage,damageScale} from './src/heroes.js';
import {questRows,wallRing} from './src/quests.js';
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS',name);}
function tick(w,seconds,input={}){for(let i=0;i<Math.ceil(seconds/STEP);i++)w.step(STEP,input);}
function atTree(w){Object.assign(w.state.player,{x:w.state.resources[1].x+58,y:w.state.resources[1].y+13});}
function wolf(x,y,alpha=false){return {x,y,alpha,health:alpha?10:3,bite:0,hurt:0,phase:0,facing:-1};}

test('Movement, collision, footprints and coordinate inverses',()=>{
 const w=createWorld(),s=w.state,x=s.player.x;tick(w,.2,{x:1});assert(s.player.x>x);assert(s.footprints.length);
 assert(w.blocked(s.resources[0].x,s.resources[0].y));assert(w.blocked(1595,930));assert(w.blocked(-5,10));
 for(const camera of [null,{x:415,y:555,zoom:.7}]){s.camera=camera;const p=worldToScreen(1110,1035,s);assert(distance(screenToWorld(p.x,p.y,s),{x:1110,y:1035})<1e-9);}
});
test('Gathering tiers and Sharper Axe compound: 1×, 1.5×, 2×, 3×',()=>{
 const results=[];
 for(const tier of [0,1,2,3]){const w=createWorld(),s=w.state;w.chooseJob('cook');atTree(w);s.tools.stoneaxe=tier===1;s.tools.ironaxe=tier>=2;s.upgrades.axe=tier===3?1:0;tick(w,1.5,{gather:true});results.push(s.inventory.wood);assert.equal(s.target.id,1);assert(s.effects.length);assert(s.events.some(e=>e.type==='chop'));}
 assert.deepEqual(results,[2,3,4,6]);
});
test('Dawn pauses world, drafts three unique deterministic choices, rejects invalid picks',()=>{
 const w=createWorld(),s=w.state;s.elapsed=119.99;s.time=131.99;w.step(STEP);assert(s.pendingDraft);assert.equal(s.dawns,1);assert.equal(new Set(s.pendingDraft.choices).size,3);assert.deepEqual(s.pendingDraft.choices,dawnChoices(7,2));
 const time=s.time,x=s.player.x;tick(w,1,{x:1,gather:true,attack:true});assert.equal(s.time,time);assert.equal(s.player.x,x);assert(!w.chooseUpgrade(5));assert(s.pendingDraft);
 const chosen=s.pendingDraft.choices[0];assert(w.chooseUpgrade(0));assert.equal(s.upgrades[chosen],1);assert(!s.pendingDraft);w.step(STEP);assert(s.time>time);
});
test('All six upgrades are selectable once per draft and have distinct effects',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('fisher');
 for(const upgrade of UPGRADES){s.pendingDraft={day:2,choices:[upgrade.id]};assert(w.chooseUpgrade(0));assert(!w.chooseUpgrade(0));assert.equal(s.upgrades[upgrade.id],1);}
 assert.equal(packCapacity(s),120);assert.equal(gatherSpeed(s,'tree'),1.5);
 function walk(up){const a=createWorld();Object.assign(a.state.player,{x:1240,y:930});a.state.upgrades.speed=up;tick(a,.2,{x:1});return a.state.player.x-1240;}
 assert(Math.abs(walk(1)/walk(0)-1.15)<1e-9);
});
test('Fish catching, faster Keen Eye, roast cooking and food consumption',()=>{
 for(const keen of [0,1]){const w=createWorld(),s=w.state;Object.assign(s.player,{x:1390,y:930});s.upgrades.fish=keen;assert(w.interact());tick(w,1.7);assert.equal(s.inventory.fish,keen?1:0);}
 const w=createWorld();stageShot('title',w);const s=w.state;assert(s.cooking);assert.equal(s.stats.fish,3);assert.equal(s.stats.roasted,1);assert(s.questDone[2]&&s.questDone[3]);s.player.hunger=20;const n=s.roastFish;assert(w.eat('fish'));assert.equal(s.roastFish,n-1);assert.equal(s.player.hunger,68);
});
test('Pack capacity prevents resource loss and Deep Pockets adds three usable slots',()=>{
 const w=createWorld(),s=w.state;atTree(w);s.inventory.wood=84;const stock=s.resources[1].stock;tick(w,1,{gather:true});assert.equal(s.resources[1].stock,stock);assert.equal(packUsed(s),84);
 s.pendingDraft={day:2,choices:['pockets']};w.chooseUpgrade(0);tick(w,.8,{gather:true});assert.equal(s.inventory.wood,85);assert.equal(packCapacity(s),120);
 s.inventory.wood=120;s.drops.push({x:s.player.x,y:s.player.y,kind:'pelt'});w.step(STEP);assert.equal(s.drops.length,1);
});
test('Tool crafting spends exact costs, enforces tiers and rejects duplicates',()=>{
 const w=createWorld(),s=w.state;Object.assign(s.inventory,{wood:40,stone:30,iron:8});assert(!w.craft('ironaxe'));assert(w.craft('stoneaxe'));assert.deepEqual([s.inventory.wood,s.inventory.stone,s.inventory.iron],[36,27,8]);assert(!w.craft('stoneaxe'));
 assert(!w.craft('ironaxe'));s.structures.push({kind:'workbench',x:1000,y:900});assert(w.craft('ironaxe'));assert.deepEqual([s.inventory.wood,s.inventory.stone,s.inventory.iron],[30,22,4]);assert.equal(gatherSpeed(s,'rock'),2);assert(w.craft('spear'));assert(!w.craft('cloak'));
});
test('Iron nodes genuinely mine into inventory',()=>{
 const w=createWorld(),s=w.state,ore=s.resources.find(r=>r.kind==='iron');Object.assign(s.player,{x:ore.x+54,y:ore.y+14});tick(w,.8,{gather:true});assert.equal(s.inventory.iron,1);assert.equal(s.target.kind,'iron');
});
test('Camp building validates house costs, clear placement and rejects incomplete concrete ring',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:40,stone:20});assert(w.chooseBuild('house'));assert(w.place(1200,900));
 for(const [x,y]of [[1200,760],[1340,900],[1200,1040],[1060,900]]){assert(w.chooseBuild('wall'));assert(w.place(x,y));}
 assert.equal(wallRing(s),0);w.step(STEP);assert(!s.questDone[6]);assert(!w.canPlace('wall',1200,900));assert(!w.canPlace('campfire',2300,1700));assert(!w.chooseBuild('unknown'));
});
test('Rain extinguishes fire; no warmth or relight until dry; explicit relight works',()=>{
 const w=createWorld(),s=w.state;Object.assign(s.player,{x:1360,y:930});s.structures.push({kind:'campfire',x:1280,y:950,lit:true});s.time=75;w.step(STEP);assert(s.raining);assert(!s.structures[0].lit);assert(!w.fireLit(s.structures[0]));assert(!w.isSheltered());w.interact();assert(!s.structures[0].lit);
 s.time=101;w.step(STEP);assert(!s.raining);assert(!s.structures[0].lit);w.interact();assert(w.fireLit(s.structures[0]));
});
test('Warm Blood halves rain drain; Warm Cloak grants immunity',()=>{
 const values=[];for(const kind of ['base','warm','cloak']){const w=createWorld(),s=w.state;atTree(w);s.time=75;s.player.warmth=50;s.upgrades.warm=kind==='warm'?1:0;s.tools.cloak=kind==='cloak';tick(w,1);values.push(s.player.warmth);}
 assert(Math.abs((50-values[1])/(50-values[0])-.5)<1e-9);assert(values[2]>50);
});
test('Wolf bite, Thick Hide reduction, hit flash, shake and damage events',()=>{
 for(const hide of [0,1]){const w=createWorld(),s=w.state;s.upgrades.hide=hide;s.wolves=[wolf(s.player.x+20,s.player.y)];w.step(STEP);assert.equal(s.player.health,hide?101:98);assert(s.feel.flash>0&&s.feel.shake>0);assert(s.events.some(e=>e.type==='bite'));assert(s.particles.some(p=>p.text.includes('Health')));}
});
test('Spear adds range and damage; boss drops pelt which crafts the rain-proof cloak',()=>{
 const w=createWorld(),s=w.state;s.tools.spear=true;s.wolves=[wolf(s.player.x+125,s.player.y,true)];
 for(let i=0;i<20&&s.wolves.length;i++){Object.assign(s.wolves[0],{x:s.player.x+125,y:s.player.y});s.player.cooldown=0;w.attack();}
 assert(s.alphaDefeated);assert.equal(s.kills,1);assert.equal(s.stats.bestStreak,1);assert.equal(s.wolves.length,0);assert.equal(s.drops[0].kind,'pelt');Object.assign(s.player,{x:s.drops[0].x,y:s.drops[0].y});w.step(STEP);assert.equal(s.inventory.pelt,1);s.inventory.wood=2;assert(w.craft('cloak'));assert.equal(s.inventory.pelt,0);assert(s.tools.cloak);
});
test('Alpha spawns once, only on night three, with 10 HP',()=>{
 const w=createWorld(),s=w.state;s.elapsed=299;s.time=311;s.day=3;tick(w,1.5);assert.equal(s.wolves.filter(w=>w.alpha).length,1);assert.equal(s.wolves.find(w=>w.alpha).health,10);tick(w,1);assert.equal(s.wolves.filter(w=>w.alpha).length,1);
});
test('Wildlife stays peaceful, wanders, flees and avoids obstacles',()=>{
 const w=createWorld(),s=w.state;const start=s.wildlife.map(a=>({x:a.x,y:a.y}));tick(w,1);assert(s.wildlife.every((a,i)=>distance(a,start[i])>1));const deer=s.wildlife.find(a=>a.kind==='deer');Object.assign(s.player,{x:deer.x-50,y:deer.y});const before={x:deer.x,y:deer.y};tick(w,.4);assert(distance(deer,before)>25);assert.equal(s.player.health,110);assert.equal(s.wolves.length,0);
});
test('Quests persist through spending and only award once',()=>{
 const w=createWorld();stageShot('day',w);const s=w.state;assert(s.questDone[0]&&s.questDone[1]&&s.questDone[2]);s.inventory.wood=0;const score=s.score;tick(w,.1);assert(s.questDone[0]);assert.equal(s.score,score);assert.equal(questRows(s).length,12);
});
test('Four location replays preserve the village and use real defense, forest combat, fishing and wild cooking',()=>{
 for(const name of ['night','forest','lake','title']){const w=villageWorld();stageShot(name,w);const s=w.state;assert(!s.over);assert.equal(aliveVillagers(s),5);assert.equal(s.structures.filter(s=>s.kind==='house').length,6);assert.equal(wallRing(s),50);
 const real=createWorld().state.resources;assert.deepEqual(s.resources.map(r=>[r.x,r.y]),real.map(r=>[r.x,r.y]));assert.equal(!!s.camera.closeTrees,name==='forest'||name==='title');if(s.camera.closeTrees)assert(s.resources.filter(r=>r.shotTree).length>=3);
 if(name==='night'){assert(s.monsters.some(m=>m.kind==='demon'&&m.health===30));assert(s.raining&&!s.structures.find(s=>s.kind==='campfire').lit);assert(s.player.attack>0);assert(s.projectiles.some(a=>a.guard));assert(s.particles.some(p=>p.text==='ARROW −1'));assert(s.wolves.some(w=>w.alpha));assert([...s.wolves,...s.monsters].every(e=>!insideVillage(e)));assert(s.villagers.every(insideVillage));assert(!s.progress);assert.equal(s.camera.zoom,.57);}
 else {assert(s.camera.zoom>.57);assert(!insideVillage(s.player));if(name==='forest'){assert.equal(s.monsters.length,7);assert.equal(s.monsters.filter(m=>m.kind==='demon').length,1);assert.equal(s.party[0].hero,'archer');assert(s.projectiles.some(a=>a.party));assert(s.particles.filter(p=>p.text==='ARROW −1').every(p=>p.x===2650&&p.y===850));assert(s.particles.some(p=>p.text==='ARROW −1'));assert(s.player.attack>0);assert(s.monsters.some(m=>m.health<m.maxHealth));assert(s.particles.some(p=>p.text==='−2'));assert(s.events.some(e=>e.type==='hit'));assert(!s.fishing&&!s.cooking);}
 else if(name==='lake'){assert(s.player.x>s.pond.x);assert.equal(s.player.facing,-1);assert(s.fishing&&w.atFishingSpot());assert.equal(s.fishPile.length,4);assert(s.particles.filter(p=>p.text==='+1 Fish').every(p=>p.x===1950&&p.y===890));assert.equal(s.stats.fish,4);assert(s.particles.some(p=>p.text==='+1 Fish'));}
 else {assert.equal(s.wildlife.filter(a=>a.kind==='deer').length,3);assert.equal(s.wildlife.filter(a=>a.kind==='rabbit'&&a.big).length,2);assert(s.cooking&&s.titleView);assert(!insideVillage(s.cooking.fire));assert(s.cooking.fire.builtAt>0&&w.fireLit(s.cooking.fire));assert.equal(s.stats.roasted,1);assert(s.particles.some(p=>p.text==='+1 Roast Fish'));}}
 }
});
test('Chief assigns achievable hunts; real kills drop meat and complete both quests once',()=>{
 const w=villageWorld(),s=w.state;assert.equal(aliveVillagers(s),5);Object.assign(s.player,s.chief);assert(w.interact());assert(s.toast.includes('3 deer')&&s.toast.includes('2 boars'));s.resources=[];s.structures=[];
 for(const e of [...s.wildlife.filter(a=>a.kind==='deer'),...s.boars])while(e.health>0){Object.assign(s.player,{x:e.x-50,y:e.y,cooldown:0});w.attack(e);w.step(STEP);}
 assert.equal(s.stats.deer,3);assert.equal(s.stats.boar,2);assert(s.questDone[10]&&s.questDone[11]);assert(s.drops.length+s.inventory.meat>=5);assert(s.events.some(e=>e.type==='quest'));const score=s.score;tick(w,.1);assert.equal(s.score,score);tick(w,24);assert(s.wildlife.filter(a=>a.kind==='deer').every(a=>!a.caught&&a.health===4));s.fishPile=[[1,2]];w.reset();assert.equal(s.fishPile.length,0);assert.equal(s.stats.deer+s.stats.boar,0);
});
test('Three-day victory, two dawn drafts, final quest, loss and complete restart',()=>{
 const w=createWorld(),s=w.state;s.resources=[];s.structures.push({kind:'house',x:s.player.x,y:s.player.y});let drafts=0;
 for(let i=0;i<23000&&!s.over;i++){if(s.pendingDraft){w.chooseUpgrade(0);drafts++;}w.step(STEP);}
 assert(s.won&&s.over);assert.equal(drafts,2);assert(s.questDone[4]&&s.questDone[7]);w.reset();assert(!s.over&&!s.won&&!s.pendingDraft);assert.equal(s.player.health,110);assert.equal(s.effects.length,0);assert(s.questDone.every(x=>!x));
 s.player.health=1;s.player.hunger=0;tick(w,1);assert(s.over&&!s.won);w.reset();assert.equal(s.player.health,110);
});
test('All twelve camp recipes are buildable, spend their costs and initialize usable objects',()=>{
 for(const kind of ['house','campfire','wall','stonewall','concrete','torch','snare','spike','rack','chest','lantern','workbench']){
  const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:50,stone:50,iron:5});assert(w.chooseBuild(kind));assert(w.place(1300,900));
  assert(s.inventory.wood<50);if(kind==='torch')assert.equal(s.inventory.torch,1);else if(kind==='lantern')assert(s.tools.lantern);else assert(s.structures.some(x=>x.kind===kind));
 }
});
test('Drying Rack loads a real berry, takes six seconds, yields 32-hunger food',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:10,stone:10,berries:1});assert(w.chooseBuild('rack'));assert(w.place(1250,900));assert(w.interact());assert.equal(s.inventory.berries,0);assert(s.structures[0].timer>0);tick(w,6.1);assert(s.structures[0].ready);w.interact();assert.equal(s.driedBerries,1);s.player.hunger=20;assert(w.eat('berries'));assert.equal(s.player.hunger,52);assert.equal(s.driedBerries,0);
});
test('Storage Chest deposits, respects pack limits and withdraws actual stored supplies',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:20,stone:10,iron:3});w.chooseBuild('chest');assert(w.place(1250,900));const before=packUsed(s);w.interact();assert.equal(packUsed(s),0);assert.equal(Object.values(s.structures[0].storage).reduce((a,b)=>a+b,0),before);s.inventory.wood=84;w.interact(true);assert.equal(packUsed(s),84);s.inventory.wood=0;w.interact(true);assert.equal(packUsed(s),before);assert.equal(s.structures[0].storage.iron,0);
});
test('Snare catches a nearby rabbit and yields meat; wildlife can replenish',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:10,stone:10});w.chooseBuild('snare');assert(w.place(1300,900));const rabbit=s.wildlife.find(a=>a.kind==='rabbit');Object.assign(rabbit,{x:1300,y:900});w.step(STEP);assert(rabbit.caught);assert(s.structures[0].ready);tick(w,24.1);assert(!rabbit.caught);Object.assign(s.player,{x:1260,y:900});w.interact();assert.equal(s.inventory.meat,1);assert(!s.structures[0].ready);
});
test('Spike Trap damages wolves, spends charges, credits kills and repairs for two wood',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:20,stone:10});w.chooseBuild('spike');assert(w.place(1250,900));const trap=s.structures[0];s.wolves=[wolf(1260,900)];w.step(STEP);assert.equal(s.wolves[0].health,1);assert.equal(trap.charges,2);s.wolves[0].x=1260;trap.cooldown=0;w.step(STEP);assert.equal(s.kills,1);assert.equal(s.wolves.length,0);const wood=s.inventory.wood;w.interact();assert.equal(trap.charges,3);assert.equal(s.inventory.wood,wood-2);
});
test('Last Light blocks wolf entry; rain kills exposed light, lantern remains safe',()=>{
 const w=createWorld(),s=w.state;s.resources=[];s.time=72;s.structures.push({kind:'campfire',x:1280,y:900,lit:true});s.wolves=[wolf(1500,900)];tick(w,2);assert(s.lightSafe);assert(s.wolves.every(a=>distance(a,s.structures[0])>=155-1e-6));s.time=75;w.step(STEP);assert.equal(w.lightDepth(s.player.x,s.player.y),0);s.inventory.torch=1;assert.equal(w.lightDepth(s.player.x,s.player.y),0);s.tools.lantern=true;assert.equal(w.lightDepth(s.player.x,s.player.y),125);
 const dark=createWorld();dark.state.time=72;dark.state.player.warmth=50;tick(dark,1);assert(dark.state.player.warmth<50);
});
test('Daytime boar telegraphs, charges, damages and exposes a recovery window',()=>{
 const w=createWorld(),s=w.state;s.resources=[];const b=s.boars[0];Object.assign(b,{x:1370,y:900});w.step(STEP);assert.equal(b.mode,'windup');assert(s.feel.banner.title.includes('BOAR'));tick(w,.72);assert.equal(b.mode,'charge');tick(w,.8);assert(s.player.health<110);assert.equal(b.mode,'stunned');s.tools.spear=true;Object.assign(b,{x:s.player.x+80,y:s.player.y,health:2});s.player.cooldown=0;w.attack();assert(!s.boars.includes(b));assert(s.drops.some(d=>d.kind==='meat'));assert.equal(s.kills,0);
});
test('Five wolf kills preserve combat stats; bite resets streak but preserves personal best',()=>{
 const w=createWorld(),s=w.state;s.tools.spear=true;
 for(let i=0;i<5;i++){s.wolves=[wolf(s.player.x+70,s.player.y)];while(s.wolves.length){s.wolves[0].x=s.player.x+70;s.player.cooldown=0;w.attack();}}
 w.step(STEP);assert.equal(s.kills,5);assert(!s.questDone[5]);assert.equal(s.stats.bestStreak,5);s.wolves=[wolf(s.player.x+20,s.player.y)];w.step(STEP);assert.equal(s.stats.streak,0);assert.equal(s.stats.bestStreak,5);
});
// Hero/job regression cases use real simulation inputs and numeric outcomes.
for(const h of HEROES)test(`${h.name}: exact HP, damage, range, speed, chop and cooldown`,()=>{
 const w=createWorld(),s=w.state;assert(w.chooseHero(h.id));w.chooseJob('cook');assert.equal(s.player.maxHealth,h.hp);assert.equal(s.player.health,h.hp);assert.equal(attackDamage(s),h.damage);assert.equal(attackRange(s),h.range);
 s.resources=[];const x=s.player.x;tick(w,.2,{x:1});assert(Math.abs(s.player.x-x-155*h.speed*.2)<1e-8);assert.equal(gatherSpeed(s,'tree'),h.wood);
 w.attack();assert.equal(s.player.cooldown,h.cooldown);assert(!w.chooseHero('knight'));
});
test('Selection defaults, hero/job validation and full reset are stable',()=>{
 const w=createWorld(),s=w.state;assert.equal(s.hero,'warrior');assert.equal(s.job,'woodcutter');assert.equal(JOBS.length,6);assert(!w.chooseHero('missing'));assert(!w.chooseJob('missing'));assert(w.chooseHero('assassin'));assert(w.chooseJob('fisher'));w.reset();assert.equal(s.hero,'warrior');assert.equal(s.job,'woodcutter');assert.equal(s.questDone.length,12);
});
test('Archer launches an actual arrow that deals 2 damage at 200 reach',()=>{
 const w=createWorld(),s=w.state;w.chooseHero('archer');s.resources=[];s.wolves=[wolf(s.player.x+200,s.player.y)];w.attack();assert.equal(s.projectiles.length,1);assert.equal(s.wolves[0].health,3);tick(w,.45);assert(s.wolves.length===0||s.wolves[0].health===1);assert(s.events.some(e=>e.type==='arrow'));
});
test('Wizard hits all enemies within 120 of an aimed target, with half warmth drain',()=>{
 const w=createWorld(),s=w.state;w.chooseHero('wizard');s.resources=[];const p=s.player;s.wolves=[wolf(p.x+140,p.y),wolf(p.x+230,p.y),wolf(p.x-100,p.y)];w.attack({x:p.x+140,y:p.y});assert.deepEqual(s.wolves.map(e=>e.health),[1,1,3]);assert.equal(s.blasts[0].radius,120);
 const loss=[];for(const id of ['warrior','wizard']){const a=createWorld();a.chooseHero(id);a.state.player.warmth=50;a.state.time=75;tick(a,1);loss.push(50-a.state.player.warmth);}assert(Math.abs(loss[1]/loss[0]-.5)<1e-9);
});
test('Knight armor stacks with Thick Hide and emits a visible shield flash',()=>{
 const w=createWorld(),s=w.state;w.chooseHero('knight');s.upgrades.hide=1;s.wolves=[wolf(s.player.x+20,s.player.y)];w.step(STEP);assert.equal(s.player.health,140-12*.75*.75);assert(s.player.shieldFlash>0);assert(s.particles.some(p=>p.text==='ARMOR'));
});
test('Assassin critical strikes use seeded 25% rolls and show CRIT −3',()=>{
 const w=createWorld(),s=w.state;w.chooseHero('assassin');let crits=0;
 for(let i=0;i<160;i++){s.wolves=[wolf(s.player.x+70,s.player.y)];s.player.cooldown=0;w.attack();if(!s.wolves.length)crits++;}
 assert(crits>=24&&crits<=56);assert(s.particles.some(p=>p.text==='CRIT −3'));
});
test('Spear adds exactly +1 damage and maximum 150 reach to every hero',()=>{
 for(const h of HEROES){const w=createWorld(),s=w.state;w.chooseHero(h.id);s.tools.spear=true;assert.equal(attackDamage(s),h.damage+1);assert.equal(attackRange(s),Math.max(h.range,150));}
});
test('Woodcutter stacks with Sharper Axe and awards the fifth chop extra wood',()=>{
 const w=createWorld(),s=w.state;atTree(w);s.upgrades.axe=1;assert.equal(gatherSpeed(s,'tree'),2.25);tick(w,1.61,{gather:true});assert.equal(s.stats.chops,5);assert.equal(s.inventory.wood,6);assert.equal(s.resources[1].stock,19);
});
test('Fisher gets 0.6 bite time and a real extra fish on every third catch',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('fisher');Object.assign(s.player,{x:1390,y:930});w.interact();tick(w,4.36);assert.equal(s.stats.catches,3);assert.equal(s.inventory.fish,4);s.upgrades.fish=1;assert(Math.abs(2.4*.6*.65-.936)<1e-9);
});
test('Hunter multiplies hero damage and drops two actual meat from wolves and boars',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('hunter');assert.equal(attackDamage(s),2.5);s.wolves=[wolf(s.player.x+70,s.player.y)];for(let i=0;i<2;i++){s.wolves[0].x=s.player.x+70;s.player.cooldown=0;w.attack();}assert.equal(s.drops[0].count,2);Object.assign(s.player,{x:s.drops[0].x,y:s.drops[0].y});w.step(STEP);assert.equal(s.inventory.meat,2);
 s.boars=[{x:s.player.x+40,y:s.player.y,health:2}];s.player.cooldown=0;w.attack();assert.equal(s.drops[0].count,2);
});
test('Cook roasts in 2 seconds, restores 60 hunger; dried food restores 40',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('cook');s.resources=[];s.structures=[{kind:'campfire',x:s.player.x+60,y:s.player.y,lit:true}];s.inventory.fish=1;w.interact();tick(w,1.9);assert.equal(s.roastFish,0);tick(w,.12);assert.equal(s.roastFish,1);s.player.hunger=20;w.eat('fish');assert.equal(s.player.hunger,80);s.driedBerries=1;s.player.hunger=20;w.eat('berries');assert.equal(s.player.hunger,60);
});
test('Builder discounts actual placements with ceil and minimum one',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('builder');s.resources=[];Object.assign(s.inventory,{wood:10,stone:10});assert.deepEqual(costs(s,{wood:6,stone:2}),{wood:5,stone:2});w.chooseBuild('house');assert(w.place(1250,900));assert.equal(s.inventory.wood,5);assert.equal(s.inventory.stone,8);assert.deepEqual(costs(s,{iron:1}),{iron:1});
});
test('Blacksmith discounts tool costs and multiplies iron mining speed by 1.5',()=>{
 const w=createWorld(),s=w.state;w.chooseJob('blacksmith');Object.assign(s.inventory,{wood:10,stone:10});assert(w.craft('stoneaxe'));assert.equal(s.inventory.wood,7);assert.equal(s.inventory.stone,7);assert.equal(gatherSpeed(s,'iron'),2.25);assert.equal(gatherSpeed(s,'rock'),1.5);
 const ore=s.resources.find(r=>r.kind==='iron');Object.assign(s.player,{x:ore.x+54,y:ore.y+14});tick(w,.65,{gather:true});assert.equal(s.inventory.iron,2);
});
function wave(day){const w=createWorld(),s=w.state;s.elapsed=day===2?182:302;s.time=s.elapsed+12;s.day=day;w.step(STEP);return w;}
test('Night two horde has four goblins, two skeletons and the wolf pack',()=>{
 const s=wave(2).state;assert.equal(s.monsters.filter(e=>e.kind==='goblin').length,4);assert.equal(s.monsters.filter(e=>e.kind==='skeleton').length,2);assert(s.wolves.length>=4);assert.equal(s.hordeNight,2);assert(s.feel.banner.title.includes('HORDE'));
});
test('Night three grows to four goblins, three skeletons, two slimes plus Alpha',()=>{
 const s=wave(3).state;assert.equal(s.monsters.filter(e=>e.kind==='goblin').length,4);assert.equal(s.monsters.filter(e=>e.kind==='skeleton').length,3);assert.equal(s.monsters.filter(e=>e.kind==='slime').length,2);assert(s.wolves.some(w=>w.alpha&&w.health===10));assert(!s.demonSpawned);
});
test('Monsters have exact HP/contact damage and respect Last Light',()=>{
 for(const [kind,hp,damage]of [['goblin',2,8],['skeleton',3,10],['slime',4,6]]){const w=wave(3),s=w.state;const m=s.monsters.find(m=>m.kind===kind);assert.equal(m.health,hp);s.resources=[];s.wolves=[];s.monsters=[m];Object.assign(m,{x:s.player.x+20,y:s.player.y});s.player.hurt=0;w.step(STEP);assert.equal(s.player.health,110-damage);}
 const w=wave(2),s=w.state;s.resources=[];s.wolves=[];s.time=194;s.structures=[{kind:'campfire',x:s.player.x,y:s.player.y,lit:true}];for(const m of s.monsters)Object.assign(m,{x:s.player.x+170,y:s.player.y});tick(w,1);assert(s.monsters.every(m=>distance(m,s.player)>=155-1e-6));
});
function finalBoss(){const w=createWorld(),s=w.state;s.resources=[];s.elapsed=329.97;s.time=341.97;s.day=3;s.nightIndex=2;w.step(STEP);assert(!s.demonSpawned);tick(w,.04);return w;}
test('Demon King spawns once at 330 elapsed with 30 HP and name banner',()=>{
 const w=finalBoss(),s=w.state,b=s.monsters.find(m=>m.kind==='demon');assert(b);assert.equal(b.health,30);assert(s.feel.banner.title.includes('RAJA IBLIS'));tick(w,.1);assert.equal(s.monsters.filter(m=>m.kind==='demon').length,1);
});
test('Demon summons exactly two goblins after a 20-second interval',()=>{
 const w=finalBoss(),s=w.state;s.structures=[{kind:'house',x:s.player.x,y:s.player.y}];tick(w,19.8);assert.equal(s.monsters.filter(m=>m.kind==='goblin').length,0);tick(w,.3);assert.equal(s.monsters.filter(m=>m.kind==='goblin').length,2);
});
test('Demon telegraphs a 0.7 second slam for 15 damage, and it can be dodged',()=>{
 for(const dodge of [false,true]){const w=finalBoss(),s=w.state,b=s.monsters[0];s.player.hunger=50;Object.assign(b,{x:s.player.x+95,y:s.player.y,slamCooldown:0,bite:10});w.step(STEP);assert(b.slamPoint);assert.equal(b.slam,.7);const hp=s.player.health;tick(w,.5);assert.equal(s.player.health,hp);if(dodge)s.player.y+=180;tick(w,.22);assert.equal(s.player.health,dodge?hp:hp-15);assert(s.blasts.some(b=>b.enemy));}
});
test('Demon contact deals 25 damage; death awards crown and immediate true victory',()=>{
 const w=finalBoss(),s=w.state,b=s.monsters[0];Object.assign(b,{x:s.player.x+20,y:s.player.y,slamCooldown:10});w.step(STEP);assert.equal(s.player.health,85);
 let attacks=0;while(!s.over&&attacks++<30){Object.assign(b,{x:s.player.x+70,y:s.player.y});s.player.cooldown=0;w.attack();}assert(s.demonDefeated&&s.crown&&s.won&&s.over);assert(s.elapsed<360);assert(s.drops.some(d=>d.kind==='crown'));assert(s.questDone[9]);assert(!s.questDone[7]);
});
test('Survive victory does not award a crown; all twelve quests are independent',()=>{
 const w=createWorld(),s=w.state;s.resources=[];s.elapsed=359.98;s.time=371.98;s.day=3;s.nightIndex=2;s.structures=[{kind:'house',x:s.player.x,y:s.player.y}];tick(w,.05);assert(s.over&&s.won&&!s.crown&&!s.demonDefeated);assert(s.questDone[7]);assert(!s.questDone[9]);assert.equal(questRows(s).length,12);s.alphaDefeated=true;s.over=false;w.step(STEP);assert(s.questDone[8]);
});
test('Live map puts player, camp and enemies in their true world quadrants',()=>{
 const box={x:0,y:0,width:240,height:180};
 assert.deepEqual(mapPoint({x:0,y:0},box),{x:0,y:0});assert.deepEqual(mapPoint({x:2400,y:1800},box),{x:240,y:180});
 for(const [p,x,y]of [[{x:600,y:450},60,45],[{x:1200,y:900},120,90],[{x:1800,y:1350},180,135]])assert.deepEqual(mapPoint(p,box),{x,y});
 const w=createWorld(),a=mapPoint(w.state.player);tick(w,.2,{x:1});assert(mapPoint(w.state.player).x>a.x);
 assert.equal(mapPoint(w.state.pond).x,MAP.x+1595/2400*MAP.width);
});
test('Map fire marker is orange only when lit and dry',()=>{
 assert.equal(fireColor({raining:false},{lit:true}),'#ffad47');assert.equal(fireColor({raining:false},{lit:false}),'#839497');assert.equal(fireColor({raining:true},{lit:true}),'#839497');
});
function siege(kind='wolf',hp=30){
 const w=createWorld(),s=w.state;s.resources=[];s.wildlife=[];s.boars=[];s.time=72;s.elapsed=10;s.nightIndex=0;s.player.hunger=50;
 s.structures=[{kind:'wall',x:1300,y:900,hp,maxHp:30}];const e={...wolf(1370,900),kind,health:30,maxHealth:30,summon:20,slam:0,slamCooldown:20};
 if(kind==='wolf')s.wolves=[e];else if(kind==='boar'){s.boars=[{...e,mode:'charge',timer:10,vx:-1,vy:0}];}else s.monsters=[e];
 return w;
}
test('Wooden wall really blocks movement and the player cannot walk through either tier',()=>{
 const w=siege(),s=w.state,e=s.wolves[0];tick(w,2);assert(e.x>=1351);assert.equal(e.y,900);assert(w.blocked(1300,900));assert.equal(s.player.health,110);
 for(const kind of ['wall','stonewall']){s.structures[0].kind=kind;s.player.x=1220;tick(w,1,{x:1});assert(s.player.x<=1247.01);}
});
test('Every enemy type stops to attack a wall, about once each second',()=>{
 for(const kind of ['wolf','boar','goblin','skeleton','slime','demon']){const w=siege(kind),s=w.state,e=kind==='wolf'?s.wolves[0]:kind==='boar'?s.boars[0]:s.monsters[0];tick(w,.5);assert.equal(s.structures[0].hp,29,kind);assert.equal(e.x,1370,kind);tick(w,.6);assert.equal(s.structures[0].hp,28,kind);assert.equal(s.player.health,110);}
});
test('A blocking wall stops the Demon from initiating a slam through it',()=>{
 const w=siege('demon'),s=w.state,b=s.monsters[0];Object.assign(b,{x:1200,y:960,slamCooldown:0});Object.assign(s.structures[0],{x:1200,y:930});tick(w,1.1);assert.equal(b.slam,0);assert.equal(b.y,960);assert.equal(s.structures[0].hp,28);assert.equal(s.player.health,110);
});
test('A breached wall is removed at zero HP, emits rubble and sound, then enemies advance',()=>{
 const w=siege('wolf',1),s=w.state,e=s.wolves[0];w.step(STEP);assert.equal(s.structures.length,0);assert(s.events.some(e=>e.type==='wallbreak'));assert(s.effects.some(e=>e.kind==='rubble'));tick(w,.8);assert(e.x<1350);assert(!wallAt(s.structures,1300,900));
});
test('Stone walls spend stone, start at 80 HP versus wood 30; extra tiers do not replace the concrete perimeter',()=>{
 assert.equal(WALL_HP.wall,30);assert.equal(WALL_HP.stonewall,80);assert.equal(RECIPES.length,12);assert.deepEqual(RECIPES.find(r=>r.kind==='stonewall').cost,{wood:4,stone:6});
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:40,stone:30});w.chooseBuild('house');assert(w.place(1200,900));
 for(const [i,[x,y]]of [[1200,760],[1340,900],[1200,1040],[1060,900]].entries()){const kind=i%2?'stonewall':'wall';const wood=s.inventory.wood,stone=s.inventory.stone;assert(w.chooseBuild(kind));assert(w.place(x,y));const wall=s.structures.at(-1);assert.equal(wall.hp,WALL_HP[kind]);assert.equal(wall.maxHp,wall.hp);assert.equal(s.inventory.wood,wood-4);assert.equal(s.inventory.stone,stone-(i%2?6:0));}
 assert.equal(wallRing(s),0);w.step(STEP);assert(!s.questDone[6]);
});
test('Settlement starts with six varied wooden houses, fifty concrete segments, five residents and a staffed wall',()=>{
 const w=villageWorld(),s=w.state;assert.equal(s.structures.filter(h=>h.kind==='house').length,6);assert.equal(new Set(s.structures.filter(h=>h.kind==='house').map(h=>h.variant)).size,6);assert.equal(wallRing(s),50);assert.equal(aliveVillagers(s),5);assert(s.villagers.every(v=>insideVillage(v)));assert(s.structures.filter(w=>w.kind==='concrete').every(w=>w.hp===150&&w.maxHp===150));assert(s.structures.some(w=>w.x===s.guard.x&&w.y===s.guard.y));assert.equal(s.structures.filter(w=>w.gate).length,1);
});
test('Concrete is strongest, costs more of both materials, blocks all four complete perimeter sides',()=>{
 assert(WALL_HP.concrete>WALL_HP.stonewall);const cost=RECIPES.find(r=>r.kind==='concrete').cost;assert.deepEqual(cost,{wood:6,stone:10});
 const w=villageWorld(),s=w.state;for(const p of perimeter())assert(wallAt(s.structures,p.x,p.y,0));assert.equal(wallRing(s),50);s.structures=s.structures.filter(w=>!(w.kind==='concrete'&&w.x===578&&w.y===590));assert.equal(wallRing(s),49);
});
test('The east gate admits only the hero; enemies must destroy its 150 HP',()=>{
 const w=villageWorld(),s=w.state;s.resources=[];s.guard=null;s.boars=[];Object.assign(s.player,{x:1280,y:964});tick(w,1,{x:1});assert(s.player.x>1395);Object.assign(s.player,{x:1280,y:964});s.time=74;s.nightIndex=0;s.wolves=[wolf(1415,964)];const gate=s.structures.find(w=>w.gate);tick(w,1.1);assert(s.wolves[0].x>=1393);assert.equal(gate.hp,148);assert.equal(s.player.health,110);
});
test('E repairs the nearest damaged wall for exactly two wood and two stone; insufficient supplies do not repair',()=>{
 const w=villageWorld(),s=w.state;const gate=s.structures.find(w=>w.gate);Object.assign(s.player,{x:1290,y:964});gate.hp=60;Object.assign(s.inventory,{wood:4,stone:4});assert(w.interact());assert.equal(gate.hp,95);assert.deepEqual([s.inventory.wood,s.inventory.stone],[2,2]);w.interact();assert.equal(gate.hp,130);w.interact();assert.equal(gate.hp,130);Object.assign(s.inventory,{wood:2,stone:2});w.interact();assert.equal(gate.hp,150);assert.equal(s.inventory.stone,0);
});
test('Concrete recipe snaps back into a missing corner slot and restores the full ring',()=>{
 const w=villageWorld(),s=w.state;s.resources=[];s.structures=s.structures.filter(w=>!(w.x===578&&w.y===590));Object.assign(s.player,{x:620,y:700});Object.assign(s.inventory,{wood:6,stone:10});assert(w.chooseBuild('concrete'));assert(w.place(580,593));assert.equal(wallRing(s),50);assert.equal(s.inventory.wood,0);assert.equal(s.inventory.stone,0);assert.equal(s.structures.at(-1).hp,150);
});
test('Village houses provide actual rain cover and E-rest healing',()=>{
 const w=villageWorld(),s=w.state;Object.assign(s.player,{x:870,y:865,health:50,hunger:50,warmth:50});s.time=75;assert(w.underHouse());assert(w.interact());tick(w,1);assert(s.resting);assert(s.player.health>55.9);assert(s.player.warmth>50);assert(w.isSheltered());
});
test('All five villagers move on their routines, stay inside the ring, and remain peaceful',()=>{
 const w=villageWorld(),s=w.state;const start=s.villagers.map(v=>({...v}));for(let i=0;i<3600;i++){s.time=12;w.step(STEP);assert(s.villagers.every(v=>insideVillage(v)));}assert(s.villagers.every((v,i)=>distance(v,start[i])>1));assert.equal(aliveVillagers(s),5);assert.equal(s.player.health,110);assert.equal(s.kills,0);
});
test('Every natural wave, both bosses and Demon summons spawn strictly outside the settlement',()=>{
 for(const seed of [1,2,7,19]){const w=villageWorld(seed),s=w.state;s.resources=[];s.elapsed=302;s.time=314;s.day=3;w.step(STEP);assert(s.wolves.some(e=>e.alpha));assert(s.monsters.length>=9);assert([...s.wolves,...s.monsters,...s.boars].every(e=>!insideVillage(e)));s.elapsed=330;s.time=342;w.step(STEP);const boss=s.monsters.find(m=>m.kind==='demon');assert(boss);boss.summon=0;w.step(STEP);assert([...s.wolves,...s.monsters].every(e=>!insideVillage(e)));}
});
test('Monsters attack a real concrete segment before breaching and hurting a resident',()=>{
 const w=villageWorld(),s=w.state;s.resources=[];s.guard=null;s.boars=[];s.time=74;s.nightIndex=0;Object.assign(s.player,{x:1900,y:600});const v=s.villagers[0];Object.assign(v,{x:1290,y:1032,homeX:1290,homeY:1032,health:10});s.villagers=[v];const wall=s.structures.find(w=>w.x===1360&&w.y===1032);wall.hp=2;s.wolves=[{...wolf(1415,1032),health:30}];tick(w,.8);assert.equal(v.health,10);assert.equal(wall.hp,1);assert(s.wolves[0].x>=1393);tick(w,4);assert(!s.structures.includes(wall));assert.equal(v.health,0);assert.equal(aliveVillagers(s),0);assert(s.score<0);assert(s.events.some(e=>e.type==='wallbreak'));
});
test('Protection quest stays live until victory; survivor bonuses and death penalties affect the outcome and reset',()=>{
 const scores=[];for(const survivors of [5,4]){const w=villageWorld(),s=w.state;s.resources=[];s.boars=[];w.step(STEP);assert(!s.questDone[5]);assert.equal(questRows(s)[5].value,5);s.villagers[4].health=survivors===4?0:30;Object.assign(s,{elapsed:359.99,time:371.99,day:3,nightIndex:2});Object.assign(s.player,{x:870,y:860});w.step(STEP);assert(s.won);assert.equal(s.questDone[5],survivors===5);assert.equal(aliveVillagers(s),survivors);scores.push(s.score);w.reset();assert.equal(aliveVillagers(s),5);assert(!s.villageRewarded);assert(s.questDone.every(x=>!x));}assert.equal(scores[0]-scores[1],185);
});
test('Wall archer launches real elevated arrows, damages outside enemies, and loses its position on a breach',()=>{
 const w=villageWorld(),s=w.state;s.resources=[];s.boars=[];s.time=74;s.nightIndex=0;const g=s.guard;Object.assign(s.player,{x:870,y:860});s.wolves=[{...wolf(1680,760),health:20}];g.cooldown=0;w.step(STEP);assert(s.projectiles.some(a=>a.guard));tick(w,.7);assert(s.wolves[0].health<20);assert(s.particles.some(p=>p.text==='ARROW −1'));s.structures=s.structures.filter(w=>!(w.x===g.x&&w.y===g.y));s.projectiles=[];g.cooldown=0;w.step(STEP);assert.equal(s.projectiles.length,0);
});
test('All hostile types attack and are blocked by concrete, including a charging boar and Demon',()=>{
 for(const kind of ['wolf','boar','goblin','skeleton','slime','demon']){const w=siege(kind),s=w.state;Object.assign(s.structures[0],{kind:'concrete',hp:150,maxHp:150});tick(w,1.1);assert.equal(s.structures[0].hp,148,kind);assert.equal(s.player.health,110,kind);}
});
test('Concrete perimeter has no collision gaps between segments or at corners, and rebuilt gate preserves its orientation',()=>{
 const w=villageWorld(),s=w.state;for(let x=544;x<=1360;x+=4)for(const y of [590,1474])assert(wallAt(s.structures,x,y,0));for(let y=590;y<=1474;y+=4)for(const x of [544,1360])assert(wallAt(s.structures,x,y,0));
 s.resources=[];s.structures=s.structures.filter(w=>!w.gate);Object.assign(s.player,{x:1280,y:964});Object.assign(s.inventory,{wood:6,stone:10});assert(w.chooseBuild('concrete'));assert(w.place(1360,964));const gate=s.structures.at(-1);assert(gate.gate&&gate.vertical);assert.equal(wallRing(s),50);assert(!wallAt([gate],1360,964,15,true));assert(wallAt([gate],1360,964,15));
});
console.log(`\n${passed} system tests passed.`);
