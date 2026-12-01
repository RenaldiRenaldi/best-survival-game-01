import {WORLD,clamp} from './config.js';
export const MAP={x:29,y:450,width:208,height:114};
export function mapPoint(p,box=MAP){return {x:box.x+clamp(p.x/WORLD.width,0,1)*box.width,y:box.y+clamp(p.y/WORLD.height,0,1)*box.height};}
export function fireColor(s,f){return f.lit&&!s.raining?'#ffad47':'#839497';}
