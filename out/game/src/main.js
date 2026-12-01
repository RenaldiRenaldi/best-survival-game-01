import { STEP, ITEMS, RECIPES } from './config.js';
import { TOOLS } from './progression.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer, screenToWorld } from './render.js';
import { stageShot } from './shots.js';
import { createAudio } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number.parseInt(params.get('seed') || '7', 10) || 7;
const world = createWorld(seed);
const audio = createAudio();
let audioUnlockGesture=false;
function unlockAudio(){if(audio.status.context==='locked')audioUnlockGesture=true;audio.start(world.state).catch(()=>{});}
window.addEventListener('pointerdown',unlockAudio);
window.addEventListener('keydown',unlockAudio);
const canvas = document.getElementById('game');
const renderer = createRenderer(canvas);
const status = document.getElementById('status');
let screen = 'title';

if (params.has('shot')) {
  const scene = stageShot(params.get('shot'), world);
  screen = scene.screen;
  renderer.draw(world.state, screen);
  requestAnimationFrame(() => { renderer.draw(world.state, screen); window.__shotReady = true; });
} else {
  const input = createInput(canvas);
  let last = performance.now(), accumulator = 0;
  function start() { world.reset(); screen = 'play'; status.textContent = 'Survive Emberwild. Gather with E, build with B.'; }
  function handleActions() {
    for (const action of input.takeActions()) {
      const firstAudioGesture=audioUnlockGesture;audioUnlockGesture=false;
      if(action.code==='KeyM' || (action.type==='click' && action.x<278 && action.y>84 && action.y<120)) {if(!firstAudioGesture)audio.toggle();continue;}
      if (screen === 'title') { if (action.type === 'click' || action.code === 'Space' || action.code === 'Enter') start(); continue; }
      if (screen === 'over') { if (action.code === 'KeyR' || action.code === 'Enter') start(); continue; }
      if(world.state.pendingDraft){
        if(/^Digit[1-3]$/.test(action.code||''))world.chooseUpgrade(Number(action.code.slice(-1))-1);
        if(action.type==='click'&&action.x>=938&&action.x<=1240&&action.y>=305&&action.y<590)world.chooseUpgrade(Math.floor((action.y-305)/95));
        if(!world.state.pendingDraft)screen='play';continue;
      }
      if (action.code === 'Escape' && (world.state.placing || world.state.buildOpen)) { world.state.placing = null; world.state.buildOpen = false; continue; }
      if (action.code === 'KeyP' || action.code === 'Escape') { screen = screen === 'paused' ? 'play' : 'paused'; continue; }
      if (screen === 'paused') continue;
      if (action.code === 'KeyE') world.interact(action.shift);
      if (action.code === 'KeyB') { world.state.buildOpen = !world.state.buildOpen; world.state.placing = null; }
      if(action.code==='Tab'&&world.state.buildOpen){world.state.craftTab=world.state.craftTab==='camp'?'tools':'camp';continue;}
      if((action.code==='BracketRight'||action.code==='BracketLeft')&&world.state.buildOpen){world.state.craftPage=(world.state.craftPage+(action.code==='BracketRight'?1:2))%3;world.state.craftTab='camp';continue;}
      if (/^Digit[1-7]$/.test(action.code || '')) {
        const index = Number(action.code.slice(-1)) - 1;
        if (world.state.buildOpen && index < 4) {if(world.state.craftTab==='tools')world.craft(TOOLS[index].kind);else {const r=RECIPES[world.state.craftPage*4+index];if(r)world.chooseBuild(r.kind);}}
        else { world.state.selected = index; world.eat(ITEMS[index]); }
      }
      if (action.type === 'click') {
        const { x, y } = action;
        if (y >= 642 && y <= 704 && x >= 280 && x < 840) {
          const slot = Math.floor((x - 280) / 80);
          if (slot < ITEMS.length) { world.state.selected = slot; world.eat(ITEMS[slot]); }
        } else if (x > 1100 && y > 642) { world.state.buildOpen = !world.state.buildOpen; world.state.placing = null; }
        else if (world.state.buildOpen && x > 925 && x < 1250 && y >= 281 && y < 609) {
          const index = Math.floor((y - 281) / 82);
          if (index < 4) {if(world.state.craftTab==='tools')world.craft(TOOLS[index].kind);else {const r=RECIPES[world.state.craftPage*4+index];if(r)world.chooseBuild(r.kind);}}
        } else if(world.state.buildOpen&&x>925&&x<1250&&y>=214&&y<281){if(x>1170){world.state.craftPage=(world.state.craftPage+1)%3;world.state.craftTab='camp';}else world.state.craftTab=world.state.craftTab==='camp'?'tools':'camp';
        } else if (world.state.placing) {
          const point = screenToWorld(x, y, world.state); world.place(point.x, point.y);
        } else {
          const point = screenToWorld(x, y, world.state);
          const enemy = [...world.state.wolves,...world.state.boars].find(w => Math.hypot(w.x-point.x,w.y-point.y)<85 && Math.hypot(w.x-world.state.player.x,w.y-world.state.player.y)<(world.state.tools.spear?150:92));
          const r = world.nearestResource();
          if (enemy) world.attack();
          else if (r && Math.hypot(point.x - r.x, point.y - r.y) < 90) clickGather = .8;
          else if (!world.interact()) world.attack();
        }
      }
    }
  }
  let clickGather = 0;
  document.addEventListener('visibilitychange', () => { if (document.hidden && screen === 'play') screen = 'paused'; });
  function frame(now) {
    accumulator += Math.min(.15, (now - last) / 1000); last = now;
    handleActions();
    if (screen === 'play') {
      world.state.pointer = screenToWorld(input.pointer.x, input.pointer.y, world.state);
      while (accumulator >= STEP) {
        const controls = input.direction();
        controls.gather ||= clickGather > 0; clickGather -= STEP;
        world.step(STEP, controls); accumulator -= STEP;
        if(world.state.pendingDraft){screen='draft';break;}
        if (world.state.over) { screen = 'over'; status.textContent = world.state.won ? 'Three days survived! Press R to play again.' : 'Your journey ended. Press R to restart.'; break; }
      }
    } else accumulator = 0;
    renderer.draw(world.state, screen);
    audio.update(world.state,screen==='play');world.state.audioOn=audio.status.context==='running'&&!audio.muted;
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
window.__emberwild = { world, audio, get screen() { return screen; } };
