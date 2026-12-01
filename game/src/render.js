import { WIDTH, HEIGHT, CYCLE, ITEMS, RECIPES, HOME, distance, nightAmount, clamp } from './config.js';

// A fixed logical viewport keeps every label and button readable on any desktop window.
export function worldToScreen(x, y, state) {
  return { x: 625 + (state.titleView ? 160 : 0) + (x - state.player.x) * .98, y: 423 + (y - state.player.y) * .74 };
}
export function screenToWorld(x, y, state) {
  return { x: (x - 625) / .98 + state.player.x, y: (y - 423) / .74 + state.player.y };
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
    const p = worldToScreen(state.pond.x, state.pond.y, state), rx = state.pond.rx * .98, ry = state.pond.ry * .74;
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
  }
  function bush(resource, x, y) {
    ellipse(x, y + 1, 33, 11, 'rgba(28,63,35,.23)');
    for (let i = 0; i < 5; i++) ellipse(x + Math.sin(i * 2.4) * 19, y - 12 + Math.cos(i * 2) * 8, 18, 16, i % 2 ? '#467b49' : '#356344', '#315b3c', 1);
    if (resource.stock > 0) for (let i = 0; i < 9; i++) { const xx = x + Math.sin(i * 4.5) * 25, yy = y - 12 + Math.cos(i * 3) * 14; ellipse(xx, yy, 4, 4, '#cf6d70', '#783f50', 1); ellipse(xx - 1, yy - 1, 1.3, 1.3, '#ffd1a5'); }
  }
  function fire(x, y, time, scale = 1) {
    c.save(); c.translate(x, y); c.scale(scale, scale);
    ellipse(0, 2, 37, 15, 'rgba(32,41,28,.3)');
    for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; ellipse(Math.cos(a) * 29, Math.sin(a) * 11, 8, 6, i % 2 ? '#9ca494' : '#75887c', '#4d6359', 1.5); }
    line(-19, 1, 18, -11, '#664832', 10); line(-17, -11, 18, 2, '#a06e3e', 9);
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
  function wall(x, y) {
    ellipse(x + 5, y + 5, 48, 12, 'rgba(29,49,31,.25)');
    for (let i = 0; i < 6; i++) {
      const xx = x - 36 + i * 13;
      path([[xx, y], [xx, y - 48], [xx + 6, y - 59 - i % 2 * 4], [xx + 12, y - 48], [xx + 12, y]], i % 2 ? '#a17a49' : '#ba8f54', '#624f35', 2);
      line(xx + 4, y - 8, xx + 4, y - 40, '#d2a56b', 1.4);
    }
    line(x - 40, y - 14, x + 42, y - 14, '#715337', 6); line(x - 40, y - 36, x + 42, y - 36, '#715337', 5);
    for (const xx of [-28, 28]) { line(x + xx - 2, y - 42, x + xx + 2, y - 30, '#d9bf7e', 2); line(x + xx + 2, y - 42, x + xx - 2, y - 30, '#d9bf7e', 2); }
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
    line(x-80,y+38,x-5,y+38,'#594537',19); line(x-80,y+34,x-5,y+34,'#af8152',12);
    ellipse(x-82,y+36,9,10,'#d2ab72','#655039',2);
  }
  function fishing(state) {
    if (!state.fishing) return;
    const p = worldToScreen(state.player.x,state.player.y,state);
    const bx=p.x+165, by=p.y-18;
    c.beginPath(); c.moveTo(p.x+49,p.y-53); c.quadraticCurveTo(p.x+105,p.y-202,p.x+177,p.y-126);
    c.strokeStyle='#382d29';c.lineWidth=7;c.stroke();c.strokeStyle='#e9be7c';c.lineWidth=3;c.stroke();
    c.beginPath();c.moveTo(p.x+177,p.y-126);c.quadraticCurveTo(bx+27,by-65,bx,by);c.strokeStyle='#fff0cf';c.lineWidth=1.5;c.stroke();
    for(let i=0;i<4;i++) ellipse(bx,by+3,18+i*15+(state.elapsed*10)%12,4+i*4,'rgba(0,0,0,0)',`rgba(227,244,207,${.7-i*.13})`,1.8);
    line(bx,by-14,bx,by+3,'#fff2d2',4);ellipse(bx,by-8,4,6,'#e5684c');
    const fy=by-58-Math.sin(state.fishing.timer*3)*15;
    c.save(); c.translate(bx+48,fy); c.rotate(-.5);icon('fish',0,0,1.4);c.restore();
    for(let i=0;i<5;i++) ellipse(bx+30+i*12,by-20-Math.sin(i)*21,2,4,'#c5e8da');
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
    c.save(); c.translate(pos.x, pos.y); c.scale(2.1, 2.1);
    c.shadowColor = "#152c2d"; c.shadowBlur = 3; c.shadowOffsetY = 2;
    ellipse(0, 3, 22, 9, 'rgba(19,43,34,.34)');
    if (p.hurt > 0 && Math.floor(p.hurt * 14) % 2) c.globalAlpha = .5;
    const stride = Math.sin(p.walk) * 3;
    line(-7, -12, -8 - stride, 0, '#253d3d', 10); line(7, -12, 8 + stride, 0, '#253d3d', 10);
    line(-10 - stride, 1, -4 - stride, 1, '#243432', 5); line(5 + stride, 1, 13 + stride, 1, '#243432', 5);
    panel(-20, -46, 14, 32, '#718364', '#344e3d', 5);
    path([[-12, -39], [10, -41], [15, -14], [1, -10], [-14, -16]], '#efad52', '#493e2e', 2.5);
    path([[-11, -37], [0, -33], [0, -12], [-13, -16]], '#e0a65e');
    line(-8, -17, 11, -17, '#64492f', 4); ellipse(0, -17, 3, 3, '#dbbe73');
    line(-11, -33, -19, -22, '#d99553', 8);
    ellipse(-18, -21, 4, 4, '#eac596');
    ellipse(0, -49, 16, 18, '#bd7042', '#533e30', 2.5);
    path([[-15, -50], [-8, -65], [7, -65], [17, -49], [8, -52], [-3, -54]], '#df9f55');
    ellipse(3, -46, 10, 11, '#ecc99a');
    path([[-6, -56], [10, -55], [15, -49], [4, -52], [-7, -47]], '#493e30');
    ellipse(8, -46, 1.6, 1.7, '#263a36');
    path([[-12, -37], [7, -36], [11, -30], [-6, -28], [-13, -32]], '#66dbdc', '#3d6b65', 1.5);
    path([[-10, -31], [-18, -18], [-22, -22], [-16, -34]], '#8fe6dc');
    const swing = p.attack > 0 ? Math.sin(p.attack / .28 * Math.PI) * 1.7 : state.progress > 0 ? Math.sin(state.elapsed * 14) * .65 : -.22;
    line(11, -33, 22, -24, '#d99954', 8); ellipse(23, -25, 4, 4, '#efd0a0');
    if (state.gardening) {
      panel(22,-30,23,17,'#6aabb1','#283e3a',3);
      line(24,-29,28,-37,'#badcce',2); line(45,-26,57,-20,'#6aabb1',5);
      for(let i=0;i<6;i++) line(57+i*1.8,-17+i*2,58+i*2,-13+i*2,'#caedf1',1.2);
    }
    else if (!state.fishing) axe(26, -28, .25 + swing);
    else { line(23,-25,35,-46,'#e7bd75',3); }
    if (p.attack > 0) { c.beginPath(); c.arc(5, -27, 61, -.7, 1.2); c.strokeStyle = 'rgba(255,232,171,.7)'; c.lineWidth = 4; c.stroke(); }
    if (state.inventory.torch > 0) { line(-21, -18, -22, -42, '#6a4b32', 5); glow(-23, -49, 40, 'rgba(255,179,65,.4)'); path([[-29, -45], [-24, -63], [-17, -48], [-22, -41]], '#ffd577'); }
    c.restore();
  }
  function wolf(w, state) {
    const p = worldToScreen(w.x, w.y, state);
    c.save(); c.translate(p.x, p.y); c.scale(w.facing, 1);
    ellipse(0, 4, 32, 9, 'rgba(14,31,31,.4)');
    const fur = w.hurt > 0 ? '#b2a18f' : '#809492', dark = '#344e54';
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
    if (w.health < 3) { panel(p.x - 22, p.y - 64, 44, 6, '#293b3e', '#768b78', 3); c.fillStyle = '#e4a47c'; c.fillRect(p.x - 20, p.y - 62, 40 * w.health / 3, 2); }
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
      hole(p.x, p.y - 20, state.inventory.torch ? 220 : 100, .25);
      for (const s of state.structures) if (s.kind === 'campfire') { const pos = worldToScreen(s.x, s.y, state); hole(pos.x, pos.y - 15, 340 + Math.sin(state.elapsed * 13) * 9, .96); }
      c.drawImage(shade, 0, 0);
      for (const s of state.structures) if (s.kind === 'campfire') {
        const p = worldToScreen(s.x, s.y, state); glow(p.x, p.y - 30, 330 + Math.sin(state.elapsed * 13) * 9, 'rgba(255,174,76,.30)');
        for (let i = 0; i < 13; i++) {
          const x = p.x + Math.sin(i * 7.7 + state.elapsed * .3) * (80 + i * 7), y = p.y - 20 + Math.cos(i * 3.4 + state.elapsed * .6) * 62;
          glow(x, y, 9, 'rgba(242,232,129,.23)'); ellipse(x, y, 1.8, 1.8, '#e9dc89');
        }
      }
      // Eyes remain readable through the dark, at the true positions of hostile entities.
      for (const w of state.wolves) {
        const p = worldToScreen(w.x, w.y, state), x = p.x + 32 * w.facing;
        glow(x, p.y - 29, 15, 'rgba(255,183,55,.45)'); ellipse(x, p.y - 29, 3, 2, '#ffdb6f');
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
    else if (kind === 'vegetables') { path([[-7,-6],[10,-2],[-3,17]],'#e8a356','#644635',2);line(-1,-7,-7,-20,'#83b958',4);line(1,-7,8,-18,'#83b958',4); }
    else if (kind === 'tent') { c.scale(.2,.2); tent(0,20); }
    else if (kind === 'campfire') fire(0, 12, 1, .5);
    else if (kind === 'wall') { c.scale(.45, .45); wall(0, 20); }
    c.restore();
  }
  function bar(label, value, x, y, color) {
    text(label, x, y, 14, '#ecf5db', 'left', '800'); text(`${Math.ceil(value)} / 100`, x + 225, y, 19, cream, 'right', '800');
    panel(x, y + 9, 225, 18, '#182722', '#91a986', 7);
    const g = c.createLinearGradient(x, 0, x + 225, 0); g.addColorStop(0, color[0]); g.addColorStop(1, color[1]);
    c.beginPath(); c.roundRect(x + 2, y + 11, Math.max(0, 221 * value / 100), 14, 5); c.fillStyle = g; c.fill();
  }
  function hud(state, night) {
    panel(18,12,260,59); text('EMBERWILD',34,39,25,cream,'left','500','Georgia'); text('KEEP THE LAST LIGHT BURNING',35,58,10,gold);
    panel(290,12,524,59); bar('HEALTH',state.player.health,304,32,['#df5147','#ff9775']);bar('HUNGER',state.player.hunger,568,32,['#e68b2d','#ffdc72']);
    panel(826,12,218,59);text(state.elapsed>=CYCLE*3?'GOAL COMPLETE':'SURVIVE 3 DAYS',935,35,14,gold,'center','800');text(state.elapsed>=CYCLE*3?'Keep the fire burning':`Day ${Math.min(state.day,3)} / 3`,935,56,14,cream,'center');
    panel(1056,12,206,59);text(`Day ${state.day} · ${night>.5?'NIGHT':'DUSK'}`,1159,39,18,cream,'center');text(night>.5?'KEEP THE FIRE BURNING':'THE LAST GOLDEN HOUR',1159,57,10,gold,'center');
    if(state.toastLife>0) { panel(320,86,640,32);text(state.toast,640,107,14,gold,'center'); }
    const sheltered=state.structures.some(s=>['tent','campfire'].includes(s.kind)&&distance(s,state.player)<220);
    panel(22,582,250,42);text(sheltered?'SHELTERED':'FIND SHELTER',38,600,13,gold,'left','800');text(sheltered?'Tent & fire · rest with E · slower hunger':'Gather wood and stone before night',38,616,11,cream);
    if(state.wolves.length) {panel(1010,90,250,46);text(`${state.wolves.length} WOLVES NEARBY`,1135,110,14,gold,'center','800');text('Space / click · swing axe',1135,128,12,cream,'center');}
    panel(18,636,1244,74,'rgba(12,29,30,.96)');text('SUPPLIES',36,660,12,gold,'left','800');text(`${state.inventory.wood} wood · ${state.inventory.stone} stone`,36,682,16,cream);text('1–8 select / eat',36,699,11,muted);
    ITEMS.forEach((item,i)=> {const x=280+i*80;panel(x,642,74,62,state.selected===i?'#405b4e':'#1b3432',state.selected===i?gold:'#425a4b',7);text(i+1,x+8,655,10,gold);icon(item,x+25,666,item==='stone'?.42:.65);text(state.inventory[item],x+57,674,20,cream,'center','800');text(item==='vegetables'?'VEG':item.toUpperCase(),x+37,698,10,cream,'center','800');});
    text('E interact',946,661,13,cream);text('P pause',946,687,12,muted);panel(1100,646,145,52,'#dabb80','#efd79c',7);text('B  BUILD',1172,679,18,'#18332d','center','800');
  }
  function interaction(state) {
    const bed=state.gardenBeds.find(b=>distance(b,state.player)<82 && !state.wolves.length && !state.buildOpen);
    if(bed) {panel(440,530,390,38);text(!bed.crop?'E / CLICK · PLANT VEGETABLES':bed.crop==='ready'?'E / CLICK · HARVEST VEGETABLES':bed.watered?'GARDEN · GROWING VEGETABLES':'E / CLICK · WATER VEGETABLES',635,555,14,gold,'center','700');}
    if (!bed && !state.buildOpen && !state.wolves.length && (state.fishing || distance(state.player,{x:state.pond.x-state.pond.rx-38,y:state.pond.y})<70)) {
      panel(445,530,365,38);text(state.fishing?'FISHING · wait for the bite…':'E / CLICK · FISH AT THE LAKE',627,555,15,gold,'center','700');
    }
    if (!bed && !state.wolves.length && !state.fishing && state.target && !state.buildOpen && !state.placing) {
      const r = state.target, p = worldToScreen(r.x, r.y, state);
      c.beginPath(); c.ellipse(p.x, p.y + 4, r.kind === 'tree' ? 36 : 38, 15, 0, 0, Math.PI * 2); c.strokeStyle = '#ebd68f'; c.lineWidth = 2; c.setLineDash([4, 5]); c.stroke(); c.setLineDash([]);
      const label = r.kind === 'tree' ? 'CHOP TREE' : r.kind === 'rock' ? 'MINE STONE' : 'PICK BERRIES';
      const x = 625, y = 475;
      panel(x - 95, y, 190, 41, 'rgba(14,33,29,.92)', '#a4ac73', 20);
      text('E', x - 64, y + 27, 19, gold, 'center', '700'); text(label, x - 43, y + 25, 12, cream, 'left', '700');
      if (state.progress > 0) {
        c.beginPath(); c.arc(x, 391, 41, -Math.PI / 2, -Math.PI / 2 + state.progress / .72 * Math.PI * 2); c.strokeStyle = '#f2cf7a'; c.lineWidth = 4; c.stroke();
        text('GATHERING', x, y + 60, 10, gold, 'center', '700');
      }
    }
    if (state.placing) {
      const p = worldToScreen(state.pointer.x, state.pointer.y, state);
      c.beginPath(); c.ellipse(625, 423, 176, 133, 0, 0, Math.PI * 2); c.setLineDash([7, 8]); c.strokeStyle = 'rgba(247,224,149,.6)'; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
      c.globalAlpha = .6;
      if (state.placing === 'campfire') fire(p.x, p.y, state.elapsed);
      else if (state.placing === 'tent') tent(p.x,p.y);
      else if (state.placing === 'wall') wall(p.x, p.y);
      else icon('torch', p.x, p.y);
      c.globalAlpha = 1;
      panel(451, 544, 378, 36); text('CLICK TO PLACE  ·  ESC TO CANCEL', 640, 568, 12, gold, 'center', '700');
    }
    if (state.buildOpen) {
      panel(925, 214, 325, 406, 'rgba(13,31,29,.97)', '#9a9566', 14);
      text('Make a place to stay', 943, 246, 20, cream, 'left', '500', 'Georgia');
      text('SELECT A RECIPE, THEN PLACE ON THE GROUND', 943, 264, 9, gold, 'left', '700');
      RECIPES.forEach((r, i) => {
        const y = 281 + i * 82, afford = Object.entries(r.cost).every(([k, v]) => state.inventory[k] >= v);
        panel(936, y, 302, 74, afford ? '#2d4537' : '#21372f', afford ? '#8f9863' : '#405547', 9);
        icon(r.kind, 960, y + 40, .85);
        text(r.name, 991, y + 25, 16, afford ? cream : muted, 'left', '600');
        text(r.detail, 991, y + 44, 10, muted);
        text(Object.entries(r.cost).map(([k, v]) => `${v} ${k}`).join(' + '), 991, y + 64, 12, afford ? gold : '#b29276', 'left', '600');
        text(r.key, 1213, y + 27, 11, gold, 'center', '700');
      });
    }
    for (const part of state.particles) {
      const p = worldToScreen(part.x, part.y, state);
      c.globalAlpha = Math.min(1, part.life * 2);
      c.font = '700 20px sans-serif'; const w = c.measureText(part.text).width;
      panel(p.x - 14, p.y - 22, w + 28, 33, 'rgba(15,33,28,.85)', 'rgba(235,205,146,.3)', 10);
      text(part.text, p.x, p.y + 1, 20, part.color, 'left', '700'); c.globalAlpha = 1;
    }
  }
  function title(state) {
    const g=c.createLinearGradient(0,0,850,0);g.addColorStop(0,'rgba(12,29,35,.86)');g.addColorStop(1,'rgba(12,29,35,0)');c.fillStyle=g;c.fillRect(0,0,1280,720);
    text('A WOODLAND SURVIVAL TALE',65,139,13,gold);
    text('EMBERWILD',59,235,86,cream,'left','500','Georgia');
    text('Keep the last light burning.',65,284,28,'#ffcf94','left','400','Georgia');
    text('Fish the dusk. Build a home. Outlast the pack.',65,332,18,cream);
    panel(65,376,363,62,'#e2bd7d','#ffe0a0',9);text('PRESS SPACE TO START',246,415,18,'#213a34','center','800');
    text('or click anywhere to enter the wild',65,466,13,cream);
    [['WASD / ARROWS','Move'],['E / CLICK','Gather · fish · rest · garden'],['B','Build your shelter'],['SPACE','Swing axe'],['1–8','Select / eat'],['P / ESC','Pause']].forEach(([key,label],i)=>{let x=65+i%2*223,y=522+Math.floor(i/2)*52;text(key,x,y,13,gold,'left','800');text(label,x,y+19,12,cream);});
    panel(660,536,335,46);text('GARDENING · WATER THE VEGETABLES',827,556,13,gold,'center','800');text('Plant seeds · water · harvest food · eat with 8',827,574,11,cream,'center');
  }
  function modal(state, screen) {
    c.fillStyle = 'rgba(8,21,29,.78)'; c.fillRect(0, 0, WIDTH, HEIGHT);
    panel(378, 194, 524, 320, '#162e2c', '#ab9d69', 16);
    text(screen === 'paused' ? 'A moment of quiet' : 'The embers fade.', 640, 270, 39, cream, 'center', '500', 'Georgia');
    text(screen === 'paused' ? 'The wilderness can wait.' : `Days survived: ${state.day}  ·  Score: ${state.score + Math.floor(state.elapsed)}`, 640, 318, 18, gold, 'center');
    text(screen === 'paused' ? 'E gather  ·  B build  ·  3 / 4 eat  ·  Space attack' : `${state.gathered} supplies gathered  ·  ${state.kills} wolves defeated`, 640, 360, 14, muted, 'center');
    panel(459, 408, 362, 57, '#c8a66a', '#e7ce90', 8);
    text(screen === 'paused' ? 'P / ESC TO RETURN' : 'PRESS R TO RESTART', 640, 444, 16, '#19372f', 'center', '800');
  }
  function draw(state, screen = 'play') {
    c.clearRect(0, 0, WIDTH, HEIGHT);
    const night = nightAmount(state.time);
    sky(state, night);
    ground(state); pond(state);
    c.save();
    for(const bed of state.gardenBeds) {
      const p=worldToScreen(bed.x,bed.y,state);
      panel(p.x-73,p.y-23,146,67,'#684b36','#c29258',6);
      for(let i=0;i<3;i++) line(p.x-62,p.y-10+i*18,p.x+62,p.y-10+i*18,bed.watered?'#3e3930':'#8c6746',7);
      if(bed.crop) for(let i=0;i<8;i++) {
        const x=p.x-51+(i%4)*34,y=p.y-7+Math.floor(i/4)*25;
        ellipse(x,y,9,4,'#cba35f');
        if(bed.crop==='ready') ellipse(x,y-4,8,8,'#e5a25b','#584c31',1);
        line(x,y-4,x,y-24,'#729957',3);ellipse(x-7,y-18,9,4,'#9cbf6a');ellipse(x+7,y-22,9,5,'#739d50');
      }
    }
    const objects = [...state.resources.map(r => ({ ...r, type: 'resource' })), ...state.structures.map(r => ({ ...r, type: 'structure' })), ...state.wolves.map(r => ({ ...r, type: 'wolf' })), { ...state.player, type: 'player' }].sort((a, b) => a.y - b.y);
    const visibleTrees=[];
    for (const object of objects) {
      const p = worldToScreen(object.x, object.y, state);
      if (p.x < -140 || p.x > WIDTH + 140 || p.y < 170 || p.y > HEIGHT + 180) continue;
      if (object.type === 'player') continue;
      else if (object.type === 'wolf') wolf(object, state);
      else if (object.type === 'structure') { if (object.kind === 'wall') wall(p.x, p.y); else if(object.kind==='tent') tent(p.x,p.y); else fire(p.x, p.y, state.elapsed); }
      else if (object.kind === 'tree') {
        const left=p.x-202,right=p.x+88,top=p.y-424,bottom=p.y+68;
        const nearPlayer=Math.abs(p.x-worldToScreen(state.player.x,state.player.y,state).x)<125&&p.y>270&&top<440;
        if(left>18&&right<1262&&top>122&&bottom<635&&!nearPlayer&&!(state.titleView&&left<555)&&!(state.buildOpen&&right>925&&bottom>214)&&!visibleTrees.some(t=>Math.abs(t.x-p.x)<185)) {tree(object,p.x,p.y,state.elapsed);visibleTrees.push(p);}
      }
      else if (object.kind === 'rock') rock(object, p.x, p.y);
      else bush(object, p.x, p.y);
    }
    for (const drop of state.drops) { const p = worldToScreen(drop.x, drop.y, state); glow(p.x, p.y, 32, 'rgba(235,200,112,.25)'); icon('meat', p.x, p.y, .7); }
    c.restore();
    player(state); fishing(state);
    if(state.gardening) {
      const p=worldToScreen(state.player.x,state.player.y,state), b=worldToScreen(state.gardening.bed.x,state.gardening.bed.y,state);
      for(let i=0;i<12;i++) {const t=i/12;ellipse(p.x+121*(1-t)+(b.x-p.x)*t, p.y-37+(b.y-p.y+18)*t,1.6,3,'#c9e7ec');}
    }
    lighting(state, night);
    if (screen === 'title') title(state);
    else { interaction(state); hud(state, night); if (screen !== 'play') modal(state, screen); }
  }
  return { draw };
}
