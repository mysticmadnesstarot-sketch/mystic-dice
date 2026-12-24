/* Chart Explorer. Tropical, geocentric, Whole Sign. */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const DEG = Math.PI / 180;
const DAY = 86400000;
const YEAR = 365.2425 * DAY;
const SIGNS = ['Aries','Taurus','Gemini','Cancer','Leo','Virgo','Libra','Scorpio','Sagittarius','Capricorn','Aquarius','Pisces'];
const GLYPHS = ['♈','♉','♊','♋','♌','♍','♎','♏','♐','♑','♒','♓'];
const BODIES = ['Sun','Moon','Mercury','Venus','Mars','Jupiter','Saturn','Uranus','Neptune','Pluto','North Node','South Node'];
const SYMBOLS = ['☉','☽','☿','♀','♂','♃','♄','♅','♆','♇','☊','☋'];
const COLORS = ['#eac17b','#ece9f7','#a9d6d0','#e0b0cc','#d4987e','#dbc599','#c5bf99','#95c7cf','#a9b3e4','#ba9fcf','#c8b3dd','#acb9b8'];
const HOUSES = [
 ['Self and approach','Identity, embodiment, and how you meet life.'],
 ['Resources and values','Possessions, livelihood, and what you value.'],
 ['Communication and surroundings','Learning, everyday exchanges, siblings, and local connections.'],
 ['Home and roots','Family, ancestry, private life, and foundations.'],
 ['Creativity and pleasure','Creative expression, enjoyment, romance, and children.'],
 ['Daily work and care','Everyday duties, service, routines, and care of the body.'],
 ['Partnerships','Close one-to-one relationships, agreements, and counterparts.'],
 ['Shared resources','Joint finances, obligations, loss, and what is shared.'],
 ['Learning and horizons','Study, belief, travel, and wider perspectives.'],
 ['Public life and vocation','Career, reputation, responsibility, and public direction.'],
 ['Community and hopes','Friends, allies, groups, and longer-term aspirations.'],
 ['Retreat and the unseen','Solitude, hidden patterns, contemplation, and withdrawal.']
];
const signThemes=[
 ['Begin where you are','Courage can show up as one small, honest action. Leave room for others to find their own pace.','Take a first step','Choose one task you can begin today and give it your attention.'],
 ['Tend what sustains you','Bring attention to the resources, routines, and comforts that help life feel steady.','Make it sustainable','Choose a pace you can maintain and care for the resources you already have.'],
 ['Stay curious','Questions and conversations can open up possibilities. Give yourself time to check what you hear.','Start a conversation','Ask a question that helps you understand someone more clearly.'],
 ['Make space for care','Home, belonging, and emotional needs ask for attention. Consider what helps you feel supported.','Check in','Make room for a feeling before deciding what to do about it.'],
 ['Let your heart be seen','Creativity and generous self-expression can bring people together. Share something you care about.','Make something','Give a creative idea a little time and let yourself enjoy the process.'],
 ['Care lives in the details','Small adjustments can help everyday life run more smoothly. Notice where a practical act of care would help.','Simplify one thing','Choose one small improvement that makes your day easier.'],
 ['Find your balance','Relationships invite listening and honest exchange. Consider where fairness needs a voice.','Make room for dialogue','Ask what each person needs and look for a workable agreement.'],
 ['Give honesty some room','Look beneath familiar reactions. A patient conversation can reveal what needs to change.','Name what matters','Write down the truth you have been circling, then consider a gentle next step.'],
 ['Follow the bigger question','There is room to explore what you believe and where you want to grow. Let curiosity travel alongside conviction.','Widen your perspective','Read, learn, or listen to a viewpoint that stretches your usual thinking.'],
 ['Build with intention','Longer-term goals come into focus through practical choices. Consider what deserves a lasting commitment.','Make a workable plan','Break a larger goal into one action you can finish today.'],
 ['Imagine a shared future','Community and fresh ideas invite attention. Consider what you can contribute to something larger than yourself.','Reach outward','Connect with someone around an idea or shared goal.'],
 ['Listen beyond the noise','Sensitivity and imagination can deepen reflection. Make room for rest and clear boundaries.','Leave room to feel','Give yourself a quiet moment to notice what you need.']
];
const bodyThemes={
 Sun:['expression and direction','Look at what is receiving your attention and what you want to grow.'],
 Moon:['feelings and care','Notice your changing needs and the ways you seek comfort.'],
 Mercury:['thinking and communication','Ask questions, clarify your message, and leave room to revise an assumption.'],
 Venus:['values and connection','Notice what you enjoy, how you connect, and where your time and care are going.'],
 Mars:['action and motivation','Choose where to put your effort and give frustration a constructive outlet.'],
 Jupiter:['growth and possibility','Explore an opening while checking what you have the capacity to support.'],
 Saturn:['commitment and boundaries','Clarify your responsibilities and choose a pace you can sustain.'],
 Uranus:['change and discovery','Leave room for an experiment or a different approach.'],
 Neptune:['imagination and sensitivity','Give a creative feeling some space, then check the practical details.'],
 Pluto:['power and transformation','Notice where control, trust, or a deeper change asks for attention.']
};
const aspectTypes=[
 {angle:0,name:'conjunct',theme:'Shared focus',text:'These themes gather in the same place. Notice how they reinforce each other and where they need room to breathe.'},
 {angle:60,name:'sextile',theme:'An opening to work with',text:'A supportive connection invites participation. Look for a small action that brings these themes together.'},
 {angle:90,name:'square',theme:'A useful point of friction',text:'These themes may pull in different directions. Slow down enough to find a workable response.'},
 {angle:120,name:'trine',theme:'Room for things to flow',text:'These themes can support each other with less effort. Notice what is available and make use of it.'},
 {angle:180,name:'opposite',theme:'Two sides of the conversation',text:'These themes ask for perspective and balance. Consider what each side needs before choosing a direction.'}
];

