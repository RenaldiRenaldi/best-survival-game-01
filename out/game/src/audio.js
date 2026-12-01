// Every sound is synthesized here: no samples, downloads, music files or autoplay.
export function createAudio() {
  let ctx, master, rain, fire, muted=false, lastEvent=0, lastElapsed=0, nextNote=0, note=0, nextGrowl=0;
  const stats={effects:0,notes:0,started:false};
  function tone(hz,duration=.15,volume=.08,type='sine',end=hz,delay=0) {
    if(!ctx || muted) return;
    const start=ctx.currentTime+delay, osc=ctx.createOscillator(), gain=ctx.createGain();
    osc.type=type;osc.frequency.setValueAtTime(hz,start);osc.frequency.exponentialRampToValueAtTime(Math.max(15,end),start+duration);
    gain.gain.setValueAtTime(.001,start);gain.gain.linearRampToValueAtTime(volume,start+.012);gain.gain.exponentialRampToValueAtTime(.001,start+duration);
    osc.connect(gain);gain.connect(master);osc.start(start);osc.stop(start+duration+.02);
  }
  function noise(cutoff) {
    const buffer=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate), data=buffer.getChannelData(0);
    let seed=7281;for(let i=0;i<data.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;data[i]=seed/2147483648-1;}
    const source=ctx.createBufferSource(), filter=ctx.createBiquadFilter(), gain=ctx.createGain();
    source.buffer=buffer;source.loop=true;filter.type='lowpass';filter.frequency.value=cutoff;gain.gain.value=0;
    source.connect(filter);filter.connect(gain);gain.connect(master);source.start();return gain;
  }
  async function start(state) {
    if(!ctx) {
      const Audio=globalThis.AudioContext || globalThis.webkitAudioContext;
      if(!Audio) return false;
      ctx=new Audio();master=ctx.createGain();master.gain.value=muted?0:.32;master.connect(ctx.destination);
      rain=noise(1700);fire=noise(430);nextNote=ctx.currentTime;lastEvent=state?.eventSerial??0;stats.started=true;
    }
    if(ctx.state==='suspended') await ctx.resume();
    return ctx.state==='running';
  }
  function effect(type) {
    if(!ctx || muted) return;stats.effects++;
    if(type==='chop') {tone(150,.1,.2,'triangle',52);tone(1450,.045,.08,'sawtooth',330);}
    else if(type==='gather') {tone(650,.09,.1,'triangle',900);tone(1100,.1,.05,'sine',800,.06);}
    else if(type==='build') {[220,330,440].forEach((n,i)=>tone(n,.18,.11,'triangle',n,i*.07));}
    else if(type==='eat' || type==='cook') {tone(350,.08,.1,'triangle',180);tone(520,.14,.07,'sine',720,.08);}
    else if(type==='growl' || type==='alpha') {tone(type==='alpha'?49:75,.65,.15,'sawtooth',35);tone(93,.5,.06,'triangle',48);}
    else if(type==='bite') {tone(96,.23,.24,'sawtooth',28);tone(780,.09,.08,'square',160);}
    else if(type==='arrow')tone(1300,.12,.08,'triangle',250);
    else if(type==='magic'){tone(250,.4,.08,'sine',1200);tone(530,.35,.06,'triangle',900);}
    else if(type==='slam'){tone(80,.5,.22,'sawtooth',20);}
    else if(type==='wallbreak'){tone(110,.45,.18,'sawtooth',25);tone(550,.2,.08,'triangle',65);}
    else if(type==='wallhit')tone(130,.12,.12,'triangle',55);
    else if(type==='hit') tone(190,.12,.16,'triangle',45);
    else if(type==='upgrade' || type==='quest') [392,494,587].forEach((n,i)=>tone(n,.5,.08,'sine',n,i*.1));
    else if(type==='fish') {tone(750,.12,.09,'sine',1200);tone(1000,.15,.08,'sine',1500,.12);}
    else if(type==='rain') tone(330,.45,.025,'triangle',165);
  }
  function update(state,playing=true) {
    if(!ctx) return;
    master.gain.setTargetAtTime(muted||!playing?0:.32,ctx.currentTime,.08);
    if(state.elapsed<lastElapsed) {lastEvent=0;note=0;nextNote=ctx.currentTime;}lastElapsed=state.elapsed;
    for(const e of state.events) if(e.id>lastEvent) {if(playing)effect(e.type);lastEvent=e.id;}
    rain.gain.setTargetAtTime(playing&&state.raining?.13:0,ctx.currentTime,.35);
    const nearby=state.structures.some(s=>s.kind==='campfire'&&s.lit&&!state.raining&&Math.hypot(s.x-state.player.x,s.y-state.player.y)<260);
    fire.gain.setTargetAtTime(playing&&nearby?.11:0,ctx.currentTime,.15);
    if(!playing||muted) {nextNote=ctx.currentTime+.1;return;}
    if(nearby && Math.sin(state.elapsed*17)>.97) tone(100+Math.sin(state.elapsed)*30,.025,.025,'triangle',55);
    if(state.wolves.length && ctx.currentTime>nextGrowl) {effect('growl');nextGrowl=ctx.currentTime+5;}
    if(ctx.currentTime>=nextNote) {
      const melody=[196,246.94,293.66,369.99,293.66,246.94,220,164.81];
      const hz=melody[note++%melody.length];tone(hz,1.8,.035,'sine');tone(hz/2,2.3,.025,'triangle');
      nextNote=ctx.currentTime+.9;stats.notes++;
    }
  }
  function toggle(){muted=!muted;return muted;}
  return {start,update,toggle,get muted(){return muted;},get status(){return {...stats,context:ctx?.state??'locked',muted};}};
}
