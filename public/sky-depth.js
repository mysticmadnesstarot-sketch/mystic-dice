/* Earth-centered teaching view. Catalogue stars are EQJ, transformed to ecliptic of date.
 * Planet/earth sizes and artwork scale are illustrative; angular coordinates are calculated.
 */
(() => {
'use strict';
const D=Math.PI/180,wrap=x=>((x+540)%360)-180;
const NAMES={Ari:'Aries',Tau:'Taurus',Gem:'Gemini',Cnc:'Cancer',Leo:'Leo',Vir:'Virgo',Lib:'Libra',Sco:'Scorpio',Sgr:'Sagittarius',Cap:'Capricorn',Aqr:'Aquarius',Psc:'Pisces',Oph:'Ophiuchus'};
const pictures={};
for(const id of Object.keys(NAMES))if(id!=='Oph'){
 const image=new Image();image.src='./celestial-art/'+id+'.svg';pictures[id]=image;
 image.onload=()=>document.dispatchEvent(new Event('sky-art-ready'));
}
function label(c,t,x,y,size=11,color='#dbd5ea',align='center'){
 c.font=size+'px Figtree,system-ui,sans-serif';c.textAlign=align;c.textBaseline='middle';c.fillStyle=color;c.fillText(t,x,y);
}
function segment(c,a,b,color,width=1){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.strokeStyle=color;c.lineWidth=width;c.stroke();}
function sphere(c,x,y,r,color,index){
 c.save();
 if(index===0){const glow=c.createRadialGradient(x,y,r*.4,x,y,r*3);glow.addColorStop(0,'#fff5d038');glow.addColorStop(1,'#fff5d000');c.fillStyle=glow;c.fillRect(x-r*3,y-r*3,r*6,r*6);}
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.clip();
 const fill=c.createRadialGradient(x-r*.45,y-r*.42,r*.04,x+r*.35,y+r*.2,r*1.35);
 fill.addColorStop(0,index===0?'#fffbe5':color);fill.addColorStop(.45,color);fill.addColorStop(1,'#030409');c.fillStyle=fill;c.fillRect(x-r,y-r,r*2,r*2);
 if(index===5||index===6){c.globalAlpha=.23;c.strokeStyle='#48302c';for(let j=-3;j<=3;j++){c.beginPath();c.ellipse(x,y+j*r*.24,r*1.2,r*.09,-.15,0,Math.PI*2);c.lineWidth=r*.12;c.stroke();}}
 if(index===1){c.globalAlpha=.13;c.fillStyle='#555266';for(let j=0;j<8;j++){c.beginPath();c.arc(x+Math.sin(j*13)*r*.7,y+Math.cos(j*7)*r*.6,r*(.08+j%3*.04),0,Math.PI*2);c.fill();}}
 c.restore();
 if(index===6){c.beginPath();c.ellipse(x,y,r*1.95,r*.43,-.38,0,Math.PI*2);c.strokeStyle='#bcb6a6bb';c.lineWidth=r*.25;c.stroke();}
}
function earth(c,w,h){
 const x=w*.48,y=h*1.31,r=h*.53;
 c.save();c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.shadowColor='#859cfa';c.shadowBlur=21;c.strokeStyle='#acbffe99';c.lineWidth=3;c.stroke();c.shadowBlur=0;c.clip();
 const water=c.createRadialGradient(x-r*.4,y-r*.7,r*.01,x+r*.35,y,r*1.5);water.addColorStop(0,'#517fa1');water.addColorStop(.45,'#193d57');water.addColorStop(1,'#01050b');c.fillStyle=water;c.fillRect(x-r,y-r,r*2,r*2);
 // Stylized continental silhouettes, projected across the curved globe.
 c.fillStyle='#688887';c.globalAlpha=.57;
 for(const points of [[[-.7,-.66],[-.46,-.85],[-.19,-.76],[-.15,-.62],[-.3,-.51],[-.21,-.4],[-.32,-.2],[-.45,-.33],[-.5,-.51]],[[-.1,-.61],[.03,-.8],[.25,-.84],[.42,-.65],[.7,-.55],[.59,-.38],[.37,-.43],[.18,-.3],[.12,-.02],[-.02,-.14],[-.12,-.4]]]){
  c.beginPath();points.forEach((p,i)=>i?c.lineTo(x+p[0]*r,y+p[1]*r):c.moveTo(x+p[0]*r,y+p[1]*r));c.closePath();c.fill();
 }
 c.globalAlpha=.24;c.strokeStyle='#e9f4ff';c.lineWidth=5;
 for(let i=0;i<5;i++){c.beginPath();c.ellipse(x-r*.2+i*r*.11,y-r*.65+i*r*.06,r*.47,r*.08,-.4,0,Math.PI);c.stroke();}
 const night=c.createLinearGradient(x-r,y-r,x+r,y);night.addColorStop(0,'#02030a00');night.addColorStop(.4,'#02030a22');night.addColorStop(1,'#000108ee');c.fillStyle=night;c.fillRect(x-r,y-r,r*2,r*2);c.restore();
 label(c,'EARTH',w*.5,h-14,9,'#cad6e599');
}
function draw({ctx:c,w,h,state,visible,colors,signs}){
 const targets=[],focus=state.angle;
 const sky=c.createRadialGradient(w*.6,h*.62,0,w*.6,h*.62,w*.8);sky.addColorStop(0,'#302640');sky.addColorStop(.45,'#100f21');sky.addColorStop(1,'#020308');c.fillStyle=sky;c.fillRect(0,0,w,h);
 // A stereographic camera looking slightly above the Earth, with a 100-degree field.
 const scale=w/(4*Math.tan(100*D/4)),centerY=h*.43;
 const project=(lon,lat=0)=>{
  const a=wrap(lon-focus)*D,b=lat*D,depth=Math.cos(b)*Math.cos(a),k=2*scale/(1+depth);
  const x=Math.cos(b)*Math.sin(a)*k,y=-Math.sin(b)*k;
  return {x:w*.5+x,y:centerY+y+x*x/(w*3.3),front:depth>0};
 };
 const rotation=Astronomy.Rotation_EQJ_ECT(state.time);
 const fromEq=(coords)=>{
  const a=coords[0]*D,b=coords[1]*D,t=Astronomy.MakeTime(state.time);
  const v=Astronomy.RotateVector(rotation,new Astronomy.Vector(Math.cos(b)*Math.cos(a),Math.cos(b)*Math.sin(a),Math.sin(b),t));
  return {lon:Math.atan2(v.y,v.x)/D,lat:Math.atan2(v.z,Math.hypot(v.x,v.y))/D};
 };
 let seed=237;for(let i=0;i<110;i++){seed=seed*16807%2147483647;const lon=seed/2147483647*360;seed=seed*16807%2147483647;const lat=seed/2147483647*150-75,at=project(lon,lat);if(!at.front)continue;c.fillStyle=i%7===0?'#e7e4ff99':'#c5c1d644';c.beginPath();c.arc(at.x,at.y,i%7===0?1:.55,0,Math.PI*2);c.fill();}
 const sets=[];
 for(const feature of window.MMTCCONSTELLATIONS||[]){
  const lines=feature.geometry.coordinates.map(line=>line.map(fromEq));
  const all=lines.flat(),xs=all.map(p=>project(p.lon,p.lat));
  if(!xs.some(p=>p.front&&p.x>-w*.3&&p.x<w*1.3))continue;
  const lons=all.map(p=>wrap(p.lon-focus)),avg=lons.reduce((a,b)=>a+b,0)/lons.length;
  if(Math.max(...lons)-Math.min(...lons)>160||Math.abs(avg)>100)continue;
  const minX=Math.min(...xs.map(p=>p.x)),maxX=Math.max(...xs.map(p=>p.x)),minY=Math.min(...xs.map(p=>p.y)),maxY=Math.max(...xs.map(p=>p.y));
  sets.push({feature,lines,xs,minX,maxX,minY,maxY});
 }
 if(state.artwork!==false)for(const set of sets){
  const im=pictures[set.feature.id];if(!im?.complete||!im.naturalWidth)continue;
  const natural=im.naturalWidth/im.naturalHeight,width=Math.max(70,Math.min(w*.68,(set.maxX-set.minX)*1.1)),height=Math.max(80,(set.maxY-set.minY)*1.15);
  const boxW=Math.max(width,height*natural),boxH=boxW/natural;
  c.save();c.globalAlpha=.2;c.drawImage(im,(set.minX+set.maxX-boxW)/2,(set.minY+set.maxY-boxH)/2,boxW,boxH);c.restore();
 }
 const labeled=sets.filter(s=>s.feature.id!=='Oph').sort((a,b)=>Math.abs((a.minX+a.maxX)/2-w/2)-Math.abs((b.minX+b.maxX)/2-w/2)).slice(0,2);
 for(const set of sets){
  for(const l of set.lines){for(let i=1;i<l.length;i++){const a=project(l[i-1].lon,l[i-1].lat),b=project(l[i].lon,l[i].lat);if(a.front&&b.front)segment(c,a,b,'#c3b2e977',.8);}}
  for(const at of set.xs){if(!at.front)continue;c.beginPath();c.arc(at.x,at.y,1.4,0,Math.PI*2);c.fillStyle='#faf6ff';c.shadowColor='#e6d6ff';c.shadowBlur=5;c.fill();c.shadowBlur=0;}
  if(labeled.includes(set))label(c,NAMES[set.feature.id],Math.max(38,Math.min(w-38,(set.minX+set.maxX)/2)),Math.max(58,set.minY-17),10,'#c1b3d7');
 }
 // Tropical sign boundaries are a separate longitude reference beneath the constellations.
 for(let i=0;i<=72;i++){const a=project(i*5,0),b=project(i*5+5,0);if(a.front&&b.front)segment(c,a,b,'#b5a0db33',.7);}
 for(let i=0;i<12;i++){
  const at=project(i*30,0),name=project(i*30+15,-17);
  if(at.front)segment(c,{x:at.x,y:at.y-4},{x:at.x,y:at.y+4},'#d1b9eb55');
  if(name.front)label(c,signs[i].toUpperCase(),name.x,name.y,9,'#d3c3e1aa');
 }
 const labels=[];
 for(const p of state.sky){
  if(!visible(p))continue;const at=project(p.lon,p.lat);if(!at.front||at.x< -30||at.x>w+30)continue;
  const selected=p.i===state.selected,r=[17,12,7,10,9,15,13,10,10,6,4,4][p.i]*(w<400?.8:1);
  if(p.i>=10){c.beginPath();c.arc(at.x,at.y,r,0,Math.PI*2);c.strokeStyle=colors[p.i];c.stroke();}else sphere(c,at.x,at.y,r,colors[p.i],p.i);
  if(selected){c.beginPath();c.arc(at.x,at.y,r+5,0,Math.PI*2);c.strokeStyle='#eee8ff88';c.lineWidth=.8;c.stroke();}
  let x=at.x,y=at.y+r+15,tries=0;
  while(labels.some(q=>Math.abs(q.x-x)<65&&Math.abs(q.y-y)<16)&&tries++<8)y+=16;
  labels.push({x,y});if(y>at.y+r+18)segment(c,{x:at.x,y:at.y+r+3},{x,y:y-8},'#d3c4e455',.6);
  label(c,p.name,x,y,selected?12:10,selected?'#fff':colors[p.i]);targets.push({...at,index:p.i});
 }
 earth(c,w,h);
 const chosen=state.sky[state.selected];
 label(c,chosen.name+' in '+signs[Math.floor(((chosen.lon%360)+360)%360/30)],12,h-36,11,'#eee9f6','left');
 label(c,'TROPICAL PLACEMENT',12,h-19,8,'#b2a4c5','left');
 return targets;
}
window.MMTCSky={draw};
})();
