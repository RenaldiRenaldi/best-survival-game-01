import {perimeter,aliveVillagers} from './village.js';
export const QUESTS=[
  {name:'Gather 10 wood',goal:10,value:s=>s.stats.wood},
  {name:'Build a campfire',goal:1,value:s=>s.structures.filter(x=>x.kind==='campfire').length},
  {name:'Catch 3 fish',goal:3,value:s=>s.stats.fish},
  {name:'Roast a fish',goal:1,value:s=>s.stats.roasted},
  {name:'Survive night 1',goal:1,value:s=>s.dawns},
  {name:'Protect the villagers',goal:5,value:s=>aliveVillagers(s)},
  {name:'Concrete wall ring',goal:50,value:s=>wallRing(s)},
  {name:'Survive 3 days',goal:1,value:s=>s.elapsed>=360&&s.won?1:0},
  {name:'Slay the Alpha Wolf',goal:1,value:s=>s.alphaDefeated?1:0},
  {name:'Slay the Demon King',goal:1,value:s=>s.demonDefeated?1:0},
  {name:'Hunt 3 deer',goal:3,value:s=>s.stats.deer},
  {name:'Hunt 2 boars',goal:2,value:s=>s.stats.boar},
];
export function wallRing(s){
  return perimeter().filter(p=>s.structures.some(w=>w.kind==='concrete'&&w.hp>0&&Math.abs(w.x-p.x)<2&&Math.abs(w.y-p.y)<2&&!!w.vertical===p.vertical)).length;
}
export function questRows(s){return QUESTS.map((q,i)=>({name:q.name,value:Math.min(q.goal,q.value(s)),goal:q.goal,done:s.questDone[i]}));}
export function updateQuests(s,onComplete){QUESTS.forEach((q,i)=>{if(!s.questDone[i]&&(i!==5||s.over&&s.won)&&q.value(s)>=q.goal){s.questDone[i]=true;s.score+=35;onComplete(q);}});}
