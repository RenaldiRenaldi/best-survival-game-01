const assert=require('node:assert/strict');
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const {chromium}=require('/home/hatch/workspace/makefun/makefun-frontend-01-r3/node_modules/playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:'/home/hatch/.cache/ms-playwright/chromium-1148/chrome-linux/chrome',args:['--no-sandbox']});
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error')errors.push(m.text());});
 await p.addInitScript(()=>{const fill=CanvasRenderingContext2D.prototype.fillText;window.panelText='';CanvasRenderingContext2D.prototype.fillText=function(t,x,y,...a){if(x===1024&&y===166)window.panelText=t;return fill.call(this,t,x,y,...a);};});
 const changed=['world.js','render.js','shots.js'];
 for(const file of changed)await p.route('**/src/'+file,r=>r.fulfill({contentType:'text/javascript',body:execFileSync('git',['show','HEAD:game/src/'+file])}));
 const before={};
 for(const [shot,file]of [['night','1-day'],['forest','2-night'],['lake','3-build'],['title','4-title']]){
  await p.goto('http://127.0.0.1:8092/?shot='+shot+'&seed=7');await p.waitForFunction(()=>__shotReady);
  before[shot]=await p.evaluate(()=>JSON.stringify(__emberwild.world.state));
  const jpg=await p.screenshot({type:'jpeg',quality:88});assert(jpg.equals(fs.readFileSync('screenshots/'+file+'.jpg')),'HEAD screenshot differs: '+shot);
  await p.screenshot({path:'.village-check/held-item-baseline/'+file+'.png'});
 }
 await p.unrouteAll();
 for(const [shot,file,label,selected]of [['night','1-day','SWORD',-1],['forest','2-night','SWORD',-1],['lake','3-build','FISHING ROD',6],['title','4-title','FISH SKEWER',6]]){
  await p.goto('http://127.0.0.1:8092/?shot='+shot+'&seed=7');await p.waitForFunction(()=>__shotReady);
  const now=await p.evaluate(()=>({s:JSON.stringify(__emberwild.world.state),label:panelText}));const old=JSON.parse(before[shot]),s=JSON.parse(now.s);
  assert.equal(now.label,label);assert.equal(s.toolLabel,label);assert.equal(s.selected,selected);delete s.toolLabel;s.selected=old.selected;assert.deepEqual(s,old,'staging changed: '+shot);
  await p.screenshot({path:'.village-check/held-item-check/'+file+'.png'});
  await p.screenshot({path:'screenshots/'+file+'.jpg',type:'jpeg',quality:88});
  console.log(shot,label,'selected='+selected,'all other state identical');
  assert(await p.evaluate(()=>{const w=__emberwild.world;w.reset();return w.state.toolLabel===''&&w.state.selected===5;}));
 }
 await p.goto('http://127.0.0.1:8092/');await p.waitForFunction(()=>window.__emberwild);await p.keyboard.press('Space');await p.waitForTimeout(100);assert.equal(await p.evaluate(()=>panelText),'WOOD AXE');
 assert.deepEqual(errors,[]);console.log('Normal gameplay fallback WOOD AXE; reset clears override; browser errors: 0');await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
