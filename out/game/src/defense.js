// Shared wall footprints and tiers keep collision, recipes and damage visuals consistent.
export const WALL_HP={wall:30,stonewall:80};
export const isWall=s=>Object.hasOwn(WALL_HP,s.kind);
export function wallAt(structures,x,y,r=15){return structures.find(s=>isWall(s)&&Math.abs(x-s.x)<38+r&&Math.abs(y-s.y)<13+r);}
