// Run: node game/tests.mjs. Fixtures isolate rules; replays use real input and costs.
import assert from 'node:assert/strict';
import {createWorld} from './src/world.js';
import {stageShot} from './src/shots.js';
import {STEP,distance} from './src/config.js';
import {UPGRADES,dawnChoices,gatherSpeed,packCapacity,packUsed} from './src/progression.js';
import {worldToScreen,screenToWorld} from './src/render.js';
import {questRows,wallRing} from './src/quests.js';
let passed=0;
function test(name,fn){fn();passed++;console.log('PASS',name);}
function tick(w,seconds,input={}){for(let i=0;i<Math.ceil(seconds/STEP);i++)w.step(STEP,input);}
function atTree(w){Object.assign(w.state.player,{x:1168,y:1048});}
function wolf(x,y,alpha=false){return {x,y,alpha,health:alpha?10:3,bite:0,hurt:0,phase:0,facing:-1};}

test('Movement, collision, footprints and coordinate inverses',()=>{
 const w=createWorld(),s=w.state,x=s.player.x;tick(w,.2,{x:1});assert(s.player.x>x);assert(s.footprints.length);
 assert(w.blocked(1080,885));assert(w.blocked(1595,930));assert(w.blocked(-5,10));
 for(const camera of [null,{x:415,y:555}]){s.camera=camera;const p=worldToScreen(1110,1035,s);assert(distance(screenToWorld(p.x,p.y,s),{x:1110,y:1035})<1e-9);}
});
test('Gathering tiers and Sharper Axe compound: 1×, 1.5×, 2×, 3×',()=>{
 const results=[];
 for(const tier of [0,1,2,3]){const w=createWorld(),s=w.state;atTree(w);s.tools.stoneaxe=tier===1;s.tools.ironaxe=tier>=2;s.upgrades.axe=tier===3?1:0;tick(w,1.5,{gather:true});results.push(s.inventory.wood);assert.equal(s.target.id,1);assert(s.effects.length);assert(s.events.some(e=>e.type==='chop'));}
 assert.deepEqual(results,[2,3,4,6]);
});
test('Dawn pauses world, drafts three unique deterministic choices, rejects invalid picks',()=>{
 const w=createWorld(),s=w.state;s.elapsed=119.99;s.time=131.99;w.step(STEP);assert(s.pendingDraft);assert.equal(s.dawns,1);assert.equal(new Set(s.pendingDraft.choices).size,3);assert.deepEqual(s.pendingDraft.choices,dawnChoices(7,2));
 const time=s.time,x=s.player.x;tick(w,1,{x:1,gather:true,attack:true});assert.equal(s.time,time);assert.equal(s.player.x,x);assert(!w.chooseUpgrade(5));assert(s.pendingDraft);
 const chosen=s.pendingDraft.choices[0];assert(w.chooseUpgrade(0));assert.equal(s.upgrades[chosen],1);assert(!s.pendingDraft);w.step(STEP);assert(s.time>time);
});
test('All six upgrades are selectable once per draft and have distinct effects',()=>{
 const w=createWorld(),s=w.state;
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
test('Camp building checks costs and placement; four cardinal walls form a ring',()=>{
 const w=createWorld(),s=w.state;s.resources=[];Object.assign(s.inventory,{wood:40,stone:20});assert(w.chooseBuild('tent'));assert(w.place(1200,900));
 for(const [x,y]of [[1200,760],[1340,900],[1200,1040],[1060,900]]){assert(w.chooseBuild('wall'));assert(w.place(x,y));}
 assert.equal(wallRing(s),4);w.step(STEP);assert(s.questDone[6]);assert(!w.canPlace('wall',1200,900));assert(!w.canPlace('campfire',2300,1700));assert(!w.chooseBuild('unknown'));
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
 for(const hide of [0,1]){const w=createWorld(),s=w.state;s.upgrades.hide=hide;s.wolves=[wolf(s.player.x+20,s.player.y)];w.step(STEP);assert.equal(s.player.health,hide?91:88);assert(s.feel.flash>0&&s.feel.shake>0);assert(s.events.some(e=>e.type==='bite'));assert(s.particles.some(p=>p.text.includes('Health')));}
});
test('Spear adds range and damage; boss drops pelt which crafts the rain-proof cloak',()=>{
 const w=createWorld(),s=w.state;s.tools.spear=true;s.wolves=[wolf(s.player.x+125,s.player.y,true)];
 for(let i=0;i<5;i++){Object.assign(s.wolves[0],{x:s.player.x+125,y:s.player.y});s.player.cooldown=0;w.attack();}
 assert(s.alphaDefeated);assert.equal(s.kills,1);assert.equal(s.stats.bestStreak,1);assert.equal(s.wolves.length,0);assert.equal(s.drops[0].kind,'pelt');Object.assign(s.player,{x:s.drops[0].x,y:s.drops[0].y});w.step(STEP);assert.equal(s.inventory.pelt,1);s.inventory.wood=2;assert(w.craft('cloak'));assert.equal(s.inventory.pelt,0);assert(s.tools.cloak);
});
test('Alpha spawns once, only on night three, with 10 HP',()=>{
 const w=createWorld(),s=w.state;s.elapsed=299;s.time=311;s.day=3;tick(w,1.5);assert.equal(s.wolves.filter(w=>w.alpha).length,1);assert.equal(s.wolves.find(w=>w.alpha).health,10);tick(w,1);assert.equal(s.wolves.filter(w=>w.alpha).length,1);
});
test('Wildlife stays peaceful, wanders, flees and avoids obstacles',()=>{
 const w=createWorld(),s=w.state;const start=s.wildlife.map(a=>({x:a.x,y:a.y}));tick(w,1);assert(s.wildlife.every((a,i)=>distance(a,start[i])>1));const deer=s.wildlife.find(a=>a.kind==='deer');Object.assign(s.player,{x:deer.x-50,y:deer.y});const before={x:deer.x,y:deer.y};tick(w,.4);assert(distance(deer,before)>25);assert.equal(s.player.health,100);assert.equal(s.wolves.length,0);
});
test('Quests persist through spending and only award once',()=>{
 const w=createWorld();stageShot('day',w);const s=w.state;assert(s.questDone[0]&&s.questDone[1]&&s.questDone[2]);s.inventory.wood=0;const score=s.score;tick(w,.1);assert(s.questDone[0]);assert.equal(s.score,score);assert.equal(questRows(s).length,8);
});
test('All four real-input replays; night axe targets intact left tree, never the pack',()=>{
 for(const name of ['day','night','build','title']){const w=createWorld();stageShot(name,w);const s=w.state;assert(!s.over);if(name==='night'){assert.equal(s.target.id,1);assert.equal(s.target.stock,23);assert.equal(s.player.attack,0);assert.equal(s.kills,0);assert(s.wolves.some(w=>w.alpha));assert(s.wolves.every(w=>w.health===(w.alpha?10:3)));assert(s.raining);assert(s.footprints.length);assert(!s.structures.find(s=>s.kind==='campfire').lit);const trunk=worldToScreen(s.target.x,s.target.y,s);assert(trunk.y-424>122);assert(distance(trunk,worldToScreen(s.fallenTree.x,s.fallenTree.y,s))>500);}else if(name==='day')assert(s.fishing);else if(name==='build')assert(s.buildOpen&&s.tools.stoneaxe);else assert(s.cooking);}
});
test('Three-day victory, two dawn drafts, final quest, loss and complete restart',()=>{
 const w=createWorld(),s=w.state;s.resources=[];s.structures.push({kind:'tent',x:s.player.x,y:s.player.y});let drafts=0;
 for(let i=0;i<23000&&!s.over;i++){if(s.pendingDraft){w.chooseUpgrade(0);drafts++;}w.step(STEP);}
 assert(s.won&&s.over);assert.equal(drafts,2);assert(s.questDone[4]&&s.questDone[7]);w.reset();assert(!s.over&&!s.won&&!s.pendingDraft);assert.equal(s.player.health,100);assert.equal(s.effects.length,0);assert(s.questDone.every(x=>!x));
 s.player.health=1;s.player.hunger=0;tick(w,1);assert(s.over&&!s.won);w.reset();assert.equal(s.player.health,100);
});
test('All ten camp recipes are buildable, spend their costs and initialize usable objects',()=>{
 for(const kind of ['tent','campfire','wall','torch','snare','spike','rack','chest','lantern','workbench']){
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
 const w=createWorld(),s=w.state;s.resources=[];const b=s.boars[0];Object.assign(b,{x:1370,y:900});w.step(STEP);assert.equal(b.mode,'windup');assert(s.feel.banner.title.includes('BOAR'));tick(w,.72);assert.equal(b.mode,'charge');tick(w,.8);assert(s.player.health<100);assert.equal(b.mode,'stunned');s.tools.spear=true;Object.assign(b,{x:s.player.x+80,y:s.player.y,health:2});s.player.cooldown=0;w.attack();assert.equal(s.boars.length,0);assert(s.drops.some(d=>d.kind==='meat'));assert.equal(s.kills,0);
});
test('Five wolf kills complete the quest; bite resets streak but preserves personal best',()=>{
 const w=createWorld(),s=w.state;s.tools.spear=true;
 for(let i=0;i<5;i++){s.wolves=[wolf(s.player.x+70,s.player.y)];for(let j=0;j<2;j++){s.wolves[0].x=s.player.x+70;s.player.cooldown=0;w.attack();}}
 w.step(STEP);assert.equal(s.kills,5);assert(s.questDone[5]);assert.equal(s.stats.bestStreak,5);s.wolves=[wolf(s.player.x+20,s.player.y)];w.step(STEP);assert.equal(s.stats.streak,0);assert.equal(s.stats.bestStreak,5);
});
console.log(`\n${passed} system tests passed.`);
