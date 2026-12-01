// Hand-drawn canvas silhouettes studied from the ten supplied visual references.
// No reference bitmap is redistributed. All shapes are editable native geometry.
export function drawHero(c,id,x,y,scale=1,pose={}){
 c.save();c.translate(x,y);c.scale(scale*(pose.facing||1),scale);c.lineJoin='round';c.lineCap='round';
 const poly=(pts,fill,stroke='#232a32',w=1.8)=>{c.beginPath();pts.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=fill;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}};
 const line=(x,y,a,b,col,w=3)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 const oval=(x,y,rx,ry,col,stroke)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,Math.PI*2);c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=1.5;c.stroke();}};
 const stride=Math.sin(pose.walk||0)*3,work=pose.working;
 oval(0,3,23,7,'rgba(13,26,29,.34)');
 if(id==='warrior')poly([[-12,-48],[-28,-46],[-32,-10],[-15,-16],[-4,-8],[3,-42]],'#b92f4c');
 if(id==='assassin')poly([[-17,-47],[-24,-10],[-12,-15],[-3,-6],[5,-15],[21,-10],[14,-47]],'#3a3a48');
 if(id==='wizard'){
  poly([[-15,-48],[-27,-8],[-14,-3],[0,-7],[17,-2],[26,-10],[13,-48]],'#634584','#30283f');
  line(-14,-42,-20,-8,'#e6bf67',2);line(12,-42,19,-8,'#e6bf67',2);line(-18,-5,18,-5,'#e6bf67',2);
 }else{
  const boot=id==='knight'?'#89999f':'#30313e';
  line(-7,-18,-9-stride,-1,boot,9);line(8,-18,10+stride,-1,boot,9);
  line(-10-stride,0,-4-stride,0,'#282a30',5);line(8+stride,0,16+stride,0,'#282a30',5);
  const body=id==='archer'?'#75a44e':id==='knight'?'#b5c2c4':id==='warrior'?'#304b71':'#555261';
  poly([[-13,-46],[12,-46],[18,-17],[0,-12],[-17,-18]],body);
  if(id==='warrior'||id==='knight'){
   line(-11,-43,10,-43,id==='warrior'?'#d9aa58':'#e3ece3',2);line(-8,-37,8,-29,id==='warrior'?'#cfa454':'#dbe5e0',2);
   oval(-15,-41,8,8,body,'#c6ac70');oval(15,-41,8,8,body,'#c6ac70');
  }
  line(-12,-22,14,-22,'#6b4935',4);poly([[-1,-25],[5,-25],[5,-20],[-1,-20]],'#e3bb6b',null);
  if(id==='archer'||id==='assassin')line(-11,-44,12,-25,'#9c744b',3);
 }
 if(id==='archer'){
  poly([[-17,-44],[-23,-44],[-24,-66],[-19,-65]],'#705039');for(let i=0;i<3;i++){line(-21+i*2,-48,-22+i*2,-71,'#d2b876',1);poly([[-25+i*2,-71],[-21+i*2,-75],[-20+i*2,-68]],'#e8e6cd',null);}
 }
 if(id==='knight'){
  poly([[-13,-50],[-15,-66],[-5,-75],[11,-70],[17,-54],[8,-47]],'#b9c7c8');
  poly([[-12,-67],[-10,-79],[-21,-82],[-27,-74],[-34,-73],[-23,-85],[-9,-85],[0,-73]],'#d4434b');
  line(-12,-60,13,-60,'#34424e',4);line(5,-59,5,-50,'#34424e',2);line(-11,-69,6,-72,'#eef0df',2);
 }else{
  oval(1,-57,13,15,'#e7ba8d','#453c38');
  if(id==='assassin'){
   poly([[-18,-52],[-16,-71],[-3,-82],[14,-71],[20,-52],[10,-46],[-9,-47]],'#51505b');
   poly([[-10,-60],[-2,-69],[11,-58],[8,-50],[-7,-51]],'#21222b',null);line(-7,-57,-3,-57,'#f1ce91',1.6);line(3,-57,7,-57,'#f1ce91',1.6);
  }else if(id==='wizard'){
   poly([[-11,-56],[-10,-40],[1,-23],[12,-43],[11,-56],[3,-49]],'#dbe7df','#a4bfc1',1);
   poly([[-20,-67],[-12,-77],[-10,-98],[6,-89],[14,-69],[24,-65]],'#178c92','#244458');line(-18,-66,20,-65,'#54bbb5',3);
   oval(3,-78,4,6,'#f5d275');oval(6,-80,4,5,'#178c92');
  }else if(id==='warrior'){
   poly([[-14,-56],[-15,-69],[-4,-77],[10,-71],[16,-57],[10,-52],[9,-64],[-4,-68],[-7,-55]],'#314e73','#d6a84f');
   poly([[-4,-76],[-13,-87],[-28,-85],[-40,-75],[-27,-80],[-14,-80],[0,-70]],'#c8324b');
  }else poly([[-14,-55],[-14,-68],[-4,-74],[10,-71],[16,-62],[6,-65],[-1,-61],[-6,-54]],'#70472f');
  if(id!=='assassin'&&id!=='knight'){oval(8,-57,1.5,1.7,'#243440');}
 }
 if(id==='warrior'){poly([[-13,-49],[11,-48],[15,-43],[-5,-39],[-15,-43]],'#dc4355');poly([[-12,-44],[-29,-40],[-34,-26],[-24,-31]],'#b72f49');}
 line(-13,-38,-19,-25,id==='knight'?'#a9babd':id==='wizard'?'#795696':id==='archer'?'#71984e':'#41445c',7);
 line(13,-38,23,-27,id==='knight'?'#bdcccc':id==='wizard'?'#8d69ad':id==='archer'?'#84a959':'#445879',7);oval(23,-26,4,4,'#e8bf92');
 if(!work){
  if(id==='archer'){
   c.beginPath();c.ellipse(27,-37,13,28,0,-Math.PI/2,Math.PI/2);c.strokeStyle='#bd8b54';c.lineWidth=3;c.stroke();line(27,-65,27,-9,'#efe1b5',1);line(3,-35,43,-35,'#ecd59d',2);poly([[43,-39],[51,-35],[43,-31]],'#e4ece8');
  }else if(id==='wizard'){
   line(25,-1,28,-79,'#8b633d',4);oval(29,-83,9,10,'#4ce5ee','#b6ffff');oval(26,-86,3,3,'#f2ffff');
  }else if(id==='assassin')poly([[22,-25],[30,-25],[27,-9],[21,-2],[20,-17]],'#d4edef','#445662');
  else{
   c.save();c.translate(24,-28);if(pose.attack)c.rotate(-.8+pose.attack*5);
   line(-7,0,7,0,'#c8a05a',3);line(0,1,0,9,'#6a4534',4);poly([[-3,-1],[-4,-39],[0,-49],[5,-39],[4,-1]],'#c7e8eb','#476477');line(0,-37,0,-6,'#f0fcf5',1);c.restore();
  }
  if(id==='knight'){
   poly([[-29,-43],[-11,-43],[-11,-19],[-20,-9],[-30,-20]],pose.shield?'#e1fbff':'#56667a','#dbe1d7',2);
   poly([[-23,-18],[-26,-24],[-21,-34],[-20,-27],[-16,-30],[-17,-20]],'#ffad4b','#f6cf68',1);
  }
 }
 c.restore();
}

