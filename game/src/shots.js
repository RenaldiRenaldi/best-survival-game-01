import {STEP,distance} from './config.js';
// Location replays use real gathering, crafting, fishing, cooking and combat.
// Night additionally arranges the requested deterministic defense encounter after
// surviving two actual nights: all combat, arrows, wall damage and rain stay live.
export function stageShot(name,world){
 world.reset();world.chooseHero(name==='night'?'knight':'warrior');world.chooseJob(name==='night'?'builder':'woodcutter');const s=world.state;
 function tick(seconds,input={}){for(let n=0;n<Math.ceil(seconds/STEP);n++){if(s.pendingDraft)world.chooseUpgrade(s.pendingDraft.choices.findIndex(id=>id!=='axe'&&id!=='speed'));world.step(STEP,input);}}
 function walk(x,y){for(let n=0;n<2200&&distance(s.player,{x,y})>3;n++){if(s.pendingDraft)world.chooseUpgrade(0);world.step(STEP,{x:x-s.player.x,y:y-s.player.y});}if(distance(s.player,{x,y})>8)throw Error(`Replay path blocked ${s.player.x},${s.player.y} → ${x},${y}`);}
 function travel(x,y){
  const size=30,key=(x,y)=>x+','+y,start=[Math.round(s.player.x/size),Math.round(s.player.y/size)],goal=[Math.round(x/size),Math.round(y/size)],q=[start],seen=new Map([[key(...start),null]]);let end;
  for(let i=0;i<q.length;i++){const a=q[i];if(a[0]===goal[0]&&a[1]===goal[1]){end=a;break;}for(const [dx,dy]of [[1,0],[-1,0],[0,1],[0,-1]]){const b=[a[0]+dx,a[1]+dy],k=key(...b);if(!seen.has(k)&&!world.blocked(b[0]*size,b[1]*size,21,true)){seen.set(k,a);q.push(b);}}}
  if(!end)throw Error('Replay route missing');const path=[];while(end){path.push(end);end=seen.get(key(...end));}for(const a of path.reverse().slice(1))walk(a[0]*size,a[1]*size);walk(x,y);
 }
 function frameTrees(x,y,ids){
  // Replay-only visibility: keep the seeded forest at its actual world positions.
  s.camera.closeTrees=true;
  for(const tree of s.resources)if(tree.kind==='tree'&&ids.includes(tree.id)&&Math.hypot(tree.x-x,tree.y-y)<400)tree.shotTree=true;
  for(const b of s.boars)Object.assign(b,{x:2350,y:1750});
 }
 function build(k,x,y){if(!world.chooseBuild(k)||!world.place(x,y))throw Error('Replay build failed '+k);}
 function gather(id,count,side=-1){const r=s.resources[id];walk(r.x+side*60,r.y+14);const before=r.stock;for(let i=0;i<count*60+100&&r.stock>before-count;i++)tick(STEP,{gather:true});if(r.stock!==before-count)throw Error('Replay gather failed '+id);}
 walk(1300,964);walk(1410,964);walk(1410,720);gather(4,16);walk(1410,720);walk(1410,964);walk(1410,1210);gather(2,16);walk(1410,1210);walk(1410,964);walk(1280,964);walk(1190,1000);build('campfire',1110,1010);
 if(name==='night'){
  walk(1250,860);world.interact();while(s.time<316&&!s.over)tick(STEP);if(s.over)throw Error('Night replay survival failed');
  // Requested composition: wall archer above, sword hero on ground at east gate.
  Object.assign(s.player,{x:1490,y:1130,facing:1});s.resting=false;s.guard.cooldown=0;s.particles=[];s.projectiles=[];
  const spots=[[1710,740],[1415,1345],[1670,1410],[1800,1360],[1900,1390],[1760,1160],[1810,1010],[1850,1200],[1890,1300],[1830,1430],[1850,1500],[1930,1490],[1750,1500],[1840,1570]];
  [...s.wolves,...s.monsters].forEach((e,i)=>{const p=spots[i%spots.length];e.x=p[0];e.y=p[1];e.bite=2;e.wallCooldown=0;});
  // A full-HP soldier at the sword tip survives a hit and visibly reacts.
  const soldier=s.monsters.find(m=>m.kind==='skeleton');if(soldier)Object.assign(soldier,{x:1648,y:1130,health:3});
  tick(1.6);world.attack({x:1648,y:1130});tick(.04);
  world.toast('VILLAGE DEFENSE / Archer above. Sword at the gate. Protect the villagers.');
 }else if(name==='forest'){
  // East-woods ambush: spaced actors, with damage awarded by world.attack.
  Object.assign(s.player,{x:2350,y:1350,facing:1});s.resting=false;
  s.monsters=[['skeleton',5,2500,1350],['goblin',3,2410,1420],['goblin',3,2260,1290]].map(([kind,health,x,y],i)=>({kind,health,maxHealth:health,x,y,bite:2,hurt:0,phase:i,facing:-1}));
  tick(.1);world.attack({x:2410,y:1420});tick(.04);
  s.camera={x:700,y:480,zoom:1.1};frameTrees(2200,1350,[7,17,50,89]);
  world.toast('FOREST AMBUSH / Fight the horde among the pines.');
 }else{
  walk(1280,964);walk(1410,964);walk(1410,930);world.interact();tick(7.35);
  if(name==='title'){
   travel(2100,1250);build('campfire',2020,1270);
   world.interact();tick(3.2);world.interact();tick(1.2);if(!s.cooking)throw Error('Cooking replay');s.titleView=true;
   s.camera={x:650,y:580,zoom:1.3};frameTrees(2020,1270,[7,50,112]);
  }else{walk(1410,875);walk(1425,875);world.interact();tick(2.5);s.camera={x:300,y:440,zoom:2};}
  world.toast(name==='title'?'COOKING / Roast the catch over the fire.':'LAKE FISHING / Quiet water, hungry fish.');
 }
 if(name==='night'){const z=.57;s.camera={x:820+(s.player.x-1390)*.76*z,y:415+(s.player.y-964)*.57*z,zoom:z};}
 return {screen:name==='title'?'title':'play'};
}
