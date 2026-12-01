import {isWall} from './defense.js';
// Ten persistent milestones, measured from real actions rather than inventory snapshots.
export const QUESTS=[
  {name:'Gather 10 wood',goal:10,value:s=>s.stats.wood},
  {name:'Build a campfire',goal:1,value:s=>s.structures.filter(x=>x.kind==='campfire').length},
  {name:'Catch 3 fish',goal:3,value:s=>s.stats.fish},
  {name:'Roast a fish',goal:1,value:s=>s.stats.roasted},
  {name:'Survive night 1',goal:1,value:s=>s.dawns},
  {name:'Slay 5 wolves',goal:5,value:s=>s.kills},
  {name:'Build a wall ring',goal:4,value:s=>wallRing(s)},
  {name:'Survive 3 days',goal:1,value:s=>s.elapsed>=360&&s.won?1:0},
  {name:'Slay the Alpha Wolf',goal:1,value:s=>s.alphaDefeated?1:0},
  {name:'Slay the Demon King',goal:1,value:s=>s.demonDefeated?1:0},
];
export function wallRing(s){
  const home=s.structures.find(x=>x.kind==='tent');if(!home)return 0;
  const sectors=new Set();
  for(const w of s.structures.filter(isWall)){
    const dx=w.x-home.x,dy=w.y-home.y,d=Math.hypot(dx,dy);
    if(d>=65&&d<=240)sectors.add((Math.round(Math.atan2(dy,dx)/(Math.PI/2))+4)%4);
  }
  return sectors.size;
}
export function questRows(s){return QUESTS.map((q,i)=>({name:q.name,value:Math.min(q.goal,q.value(s)),goal:q.goal,done:s.questDone[i]}));}
export function updateQuests(s,onComplete){QUESTS.forEach((q,i)=>{if(!s.questDone[i]&&q.value(s)>=q.goal){s.questDone[i]=true;s.score+=35;onComplete(q);}});}
