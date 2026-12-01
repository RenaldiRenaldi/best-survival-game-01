import {STEP,distance} from './config.js';
// Day/build/title replay real walking, gathering, crafting, fishing and cooking.
// Night additionally arranges the requested deterministic defense encounter after
// surviving two actual nights: all combat, arrows, wall damage and rain stay live.
export function stageShot(name,world){
 world.reset();world.chooseHero(name==='night'?'knight':'warrior');world.chooseJob(name==='night'?'builder':'woodcutter');const s=world.state;
 function tick(seconds,input={}){for(let n=0;n<Math.ceil(seconds/STEP);n++){if(s.pendingDraft)world.chooseUpgrade(s.pendingDraft.choices.findIndex(id=>id!=='axe'&&id!=='speed'));world.step(STEP,input);}}
 function walk(x,y){for(let n=0;n<2200&&distance(s.player,{x,y})>3;n++){if(s.pendingDraft)world.chooseUpgrade(0);world.step(STEP,{x:x-s.player.x,y:y-s.player.y});}if(distance(s.player,{x,y})>8)throw Error(`Replay path blocked ${s.player.x},${s.player.y} → ${x},${y}`);}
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
 }else if(name==='build'){
  walk(1280,964);walk(1410,964);walk(1410,1210);build('concrete',1460,1320);if(!world.craft('stoneaxe'))throw Error('Stone Axe replay');s.buildOpen=true;s.craftTab='camp';s.craftPage=1;tick(1.9);world.toast('CONCRETE / 150 HP · E repairs for 2 wood + 2 stone.');
 }else{
  walk(1280,964);walk(1410,964);walk(1410,930);world.interact();tick(7.35);
  if(name==='title'){walk(1410,964);walk(1280,964);walk(1160,1010);world.interact();tick(3.2);world.interact();tick(1.2);if(!s.cooking)throw Error('Cooking replay');s.titleView=true;}
  world.toast(name==='title'?'COOKING / Roast the catch for the village.':'FISHING / Bring supper home to the village.');
 }
 // Identical wide world framing; HUD and build menu leave the settlement visible.
 const z=name==='title'?.52:.57,cx=name==='build'?760:820,cy=name==='title'?450:415;
 s.camera={x:cx+(s.player.x-1390)*.76*z,y:cy+(s.player.y-964)*.57*z,zoom:z};
 return {screen:name==='title'?'title':'play'};
}