export function drawMonster(c,m,x,y){
 c.save();c.translate(x,y);const demon=m.kind==='demon';c.scale((m.facing||1)*(demon?1.8:1),demon?1.8:1);c.lineJoin='round';c.lineCap='round';
 const poly=(p,col,edge='#27313d',w=2)=>{c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke();}};
 const oval=(x,y,rx,ry,col,edge)=>{c.beginPath();c.ellipse(x,y,rx,ry,0,0,7);c.fillStyle=col;c.fill();if(edge){c.strokeStyle=edge;c.lineWidth=2;c.stroke();}};
 const line=(x,y,a,b,col,w=3)=>{c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.strokeStyle=col;c.lineWidth=w;c.stroke();};
 oval(0,3,demon?54:32,9,'rgba(10,20,29,.35)');
 if(m.kind==='slime'){
  const b=Math.sin(m.phase)*3;oval(0,-20-b,38,30+b,m.hurt?'#e7ffbb':'#a3d66e','#387861');oval(-13,-33-b,12,7,'#d8f1b8');
  line(-11,-26,-11,-16,'#285e50',5);line(12,-26,12,-16,'#285e50',5);line(-3,-10,4,-10,'#417957',2);
 }else if(m.kind==='goblin'){
  line(-11,-21,-20,0,'#597459',8);line(11,-21,21,0,'#597459',8);poly([[-20,-44],[17,-44],[22,-20],[0,-14],[-22,-21]],'#81384f');
  line(-18,-39,-29,-22,'#7f9d67',8);line(18,-39,28,-23,'#7f9d67',8);
  for(const side of [-1,1]){poly([[side*15,-66],[side*49,-83],[side*28,-53]],'#6e915f');poly([[side*22,-66],[side*39,-75],[side*28,-59]],'#86445f',null);for(let j=0;j<3;j++)line(side*(26+j*3),-23,side*(23+j*5),-15,'#c6d3a2',2);}
  oval(0,-58,23,24,m.hurt?'#cce49b':'#779965','#304e48');poly([[-19,-64],[-5,-61],[-12,-55]],'#d9eb83',null);poly([[18,-64],[4,-61],[11,-55]],'#d9eb83',null);
  poly([[-13,-47],[12,-47],[7,-39],[-6,-39]],'#4d3041');poly([[-10,-46],[-6,-38],[-3,-46]],'#e9deae',null);poly([[4,-46],[8,-39],[11,-46]],'#e9deae',null);
 }else if(m.kind==='skeleton'){
  const bone=m.hurt?'#ffffff':'#e7d6a2';
  for(const side of [-1,1]){line(side*7,-22,side*15,-3,bone,5);line(side*15,-3,side*23,-1,bone,5);line(side*14,-45,side*27,-26,bone,5);}
  line(0,-48,0,-18,bone,4);for(let i=0;i<3;i++){c.beginPath();c.ellipse(0,-44+i*7,13,5,0,0,Math.PI);c.strokeStyle=bone;c.lineWidth=3;c.stroke();}line(-10,-20,10,-20,bone,5);
  oval(0,-67,26,25,bone,'#3b3d3a');oval(-10,-68,8,9,'#303543');oval(10,-68,8,9,'#303543');oval(-9,-68,3,3,'#f66d59');oval(10,-68,3,3,'#f66d59');poly([[-4,-57],[4,-57],[0,-62]],'#5b4d45');for(let i=0;i<4;i++)line(-8+i*5,-51,-8+i*5,-46,bone,3);
  poly([[-31,-27],[-37,-65],[-33,-81],[-25,-67],[-26,-28]],'#b5e3e4','#54777c');line(-40,-27,-22,-27,'#a58b5d',4);
  oval(30,-30,16,22,'#7d837a','#c2b99c');oval(30,-30,6,8,'#c4c4ad');
 }else if(demon){
  // Huge spiked purple plate, fiery curved horns, gem, claws and silver bracers.
  for(const side of [-1,1]){
   poly([[side*16,-63],[side*38,-81],[side*48,-66],[side*70,-77],[side*59,-45],[side*37,-39]],'#2d203c','#140f24');
   poly([[side*14,-24],[side*36,-30],[side*39,-1],[side*18,-1]],'#352540','#161525');
   poly([[side*32,-52],[side*54,-49],[side*61,-22],[side*40,-17]],'#3a2544','#171526');
   poly([[side*39,-30],[side*58,-34],[side*61,-25],[side*42,-21]],'#b9c8d0','#596579');
   for(let i=0;i<3;i++)poly([[side*(44+i*5),-20],[side*(47+i*5),-8],[side*(51+i*5),-17]],'#e4e8df','#5c657a',1);
   poly([[side*12,-89],[side*16,-100],[side*24,-110],[side*26,-126],[side*32,-137],[side*31,-114],[side*29,-101],[side*24,-91],[side*18,-84]],'#f88340','#7d3045');line(side*28,-116,side*31,-132,'#ffda74',3);line(side*18,-94,side*25,-90,'#b44046',2);line(side*23,-104,side*29,-102,'#b44046',2);
   poly([[side*37,-40],[side*42,-59],[side*47,-46],[side*53,-62],[side*57,-43],[side*64,-51],[side*58,-35]],'#e85542',null);poly([[side*42,-40],[side*47,-51],[side*50,-40],[side*56,-48],[side*54,-35]],'#ffb350',null);
  }
  poly([[-29,-65],[0,-76],[29,-65],[24,-28],[0,-17],[-25,-28]],'#37223e','#151526');
  poly([[-17,-37],[0,-29],[17,-37],[14,-6],[0,1],[-15,-6]],'#862d46','#251c32');line(-13,-58,12,-51,'#e79242',3);
  poly([[-22,-91],[-12,-105],[0,-97],[13,-105],[24,-89],[18,-64],[0,-54],[-18,-66]],'#35213f','#171425');
  poly([[-17,-85],[-3,-81],[-9,-75]],'#ffcf59','#ee6936',1);poly([[17,-85],[3,-81],[9,-75]],'#ffcf59','#ee6936',1);
  poly([[0,-98],[-4,-92],[0,-84],[4,-92]],'#e7415d','#ff9c73',1);
  poly([[-12,-68],[0,-62],[13,-69],[6,-57],[-6,-57]],'#171624');for(let i=0;i<5;i++)poly([[-10+i*5,-66],[-8+i*5,-57],[-6+i*5,-66]],'#e6e1cf',null);
 }
 c.restore();
}
