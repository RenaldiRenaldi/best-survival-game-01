// Shared wall footprints and tiers keep collision, recipes and damage visuals consistent.
export const WALL_HP={wall:30,stonewall:80,concrete:150};
export const isWall=s=>Object.hasOwn(WALL_HP,s.kind);
export function wallAt(structures,x,y,r=15,player=false){return structures.find(s=>isWall(s)&&!(player&&s.gate)&&Math.abs(x-s.x)<(s.vertical?18:s.kind==='concrete'?35:38)+r&&Math.abs(y-s.y)<(s.vertical?35:s.kind==='concrete'?18:13)+r);}
