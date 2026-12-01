import { STEP, distance, nightAmount } from './config.js';

// Replay ordinary walking, gathering, crafting, fishing and cooking; no injected inventory or entities.
export function stageShot(name, world) {
  world.reset();world.chooseHero(name==='night'?'knight':'warrior');world.chooseJob(name==='night'?'builder':'woodcutter');
  const s=world.state;
  function tick(seconds,input={}) {for(let n=0;n<Math.ceil(seconds/STEP);n++) {
    if(s.pendingDraft){const choices=s.pendingDraft.choices;world.chooseUpgrade(choices.findIndex(id=>id!=='axe'&&id!=='speed'));}
    world.step(STEP,input);
  }}
  function walk(x,y) {
    for(let n=0;n<1800&&distance(s.player,{x,y})>3;n++) world.step(STEP,{x:x-s.player.x,y:y-s.player.y});
    if(distance(s.player,{x,y})>8) throw Error(`Replay path blocked: ${s.player.x},${s.player.y} → ${x},${y}`);
  }
  function gather(id,count) {
    const r=s.resources[id];walk(r.x+(r.kind==='tree'?60:r.kind==='iron'?54:-54),r.y+14);
    const before=r.stock;
    for(let n=0;n<count*60+100&&r.stock>before-count;n++) world.step(STEP,{gather:true});
    if(r.stock!==before-count) throw Error('Replay gathering failed');
  }
  function build(kind,x,y) {if(!world.chooseBuild(kind)||!world.place(x,y))throw Error('Replay build failed: '+kind);}
  gather(0,24);gather(2,name==='build'?16:8);gather(3,4);
  if(name==='build'||name==='night'){walk(1240,930);walk(1390,790);gather(4,name==='night'?24:12);walk(1390,790);}
  if(name==='night')gather(10,1);
  walk(1240,930);if(name==='night')walk(1390,850);build('campfire',name==='night'?1450:1280,name==='night'?780:950);if(name==='night'){walk(1240,850);build('tent',1300,750);build('lantern',1270,900);}else build('tent',1160,885);
  tick(.3,{x:0,y:1});
  if(name==='build') {
    walk(1200,900);build('wall',1160,745);build('stonewall',1330,815);
    build('wall',1160,1025);walk(1120,925);build('wall',1020,885);
    walk(1240,970);walk(1390,1110);walk(1390,930);tick(.35);s.buildOpen=true;
    if(!world.craft('stoneaxe'))throw Error('Replay tool crafting failed');
    s.craftTab='tools';tick(.12);
    world.toast('BUILD YOUR REFUGE / 11 camp recipes · 4 forged tools. Wall ring + fire = refuge.');
  } else if(name==='night') {
    // Survive two nights under the actual shelter and select actual dawn upgrades.
    walk(1300,750);
    while(s.time<310.5&&!s.over)tick(STEP);
    if(s.over)throw Error('Replay failed to reach the final night');
    // Harvest the intact left pine through the same gathering input as ordinary play.
    // Frame its complete crown and the campsite, with the pack behind the survivor.
    walk(1168,1046);
    while(s.time<314.25&&!s.over)tick(STEP);
    s.camera={x:490,y:538,zoom:.7};
    tick(.76,{gather:true});
    if(s.target?.id!==1 || s.target.stock!==23 || !s.wolves.some(w=>w.alpha) || !s.raining || s.player.attack>0) throw Error('Replay tree chopping failed');
    world.toast('FIREWOOD / Chop the standing pine. Rain killed the campfire.');
  } else if(name==='title') {
    s.titleView = true;
    walk(1390,930); world.interact(); tick(7.35);
    walk(1360,930); world.interact(); tick(3.2);world.interact();tick(1.2);
    if (!s.cooking) throw Error('Replay cooking failed');
    world.toast('COOKING / Roast the catch. Keep the embers alive.');
  } else {
    walk(1390,930);
    world.interact();tick(7.35);
    world.toast('THE LAST LIGHT / Fresh fish. A warm fire. A home.');
  }
  if(name!=='night')s.camera={x:name==='build'?640:665,y:name==='title'?490:480,zoom:name==='day'?.7:.65};
  return {screen:name==='title'?'title':'play'};
}
