// Shared settlement geometry: collision, spawning, quests and rendering use these slots.
export const VILLAGE={left:544,right:1360,top:590,bottom:1474,gateY:964};
export const insideVillage=(p,margin=0)=>p.x>544-margin&&p.x<1360+margin&&p.y>590-margin&&p.y<1474+margin;
export function perimeter(){
 const a=[];for(let i=0;i<12;i++)for(const y of [590,1474])a.push({x:578+i*68,y,vertical:false});
 for(let j=0;j<13;j++)for(const x of [544,1360])a.push({x,y:624+j*68,vertical:true,gate:x===1360&&j===5});return a;
}
export function settlement(){return [
 ...[[665,790,0],[870,790,1],[1075,790,2],[1280,790,3],[765,1120,4],[1250,1120,5]].map(([x,y,variant])=>({kind:'house',x,y,variant})),
 ...perimeter().map(p=>({kind:'concrete',...p,hp:150,maxHp:150,perimeter:true})),
 {kind:'well',x:1000,y:1010},{kind:'market',x:970,y:1210}
 ];}
export function residents(){return [[910,1040,'well'],[850,920,'home'],[1040,1160,'market'],[1130,1170,'wood'],[1220,1000,'walk']].map(([x,y,task],i)=>({id:i,x,y,homeX:x,homeY:y,task,health:30,phase:i,facing:1,hurt:0}));}
export const aliveVillagers=s=>(s.villagers||[]).filter(v=>v.health>0).length;
export const atHouse=(s,p=s.player)=>s.structures.some(h=>h.kind==='house'&&Math.abs(p.x-h.x)<88&&p.y-h.y>-40&&p.y-h.y<105);
