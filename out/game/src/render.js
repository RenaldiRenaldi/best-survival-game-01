import {isWall,WALL_HP} from './defense.js';
import {MAP,mapPoint,fireColor} from './minimap.js';
import {drawHero,drawMonster} from './sprites.js';
import {HEROES,JOBS,hero,job,costs} from './heroes.js';
import { WIDTH, HEIGHT, CYCLE, ITEMS, RECIPES, HOME, distance, nightAmount, clamp } from './config.js';
import { drawParticles } from './particles.js';
import { shakeOffset } from './feel.js';
import { UPGRADES, TOOLS, toolName, packUsed, packCapacity } from './progression.js';
import { questRows } from './quests.js';

// A fixed logical viewport keeps every label and button readable on any desktop window.
export function worldToScreen(x,y,s){
  const z=s.camera?.zoom??.85,ox=s.camera?.x??625,oy=s.camera?.y??450;
  const p={x:ox+(x-s.player.x)*.76*z,y:oy+(y-s.player.y)*.57*z};
  return s.sceneRender?{x:640+(p.x-640)/z,y:423+(p.y-423)/z}:p;
}
export function screenToWorld(x,y,s){
  const z=s.camera?.zoom??.85;
  return {x:(x-(s.camera?.x??625))/(.76*z)+s.player.x,y:(y-(s.camera?.y??450))/(.57*z)+s.player.y};
}

