import {burst} from './particles.js';

// World events drive audio and feedback together; the renderer never awards damage.
export function signal(s,type,data={}) {
  s.events.push({id:++s.eventSerial,type,...data});if(s.events.length>96)s.events.shift();
  const x=data.x??s.player.x,y=data.y??s.player.y;
  if(type==='bite'){s.feel.shake=.3;s.feel.flash=.22;burst(s,x,y-40,'hit',18);s.stats.streak=0;}
  if(type==='hit'){s.feel.shake=.1;burst(s,x,y-30,'hit',14);}
  if(type==='chop'){burst(s,x,y-85,'leaf',10);burst(s,x,y-65,'chip',16);}
  if(type==='build'||type==='upgrade'||type==='quest')burst(s,x,y-25,'ember',24);
  if(type==='fish'||type==='cook')burst(s,x,y-40,'chip',10);
}
export function banner(s,title,detail=''){s.feel.banner={title,detail,life:4};}
export function stepFeel(s,dt) {
  s.feel.shake=Math.max(0,s.feel.shake-dt);s.feel.flash=Math.max(0,s.feel.flash-dt);
  if(s.feel.banner)s.feel.banner.life-=dt;
}
export function shakeOffset(s){return {x:Math.sin(s.elapsed*137)*s.feel.shake*15,y:Math.cos(s.elapsed*163)*s.feel.shake*11};}
