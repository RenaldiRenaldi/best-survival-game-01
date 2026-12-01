// Class and profession numbers are shared by simulation, selection cards and HUD.
export const HEROES = [
  {id:'archer',name:'Archer',hp:70,damage:2,range:220,speed:1,wood:.8,armor:1,warmth:1,cooldown:.48,ability:'ARROW · 220 reach',detail:'70 HP · 2 damage · speed 1× · chop 0.8×',color:'#93bc65'},
  {id:'knight',name:'Knight',hp:140,damage:2,range:92,speed:.85,wood:1,armor:.75,warmth:1,cooldown:.48,ability:'ARMOR · 25% less damage',detail:'140 HP · 2 damage · speed 0.85×',color:'#d4e0df'},
  {id:'wizard',name:'Wizard',hp:70,damage:2,range:150,speed:1,wood:.85,armor:1,warmth:.5,cooldown:.48,ability:'AREA · 120 blast radius',detail:'70 HP · 2 damage · half chill · chop 0.85×',color:'#b59cdd'},
  {id:'warrior',name:'Warrior',hp:110,damage:2,range:100,speed:1.05,wood:1,armor:1,warmth:1,cooldown:.35,ability:'QUICK BLADE · 0.35s swings',detail:'110 HP · 2 damage · speed 1.05×',color:'#f0b17d'},
  {id:'assassin',name:'Assassin',hp:60,damage:1,range:92,speed:1.35,wood:1,armor:1,warmth:1,cooldown:.48,ability:'CRITICAL · 25% for 3× damage',detail:'60 HP · 1 damage · speed 1.35×',color:'#bec0d0'},
];
export const JOBS = [
  {id:'woodcutter',name:'Woodcutter',detail:'Chop 1.5× · every 5th chop +1 wood'},
  {id:'fisher',name:'Fisher',detail:'Bite time 0.6× · every 3rd catch +1 fish'},
  {id:'hunter',name:'Hunter',detail:'Damage 1.25× · wolves/boars +1 meat'},
  {id:'cook',name:'Cook',detail:'Roast in 2s · cooked food +25% hunger'},
  {id:'builder',name:'Builder',detail:'Camp costs 0.75× · rounded up'},
  {id:'blacksmith',name:'Blacksmith',detail:'Tool costs 0.75× · mine iron 1.5×'},
];
export function hero(s){return HEROES.find(h=>h.id===s.hero)||HEROES[3];}
export function job(s){return JOBS.find(j=>j.id===s.job)||JOBS[0];}
export function costs(s,cost,tools=false){const discount=s.job===(tools?'blacksmith':'builder')?.75:1;return Object.fromEntries(Object.entries(cost).map(([k,v])=>[k,Math.max(1,Math.ceil(v*discount))]));}
export function attackRange(s){return Math.max(hero(s).range,s.tools.spear?150:0);}
export function attackDamage(s,critical=false){return (hero(s).damage+(s.tools.spear?1:0))*(s.job==='hunter'?1.25:1)*(critical?3:1);}
export function damageScale(s){return hero(s).armor*Math.pow(.75,s.upgrades.hide);}
export function woodRate(s){return hero(s).wood*(s.job==='woodcutter'?1.5:1);}