/** All art is original canvas geometry: woodland layers, creatures, firelight and interface. */
export function createRenderer(canvas) {
  const c = canvas.getContext('2d', { alpha: false });
  canvas.width = WIDTH; canvas.height = HEIGHT;
  const shade = document.createElement('canvas'); shade.width = WIDTH; shade.height = HEIGHT;
  const light = shade.getContext('2d');
  const gold = '#f0c77e', cream = '#f4ecd7', muted = '#b1c3b2';

  function path(points, fill, stroke, width = 2) {
    c.beginPath(); c.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) c.lineTo(points[i][0], points[i][1]);
    c.closePath(); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function ellipse(x, y, rx, ry, fill, stroke, width = 2) {
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width; c.stroke(); }
  }
  function line(x, y, ex, ey, color, width = 2) {
    c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.stroke();
  }
  function text(value, x, y, size = 16, color = cream, align = 'left', weight = '500', family = 'sans-serif') {
    c.font = `${weight} ${size}px ${family}`; c.fillStyle = color; c.textAlign = align; c.textBaseline = 'alphabetic'; c.fillText(value, x, y);
  }
  function panel(x, y, w, h, fill = 'rgba(13,30,31,.91)', border = 'rgba(204,220,173,.23)', radius = 12) {
    c.beginPath(); c.roundRect(x, y, w, h, radius); c.fillStyle = fill; c.fill();
    c.strokeStyle = border; c.lineWidth = 1; c.stroke();
  }
  function glow(x, y, radius, color) {
    const gradient = c.createRadialGradient(x, y, 0, x, y, radius);
    gradient.addColorStop(0, color); gradient.addColorStop(1, 'rgba(255,167,60,0)');
    c.fillStyle = gradient; c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }
  function sky(state, night) {
    const g = c.createLinearGradient(0, 0, 0, 220);
    g.addColorStop(0, night > .5 ? '#111d3a' : '#624c82');
    g.addColorStop(.52, night > .5 ? '#253251' : '#da8799');
    g.addColorStop(1, night > .5 ? '#39415b' : '#ffbc70');
    c.fillStyle = g; c.fillRect(0, 0, WIDTH, HEIGHT);
    if (night > .1) {
      for (let i = 0; i < 125; i++) {
        const x = (i * 137.508 + 35) % WIDTH, y = 8 + ((i * 47.93) % 155);
        c.globalAlpha = night * (.35 + .65 * Math.abs(Math.sin(i + state.elapsed * .7)));
        ellipse(x, y, i % 7 === 0 ? 1.9 : 1, i % 7 === 0 ? 1.9 : 1, '#eef6f4');
        if (i % 13 === 0) { line(x - 4, y, x + 4, y, '#d7e9df', .7); line(x, y - 4, x, y + 4, '#d7e9df', .7); }
      }
      c.globalAlpha = 1;
    }
    const phase = (state.time % CYCLE) / CYCLE;
    const celestial = night > .5 ? clamp((phase - .6) / .4, 0, 1) : clamp(phase / .6, 0, 1);
    const x = state.titleView ? 1040 : night > .5 ? 350 : 660, y = state.titleView ? 164 : night > .5 ? 125 : 187;
    glow(x, y, 90, night > .5 ? 'rgba(198,222,239,.16)' : 'rgba(255,223,137,.38)');
    if (night > .5) {
      ellipse(x, y, 23, 23, '#e1e6d3'); ellipse(x + 10, y - 9, 20, 20, '#333653');
      ellipse(x - 10, y + 7, 3, 3, '#afbabc');
    } else {
      for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6 + state.elapsed * .025; line(x + Math.cos(a) * 29, y + Math.sin(a) * 29, x + Math.cos(a) * 36, y + Math.sin(a) * 36, '#f9d990', 2); }
      glow(x, y, 185, 'rgba(255,184,86,.45)'); ellipse(x, y, 64, 64, '#ffd08a');
      c.globalAlpha = .32;
      for (let i = 0; i < 7; i++) {
        const cx = ((i * 225 + state.elapsed * 4) % 1500) - 100, cy = 108 + (i % 3) * 14;
        ellipse(cx, cy, 52, 10, '#fff6db'); ellipse(cx - 21, cy - 7, 25, 13, '#fff6db');
      }
      c.globalAlpha = 1;
    }
    for (let layer = 0; layer < 3; layer++) {
      const points = [[0, 230]];
      for (let i = 0; i <= 20; i++) points.push([i * 70, 165 + layer * 16 - Math.sin(i * .64 + layer * 1.7) * (25 - layer * 5)]);
      points.push([1280, 245]);
      path(points, night > .5 ? ['#3d405c', '#2b3c49', '#203d3d'][layer] : ['#9b7580', '#876c77', '#5b6559'][layer]);
    }
    if(state.raining) { c.fillStyle='rgba(35,48,67,.72)';c.fillRect(0,0,1280,204);for(let i=0;i<13;i++)ellipse(i*110,135+Math.sin(i)*18,100,25,'rgba(53,67,84,.68)'); }
    if (state.titleView) {
      for (let layer=0;layer<3;layer++) {
        const points=[[0,224]];
        for(let i=0;i<=12;i++) points.push([i*115, 155+layer*22-(i%2 ? 42+Math.sin(i*2+layer)*28 : 0)]);
        points.push([1280,224]); path(points,['#a58ba6','#77677f','#3c465c'][layer]);
      }
    }
  }
  function ground(state) {
    const g = c.createLinearGradient(0, 190, 0, 720); g.addColorStop(0, '#b7ad6b'); g.addColorStop(1, '#6f8b4e');
    c.fillStyle = g; c.fillRect(0, 204, WIDTH, 516);
    // Broad washes and seeded tufts make the forest floor feel illustrated rather than tiled.
    for (let i = 0; i < 150; i++) {
      const wx = (i * 193.7) % 2400, wy = (i * 349.1) % 1800;
      const p = worldToScreen(wx, wy, state);
      if (p.y < 155 || p.y > 760 || p.x < -200 || p.x > 1450) continue;
      ellipse(p.x, p.y, 45 + i % 55, 12 + i % 19, i % 2 ? 'rgba(180,187,99,.12)' : 'rgba(25,87,57,.12)');
    }
    const home = worldToScreen(HOME.x, HOME.y, state);
    ellipse(home.x, home.y + 12, 170, 108, 'rgba(191,169,103,.24)');
    c.save(); c.lineCap = 'round';
    c.beginPath(); c.moveTo(home.x - 850, home.y + 260); c.bezierCurveTo(home.x - 190, home.y - 20, home.x + 50, home.y + 105, home.x + 700, home.y - 220);
    c.strokeStyle = 'rgba(197,174,113,.28)'; c.lineWidth = 43; c.stroke();
    c.strokeStyle = 'rgba(208,186,127,.16)'; c.lineWidth = 26; c.stroke(); c.restore();
    for (const d of state.decor) {
      const p = worldToScreen(d.x, d.y, state);
      if (p.x < -10 || p.x > 1290 || p.y < 205 || p.y > 730) continue;
      if (d.kind === 'soil') { ellipse(p.x, p.y, 10 + d.size, 3, 'rgba(154,112,63,.18)'); }
      else if (d.kind === 'leaf') { ellipse(p.x, p.y, 4, 1.8, d.r < .5 ? '#c8a55c' : '#9d754b'); }
      else if (d.kind === 'pebble') { ellipse(p.x, p.y, 2.5, 1.7, '#9caa8a'); }
      else if (d.kind === 'flower') {
        line(p.x, p.y, p.x + 1, p.y - 7, '#55723c', 1);
        const color = d.r < .4 ? '#e2d99c' : d.r < .7 ? '#c4b1ca' : '#ecc09b';
        ellipse(p.x, p.y - 7, 2.5, 2.2, color); ellipse(p.x + 3, p.y - 6, 2, 2, color);
      } else {
        const color = d.r < .5 ? 'rgba(188,201,115,.48)' : 'rgba(40,89,53,.48)';
        line(p.x - 3, p.y - d.size, p.x, p.y, color, 1.4); line(p.x, p.y, p.x + 4, p.y - d.size * .8, color, 1.4);
      }
    }
  }
  function pond(state) {
    const p = worldToScreen(state.pond.x, state.pond.y, state), rx = state.pond.rx * .76, ry = state.pond.ry * .57;
    ellipse(p.x, p.y, rx + 16, ry + 12, '#729164');
    ellipse(p.x, p.y, rx + 8, ry + 6, '#b2ae78');
    const g = c.createLinearGradient(p.x, p.y - ry, p.x, p.y + ry); g.addColorStop(0, '#397d81'); g.addColorStop(1, '#6eada0');
    ellipse(p.x, p.y, rx, ry, g, '#548f85', 4);
    for (let i = 0; i < 22; i++) {
      const xx = Math.sin(i * 2.4 + state.elapsed * .2) * rx * .72;
      const yy = Math.cos(i * 1.7) * ry * .78;
      line(p.x + xx, p.y + yy, p.x + xx + 12 + i % 20, p.y + yy, 'rgba(196,227,192,.4)', 1.5);
    }
    for (let i = 0; i < 7; i++) {
      const a = i * .7;
      const x = p.x + Math.cos(a) * rx * .86, y = p.y + Math.sin(a) * ry * .83;
      ellipse(x, y, 11, 5, '#4d8054'); line(x, y, x + 10, y - 2, '#9cad68', 1);
      if (i % 3 === 0) ellipse(x + 2, y - 3, 4, 3, '#e5c2be');
    }
    for (let i = 0; i < 13; i++) {
      const a = i * 2.2, x = p.x + Math.cos(a) * (rx + 5), y = p.y + Math.sin(a) * (ry + 5);
      line(x, y, x - 4, y - 18 - i % 9, '#4c713c', 2); line(x + 3, y, x + 9, y - 16, '#71854a', 2);
    }
  }
  function tree(resource, x, y, elapsed) {
    const tip = resource.variant < .4 ? 157 : resource.variant < .72 ? 164 : 167.14;
    c.save(); c.translate(x, y); c.scale(1.28, 420 / tip);
    if (resource.shake > 0) c.rotate(Math.sin(elapsed * 45) * .035);
    if (resource.stock <= 0) {
      ellipse(0, 0, 20, 8, '#4b5634'); c.fillStyle = '#715335'; c.fillRect(-12, -15, 24, 16); ellipse(0, -15, 12, 5, '#bd985d'); c.restore(); return;
    }
    ellipse(-52, 14, 105, 12, 'rgba(43,47,36,.19)');
    path([[-11, 0], [-7, -80], [7, -80], [13, 0], [2, -4]], '#735638', '#3f4d32');
    line(-1, -4, -3, -67, '#a17a45', 3);
    if (resource.variant < .4) {
      path([[-59, -47], [-32, -80], [-43, -81], [-20, -111], [-25, -114], [0, -157], [28, -114], [22, -111], [46, -79], [34, -80], [60, -47], [27, -49], [20, -41], [-11, -47], [-32, -41]], '#285e45', '#224c3b', 2.5);
      path([[-50, -49], [-17, -88], [0, -146], [3, -98], [22, -67], [13, -71], [27, -48], [-4, -55], [-23, -49]], '#3d7950');
      path([[-31, -85], [-7, -112], [0, -151], [6, -118], [26, -88], [4, -95]], '#588d59');
      line(-24, -61, -4, -78, '#71965a', 2); line(-10, -103, -2, -117, '#8aaa68', 2);
    } else if (resource.variant < .72) {
      path([[-48,-64],[-36,-116],[-18,-146],[2,-164],[28,-139],[48,-92],[35,-59]], '#829256', '#3e6042', 3);
      path([[2,-161],[8,-80],[35,-59],[48,-92],[28,-139]], '#5f7948');
      line(0,-4,0,-117,'#c29a60',5); line(0,-77,-22,-104,'#90683e',5);
    } else {
      line(-3, -55, -28, -86, '#735638', 8); line(0, -62, 30, -96, '#735638', 7);
      const clusters = [[-28, -91, 34], [26, -97, 38], [-7, -125, 40], [-2, -90, 42], [4, -145, 27]];
      for (let i = 0; i < clusters.length; i++) {
        const [xx, yy, r] = clusters[i]; ellipse(xx, yy, r, r * .82, ['#356643', '#457b49', '#54884c', '#52834a', '#729750'][i], '#38633e', 1);
      }
      for (let i = 0; i < 17; i++) ellipse(Math.sin(i * 3) * 39, -103 + Math.cos(i * 4) * 35, 4, 2, 'rgba(180,193,103,.28)');
    }
    c.restore();
  }
  function rock(resource, x, y) {
    ellipse(x + 7, y + 3, 33, 10, 'rgba(29,55,42,.24)');
    if (resource.stock <= 0) { ellipse(x, y, 13, 5, '#879183'); return; }
    path([[x - 30, y - 1], [x - 23, y - 26], [x - 5, y - 38], [x + 19, y - 29], [x + 32, y - 4], [x + 18, y + 6], [x - 15, y + 6]], '#8b9d96', '#4b655e', 2.5);
    path([[x - 23, y - 26], [x - 5, y - 38], [x + 19, y - 29], [x + 5, y - 17]], '#bfcbc0');
    path([[x + 5, y - 17], [x + 19, y - 29], [x + 32, y - 4], [x + 18, y + 6]], '#6d8681');
    line(x - 17, y - 14, x - 5, y - 18, '#d0d3bb', 2);
    if(resource.kind==='iron'&&resource.stock>0){for(const [dx,dy]of[[-12,-17],[9,-25],[18,-7]])path([[x+dx-4,y+dy-7],[x+dx+8,y+dy-3],[x+dx,y+dy+6]],'#a2d5de','#365c6a',2);}
  }
  function bush(resource, x, y) {
    ellipse(x, y + 1, 33, 11, 'rgba(28,63,35,.23)');
    for (let i = 0; i < 5; i++) ellipse(x + Math.sin(i * 2.4) * 19, y - 12 + Math.cos(i * 2) * 8, 18, 16, i % 2 ? '#467b49' : '#356344', '#315b3c', 1);
    if (resource.stock > 0) for (let i = 0; i < 9; i++) { const xx = x + Math.sin(i * 4.5) * 25, yy = y - 12 + Math.cos(i * 3) * 14; ellipse(xx, yy, 4, 4, '#cf6d70', '#783f50', 1); ellipse(xx - 1, yy - 1, 1.3, 1.3, '#ffd1a5'); }
  }
  function fire(x, y, time, scale = 1, lit = true) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    ellipse(0, 2, 37, 15, 'rgba(32,41,28,.3)');
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ellipse(Math.cos(a) * 29, Math.sin(a) * 11, 8, 6, i % 2 ? '#9ca494' : '#75887c', '#4d6359', 1.5); }
    line(-19, 1, 18, -11, '#664832', 10); line(-17, -11, 18, 2, '#a06e3e', 9);
    if (!lit) { ellipse(3,-24,11,5,'rgba(180,194,202,.15)'); c.restore(); return; }
    glow(0, -21, 68, 'rgba(255,185,77,.3)');
    const flicker = Math.sin(time * 13) * 4;
    path([[-19, -9], [-21, -26], [-13, -43], [-9, -28], [3, -66 - flicker], [11, -45], [9, -34], [18, -43], [24, -22], [16, -8], [0, -3]], '#e77a32');
    path([[-12, -10], [-12, -26], [-5, -41], [-2, -26], [7, -46 + flicker], [13, -22], [10, -9], [0, -6]], '#ffc45b');
    path([[-5, -10], [-3, -27], [3, -34], [8, -19], [5, -8]], '#fff0ae');
    for (let i = 0; i < 7; i++) {
      const t = (time * .5 + i * .137) % 1;
      ellipse(Math.sin(i * 4 + time) * 20, -25 - t * 75, 1.6, 2.2, `rgba(255,212,122,${1 - t})`);
    }
    for (let i = 0; i < 4; i++) ellipse(8 + Math.sin(i * 2 + time) * 10, -73 - i * 17, 8 + i * 3, 5 + i * 3, 'rgba(212,205,174,.08)');
    c.restore();
  }
  function wall(x,y,s={kind:'wall'}) {
    c.save();c.translate(x,y);c.scale(1,2.35);x=0;y=0;
    const ratio=(s.hp??WALL_HP[s.kind])/WALL_HP[s.kind];
    if(s.kind==='stonewall'){
      for(let row=0;row<4;row++)for(let col=0;col<3;col++){const xx=-40+col*28+(row%2)*3;panel(xx,-14-row*14,27,13,ratio<.34?'#68767a':ratio<.67?'#899596':'#b5c0ba','#44585a',2);}
    }else{
    ellipse(x + 5, y + 5, 48, 12, 'rgba(29,49,31,.25)');
    for (let i = 0; i < 6; i++) {
      const xx = x - 36 + i * 13;
      path([[xx, y], [xx, y - 48], [xx + 6, y - 59 - i % 2 * 4], [xx + 12, y - 48], [xx + 12, y]], i % 2 ? '#a17a49' : '#ba8f54', '#624f35', 2);
      line(xx + 4, y - 8, xx + 4, y - 40, '#d2a56b', 1.4);
    }
    line(x - 40, y - 14, x + 42, y - 14, '#715337', 6); line(x - 40, y - 36, x + 42, y - 36, '#715337', 5);
    for (const xx of [-28, 28]) { line(x + xx - 2, y - 42, x + xx + 2, y - 30, '#d9bf7e', 2); line(x + xx + 2, y - 42, x + xx - 2, y - 30, '#d9bf7e', 2); }
    }
    if(ratio<.67){line(-22,-54,-12,-32,'#303c37',3);line(-12,-32,-24,-18,'#303c37',3);}
    if(ratio<.34){line(21,-53,8,-37,'#26332f',4);line(8,-37,24,-9,'#26332f',4);}
    c.restore();
  }
  function tent(x, y) {
    ellipse(x-35,y+15,137,22,'rgba(42,44,32,.23)');
    path([[x-105,y],[x-26,y-113],[x+56,y-103],[x+113,y],[x+7,y+9]], '#dba56b','#453c32',4);
    path([[x-26,y-113],[x+7,y+9],[x+113,y],[x+56,y-103]],'#bb7650','#684735',3);
    path([[x-26,y-113],[x+7,y+9],[x-77,y+2]],'#ffe0a0','#755039',3);
    path([[x-26,y-87],[x-2,y+3],[x-58,y]],'#354448','#8e6847',3);
    line(x-26,y-119,x-26,y+10,'#ead1a0',4);
    line(x-26,y-111,x-126,y+16,'#e4ce9b',1.5); line(x+56,y-103,x+135,y+10,'#e4ce9b',1.5);
    line(x+110,y-8,x+110,y-82,'#4e4535',4);
    panel(x+100,y-78,21,27,'#f8c96d','#67513a',4); glow(x+110,y-66,80,'rgba(255,191,91,.25)');
  }
  function utility(s,x,y){
    ellipse(x,y+4,40,11,'rgba(27,43,30,.25)');
    if(s.kind==='snare'){
      ellipse(x,y,24,10,'rgba(0,0,0,0)','#ceb27a',3);line(x+20,y,x+25,y-41,'#876944',5);line(x+25,y-41,x-10,y-32,'#dabd80',2);line(x-10,y-32,x-10,y,'#d6c59e',1.5);if(s.ready)icon('meat',x,y-18,.6);
    }else if(s.kind==='spike'){
      for(let i=0;i<5;i++)path([[x-35+i*15,y+2],[x-29+i*15,y-(s.charges===0?11:32)],[x-22+i*15,y+3]],'#c99e61','#554a34',2);
      line(x-37,y,x+38,y,'#6a5136',5);text(`${s.charges??3} / 3`,x,y+22,11,gold,'center');
    }else if(s.kind==='rack'){
      line(x-30,y,x-24,y-65,'#755939',6);line(x+30,y,x+24,y-65,'#755939',6);line(x-29,y-61,x+28,y-61,'#d5b881',4);
      for(let i=0;i<4;i++){line(x-18+i*12,y-60,x-18+i*12,y-31,'#c6ae7b',1);ellipse(x-18+i*12,y-30,5,7,s.ready?'#d7a565':'#b97e72','#6a493e',1);}
      if(s.timer>0||s.ready)text(s.ready?'DRIED FOOD':'DRYING',x,y-79,11,gold,'center','800');
    }else if(s.kind==='chest'){
      path([[x-33,y],[x-33,y-32],[x+28,y-32],[x+35,y-23],[x+35,y],[x-33,y]],'#966f42','#4a4533',2);path([[x-33,y-32],[x-24,y-42],[x+35,y-42],[x+28,y-32]],'#c19b63','#4a4533',2);line(x-18,y-39,x-18,y,'#d3b780',4);line(x+17,y-38,x+17,y,'#d3b780',4);panel(x-5,y-24,11,13,'#e3ca8a','#615337',2);
      if(s.storage)text(`${Object.values(s.storage).reduce((a,b)=>a+b,0)} STORED`,x,y-55,10,gold,'center');
    }else if(s.kind==='workbench'){
      line(x-29,y,x-25,y-43,'#73563a',7);line(x+29,y,x+25,y-43,'#73563a',7);path([[x-41,y-42],[x-27,y-55],[x+37,y-55],[x+42,y-42]],'#c6a16c','#5b4934',2);line(x-40,y-40,x+40,y-40,'#86613c',8);path([[x-10,y-55],[x-12,y-72],[x+17,y-72],[x+23,y-63],[x+8,y-61],[x+8,y-55]],'#96aeb0','#415655',2);text('WORKBENCH',x,y-84,11,gold,'center','800');
    }
  }
  function boar(b,state){
    const p=worldToScreen(b.x,b.y,state);const visible=worldToScreen(b.x,b.y,{...state,sceneRender:false});if(visible.y<230||visible.y>620)return;
    if(b.mode==='windup'){line(p.x,p.y,p.x+b.vx*150,p.y+b.vy*100,'rgba(242,136,98,.65)',13);text('CHARGE!',p.x,p.y-70,13,'#ffbd90','center','800');}
    c.save();c.translate(p.x,p.y);c.scale(b.facing,1);ellipse(0,4,42,11,'rgba(28,29,29,.3)');for(const x of [-23,-10,16,28])line(x,-15,x+Math.sin(b.phase+x)*3,2,'#453d36',7);ellipse(0,-24,38,23,'#8c7057','#483f36',3);path([[-28,-36],[-18,-53],[-10,-40],[0,-53],[7,-40],[20,-35]],'#554a3e');ellipse(33,-24,20,17,'#a08365','#483f36',2);ellipse(49,-23,11,10,'#cf9590','#483f36',2);path([[30,-37],[28,-54],[41,-42]],'#675140','#483f36',2);c.beginPath();c.moveTo(40,-16);c.quadraticCurveTo(53,-1,55,-30);c.strokeStyle='#fff4d8';c.lineWidth=5;c.stroke();c.beginPath();c.moveTo(49,-15);c.quadraticCurveTo(61,-6,62,-29);c.lineWidth=3;c.stroke();ellipse(39,-30,2,2,'#291f1a');c.restore();
  }
  function fishing(state) {
    if (!state.fishing) return;
    const p = worldToScreen(state.player.x,state.player.y,state);
    const bx=p.x+165, by=p.y-18;
    c.beginPath(); c.moveTo(p.x+26,p.y-30); c.quadraticCurveTo(p.x+105,p.y-202,p.x+177,p.y-126);
    c.strokeStyle='#382d29';c.lineWidth=7;c.stroke();c.strokeStyle='#e9be7c';c.lineWidth=3;c.stroke();
    c.beginPath();c.moveTo(p.x+177,p.y-126);c.quadraticCurveTo(bx+27,by-65,bx,by);c.strokeStyle='#fff0cf';c.lineWidth=1.5;c.stroke();
    for(let i=0;i<4;i++) ellipse(bx,by+3,18+i*15+(state.elapsed*10)%12,4+i*4,'rgba(0,0,0,0)',`rgba(227,244,207,${.7-i*.13})`,1.8);
    line(bx,by-14,bx,by+3,'#fff2d2',4);ellipse(bx,by-8,4,6,'#e5684c');
    const fy=by-58-Math.sin(state.fishing.timer*3)*15;
    c.save(); c.translate(bx+48,fy); c.rotate(-.5);icon('fish',0,0,1.4);c.restore();
    for(let i=0;i<5;i++) ellipse(bx+30+i*12,by-20-Math.sin(i)*21,2,4,'#c5e8da');
  }
  function cooking(state) {
    if (!state.cooking) return;
    const p = worldToScreen(state.player.x,state.player.y,state);
    const f = worldToScreen(state.cooking.fire.x,state.cooking.fire.y,state);
    const side = f.x < p.x ? -1 : 1;
    const fx = f.x, fy = f.y - 88;
    // A held skewer crosses a whole fish directly above the flame tips.
    line(p.x+side*26,p.y-30,fx+side*29,fy-8,'#352b25',6);
    line(p.x+side*26,p.y-31,fx+side*29,fy-9,'#e0ac68',2.5);
    c.save();c.translate(fx,fy);c.rotate(side*.18);
    ellipse(0,0,25,11,'#dca362','#573c2c',2.5);
    path([[-21,0],[-37,-13],[-35,12]],'#ba7447','#573c2c',2);
    path([[-8,-10],[1,-18],[9,-10]],'#c88049','#573c2c',1.5);
    ellipse(16,-3,2.5,2.5,'#2e302b');
    for (let i=0;i<3;i++) line(-12+i*9,-5,-16+i*9,5,'#85502f',2);
    line(-8,6,8,6,'#f5d299',2);c.restore();
    for (let i=0;i<6;i++) {
      const t=(state.elapsed*.28+i/6)%1;
      ellipse(fx+Math.sin(t*5+i)*13,fy-18-t*103,6+t*13,4+t*8,`rgba(233,218,191,${(1-t)*.29})`);
    }
    glow(p.x+side*12,p.y-88,64,'rgba(255,167,62,.30)');
    glow(p.x+side*27,p.y-49,58,'rgba(255,185,77,.22)');
  }
  function axe(x, y, angle = 0) {
    c.save(); c.translate(x, y); c.rotate(angle);
    line(0, 14, 0, -21, '#b28a55', 5); line(-1, 13, -1, -20, '#e0bb7d', 1);
    path([[-2, -22], [8, -27], [19, -24], [17, -10], [8, -13], [-2, -14]], '#b8cfcc', '#384e4b', 2);
    line(18, -24, 17, -11, '#eef3df', 2);
    c.restore();
  }
  function player(state) {
    const p = state.player, pos = worldToScreen(p.x, p.y, state);
    const chopping=state.progress>0 && state.target?.kind==='tree' && state.target.stock>0;
    const facing=chopping?(state.target.x<p.x?-1:1):state.cooking?(state.cooking.fire.x<p.x?-1:1):p.facing;
    drawHero(c,state.hero,pos.x,pos.y,1.15,{facing,walk:p.walk,attack:p.attack,working:chopping||state.fishing||state.cooking||state.tools.spear,shield:p.shieldFlash>0});
    c.save();c.translate(pos.x,pos.y);c.scale(facing*1.15,1.15);
    if(state.tools.spear&&!chopping&&!state.fishing&&!state.cooking){line(24,8,33,-74,'#9b7848',5);path([[33,-87],[25,-68],[38,-66]],'#dce5db','#3d5554',2);}
    if(state.inventory.torch>0){line(-21,-18,-22,-42,'#6a4b32',5);if(!state.raining){glow(-23,-49,40,'rgba(255,179,65,.4)');path([[-29,-45],[-24,-63],[-17,-48],[-22,-41]],'#ffd577');}}
    if(state.tools.lantern){line(-20,-22,-27,-11,'#d6bb80',2);panel(-33,-12,15,20,'#efca78','#655638',3);glow(-26,-2,70,'rgba(255,202,114,.2)');}
    if(p.attack>0&&state.hero!=='archer'&&state.hero!=='wizard'){c.beginPath();c.arc(5,-27,55,-.7,1.2);c.strokeStyle='rgba(255,232,171,.7)';c.lineWidth=4;c.stroke();}
    if(p.shieldFlash>0){ellipse(-20,-30,19,28,'rgba(193,235,255,.5)','#e1fbff',2);}
    c.restore();
    if(chopping) {
      const t=worldToScreen(state.target.x,state.target.y,state);
      const side=t.x<pos.x?-1:1, hit={x:t.x-side*10,y:t.y-57};
      // Hands, haft and steel blade meet the upright trunk, not the forest floor.
      line(pos.x+side*26,pos.y-30,hit.x-side*37,hit.y+24,'#392f26',8);
      line(pos.x+side*26,pos.y-30,hit.x-side*37,hit.y+24,'#e0b776',4);
      line(hit.x-side*37,hit.y+24,hit.x-side*8,hit.y-3,'#d8b477',6);
      path([[hit.x-side*15,hit.y-12],[hit.x,hit.y-14],[hit.x+side*3,hit.y+9],[hit.x-side*13,hit.y+6]],'#e3ede2','#384e4b',2);
      path([[t.x-side*13,hit.y-9],[t.x+side*7,hit.y],[t.x-side*13,hit.y+9]],'#f2c386','#60472f',2);
      for(let i=0;i<9;i++) {
        const a=i*.75+state.elapsed*2,r=18+(i%3)*11;
        const x=hit.x-side*(18+Math.abs(Math.cos(a))*r),y=hit.y+Math.sin(a)*r;
        path([[x-4,y-2],[x+5,y],[x,y+4]],i%2?'#ffe5ad':'#d99d53');
      }
    }
  }
  function footprints(state) {
    for(const f of state.footprints) {
      const p=worldToScreen(f.x,f.y,state);
      c.save();c.translate(p.x,p.y);c.rotate(f.angle);c.globalAlpha=Math.min(.7,f.life/4);
      ellipse(0,0,2.3,3.5,'rgba(73,57,41,.72)');ellipse(3.5,2,1.2,1.8,'rgba(218,187,133,.72)');
      c.restore();
    }
  }
  function wildlife(a,state) {
    const p=worldToScreen(a.x,a.y,state);
    c.save();c.translate(p.x,p.y);c.scale(a.facing,1);
    if(a.kind==='deer') {
      ellipse(0,3,37,9,'rgba(25,40,29,.24)');
      for(const [x,offset] of [[-23,0],[-13,1],[16,1],[26,0]]) line(x,-24,x+Math.sin(a.phase+offset)*4,1,'#644c37',5);
      ellipse(0,-33,35,20,'#bf8c56','#594535',2.5);ellipse(-22,-31,9,11,'#ecd3a0');
      path([[15,-37],[22,-70],[37,-67],[33,-30]],'#c79b65','#594535',2.5);
      ellipse(34,-72,17,11,'#d8ad77','#594535',2);
      ellipse(22,-83,12,5,'#c69e70','#594535');ellipse(42,-82,10,5,'#c69e70','#594535');
      ellipse(45,-72,2,2,'#292f28');ellipse(50,-68,3,3,'#493d30');
      for(const x of [25,38]) {line(x,-81,x-5,-107,'#60472e',3);line(x-3,-94,x-13,-102,'#60472e',3);line(x-5,-103,x+2,-112,'#60472e',3);}
    } else {
      ellipse(0,3,21,6,'rgba(25,40,29,.23)');
      ellipse(0,-11,19,13,'#d7c6ad','#635c50',2);ellipse(-17,-12,6,6,'#f3ead5');
      ellipse(14,-22,11,10,'#e8d9bf','#635c50',2);
      ellipse(10,-40,4,15,'#e8d9bf','#635c50',2);ellipse(21,-39,4,14,'#e8d9bf','#635c50',2);
      line(10,-49,11,-35,'#d89996',2);line(21,-48,21,-35,'#d89996',2);
      ellipse(19,-24,2,2,'#30372e');ellipse(25,-19,2,2,'#a47b70');
      ellipse(10,0,10,4,'#eaddc6','#635c50',1);
    }
    c.restore();
  }
  function rain(state) {
    if(!state.raining) return;
    c.fillStyle='rgba(47,71,91,.14)';c.fillRect(0,204,1280,430);
    const tents=state.structures.filter(s=>s.kind==='tent').map(s=>worldToScreen(s.x,s.y,state));
    const covered=(x,y)=>tents.some(t=>x>t.x-108&&x<t.x+115&&y>t.y-120&&y<t.y+10);
    for(let i=0;i<190;i++) {
      const x=(i*137.51+state.elapsed*115)%1320-20,y=125+(i*73.7+state.elapsed*480)%510;
      if(!covered(x,y)&&!covered(x-9,y+23)&&!covered(x-4,y+12))line(x,y,x-9,y+23,'rgba(195,222,237,.57)',1.5);
    }
    for(let i=0;i<65;i++) {
      const x=(i*173.71)%1280,y=235+(i*83.3)%389,t=(state.elapsed*2+i*.17)%1;
      if(!covered(x,y)) {ellipse(x,y,3+t*9,1+t*3,'rgba(0,0,0,0)',`rgba(202,230,239,${(1-t)*.65})`,1);if(t<.4){line(x-3,y-2,x-6,y-6,'#b4d0d7',1);line(x+3,y-2,x+6,y-6,'#b4d0d7',1);}}
    }
  }
  function wolf(w, state) {
    const p = worldToScreen(w.x, w.y, state);
    c.save(); c.translate(p.x, p.y); c.scale(w.facing*(w.alpha?1.6:1),w.alpha?1.6:1);
    ellipse(0, 4, 32, 9, 'rgba(14,31,31,.4)');
    const fur = w.hurt > 0 ? '#efd3bd' : w.alpha?'#bbc7d0':'#809492', dark = w.alpha?'#384450':'#344e54';
    const stride = Math.sin(w.phase) * 5;
    line(-17, -10, -20 - stride, 2, dark, 6); line(15, -10, 19 + stride, 2, dark, 6);
    line(-7, -10, -4 + stride, 2, '#a6aca0', 5); line(22, -12, 25 - stride, 1, '#a6aca0', 5);
    path([[-23, -20], [-41, -32], [-34, -16], [-19, -9]], dark, '#243d43', 2);
    ellipse(0, -19, 28, 16, fur, '#293f45', 2.5);
    path([[-25, -23], [-10, -36], [-3, -31], [7, -35], [18, -27], [28, -17], [-1, -15]], '#526e74');
    path([[15, -20], [15, -40], [21, -50], [27, -39], [34, -47], [38, -28], [49, -22], [47, -15], [31, -10]], fur, '#293f45', 2.5);
    path([[19, -40], [21, -46], [25, -38]], '#cab0a0');
    path([[32, -35], [35, -42], [36, -32]], '#cab0a0');
    path([[28, -21], [47, -19], [42, -12], [30, -11]], '#bfc3ac');
    ellipse(47, -20, 3.5, 3, '#21353e');
    line(32, -14, 44, -14, '#253a40', 2); line(39, -14, 39, -10, '#f4e9c8', 2);
    glow(32, -29, 13, 'rgba(255,193,70,.34)'); ellipse(32, -29, 3.5, 2.5, '#ffce55'); ellipse(33, -29, 1, 2, '#243840');
    c.restore();
    if(w.alpha){text('ALPHA',p.x,p.y-91,13,'#ffddad','center','800');}
    else if (w.health < 3) { panel(p.x - 22, p.y - 64, 44, 6, '#293b3e', '#768b78', 3); c.fillStyle = '#e4a47c'; c.fillRect(p.x - 20, p.y - 62, 40 * w.health / 3, 2); }
  }
  function lighting(state, night) {
    if (night > 0) {
      light.clearRect(0, 0, WIDTH, HEIGHT);
      light.globalCompositeOperation = 'source-over';
      light.fillStyle = `rgba(3,8,25,${night * .56})`; light.fillRect(0, 0, WIDTH, HEIGHT);
      light.globalCompositeOperation = 'destination-out';
      function hole(x, y, radius, strength) {
        const g = light.createRadialGradient(x, y, 10, x, y, radius); g.addColorStop(0, `rgba(0,0,0,${strength})`); g.addColorStop(.4, `rgba(0,0,0,${strength * .85})`); g.addColorStop(1, 'rgba(0,0,0,0)');
        light.fillStyle = g; light.fillRect(x - radius, y - radius, radius * 2, radius * 2);
      }
      const p = worldToScreen(state.player.x, state.player.y, state);
      hole(p.x, p.y - 20, state.tools.lantern?145:state.inventory.torch&&!state.raining?110:100,state.tools.lantern||state.inventory.torch&&!state.raining?.8:.25);
      for (const s of state.structures) if (s.kind === 'campfire' && s.lit && !state.raining) { const pos = worldToScreen(s.x, s.y, state); hole(pos.x, pos.y - 15, 130 + Math.sin(state.elapsed * 13) * 5, .96); }
      c.drawImage(shade, 0, 0);
      for (const s of state.structures) if (s.kind === 'campfire' && s.lit && !state.raining) {
        const p = worldToScreen(s.x, s.y, state); glow(p.x, p.y - 30, 130 + Math.sin(state.elapsed * 13) * 5, 'rgba(255,174,76,.30)');
        for (let i = 0; i < 13; i++) {
          const x = p.x + Math.sin(i * 7.7 + state.elapsed * .3) * (80 + i * 7), y = p.y - 20 + Math.cos(i * 3.4 + state.elapsed * .6) * 62;
          glow(x, y, 9, 'rgba(242,232,129,.23)'); ellipse(x, y, 1.8, 1.8, '#e9dc89');
        }
      }
      // Eyes remain readable through the dark, at the true positions of hostile entities.
      for (const w of state.wolves) {
        const p = worldToScreen(w.x,w.y,state),scale=(state.camera?.zoom??.85)*(w.alpha?1.6:1),x=p.x+32*w.facing*scale,y=p.y-29*scale;
        glow(x,y,15*scale,'rgba(255,183,55,.45)');ellipse(x,y,3*scale,2*scale,'#ffdb6f');
      }
    }
    const vignette = c.createRadialGradient(640, 365, 230, 640, 365, 750);
    vignette.addColorStop(0, 'rgba(5,22,25,0)'); vignette.addColorStop(1, 'rgba(5,22,25,.18)');
    c.fillStyle = vignette; c.fillRect(0, 0, WIDTH, HEIGHT);
  }
  function icon(kind, x, y, scale = 1) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    if (kind === 'wood') {
      line(-13, 8, 10, -10, '#543f2b', 15); line(-13, 8, 10, -10, '#ae7c47', 11);
      ellipse(-13, 8, 7, 7, '#dfb475', '#715131', 2); ellipse(-13, 8, 3, 3, '#a87a46'); line(-4, -3, 8, -12, '#e0aa65', 2);
    } else if (kind === 'stone') rock({ stock: 1 }, 0, 15);
    else if (kind === 'berries') {
      path([[-2, -7], [-8, -18], [5, -16], [8, -6]], '#81a35c');
      ellipse(-8, 3, 8, 8, '#d27881', '#683f4e', 2); ellipse(7, 3, 8, 8, '#a95571', '#683f4e', 2); ellipse(0, -7, 8, 8, '#e08b88', '#683f4e', 2); ellipse(-2, -10, 2, 2, '#ffd4bc');
    } else if (kind === 'meat') {
      line(-12, 10, 12, -9, '#e9d7ad', 8); ellipse(8, -4, 13, 10, '#b16e5f', '#613c37', 2); ellipse(8, -5, 6, 5, '#e6b494');
    } else if (kind === 'torch') {
      line(-3, 14, 4, -10, '#ab7d46', 6); path([[-3, -6], [-7, -16], [1, -32], [8, -22], [12, -14], [6, -5]], '#eea84e'); path([[0, -8], [3, -22], [7, -12]], '#ffe399');
    } else if (kind === 'axe') axe(-4, 2, .5);
    else if (kind === 'fish') { ellipse(0,0,17,8,'#9fdfd6','#315a61',2);path([[-14,0],[-26,-9],[-26,9]],'#e9ba75','#315a61',2);ellipse(10,-2,2,2,'#183d44');line(-5,4,5,4,'#f6e6ae',2); }
    else if (kind === 'tent') { c.scale(.2,.2); tent(0,20); }
    else if (kind === 'campfire') fire(0, 12, 1, .5);
    else if (isWall({kind})) { c.scale(.4, .2); wall(0,20,{kind}); }
    else if(kind==='lantern'){panel(-11,-15,22,30,'#e5bf75','#655638',4);line(-7,-16,-5,-24,gold,2);line(-5,-24,7,-24,gold,2);}
    else if(['snare','spike','rack','chest','workbench'].includes(kind)){c.scale(.45,.45);utility({kind},0,8);}
    c.restore();
  }
  function bar(label, value, x, y, color, max=100) {
    text(label, x, y, 14, '#ecf5db', 'left', '800'); text(`${Math.ceil(value)} / ${max}`, x + 225, y, 19, cream, 'right', '800');
    panel(x, y + 9, 225, 18, '#182722', '#91a986', 7);
    const g = c.createLinearGradient(x, 0, x + 225, 0); g.addColorStop(0, color[0]); g.addColorStop(1, color[1]);
    c.beginPath(); c.roundRect(x + 2, y + 11, Math.max(0, 221 * value / max), 14, 5); c.fillStyle = g; c.fill();
  }
  function hud(state, night) {
    quests(state);
    panel(18,86,260,32);text(state.audioOn?'M  SOUND ON · SYNTH AMBIENCE':'M  SOUND · PRESS TO ENABLE',148,107,12,gold,'center','700');
    panel(18,12,260,59); text('EMBERWILD',34,39,25,cream,'left','500','Georgia'); text(`${hero(state).name.toUpperCase()} · ${job(state).name.toUpperCase()}`,35,58,15,gold,'left','800');drawHero(c,state.hero,252,61,.27);
    panel(290,12,524,59); bar('HEALTH',state.player.health,304,32,['#df5147','#ff9775'],state.player.maxHealth);bar('HUNGER',state.player.hunger,568,32,['#e68b2d','#ffdc72']);
    panel(826,12,218,59);text(state.elapsed>=CYCLE*3?'GOAL COMPLETE':'SURVIVE 3 DAYS',935,35,14,gold,'center','800');text(state.elapsed>=CYCLE*3?'Keep the fire burning':`Day ${Math.min(state.day,3)} / 3`,935,56,14,cream,'center');
    panel(1056,12,206,59);text(`Day ${state.day} · ${night>.5?'NIGHT':'DUSK'}`,1159,39,18,cream,'center');text(state.raining?'RAIN · CAMPFIRES OUT':night>.5?'KEEP THE FIRE BURNING':'THE LAST GOLDEN HOUR',1159,57,10,gold,'center');
    if(state.feel.banner?.life>0) {panel(320,79,640,49);text(state.feel.banner.title,640,99,18,gold,'center','800');text(state.feel.banner.detail,640,119,12,cream,'center');}
    else if(state.toastLife>0) { panel(320,86,640,32);text(state.toast,640,107,14,gold,'center'); }
    const sheltered=state.structures.some(s=>(s.kind==='tent'&&Math.abs(s.x-state.player.x)<100&&Math.abs(s.y-state.player.y)<60)||(!state.raining&&s.kind==='campfire'&&s.lit&&distance(s,state.player)<170));
    panel(22,582,250,42);text(sheltered?'SHELTERED':state.lightSafe?'LAST LIGHT · SAFE GROUND':'DARK GROUND · STAY ALERT',38,600,12,gold,'left','800');text(state.raining?`RAIN · Warmth ${Math.ceil(state.player.warmth)}% · ${sheltered?'under cover':'seek a tent'}`:sheltered?'Dry shelter · rest with E · slower hunger':'Light repels wolves · darkness chills',38,616,11,cream);
    if(state.wolves.length||state.monsters.length){panel(1010,90,250,46);text(state.monsters.length?`HORDE · ${state.monsters.length} MONSTERS`:`${state.wolves.length} WOLVES NEARBY`,1135,110,14,gold,'center','800');text(`${state.wolves.length} wolves · Space / click attack`,1135,128,12,cream,'center');}
    panel(18,636,1244,74,'rgba(12,29,30,.96)');text('SUPPLIES',36,660,12,gold,'left','800');text(`${state.inventory.wood} wood · ${state.inventory.stone} stone`,36,682,16,cream);text('1–7 select / eat',36,699,11,muted);
    ITEMS.forEach((item,i)=> {const x=280+i*80;panel(x,642,74,62,state.selected===i?'#405b4e':'#1b3432',state.selected===i?gold:'#425a4b',7);text(i+1,x+8,655,10,gold);icon(item,x+25,666,item==='stone'?.42:.65);text(state.inventory[item]+(item==='fish'?state.roastFish:item==='berries'?state.driedBerries:0),x+57,674,20,cream,'center','800');text(item==='fish'&&state.roastFish?'ROAST FISH':item==='berries'&&state.driedBerries?'DRIED':item.toUpperCase(),x+37,698,10,cream,'center','800');});
    text('E interact',946,661,13,cream);text('P pause',946,687,12,muted);panel(1100,646,145,52,'#dabb80','#efd79c',7);text('B  CRAFT',1172,679,18,'#18332d','center','800');
    panel(1010,144,250,62);text(toolName(state),1024,166,14,gold,'left','800');text(`Pack ${packUsed(state)}/${packCapacity(state)} · ${state.inventory.iron} iron · ${state.inventory.pelt} pelt`,1024,184,12,cream);text('B → TAB: FORGE TOOLS',1024,199,10,gold);
    const demon=state.monsters.find(m=>m.kind==='demon');
    if(demon){panel(440,185,405,44,'rgba(35,19,39,.96)','#e87b59');text('RAJA IBLIS — THE DEMON KING',455,202,13,'#ffd690','left','800');text(`${Number(demon.health.toFixed(2))}/30`,831,202,12,cream,'right');c.fillStyle='#4d2b42';c.fillRect(455,211,375,8);c.fillStyle='#f08b50';c.fillRect(455,211,375*Math.max(0,demon.health)/30,8);}
    const alpha=state.wolves.find(w=>w.alpha);
    if(alpha){panel(477,140,330,43,'rgba(28,23,32,.95)','#c99879');text('ALPHA WOLF · NIGHT 3',491,157,12,'#ffcca5','left','800');text(`${alpha.health} / 10`,794,157,12,cream,'right','800');c.fillStyle='#472e37';c.fillRect(491,165,302,7);c.fillStyle='#dc987f';c.fillRect(491,165,302*Math.max(0,alpha.health)/10,7);}
  }
  function quests(state,titleView=false){
    const rows=questRows(state),done=rows.filter(q=>q.done).length;
    const x=titleView?24:18,y=titleView?485:142,w=titleView?500:230;
    panel(x,y,w,titleView?208:272,'rgba(11,29,30,.94)','#687d69');text(`SURVIVAL JOURNAL  ${done} / 10`,x+14,y+24,13,gold,'left','800');
    rows.forEach((q,i)=>{const col=titleView?Math.floor(i/5):0,row=titleView?i%5:i,px=x+14+col*247,py=y+49+row*(titleView?30:24);text(q.done?'✓':'○',px,py,13,q.done?'#c8eca0':muted);text(q.name,px+19,py,titleView?13:15,q.done?'#d0e5b7':cream);text(`${q.value}/${q.goal}`,px+(titleView?226:202),py,12,gold,'right');});
  }
  function draft(state){
    panel(925,214,325,406,'rgba(12,30,32,.98)','#ddbd81',14);
    text(`DAWN ${state.pendingDraft.day} · PICK 1 OF 3`,942,246,18,gold,'left','800');text('TIME PAUSED · YOUR NEXT SURVIVAL EDGE',942,269,10,cream);
    state.pendingDraft.choices.forEach((id,i)=>{const u=UPGRADES.find(u=>u.id===id),y=305+i*95;panel(938,y,302,82,'#2b483e','#98ad83',9);text(`${i+1}`,955,y+29,18,gold,'left','800');text(u.name,983,y+28,20,cream,'left','600','Georgia');text(u.detail,955,y+53,12,gold);text('Click card or press '+(i+1),955,y+71,10,muted);});
  }
  function interaction(state) {
    for(const w of state.structures)if(isWall(w)&&w.hp<w.maxHp&&distance(w,state.player)<220){const p=worldToScreen(w.x,w.y,state);panel(p.x-39,p.y+12,78,22);text(`HP ${w.hp}/${w.maxHp}`,p.x,p.y+28,12,gold,'center','800');}
    const nearbyFire = state.structures.find(s=>s.kind==='campfire' && distance(s,state.player)<110);
    const canCook = nearbyFire && nearbyFire.lit && !state.raining && state.inventory.fish > 0 && !state.fishing;
    if (!state.buildOpen && !state.wolves.length && nearbyFire && (!nearbyFire.lit || state.raining)) {
      panel(445,582,365,42);text(state.raining?'RAIN · FIRE OUT · SEEK TENT COVER':'E / CLICK · RELIGHT THE CAMPFIRE',627,608,14,gold,'center','700');
    } else if (!state.buildOpen && !state.wolves.length && (state.cooking || canCook)) {
      panel(445,582,365,42);text(state.cooking?'COOKING · roasting fish over the fire':'E / CLICK · ROAST FISH AT THE FIRE',627,608,14,gold,'center','700');
    } else if (!state.buildOpen && !state.wolves.length && (state.fishing || distance(state.player,{x:state.pond.x-state.pond.rx-38,y:state.pond.y})<70)) {
      panel(445,582,365,42);text(state.fishing?'FISHING · wait for the bite…':'E / CLICK · FISH AT THE LAKE',627,608,15,gold,'center','700');
    }
    if (!canCook && !state.cooking && (!state.wolves.length || state.progress>0) && !state.fishing && state.target && !state.buildOpen && !state.placing) {
      const r = state.target, p = worldToScreen(r.x, r.y, state);
      c.beginPath(); c.ellipse(p.x, p.y + 4, r.kind === 'tree' ? 36 : 38, 15, 0, 0, Math.PI * 2); c.strokeStyle = '#ebd68f'; c.lineWidth = 2; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]);
      const label = r.kind === 'tree' ? 'CHOP TREE' : r.kind === 'rock' ? 'MINE STONE' : r.kind==='iron'?'MINE IRON':'PICK BERRIES';
      const x = state.camera?.x ?? 625, y = state.camera ? 590 : 475;
      panel(x - 95, y, 190, 41, 'rgba(14,33,29,.92)', '#a4ac73', 20);
      text('E', x - 64, y + 27, 19, gold, 'center', '700'); text(label, x - 43, y + 25, 12, cream, 'left', '700');
      if (state.progress > 0) {
        if(!state.camera) {c.beginPath(); c.arc(x, 391, 41, -Math.PI / 2, -Math.PI / 2 + state.progress / .72 * Math.PI * 2); c.strokeStyle = '#f2cf7a'; c.lineWidth = 4; c.stroke();text('GATHERING', x, y + 60, 10, gold, 'center', '700');}
      }
    }
    if (state.placing) {
      const p = worldToScreen(state.pointer.x, state.pointer.y, state);
      const anchor=worldToScreen(state.player.x,state.player.y,state),zoom=state.camera?.zoom??.85;
      c.beginPath(); c.ellipse(anchor.x,anchor.y,180*.76*zoom,180*.57*zoom,0,0,Math.PI*2); c.setLineDash([7, 8]); c.strokeStyle = 'rgba(247,224,149,.6)'; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
      c.save();c.translate(p.x,p.y);c.scale(zoom,zoom);c.translate(-p.x,-p.y);c.globalAlpha = .6;
      if (state.placing === 'campfire') fire(p.x, p.y, state.elapsed, 1, !state.raining);
      else if (state.placing === 'tent') tent(p.x,p.y);
      else if (isWall({kind:state.placing})) wall(p.x,p.y,{kind:state.placing});
      else if(['snare','spike','rack','chest','workbench'].includes(state.placing))utility({kind:state.placing},p.x,p.y);
      else if(state.placing==='lantern')icon('lantern',p.x,p.y,1);
      else icon('torch', p.x, p.y);
      c.restore();
      panel(451, 544, 378, 36); text('CLICK TO PLACE  ·  ESC TO CANCEL', 640, 568, 12, gold, 'center', '700');
    }
    if (state.buildOpen) {
      panel(925, 214, 325, 406, 'rgba(13,31,29,.97)', '#9a9566', 14);
      text(state.craftTab==='tools'?'Forge your next advantage':'Make a place to stay', 943, 246, 20, cream, 'left', '500', 'Georgia');
      text(`TAB: CAMP 11 / TOOLS 4${state.craftTab==='camp'?` · ${state.craftPage+1}/3`:''}`, 943, 264, 10, gold, 'left', '700');text('NEXT ›',1216,264,10,gold,'center','800');
      (state.craftTab==='tools'?TOOLS:RECIPES.slice(state.craftPage*4,state.craftPage*4+4)).forEach((r, i) => {
        const y = 281 + i * 82, unlocked=r.kind!=='ironaxe'||(state.tools.stoneaxe&&state.structures.some(s=>s.kind==='workbench')),afford = Object.entries(costs(state,r.cost,state.craftTab==='tools')).every(([k, v]) => state.inventory[k] >= v)&&unlocked&&!state.tools[r.kind]&&(r.kind!=='cloak'||state.alphaDefeated);
        panel(936, y, 302, 74, afford ? '#2d4537' : '#21372f', afford ? '#8f9863' : '#405547', 9);
        if(state.craftTab==='tools') {if(r.kind.includes('axe'))axe(958,y+45,.2);else if(r.kind==='spear'){line(955,y+56,965,y+14,cream,3);path([[967,y+8],[958,y+20],[970,y+23]],gold);}else text('◆',958,y+45,28,gold,'center');}
        else icon(r.kind, 960, y + 40, .85);
        text(r.name, 991, y + 25, 16, afford ? cream : muted, 'left', '600');
        text(!unlocked?'Needs Stone Axe + Workbench':r.detail, 991, y + 44, 10, muted);
        text(Object.entries(costs(state,r.cost,state.craftTab==='tools')).map(([k, v]) => `${v} ${k}`).join(' + '), 991, y + 64, 12, afford ? gold : '#b29276', 'left', '600');
        text(state.tools[r.kind]?'✓':r.key??i+1, 1213, y + 27, 11, gold, 'center', '700');
      });
    }
    for (const part of state.particles) {
      const p = worldToScreen(part.x, part.y, state);if(part.text.includes('Roast Fish'))p.y-=65;
      c.globalAlpha = Math.min(1, part.life * 2);
      c.font = '700 20px sans-serif'; const w = c.measureText(part.text).width;
      panel(p.x - 14, p.y - 22, w + 28, 33, 'rgba(15,33,28,.85)', 'rgba(235,205,146,.3)', 10);
      text(part.text, p.x, p.y + 1, 20, part.color, 'left', '700'); c.globalAlpha = 1;
    }
  }
  function minimap(s){
    panel(18,420,230,155,'rgba(11,29,30,.97)','#91a58a');text('LIVE MINIMAP',32,440,13,gold,'left','800');
    c.save();c.beginPath();c.rect(MAP.x,MAP.y,MAP.width,MAP.height);c.clip();c.fillStyle='#29473e';c.fillRect(MAP.x,MAP.y,MAP.width,MAP.height);
    const pond=mapPoint(s.pond);ellipse(pond.x,pond.y,s.pond.rx/2400*MAP.width,s.pond.ry/1800*MAP.height,'#65b6ca');
    for(const r of s.resources)if(r.stock>0&&r.id%3===0){const p=mapPoint(r);ellipse(p.x,p.y,1.7,1.7,r.kind==='tree'?'#70a16a':'#b0bdb4');}
    for(const b of s.structures){const p=mapPoint(b);if(b.kind==='tent')path([[p.x-5,p.y+4],[p.x,p.y-5],[p.x+5,p.y+4]],'#f2dfad');else if(b.kind==='campfire')ellipse(p.x,p.y,4,4,fireColor(s,b));else{c.fillStyle=isWall(b)?b.kind==='stonewall'?'#d2dddd':'#bd8c58':'#b9d5c1';c.fillRect(p.x-3,p.y-2,6,4);}}
    for(const e of [...s.wolves,...s.boars,...s.monsters]){const p=mapPoint(e),boss=e.alpha||e.kind==='demon';ellipse(p.x,p.y,boss?4.5:2.7,boss?4.5:2.7,'#ff6661');if(boss)ellipse(p.x,p.y,7,7,'rgba(0,0,0,0)','#ffd28d',1.5);}
    const p=mapPoint(s.player);ellipse(p.x,p.y,6+Math.sin(s.elapsed*3)*1,6+Math.sin(s.elapsed*3)*1,'rgba(255,232,165,.3)');ellipse(p.x,p.y,3.8,3.8,'#fff3c5','#6a5134',1);
    c.restore();
  }
  function title(state){
    hud({...state,toastLife:0,feel:{...state.feel,banner:null}},nightAmount(state.time));
    panel(295,80,705,146,'rgba(12,29,35,.95)','#aeaa7b');
    text('EMBERWILD',317,124,43,cream,'left','500','Georgia');text('Keep the last light burning.',978,119,18,gold,'right','400','Georgia');
    text('5 HERO CLASSES · 6 JOBS · 10 JOURNAL QUESTS',317,151,15,gold,'left','800');
    text('15 RECIPES · 6 DAWN UPGRADES · 3 AXE TIERS · MONSTER HORDES',317,175,13,cream);
    text('2 BOSSES: ALPHA WOLF + DEMON KING',317,197,13,gold);
    text('LIVE MINIMAP · TIERED DEFENSE WALLS: WOOD + STONE',317,217,13,cream);
    panel(1010,538,250,77,'#e2bd7d','#ffe0a0');text('SPACE TO START',1135,568,19,'#213a34','center','800');text('WASD move · E interact · B craft',1135,594,12,'#213a34','center');
    interaction(state);
  }
  function selection(state){
    c.fillStyle='rgba(8,22,29,.94)';c.fillRect(0,0,1280,720);
    text('EMBERWILD',28,50,39,cream,'left','500','Georgia');text('CHOOSE YOUR HERO. CHOOSE YOUR TRADE.',1250,43,17,gold,'right','800');
    text('5 HERO CLASSES · 6 JOBS · 2 BOSSES: ALPHA WOLF + DEMON KING · MONSTER HORDES',28,85,15,gold,'left','800');
    text('10 journal quests · 15 crafting recipes · 6 dawn upgrades · 3 axe tiers · Live minimap · Tiered defense walls: wood + stone',28,112,14,cream);
    HEROES.forEach((h,i)=>{const x=18+i*250,chosen=h.id===state.hero;panel(x,142,244,282,chosen?'#30483e':'#172f32',chosen?gold:'#49605c',10);
      text(`${i+1}  ${h.name.toUpperCase()}`,x+15,172,19,chosen?gold:cream,'left','800');drawHero(c,h.id,x+115,309,1.25);
      text(h.ability,x+122,333,12,h.color,'center','800');const detail=h.detail.split(' · ');text(detail.slice(0,2).join(' · '),x+122,358,14,cream,'center');text(detail.slice(2).join(' · ')||'Shield absorbs a quarter of every hit',x+122,381,11,muted,'center');text(chosen?'SELECTED':'CLICK OR PRESS '+(i+1),x+122,408,11,gold,'center','800');
    });
    text('YOUR SURVIVAL JOB · Click a card, or Q W E R T Y',28,454,14,gold,'left','800');
    JOBS.forEach((j,i)=>{const x=18+i*208,chosen=j.id===state.job;panel(x,472,202,99,chosen?'#3b4e3b':'#172f32',chosen?gold:'#49605c',8);text(`${['Q','W','E','R','T','Y'][i]}  ${j.name.toUpperCase()}`,x+11,498,14,chosen?gold:cream,'left','800');j.detail.split(' · ').forEach((v,n)=>text(v,x+11,523+n*20,11,cream));});
    text(`${hero(state).name} + ${job(state).name} · survive three days, or slay the Demon King for true victory`,640,607,16,cream,'center');
    panel(430,629,420,61,'#dfbb7e','#ffe1a0',9);text('SPACE / ENTER · START',640,667,21,'#20392f','center','800');
    text('WASD move · E interact · Space attack · B craft · P pause · M sound',640,713,12,muted,'center');
  }
  function modal(state, screen) {
    c.fillStyle = 'rgba(8,21,29,.78)'; c.fillRect(0, 0, WIDTH, HEIGHT);
    panel(378, 194, 524, 320, '#162e2c', '#ab9d69', 16);
    text(screen === 'paused' ? 'A moment of quiet' : state.crown?'DEMON KING SLAIN':state.won ? 'SURVIVED' : 'The embers fade.', 640, 270, 39, cream, 'center', '500', 'Georgia');
    text(screen === 'paused' ? 'The wilderness can wait.' : `Days ${state.day} / 3 · Score ${state.score + Math.floor(state.elapsed)} · Best streak ${state.stats.bestStreak}`, 640, 314, 17, gold, 'center');
    text(screen === 'paused' ? 'E interact · B craft · Tab tools · [ / ] camp pages · M sound' : `${state.gathered} gathered · ${state.kills} wolves · ${state.stats.fish} fish · ${state.stats.roasted} cooked`, 640, 347, 13, muted, 'center');
    if(screen!=='paused'){if(state.crown){path([[619,199],[612,179],[630,186],[640,166],[650,186],[668,179],[661,199]],'#efc869','#94523e',2);}text(state.crown?'TRUE VICTORY · DEMON CROWN CLAIMED':`Quests ${state.questDone.filter(Boolean).length}/10 · Alpha ${state.alphaDefeated?'defeated':'not defeated'} · ${state.stats.monsters} monsters slain`,640,378,13,gold,'center');}
    panel(459, 408, 362, 57, '#c8a66a', '#e7ce90', 8);
    text(screen === 'paused' ? 'P / ESC TO RETURN' : 'PRESS R TO RESTART', 640, 444, 16, '#19372f', 'center', '800');
  }
  function draw(state, screen = 'play') {
    const live=state,z=state.camera?.zoom??.85;
    c.clearRect(0, 0, WIDTH, HEIGHT);
    c.save();const shake=shakeOffset(state);c.translate(shake.x,shake.y);
    const night = nightAmount(state.time);
    sky(state, night);
    ground(state);
    c.save();c.translate(640,423);c.scale(z,z);c.translate(-640,-423);
    state={...state,sceneRender:true};
    pond(state); footprints(state);
    // Fallen timber is distant environmental dressing; never a harvesting target.
    const timber=worldToScreen(state.fallenTree.x,state.fallenTree.y,state);
    ellipse(timber.x,timber.y+6,76,13,'rgba(23,38,30,.3)');
    line(timber.x-65,timber.y-3,timber.x+56,timber.y-22,'#3f382c',27);
    line(timber.x-65,timber.y-6,timber.x+56,timber.y-25,'#8c693e',20);
    line(timber.x-43,timber.y-11,timber.x+40,timber.y-25,'#b28c56',3);
    ellipse(timber.x-65,timber.y-4,11,13,'#d0aa6d','#584630',2);
    ellipse(timber.x-65,timber.y-4,5,7,'rgba(0,0,0,0)','#977342',1);
    line(timber.x+17,timber.y-20,timber.x+30,timber.y-44,'#695034',8);
    c.save();
    const objects = [...state.resources.map(r => ({ ...r, type: 'resource' })), ...state.structures.map(r => ({ ...r, type: 'structure' })), ...state.wolves.map(r => ({ ...r, type: 'wolf' })), ...state.wildlife.map(r => ({...r,type:'wildlife'})), { ...state.player, type: 'player' }].sort((a, b) => a.y - b.y);
    const visibleTrees=[];
    for (const object of objects) {
      const p = worldToScreen(object.x, object.y, state);
      if (p.x < -140 || p.x > WIDTH + 140 || p.y < -300 || p.y > HEIGHT + 500) continue;
      const final=worldToScreen(object.x,object.y,live);
      if(object.kind!=='tree'&&(final.y<220||final.y>625))continue;
      if (object.type === 'player') continue;
      else if (object.type === 'wildlife') {if(!object.caught)wildlife(object,state);}
      else if (object.type === 'wolf') continue;
      else if (object.type === 'structure') { if (isWall(object)) wall(p.x,p.y,object); else if(object.kind==='tent') tent(p.x,p.y); else if(object.kind==='campfire')fire(p.x,p.y,state.elapsed,1,object.lit&&!state.raining);else utility(object,p.x,p.y); }
      else if (object.kind === 'tree') {
        const chopping=state.progress>0 && state.target?.kind==='tree';
        const harvestTarget=chopping && object.id===state.target.id;
        const actual=worldToScreen(object.x,object.y,live),left=actual.x-95*z,right=actual.x+90*z,top=actual.y-424*z,bottom=actual.y+40*z;
        const tentPos=worldToScreen((live.structures.find(s=>s.kind==='tent')||live.player).x,(live.structures.find(s=>s.kind==='tent')||live.player).y,live),lake=worldToScreen(live.pond.x,live.pond.y,live);
        const clear=left>255&&right<(live.buildOpen?925:1260)&&top>(live.titleView?228:140)&&bottom<625&&(right<tentPos.x-95*z||left>lake.x+live.pond.rx*.76*z+15);
        if(!live.camera||harvestTarget||(clear&&!visibleTrees.some(t=>Math.abs(t.x-p.x)<165))){c.globalAlpha=!live.camera&&Math.abs(p.x-worldToScreen(live.player.x,live.player.y,state).x)<95&&p.y>worldToScreen(live.player.x,live.player.y,state).y&&p.y-424<worldToScreen(live.player.x,live.player.y,state).y?.4:1;tree(object,p.x,p.y,harvestTarget?0:state.elapsed);c.globalAlpha=1;visibleTrees.push(p);}
        else if(object.stock<=0)tree(object,p.x,p.y,state.elapsed);
      }
      else if (object.kind === 'rock' || object.kind==='iron') rock(object, p.x, p.y);
      else bush(object, p.x, p.y);
    }
    for (const drop of state.drops) { const p = worldToScreen(drop.x, drop.y, state); glow(p.x, p.y, 32, 'rgba(235,200,112,.25)');if(drop.kind==='pelt'){ellipse(p.x,p.y,19,12,'#d2d8cf','#4d6262',2);text('ALPHA PELT',p.x,p.y-24,12,gold,'center');}else if(drop.kind==='crown'){path([[p.x-18,p.y],[p.x-24,p.y-24],[p.x-9,p.y-15],[p.x,p.y-32],[p.x+10,p.y-15],[p.x+24,p.y-24],[p.x+18,p.y]],'#efbd62','#76374a',2);}else icon('meat', p.x, p.y, .7); }
    c.restore();
    for (const w of state.wolves) wolf(w,state);
    for(const b of state.boars)boar(b,state);
    c.restore();state=live;
    lighting(state,night);
    c.save();c.translate(640,423);c.scale(z,z);c.translate(-640,-423);state={...live,sceneRender:true};
    for(const m of state.monsters){const p=worldToScreen(m.x,m.y,state);if(p.x>-140&&p.x<1420&&p.y>230&&p.y<750)drawMonster(c,m,p.x,p.y);}

    for(const m of state.monsters)if(m.slam>0&&m.slamPoint){const p=worldToScreen(m.slamPoint.x,m.slamPoint.y,state);ellipse(p.x,p.y,91,68,'rgba(250,95,72,.22)','#ffba76',3);text('SLAM · MOVE!',p.x,p.y+29,15,'#ffe1b1','center','800');}
    for(const b of state.blasts){const p=worldToScreen(b.x,b.y,state);c.globalAlpha=Math.min(1,b.life*2);ellipse(p.x,p.y-18,b.radius*.76,b.radius*.57,b.enemy?'rgba(255,115,70,.4)':'rgba(83,235,247,.45)',b.enemy?'#ffcc8c':'#b5ffff',4);c.globalAlpha=1;}
    for(const a of state.projectiles){const p=worldToScreen(a.x,a.y,state);line(p.x-a.dx*22,p.y-60-a.dy*16,p.x,p.y-60,'#f0d291',3);path([[p.x-4,p.y-65],[p.x+6,p.y-60],[p.x-4,p.y-55]],'#e1eee7','#46616c',1);}
    player(state); fishing(state); cooking(state);drawParticles(c,state,worldToScreen);
    c.restore();state=live;rain(state);
    if(state.feel.flash>0){c.fillStyle=`rgba(232,77,57,${state.feel.flash*.8})`;c.fillRect(0,0,WIDTH,HEIGHT);}
    c.restore();
    if(screen==='select')selection(state);else if (screen === 'title') title(state);
    else { interaction(state); hud(state, night); if(state.pendingDraft)draft(state);else if (screen !== 'play') modal(state, screen); }
    if(screen!=='select')minimap(state);
  }
  return { draw };
}