bodyThemes['North Node']=['development and unfamiliar territory','In many modern readings, this point is associated with experiences that invite growth. It is a calculated point where the Moon’s mean orbital plane crosses the ecliptic.'];
bodyThemes['South Node']=['familiar patterns and release','In many modern readings, this point is associated with familiar habits and experience. It is opposite the North Node.'];
const state = {
 mode:'collective', view:'earth', time:new Date(), place:null, natal:null,
 selected:0, selectedAspect:null, angle:0, names:false, artwork:true, aspects:true,
 sky:[], birth:[], asc:null, birthAsc:null, revealed:null, timer:null, walkthrough:false
};
let skyTargets=[], wheelTargets=[], wheelGeometry=null;
let formPurpose='local', searchController=null, searchVersion=0, drag=null, renderFrame=0;
const norm = n => ((n % 360) + 360) % 360;
const signed = n => norm(n + 180) - 180;
const signOf = lon => Math.floor(norm(lon) / 30);
const longitudeText = lon => {
 const degrees = Math.floor(norm(lon) % 30);
 const minutes = Math.floor((norm(lon) % 1) * 60);
 return degrees + '° ' + String(minutes).padStart(2,'0') + '′ ' + SIGNS[signOf(lon)];
};
function nodeLongitude(date) {
 const t=(date.getTime()/DAY + 2440587.5 - 2451545)/36525;
 return norm(125.04452 - 1934.136261*t + .0020708*t*t + t*t*t/450000);
}
function planetPosition(name,date) {
 if(name==='North Node') return {lon:nodeLongitude(date),lat:0};
 if(name==='South Node') return {lon:norm(nodeLongitude(date)+180),lat:0};
 const e=Astronomy.Ecliptic(Astronomy.GeoVector(name,date,true));
 return {lon:norm(e.elon),lat:e.elat};
}
function positions(date) {
 const before=new Date(date.getTime()-DAY/2),after=new Date(date.getTime()+DAY/2);
 return BODIES.map((name,i)=>{
  const p=planetPosition(name,date);
  const motion=signed(planetPosition(name,after).lon-planetPosition(name,before).lon);
  return {...p,name,i,retro:motion<0,motion};
 });
}
function obliquity(date) {
 const time=Astronomy.MakeTime(date);
 const pole=Astronomy.RotateVector(Astronomy.Rotation_EQD_ECT(time),new Astronomy.Vector(0,0,1,time));
 return Math.atan2(pole.y,pole.z);
}
function ascendant(date,place) {
 const theta=norm(Astronomy.SiderealTime(date)*15+place.lon)*DEG;
 const phi=place.lat*DEG,eps=obliquity(date);
 const a=Math.cos(phi)*Math.cos(theta);
 const b=Math.cos(phi)*Math.sin(theta)*Math.cos(eps)+Math.sin(phi)*Math.sin(eps);
 if(Math.hypot(a,b)<1e-10) return null;
 let lon=Math.atan2(-a,b);
 const east=-Math.sin(theta)*Math.cos(lon)+Math.cos(theta)*Math.cos(eps)*Math.sin(lon);
 if(east<0)lon+=Math.PI;
 return norm(lon/DEG);
}
function horizontal(lon,lat,date,place) {
 const e=obliquity(date),l=lon*DEG,b=lat*DEG;
 const x=Math.cos(b)*Math.cos(l);
 const y=Math.cos(b)*Math.sin(l)*Math.cos(e)-Math.sin(b)*Math.sin(e);
 const z=Math.cos(b)*Math.sin(l)*Math.sin(e)+Math.sin(b)*Math.cos(e);
 const t=norm(Astronomy.SiderealTime(date)*15+place.lon)*DEG,p=place.lat*DEG;
 const east=-Math.sin(t)*x+Math.cos(t)*y;
 const north=-Math.sin(p)*Math.cos(t)*x-Math.sin(p)*Math.sin(t)*y+Math.cos(p)*z;
 const up=Math.cos(p)*Math.cos(t)*x+Math.cos(p)*Math.sin(t)*y+Math.sin(p)*z;
 return {az:norm(Math.atan2(east,north)/DEG),alt:Math.asin(Math.max(-1,Math.min(1,up)))/DEG};
}
function houseOf(lon,asc) {return asc===null ? null : (signOf(lon)-signOf(asc)+12)%12+1;}
function natalReference() {return state.mode==='natal'&&state.natal;}
function isBirthMoment() {return natalReference()&&Math.abs(state.time-state.natal.instant)<1000;}
function chartAsc() {return state.mode==='collective'?null:state.walkthrough&&state.view==='horizon'?state.asc:natalReference()?state.birthAsc:state.asc;}
function compute() {
 state.sky=positions(state.time);
 state.asc=state.place?ascendant(state.time,state.place):null;
}
function connections() {
 const result=[], personal=natalReference()&&!isBirthMoment();
 const left=state.sky,right=personal?state.birth:state.sky;
 for(let i=0;i<left.length;i++){
  if(i>=10)continue;
  for(let j=personal?0:i+1;j<right.length;j++){
   if(j>=10)continue;
   const distance=Math.abs(signed(left[i].lon-right[j].lon));
   const aspect=aspectTypes.reduce((best,a)=>Math.abs(distance-a.angle)<Math.abs(distance-best.angle)?a:best);
   const orb=Math.abs(distance-aspect.angle);
   if(orb<=5)result.push({...aspect,i,j,orb,distance,personal});
  }
 }
 return result.sort((a,b)=>a.orb-b.orb);
}
function wallParts(date,zone) {
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(date);
 const p=Object.fromEntries(parts.map(v=>[v.type,v.value]));
 return {date:p.year+'-'+p.month+'-'+p.day,time:p.hour+':'+p.minute};
}
function localToInstant(date,time,zone,override) {
 const components=(date+'T'+time).match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/);
 if(!components)throw Error('Enter a complete date and time.');
 const nums=components.slice(1).map(Number);
 const wall=Date.UTC(nums[0],nums[1]-1,nums[2],nums[3],nums[4]);
 if(nums[0]<1900||nums[0]>2100)throw Error('Choose a date between 1900 and 2100.');
 new Intl.DateTimeFormat('en',{timeZone:zone}).format(new Date());
 if(override){
  const match=override.replace('−','-').match(/^([+-])(\d{2}):(\d{2})$/);
  if(!match||Number(match[2])>14||Number(match[3])>59)throw Error('Enter a UTC offset such as −08:00.');
  const offset=(Number(match[2])*60+Number(match[3]))*(match[1]==='-'?-1:1);
  const instant=new Date(wall-offset*60000),actual=wallParts(instant,zone);
  if(actual.date!==date||actual.time!==time)throw Error('That UTC offset does not match this local date, time, and time zone.');
  return instant;
 }
 let guess=wall;
 for(let i=0;i<4;i++){
  const parts=wallParts(new Date(guess),zone);
  const shown=Date.parse(parts.date+'T'+parts.time+':00Z');
  guess+=wall-shown;
 }
 const candidates=[];
 for(let offset=-180;offset<=180;offset+=15){
  const candidate=new Date(guess+offset*60000),p=wallParts(candidate,zone);
  if(p.date===date&&p.time===time)candidates.push(candidate);
 }
 if(!candidates.length)throw Error('That local time was skipped during a clock change. Check the recorded time.');
 if(candidates.length>1)throw Error('That time occurs twice during a clock change. Add the recorded UTC offset below.');
 return candidates[0];
}
function contextZone() {return state.mode==='collective'?'UTC':natalReference()?state.natal.place.zone:state.place?.zone||'UTC';}
function updateHeading() {
 if(document.activeElement!==$('time-scrub')){$('time-scrub').value=0;$('time-offset').textContent='±12 hours';timeAnchor=state.time.getTime();}
 const zone=contextZone();
 $('moment-label').textContent=new Intl.DateTimeFormat(undefined,{timeZone:zone,month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'}).format(state.time);
 $('context-label').textContent=state.mode==='collective'?'The shared sky':state.mode==='local'?'The sky at this place':isBirthMoment()?'Your birth moment':'Your birth chart + moving sky';
 $('place-label').textContent=(state.mode==='collective'?'Earth-centered · UTC':state.mode==='local'?state.place.name:state.natal.name+' · '+state.natal.place.name)+' · Tropical · Whole Sign';
 $('birth-actions').hidden=!natalReference();
 $('view-tag').textContent=state.view==='earth'?'Zodiac directions':'Local horizon';
 $('view-angle').disabled=state.view==='horizon';
 $('show-artwork').disabled=state.view==='horizon';
 $('chart-key').textContent=natalReference()&&!isBirthMoment()?'Outer planet ring = selected sky · inner muted symbols = birth placements':'';
 $('sky-caption').textContent=state.view==='horizon'?'Eastern sky · the ASC marker is where the zodiac meets this horizon. Planet positions are geocentric.':'Constellation stars use catalogue coordinates; illustrations are symbolic overlays. Tropical signs are a separate reference. Sizes and distances are illustrative.';
}
function refresh(recalculate=true) {
 if(!window.Astronomy)return;
 if(recalculate)compute();
 updateHeading();drawWheel();drawSky();renderBodies();renderExplanation();renderAspects();
}
function stopWalkthrough() {
 clearTimeout(state.timer);state.timer=null;state.walkthrough=false;state.revealed=null;$('walkthrough').hidden=true;
}
function setTime(date) {
 if(!Number.isFinite(date.getTime())||date.getUTCFullYear()<1900||date.getUTCFullYear()>2100){$('status').textContent='Explore dates between 1900 and 2100.';return;}
 stopWalkthrough();state.time=date;state.selectedAspect=null;refresh();
}
function selectBody(index) {
 state.selected=index;state.selectedAspect=null;
 state.angle=state.sky[index].lon;$('view-angle').value=Math.round(state.angle);$('view-angle-label').textContent=Math.round(state.angle)+'°';
 refresh(false);
}
function makeText(tag,text,className) {
 const el=document.createElement(tag);el.textContent=text;if(className)el.className=className;return el;
}
function renderBodies() {
 const list=$('body-list');list.replaceChildren();
 state.sky.forEach(p=>{
  const button=document.createElement('button');button.type='button';button.setAttribute('aria-pressed',String(state.selected===p.i&&!state.selectedAspect));
  button.append(makeText('b',SYMBOLS[p.i]+'\uFE0E '+p.name),makeText('span',SIGNS[signOf(p.lon)]+(p.retro?' · ℞':'')));
  button.addEventListener('click',()=>selectBody(p.i));list.append(button);
 });
}
function renderExplanation() {
 const target=$('explanation');target.replaceChildren();
 if(state.selectedAspect){
  const a=state.selectedAspect,p=state.sky[a.i],q=a.personal?state.birth[a.j]:state.sky[a.j];
  target.append(makeText('h2',(a.personal?'Moving ':'')+p.name+' '+a.name+' '+(a.personal?'birth ':'')+q.name));
  target.append(makeText('p','Separation '+a.distance.toFixed(2)+'° · exact aspect '+a.angle+'° · difference '+a.orb.toFixed(2)+'°','readout'));
  target.append(makeText('p','An aspect measures the angle between these two positions around the zodiac. The highlighted line joins those positions.'));
  target.append(makeText('p','Astrological symbolism: '+a.text+' Consider '+bodyThemes[p.name][0]+' together with '+bodyThemes[q.name][0]+'.','meaning-note'));
  return;
 }
 const p=state.sky[state.selected],sign=signOf(p.lon),house=houseOf(p.lon,chartAsc());
 target.append(makeText('h2',p.name+' in '+SIGNS[sign]));
 target.append(makeText('p',longitudeText(p.lon)+(house?' · House '+house:'')+(p.retro?' · Retrograde':''),'readout'));
 const note=p.i>=10?'Mean lunar node · a calculated crossing point of the Moon’s orbital plane.':'Look outward from Earth toward '+p.name+'. This direction falls in the tropical zodiac section '+SIGNS[sign]+'.';
 target.append(makeText('p',note));
 const parts=document.createElement('div');parts.className='meaning-parts';
 const meanings=[
  [p.name+' · what',bodyThemes[p.name][1]],
  [SIGNS[sign]+' · how',signThemes[sign][1]]
 ];
 if(house)meanings.push(['House '+house+' · where',HOUSES[house-1][0]+'. '+HOUSES[house-1][1]]);
 const detail=makeText('p',bodyThemes[p.name][1],'meaning-note');
 meanings.forEach(([title,text],i)=>{
  const button=document.createElement('button');button.type='button';button.textContent=title;button.setAttribute('aria-pressed',String(i===0));
  button.addEventListener('click',()=>{parts.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));detail.textContent=text;});parts.append(button);
 });
 target.append(parts,detail);
 target.append(makeText('p','In astrological interpretation, '+bodyThemes[p.name][0]+' is explored through '+SIGNS[sign]+' themes'+(house?' in the area of '+HOUSES[house-1][0].toLowerCase():'')+'.'));
 if(p.retro&&p.i<10)target.append(makeText('p','Retrograde means this planet’s zodiac longitude is decreasing at the selected moment, as seen from Earth. Track several days to see its apparent change of direction.'));
 if(natalReference()&&!isBirthMoment()){
  const birth=state.birth[p.i];
  target.append(makeText('p','At birth: '+longitudeText(birth.lon)+(state.birthAsc===null?'':' · house '+houseOf(birth.lon,state.birthAsc))+'. Your natal placements provide the fixed reference for the moving sky.','readout'));
 }
}
function renderAspects() {
 const list=$('aspect-list');list.replaceChildren();
 connections().slice(0,18).forEach(a=>{
  const button=document.createElement('button');button.type='button';
  button.textContent=(a.personal?'Moving ':'')+BODIES[a.i]+' '+a.name+' '+(a.personal?'birth ':'')+BODIES[a.j]+' · '+a.orb.toFixed(1)+'° margin';
  button.addEventListener('click',()=>{state.selectedAspect=a;state.selected=a.i;state.angle=state.sky[a.i].lon;refresh(false);$('explanation').scrollIntoView({block:'nearest',behavior:'smooth'});});
  list.append(button);
 });
 if(!list.children.length)list.append(makeText('p','No major planet-to-planet aspects within the current 5° margin.'));
}
function prepareCanvas(id) {
 const canvas=$(id),rect=canvas.getBoundingClientRect(),size=Math.max(1,rect.width),height=id==='wheel'?size:Math.max(1,rect.height),ratio=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(size*ratio);canvas.height=Math.round(height*ratio);
 const ctx=canvas.getContext('2d');ctx.setTransform(ratio,0,0,ratio,0,0);ctx.clearRect(0,0,size,height);
 return {canvas,ctx,w:size,h:height};
}
function line(ctx,a,b,color,width=1) {
 ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();
}
function text(ctx,label,x,y,size=12,color='#c8bfd8',align='center') {
 ctx.font=size+'px Figtree, sans-serif';ctx.fillStyle=color;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(label,x,y);
}
function orb(ctx,x,y,r,index,outline=false) {
 ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);
 if(outline){ctx.strokeStyle=COLORS[index];ctx.lineWidth=1.5;ctx.stroke();return;}
 const g=ctx.createRadialGradient(x-r*.4,y-r*.5,0,x,y,r);g.addColorStop(0,COLORS[index]);g.addColorStop(1,'#332d40');ctx.fillStyle=g;ctx.fill();
 if(index===6){ctx.beginPath();ctx.ellipse(x,y,r*1.65,r*.35,-.3,0,Math.PI*2);ctx.strokeStyle=COLORS[index];ctx.stroke();}
}
function visible(p) {return !state.revealed||state.revealed.includes(p.i);}
function drawWheel() {
 if(!state.sky.length)return;
 const {ctx,w}=prepareCanvas('wheel'),cx=w/2,cy=w/2,r=w*.465,asc=chartAsc();
 const rotation=asc===null?0:asc;
 const pos=(lon,radius)=>{const a=(180-(lon-rotation))*DEG;return {x:cx+radius*Math.cos(a),y:cy+radius*Math.sin(a)};};
 const circle=(rad,color,width=1)=>{ctx.beginPath();ctx.arc(cx,cy,rad,0,Math.PI*2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();};
 wheelTargets=[];wheelGeometry={cx,cy,r};
 ctx.fillStyle='#08090c';ctx.beginPath();ctx.arc(cx,cy,r,0,Math.PI*2);ctx.fill();
 for(let degree=0;degree<360;degree++){
  const a=pos(degree,r*.83),b=pos(degree,r*(degree%10===0?.865:degree%5===0?.853:.842));
  line(ctx,a,b,degree%5===0?'#c9c1d488':'#b7acc344',degree%5===0?.8:.5);
 }
 for(let i=0;i<12;i++){
  const boundary=i*30;
  line(ctx,pos(boundary,r*.83),pos(boundary,r),'#b4a8c688');
  const label=pos(boundary+15,r*.928);
  text(ctx,state.names?SIGNS[i].slice(0,3):GLYPHS[i]+'\uFE0E',label.x,label.y,state.names?Math.max(10,w*.028):Math.max(18,w*.052),'#ece8f0');
  wheelTargets.push({...label,type:'sign',index:i});
 }
 if(asc!==null){
  const beginning=signOf(asc)*30;
  for(let i=0;i<12;i++){
   const boundary=beginning+i*30;
   line(ctx,pos(boundary,r*.45),pos(boundary,r*.83),'#a297b25c',.7);
   const label=pos(boundary+15,r*.515);
   text(ctx,String(i+1),label.x,label.y,Math.max(10,w*.027),'#b9afc8');
   wheelTargets.push({...label,type:'house',index:i});
  }
 }
 circle(r,'#c8bdcfaa',1.1);circle(r*.83,'#c8bdcf99');circle(r*.45,'#9688a155',.7);
 const planets=state.sky.filter(visible);
 // Spread labels, retaining a leader to each planet's exact degree.
 const layout=planets.map(p=>({p,lon:norm(p.lon)})).sort((a,b)=>a.lon-b.lon);
 if(layout.length){
  let gap=-1,cut=0;
  layout.forEach((a,i)=>{const d=norm(layout[(i+1)%layout.length].lon-a.lon);if(d>gap){gap=d;cut=(i+1)%layout.length;}});
  const sorted=layout.slice(cut).concat(layout.slice(0,cut));let previous=-Infinity;
  for(let i=0;i<sorted.length;i++){let exact=sorted[i].lon;if(i&&exact<sorted[i-1].exact)exact+=360;while(exact<previous-180)exact+=360;sorted[i].exact=exact;sorted[i].labelLon=Math.max(exact,previous+12);previous=sorted[i].labelLon;}
  for(let i=sorted.length-2;i>=0;i--)sorted[i].labelLon=Math.min(sorted[i].labelLon,sorted[i+1].labelLon-12);
  const shift=sorted.reduce((s,a)=>s+(a.labelLon-a.exact),0)/sorted.length;sorted.forEach(a=>a.labelLon-=shift);
 }
 const transit=natalReference()&&!isBirthMoment()&&!state.walkthrough;
 const aspectPosition=p=>pos(p.lon,r*.445);
 if(state.aspects){
  const aspects=state.selectedAspect?[state.selectedAspect]:connections().filter(a=>!state.walkthrough||(!a.personal&&visible(state.sky[a.i])&&visible(state.sky[a.j])));
  aspects.forEach(a=>{
   const p=state.sky[a.i],q=a.personal?state.birth[a.j]:state.sky[a.j];
   if(!visible(p)||(!a.personal&&!visible(q)))return;
   const color=a.angle===90||a.angle===180?'#d98d9b88':a.angle===0?'#c4b4df77':'#95b5d788';
   line(ctx,aspectPosition(p),aspectPosition(q),state.selectedAspect?'#fff5dc':color,state.selectedAspect?1.7:.75);
  });
 }
 if(transit)state.birth.forEach(p=>{
  const at=pos(p.lon,r*.58);text(ctx,SYMBOLS[p.i]+'\uFE0E',at.x,at.y,12,'#a89abb');
  line(ctx,pos(p.lon,r*.55),pos(p.lon,r*.6),'#b4a5c1',.6);
 });
 layout.forEach(a=>{
  const p=a.p,at=pos(a.labelLon,r*(transit?.73:.70)),degree=pos(p.lon,r*.825),inner=pos(p.lon,r*.46);
  line(ctx,degree,pos(p.lon,r*.79),'#e3dce9aa',.9);
  line(ctx,pos(p.lon,r*.79),pos(a.labelLon,r*.75),'#ada2bc77',.6);
  line(ctx,inner,pos(p.lon,r*.48),'#aaa0b666',.6);
  if(p.i===state.selected&&!state.selectedAspect){ctx.beginPath();ctx.arc(at.x,at.y,w*.035,0,Math.PI*2);ctx.fillStyle='#c5b4e01c';ctx.fill();}
  text(ctx,state.names?p.name.slice(0,3):SYMBOLS[p.i]+'\uFE0E',at.x,at.y,state.names?Math.max(10,w*.027):Math.max(17,w*.045),p.i===state.selected?'#ffffff':'#d0c5df');
  const deg=pos(a.labelLon,r*(transit?.655:.62));
  text(ctx,Math.floor(norm(p.lon)%30)+'°'+(p.retro?' ℞':''),deg.x,deg.y,Math.max(8,w*.021),'#a99fb8');
  wheelTargets.push({...at,type:'body',index:p.i});
 });
 if(asc!==null){
  line(ctx,pos(asc,r*.45),pos(asc,r*1.02),'#eee7f5',1.2);
  text(ctx,'ASC',5,cy-10,9,'#f2eaf9','left');
  text(ctx,'DSC',w-5,cy+10,9,'#b9afc8','right');
  const date=natalReference()&&!state.walkthrough?new Date(state.natal.instant):state.time;
  const theta=(Astronomy.SiderealTime(date)*15+state.place.lon)*DEG,eps=obliquity(date);
  const mc=norm(Math.atan2(Math.sin(theta)/Math.cos(eps),Math.cos(theta))/DEG);
  for(const [lon,title] of [[mc,'MC'],[mc+180,'IC']]){
   line(ctx,pos(lon,r*.45),pos(lon,r*.825),'#cfbfd077',.8);
   const at=pos(lon,r*1.045);text(ctx,title,at.x,at.y,9,'#c6b9d1');
  }
 }
 $('wheel').setAttribute('aria-label','Traditional tropical chart for '+$('moment-label').textContent+(asc===null?' without houses':', '+longitudeText(asc)+' rising, Whole Sign houses')+'. Select planets, signs, or houses.');
}
function drawSky() {
 if(!state.sky.length)return;
 const {ctx,w,h}=prepareCanvas('sky');skyTargets=[];
 if(state.view==='horizon'&&state.place){drawHorizon(ctx,w,h);return;}
 skyTargets=window.MMTCSky.draw({ctx,w,h,state,visible,colors:COLORS,signs:SIGNS});
}
document.addEventListener('sky-art-ready',()=>{if(state.sky.length)drawSky();});
$('show-artwork').addEventListener('change',event=>{state.artwork=event.target.checked;drawSky();});
function drawHorizon(ctx,w,h) {
 const baseline=h*.67,scaleX=w/180,scaleY=h/130;
 const project=(lon,lat=0)=>{
  const p=horizontal(lon,lat,state.time,state.place);
  return {x:w/2+signed(p.az-90)*scaleX,y:baseline-p.alt*scaleY,front:p.az<=180,alt:p.alt};
 };
 const gradient=ctx.createLinearGradient(0,baseline-100,0,h);gradient.addColorStop(0,'#4c356a00');gradient.addColorStop(.7,'#75567822');gradient.addColorStop(1,'#151a22');
 ctx.fillStyle=gradient;ctx.fillRect(0,0,w,h);
 line(ctx,{x:0,y:baseline},{x:w,y:baseline},'#aa97bf88');
 text(ctx,'Eastern horizon',w-10,baseline+17,11,'#b9b3c5','right');
 const path=[];for(let lon=0;lon<=360;lon+=2)path.push(project(lon));
 for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i];if(a.front&&b.front&&Math.abs(a.x-b.x)<w/2)line(ctx,a,b,'#c8aed56b',1);}
 for(let i=0;i<12;i++){
  const p=project(i*30+15);
  if(p.front&&p.y>15&&p.y<h-30)text(ctx,state.names?SIGNS[i]:GLYPHS[i]+'\uFE0E',p.x,p.y-15,state.names?11:17,'#e1cce8');
 }
 state.sky.forEach(p=>{
  if(!visible(p))return;
  const at=project(p.lon,p.lat);if(!at.front||at.y<12||at.y>h-15)return;
  line(ctx,{x:at.x,y:at.y},{x:at.x,y:baseline},p.i===state.selected?'#dbbd8055':'#0000');
  orb(ctx,at.x,at.y,p.i===state.selected?11:7,p.i);text(ctx,p.name,at.x,at.y+19,11,COLORS[p.i]);skyTargets.push({...at,index:p.i});
 });
 if(state.asc!==null){
  const p=project(state.asc);line(ctx,{x:p.x,y:baseline-18},{x:p.x,y:baseline+9},'#e2c48b',2);
  text(ctx,'ASC · '+SIGNS[signOf(state.asc)],p.x,baseline+39,12,'#e2c48b');
 }
 text(ctx,'N',10,baseline+15,10,'#b9b3c5','left');text(ctx,'S',w-10,baseline+33,10,'#b9b3c5','right');
}
function handleCanvasSelection(canvas,event,targets) {
 const rect=canvas.getBoundingClientRect(),x=event.clientX-rect.left,y=event.clientY-rect.top;
 let closest=null,distance=28;
 for(const item of targets){const d=Math.hypot(x-item.x,y-item.y);if(d<distance){distance=d;closest=item;}}
 if(!closest)return;
 if(!closest.type||closest.type==='body'){selectBody(closest.index);return;}
 const target=$('explanation');target.replaceChildren();
 if(closest.type==='sign')target.append(makeText('h2',SIGNS[closest.index]),makeText('p','A tropical zodiac sign spans 30°. '+signThemes[closest.index][1]));
 else target.append(makeText('h2','House '+(closest.index+1)+' · '+HOUSES[closest.index][0]),makeText('p',HOUSES[closest.index][1]),makeText('p','Whole Sign houses assign one complete zodiac sign to each house, starting with the rising sign.'));
}
$('sky').addEventListener('click',event=>handleCanvasSelection($('sky'),event,skyTargets));
$('wheel').addEventListener('click',event=>handleCanvasSelection($('wheel'),event,wheelTargets));
let timeAnchor=state.time.getTime();
$('time-scrub').addEventListener('pointerdown',()=>{timeAnchor=state.time.getTime();$('time-scrub').value=0;});
$('time-scrub').addEventListener('focus',()=>{timeAnchor=state.time.getTime();$('time-scrub').value=0;});
$('time-scrub').addEventListener('input',event=>{
 stopWalkthrough();const offset=Number(event.target.value);
 const next=new Date(timeAnchor+offset*3600000);
 if(next.getUTCFullYear()<1900||next.getUTCFullYear()>2100)return;
 state.time=next;state.selectedAspect=null;
 $('time-offset').textContent=(offset>0?'+':'')+offset.toFixed(1)+' hours';refresh();
});
$('view-angle').addEventListener('input',event=>{state.angle=Number(event.target.value);$('view-angle-label').textContent=state.angle+'°';drawSky();});
$('appearance').addEventListener('click',event=>{state.names=!state.names;event.currentTarget.textContent=state.names?'Show symbols':'Show names';event.currentTarget.setAttribute('aria-pressed',String(state.names));drawWheel();drawSky();});
$('show-aspects').addEventListener('change',event=>{state.aspects=event.target.checked;drawWheel();});
document.querySelectorAll('[data-step]').forEach(button=>button.addEventListener('click',()=>setTime(new Date(state.time.getTime()+Number(button.dataset.step)*DAY))));
$('now').addEventListener('click',()=>setTime(new Date()));
function setMode(mode) {
 stopWalkthrough();state.mode=mode;state.selectedAspect=null;
 document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
 if(mode==='collective')state.view='earth';
 if(mode==='local'&&state.localPlace)state.place=state.localPlace;
 if(mode==='natal'){state.time=new Date(state.natal.instant);state.place=state.natal.place;}
 updateViewButtons();refresh();
}
function updateViewButtons() {
 document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===state.view)));
}
document.querySelectorAll('[data-mode]').forEach(button=>button.addEventListener('click',()=>{
 const mode=button.dataset.mode;
 if(mode==='local'&&!state.place){openDetails('local');return;}
 if(mode==='natal'&&!state.natal){openDetails('natal');return;}
 setMode(mode);
}));
document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
 if(button.dataset.view==='horizon'&&!state.place){openDetails('local');return;}
 if(button.dataset.view==='horizon'&&state.mode==='collective')setMode('local');
 state.view=button.dataset.view;updateViewButtons();refresh(false);
}));
function openDetails(purpose) {
 stopWalkthrough();formPurpose=purpose;
 const birth=purpose==='natal',timeOnly=purpose==='time';
 $('form-title').textContent=birth?'Your birth details':timeOnly?'Choose a moment':'Add a place';
 $('form-note').textContent=birth?'Use the recorded birth time and birthplace. The walkthrough will show how that moment becomes your chart.':timeOnly?'This changes the moment shown by the moving sky.':'This describes the sky at a place and moment. Your birth chart uses your birth details.';
 $('birth-fields').hidden=!birth;$('save-option').hidden=!birth;$('offset-options').hidden=purpose==='local';
 $('date-fields').hidden=purpose==='local';$('place-fields').hidden=timeOnly;
 $('chosen-place').hidden=timeOnly;
 const p=birth?state.natal?.place||state.place:state.place;
 const date=birth&&state.natal?new Date(state.natal.instant):state.time;
 const zone=p?.zone||contextZone(),wall=wallParts(date,zone);
 $('date').value=wall.date;$('time').value=wall.time;$('timezone').value=zone;
 $('latitude').value=p?.lat??'';$('longitude').value=p?.lon??'';$('city').value=p?.name||'';
 $('person-name').value=state.natal?.name||'';
 $('chosen-place').textContent=p?p.name+' · '+p.lat.toFixed(4)+', '+p.lon.toFixed(4)+' · '+zone:'Choose a town or enter its coordinates and time zone.';
 $('utc-offset').value='';$('form-error').textContent='';$('search-status').textContent='';$('place-results').replaceChildren();
 $('submit-details').textContent=birth?'Build my chart':timeOnly?'Set this moment':'Use this place';
 $('details-dialog').showModal();
}
$('edit-time').addEventListener('click',()=>openDetails('time'));
$('edit-birth').addEventListener('click',()=>openDetails('natal'));
$('close-details').addEventListener('click',()=>{$('details-dialog').close();searchController?.abort();searchVersion++;});
$('details-dialog').addEventListener('close',()=>{searchController?.abort();searchVersion++;});
function readPlace() {
 const lat=Number($('latitude').value),lon=Number($('longitude').value),zone=$('timezone').value.trim();
 if(!$('latitude').value||!$('longitude').value||!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Choose a matching place, or enter valid latitude and longitude.');
 if(Math.abs(lat)===90)throw Error('The exact geographic poles have no unique east direction. Choose the nearest inhabited location.');
 new Intl.DateTimeFormat('en',{timeZone:zone}).format(new Date());
 return {lat,lon,zone,name:$('city').value.trim()||lat.toFixed(3)+', '+lon.toFixed(3)};
}
$('search-place').addEventListener('click',async()=>{
 const query=$('city').value.trim();if(query.length<2){$('search-status').textContent='Enter at least two characters.';return;}
 searchController?.abort();searchController=new AbortController();const version=++searchVersion;
 $('search-status').textContent='Finding matching places…';$('place-results').replaceChildren();
 try{
  const response=await fetch('https://geocoding-api.open-meteo.com/v1/search?name='+encodeURIComponent(query)+'&count=6&language=en&format=json',{signal:searchController.signal});
  if(!response.ok)throw Error('Place search is unavailable. Use coordinates below or try again.');
  const data=await response.json();if(version!==searchVersion)return;
  const results=(data.results||[]).filter(p=>p.timezone);
  $('search-status').textContent=results.length?'Choose the correct place below.':'No matches. Try a nearby city, or enter coordinates.';
  results.forEach(p=>{
   const name=[p.name,p.admin1,p.country].filter(Boolean).join(', '),button=document.createElement('button');button.type='button';button.textContent=name;
   button.addEventListener('click',()=>{
    $('latitude').value=p.latitude;$('longitude').value=p.longitude;$('timezone').value=p.timezone;$('city').value=name;
    $('chosen-place').textContent=name+' · '+p.latitude.toFixed(4)+', '+p.longitude.toFixed(4)+' · '+p.timezone;
    $('place-results').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
   });$('place-results').append(button);
  });
 }catch(error){if(error.name!=='AbortError'&&version===searchVersion)$('search-status').textContent=error.message||'Place search failed. Use coordinates below.';}
});
$('geolocate').addEventListener('click',()=>{
 if(!navigator.geolocation){$('search-status').textContent='Device location is unavailable. Search for a town or enter coordinates.';return;}
 $('search-status').textContent='Waiting for device location…';
 navigator.geolocation.getCurrentPosition(position=>{
  if(!$('details-dialog').open)return;
  $('latitude').value=position.coords.latitude;$('longitude').value=position.coords.longitude;$('timezone').value=Intl.DateTimeFormat().resolvedOptions().timeZone;
  $('city').value='Device location';$('chosen-place').textContent=position.coords.latitude.toFixed(4)+', '+position.coords.longitude.toFixed(4)+' · '+$('timezone').value;
  $('search-status').textContent='Coordinates added. Confirm the displayed time zone before continuing.';
 },()=>{$('search-status').textContent='Location was unavailable. Search for a town or enter coordinates.';},{timeout:10000});
});
$('details-form').addEventListener('submit',event=>{
 event.preventDefault();$('form-error').textContent='';
 try{
  if(formPurpose==='time'){
   setTime(localToInstant($('date').value,$('time').value,contextZone(),$('utc-offset').value.trim()));
  }else{
   const place=readPlace();
   if(formPurpose==='natal'){
    const instant=localToInstant($('date').value,$('time').value,place.zone,$('utc-offset').value.trim());
    const birth=positions(instant),birthAsc=ascendant(instant,place);
    if(birthAsc===null)throw Error('The rising point is indeterminate at this location and moment.');
    state.natal={name:$('person-name').value.trim()||'Your chart',place,instant:instant.getTime()};
    state.birth=birth;state.birthAsc=birthAsc;
    let saved=true;
    try{if($('save-person').checked)localStorage.setItem('mmtc-natal-v1',JSON.stringify(state.natal));else localStorage.removeItem('mmtc-natal-v1');}catch{saved=false;}
    setMode('natal');$('status').textContent=saved?'Birth chart calculated. Explore a placement or replay its assembly.':'Chart calculated. Device storage was unavailable.';
    $('details-dialog').close();startWalkthrough();return;
   }
   state.localPlace=place;state.place=place;setMode('local');state.view='horizon';updateViewButtons();refresh();
   $('status').textContent='Local chart calculated for '+place.name+'.';
  }
  $('details-dialog').close();
 }catch(error){$('form-error').textContent=error.message||'Check these details and try again.';}
});
function startWalkthrough() {
 if(!state.natal||state.birthAsc===null)return;
 stopWalkthrough();state.mode='natal';state.place=state.natal.place;state.walkthrough=true;state.revealed=[];state.view='horizon';updateViewButtons();
 $('walkthrough').hidden=false;
 const end=state.natal.instant,start=end-2*3600000,duration=4200,began=performance.now();
 $('walkthrough-text').textContent='Watch the eastern horizon as the clock approaches your birth moment.';
 function tick(){
  if(!state.walkthrough)return;
  const progress=Math.min(1,(performance.now()-began)/duration),ease=1-Math.pow(1-progress,3);
  state.time=new Date(start+(end-start)*ease);refresh();
  if(progress<1){state.timer=setTimeout(tick,80);return;}
  $('walkthrough-text').textContent=SIGNS[signOf(state.birthAsc)]+' rising. This whole sign becomes house 1; the other houses follow in order.';
  state.timer=setTimeout(()=>reveal(0),1500);
 }
 function reveal(index){
  if(!state.walkthrough)return;
  if(index>=BODIES.length){
   stopWalkthrough();state.time=new Date(end);refresh();$('status').textContent='Your chart is assembled. Tap a planet, sign, house, or connection to explore.';return;
  }
  state.view='earth';updateViewButtons();state.revealed.push(index);state.selected=index;state.angle=state.birth[index].lon;
  $('view-angle').value=Math.round(state.angle);$('view-angle-label').textContent=Math.round(state.angle)+'°';
  $('walkthrough-text').textContent=BODIES[index]+' → '+SIGNS[signOf(state.birth[index].lon)]+' → house '+houseOf(state.birth[index].lon,state.birthAsc)+'. Follow the same position in both views.';
  refresh();state.timer=setTimeout(()=>reveal(index+1),1100);
 }
 tick();
}
$('replay').addEventListener('click',startWalkthrough);
$('skip').addEventListener('click',()=>{stopWalkthrough();state.time=new Date(state.natal.instant);refresh();$('status').textContent='Birth chart ready.';});
$('birth-moment').addEventListener('click',()=>setTime(new Date(state.natal.instant)));
new ResizeObserver(()=>{if(state.sky.length){drawWheel();drawSky();}}).observe($('wheel'));
new ResizeObserver(()=>{if(state.sky.length)drawSky();}).observe($('sky'));
function init() {
 if(!window.Astronomy){
  $('status').textContent='The calculation library did not load. Refresh to try again.';
  document.querySelectorAll('button,input').forEach(el=>el.disabled=true);return;
 }
 try{
  const raw=localStorage.getItem('mmtc-natal-v1');
  if(raw){
   const saved=JSON.parse(raw);
   if(typeof saved.name==='string'&&Number.isFinite(saved.instant)&&Number.isFinite(saved.place?.lat)&&Number.isFinite(saved.place?.lon)&&Math.abs(saved.place.lat)<90&&Math.abs(saved.place.lon)<=180){
    new Intl.DateTimeFormat('en',{timeZone:saved.place.zone}).format(new Date(saved.instant));
    state.natal=saved;state.birth=positions(new Date(saved.instant));state.birthAsc=saved.timeUnknown?null:ascendant(new Date(saved.instant),saved.place);
   }
  }
 }catch{/* A malformed or unavailable saved profile does not block the shared sky. */}
 try{compute();state.angle=state.sky[0].lon;$('view-angle').value=Math.round(state.angle);$('view-angle-label').textContent=Math.round(state.angle)+'°';refresh(false);$('status').textContent='Tap a placement to learn. Use the time controls to watch the chart change.';}
 catch(error){$('status').textContent='The sky could not be calculated. Refresh to try again.';console.error(error);}
}
init();
})();