// Bounded, deterministic visual particles use their own seed, never the ecology RNG.
function random(s){s.fxSeed=(Math.imul(s.fxSeed,1664525)+1013904223)>>>0;return s.fxSeed/4294967296;}
export function burst(s,x,y,kind,count=12) {
  for(let i=0;i<count;i++) {
    const a=random(s)*Math.PI*2,speed=15+random(s)*80,life=.4+random(s)*.65;
    s.effects.push({x,y,vx:Math.cos(a)*speed,vy:Math.sin(a)*speed-35,life,max:life,kind,size:2+random(s)*4});
  }
  if(s.effects.length>240)s.effects.splice(0,s.effects.length-240);
}
export function stepParticles(s,dt) {
  s.fxClock+=dt;
  if(s.fxClock>=.08) {
    s.fxClock=0;
    for(const fire of s.structures) if(fire.kind==='campfire'&&fire.lit&&!s.raining&&Math.hypot(fire.x-s.player.x,fire.y-s.player.y)<1000)burst(s,fire.x,fire.y-70,'ember',1);
    if(s.raining)for(let i=0;i<3;i++)burst(s,s.player.x+(random(s)-.5)*1300,s.player.y+(random(s)-.5)*600,'splash',1);
  }
  for(const p of s.effects) {p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=(p.kind==='ember'?-45:110)*dt;}
  s.effects=s.effects.filter(p=>p.life>0);
}
export function drawParticles(c,s,project) {
  for(const p of s.effects) {
    const pos=project(p.x,p.y,s);c.globalAlpha=Math.min(1,p.life/p.max*1.7);
    if(p.kind==='splash'){c.strokeStyle='#c0e2ed';c.lineWidth=1.5;c.beginPath();c.ellipse(pos.x,pos.y,p.size*2,p.size*.4,0,0,Math.PI*2);c.stroke();}
    else {c.fillStyle=p.kind==='ember'?'#ffd780':p.kind==='leaf'?'#bed886':p.kind==='hit'?'#ffe6aa':p.kind==='rubble'?'#b2b9ac':'#e8bb75';c.save();c.translate(pos.x,pos.y);c.rotate(p.life*4);c.fillRect(-p.size/2,-p.size/2,p.size,p.size*.65);c.restore();}
  }c.globalAlpha=1;
}
