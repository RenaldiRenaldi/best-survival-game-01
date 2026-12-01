import {woodRate} from './heroes.js';
// Dawn choices alter different systems; upgrades and forged tools multiply together.
export const UPGRADES=[
  {id:'axe',name:'Sharper Axe',detail:'+50% chop speed',icon:'AXE'},
  {id:'hide',name:'Thick Hide',detail:'−25% wolf damage',icon:'HIDE'},
  {id:'pockets',name:'Deep Pockets',detail:'+3 supply slots · 36 units',icon:'PACK'},
  {id:'warm',name:'Warm Blood',detail:'Rain chill drains 50% slower',icon:'HEAT'},
  {id:'fish',name:'Keen Eye',detail:'Fish bite 35% faster',icon:'FISH'},
  {id:'speed',name:'Swift Boots',detail:'+15% movement speed',icon:'BOOT'},
];
export const TOOLS=[
  {kind:'stoneaxe',name:'Stone Axe',cost:{wood:4,stone:3},detail:'+50% all gathering',requires:null},
  {kind:'ironaxe',name:'Iron Axe',cost:{wood:6,stone:5,iron:4},detail:'+100% all gathering',requires:'stoneaxe'},
  {kind:'spear',name:'Hunting Spear',cost:{wood:5,stone:3},detail:'150 reach · +1 hero damage',requires:null},
  {kind:'cloak',name:'Warm Cloak',cost:{pelt:1,wood:2},detail:'Rain warmth immunity',requires:'alpha'},
];
export function dawnChoices(seed,day){
  const pool=[...UPGRADES];let r=(seed+day*197)>>>0;
  for(let i=pool.length-1;i>0;i--){r=(Math.imul(r,1664525)+1013904223)>>>0;const j=r%(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];}
  return pool.slice(0,3).map(u=>u.id);
}
export function toolName(s){return s.tools.ironaxe?'IRON AXE':s.tools.stoneaxe?'STONE AXE':'WOOD AXE';}
export function gatherSpeed(s,kind){return (s.tools.ironaxe?2:s.tools.stoneaxe?1.5:1)*(kind==='tree'?(1+s.upgrades.axe*.5)*woodRate(s):kind==='iron'&&s.job==='blacksmith'?1.5:1);}
export function packUsed(s){return ['wood','stone','berries','meat','fish','iron','pelt'].reduce((n,k)=>n+s.inventory[k],s.roastFish+s.driedBerries);}
export function packCapacity(s){return (7+s.upgrades.pockets*3)*12;}
export function hasRoom(s){return packUsed(s)<packCapacity(s);}
