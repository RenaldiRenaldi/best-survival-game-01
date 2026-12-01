import { STEP, distance, nightAmount } from './config.js';

// Replay ordinary walking, gathering, crafting, fishing and cooking; no injected inventory or entities.
export function stageShot(name, world) {
  world.reset();
  const s=world.state;
  function tick(seconds,input={}) {for(let n=0;n<Math.ceil(seconds/STEP);n++) world.step(STEP,input);}
  function walk(x,y) {
    for(let n=0;n<1800&&distance(s.player,{x,y})>3;n++) world.step(STEP,{x:x-s.player.x,y:y-s.player.y});
    if(distance(s.player,{x,y})>8) throw Error('Replay path blocked');
  }
  function gather(id,count) {
    const r=s.resources[id];walk(r.x+(r.kind==='tree'?60:-54),r.y+14);
    const before=s.gathered;
    for(let n=0;n<count*60+100&&s.gathered<before+count;n++) world.step(STEP,{gather:true});
    if(s.gathered!==before+count) throw Error('Replay gathering failed');
  }
  function build(kind,x,y) {if(!world.chooseBuild(kind)||!world.place(x,y))throw Error('Replay build failed: '+kind);}
  gather(0,24);gather(2,8);gather(3,4);
  walk(1240,930);build('campfire',1280,950);build('tent',1160,885);
  tick(.3,{x:0,y:1});
  if(name==='build') {
    build('wall',1285,795);walk(1390,1110);walk(1390,930);tick(.35);s.buildOpen=true;
    world.toast('BUILD YOUR REFUGE / A tent, a fire, a place to stay.');
  } else if(name==='night') {
    walk(1330,930);
    // Harvest the intact left pine through the same gathering input as ordinary play.
    // Frame its complete crown and the campsite, with the pack behind the survivor.
    walk(1330,1110);walk(1168,1110);
    while((nightAmount(s.time)<.98 || !s.raining)&&!s.over)tick(STEP);
    walk(1168,1046);
    s.camera={x:415,y:555};
    tick(.76,{gather:true});
    if(s.target?.id!==1 || s.target.stock!==23 || s.wolves.length!==3 || !s.raining) throw Error('Replay tree chopping failed');
    world.toast('FIREWOOD / Chop the standing pine. Rain killed the campfire.');
  } else if(name==='title') {
    s.titleView = true;
    walk(1390,930); world.interact(); tick(2.65);
    walk(1360,930); world.interact(); tick(1.2);
    if (!s.cooking) throw Error('Replay cooking failed');
    world.toast('COOKING / Roast the catch. Keep the embers alive.');
  } else {
    walk(1390,930);
    world.interact();tick(2.65);
    world.toast('THE LAST LIGHT / Fresh fish. A warm fire. A home.');
  }
  return {screen:name==='title'?'title':'play'};
}
