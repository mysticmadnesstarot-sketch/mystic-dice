// Run from repo root: node tools/tests/drawer-carousel.test.mjs
import { TableDrawerController, planDrawerPages, planDesktopDrawerPages, drawerMetrics, drawerArrowInset } from '../../public/table/drawer.js';
import { TABLE_TOOLS } from '../../public/table/tools.js';
function assert(value,message){if(!value)throw Error(message);}
const newOracles=new Set(["caraglio-gods","egyptian-pantheon","yoshitoshi-moon","aesop-fables","bauer-folklore"]);
const beforeOracles=TABLE_TOOLS.filter(t=>!newOracles.has(t.id));
const baseline=beforeOracles.filter(t=>t.id!=="besancon-renault");
const pages=planDrawerPages(baseline);
assert(pages.length===2,'current catalog fits two two-row pages');
assert(pages.every(p=>p.length<=2),'two rows maximum');
assert(new Set(pages.flat(2).map(t=>t.id)).size===baseline.length,'every tool appears once');
assert(pages[0][0].map(t=>t.id).join(',')==='jtow-pocket,rws-1909,sola-busca,marseille-dodal,wirth-1889','deck-first row');
assert(pages[0][1].map(t=>t.id).join(',')==='papus-1909,tarot,arcane','deck and two dice boxes');
assert(pages[1].length===2 && pages[1][0].length===5 && pages[1][1].length===5,'second page two compact rows');
assert(pages[1][0].map(t=>t.id).join(',')==='jtow-2e,celestial-tiles,animal-arcana,etteilla-i-1789,etteilla-ii-1890','tile sets and 2e on second page');
assert(pages[1][1][0].id==='zodiac','third box leads the lower row for peek');
assert(pages[1].flat().filter(t=>t.row==='vintage').length===6,'remaining historical decks stay together');
const current=planDrawerPages(TABLE_TOOLS);
assert(current.length===3 && current.every(p=>p.flat().length>=5),'new catalog balances remaining slides');
assert(current.flat(2).length===TABLE_TOOLS.length && new Set(current.flat(2).map(t=>t.id)).size===TABLE_TOOLS.length,'new catalog contains each tool once');
assert(current[1][1][0].id==='zodiac','new catalog preserves box peek');
const expanded=[...TABLE_TOOLS,...Array.from({length:28},(_,i)=>({id:'future'+i,row:'vintage'}))];
assert(planDrawerPages(expanded).flat(2).length===expanded.length,'library growth preserves all items');
assert(planDrawerPages(expanded).every(p=>p.length<=2),'future pages still capped');
const desktopPages=planDesktopDrawerPages(TABLE_TOOLS);
assert(desktopPages.length===2 && desktopPages[0].flat().length>pages[0].flat().length,'desktop reveals more tools on the first page');
assert(desktopPages.every(p=>p.length<=2),'desktop remains two rows');
assert(new Set(desktopPages.flat(2).map(t=>t.id)).size===TABLE_TOOLS.length && desktopPages.flat(2).length===TABLE_TOOLS.length,'desktop includes each tool exactly once');
assert(planDesktopDrawerPages(expanded).flat(2).length===expanded.length,'desktop growth preserves catalog');
for(const [w,h,rows] of [[320,568,pages],[390,844,pages],[680,900,pages],[1000,850,desktopPages],[1240,850,desktopPages]]){
  const {peek,pageWidth,scale,gutter}=drawerMetrics(w,h,56,true);
  assert(peek===0&&pageWidth===w&&gutter>=20,'desktop slide fills clip with arrow gutter '+w);
  for(const row of rows.flat()){
    const gap=Math.max(4,Math.min(12,scale*12));
    const need=row.reduce((sum,t)=>sum+(Math.max(86,t.dimensionsMm.width)*scale+8),0)+gap*(row.length-1);
    assert(need<=pageWidth-2*gutter+.01,'compact desktop row fits '+w+': '+need);
    const inset=drawerArrowInset(rows,{pageWidth,scale,gutter});
    assert(inset>=3 && inset+Math.min(38,gutter-6)<=(pageWidth-need)/2,'fixed arrow never overlaps group '+w);
  }
}
for(const [w,h] of [[320,568],[375,667],[390,844],[430,860],[680,900],[680,390]]){
  const {peek,pageWidth,scale}=drawerMetrics(w,h);
  assert(peek>0 && pageWidth+2*peek===w,'both adjacent pages peek');
  assert(480*scale+24+8+10<=pageWidth+0.01,'dice boxes fit within page '+w);
  assert(70*scale+8 <= (pageWidth-26)/5 + .01,'five historical wells fit '+w);
  assert(440*scale+66 <= pageWidth+.01,'mixed row fits '+w);
  assert(390*scale+42 <= pageWidth+.01,'deck and two boxes fit '+w);
  // Grid min tracks keep the first box close enough to the next slide edge.
  const rowSpace=pageWidth-10-4*4;
  const boxWidth=160*scale+8;
  const cardWidth=70*scale+8;
  const firstTrack=Math.max(boxWidth, rowSpace/5);
  assert(5+(firstTrack-boxWidth)/2 < peek,'neighboring Zodiac box is visible '+w);
  assert(scale>0 && scale<=.9,'valid scale');
  const lastOffset=peek-(pages.length-1)*pageWidth;
  assert(lastOffset+(pages.length-1)*pageWidth===peek,'last page aligns at same offset');
  const estimatedDropSpace=h-56-(2*125*scale+(h<=480?140:206+(w<=360?24:0)));
  assert(estimatedDropSpace>=64,'tabletop drop space remains at '+w+'x'+h);
}
class Target {
  constructor(){this.events={};this.attrs={};this.style={setProperty:(k,v)=>this.style[k]=v};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k)};}
  addEventListener(k,fn){(this.events[k]??=[]).push(fn);}
  fire(k,e={}){for(const fn of this.events[k]||[])fn(e);}
  setAttribute(k,v){this.attrs[k]=v;}
  querySelector(){return null;}
  getBoundingClientRect(){return {left:0,right:390,top:60,bottom:450};}
}
globalThis.window=new Target();
if(!globalThis.performance)globalThis.performance={now:()=>Date.now()};
globalThis.document=new Target();
const drawer=Object.create(TableDrawerController.prototype);
drawer.drawerEl=new Target();drawer.shelfEl=new Target();drawer.trackEl=new Target();
drawer.pages=pages;drawer.pageEls=pages.map(()=>new Target());drawer.pipEls=pages.map(()=>new Target());
drawer.pageIndex=0;drawer.isOpen=true;drawer.carouselMetrics=drawerMetrics(390,844);
drawer.facePreview={remove(){},hide(){},prepare(){},show(){return true;}};
drawer.onTable=new Set();drawer.scrimEl=new Target();drawer.handleEl=new Target();drawer.getHeaderBottom=()=>56;
let placements=0;drawer.onPlaceDeck=()=>placements++;
const tile=new Target();drawer._bindItemInteractions(tile,{id:'rws-1909',kind:'deck',dimensionsMm:{width:70,height:120}});
drawer._bindCarousel();drawer._bindEvents();drawer._goToPage(0);
function pointer(type,x,y,target=window,fromTile=false){
  const e={pointerType:'touch',isPrimary:true,pointerId:1,button:0,clientX:x,clientY:y,target:{closest(s){return fromTile&&s.includes('.drawer-item')?tile:null;}},preventDefault(){}};
  target.fire(type,e);
  if(target===tile&&type==='pointerdown')drawer.drawerEl.fire(type,e);
}
pointer('pointerdown',270,130,tile,true);
pointer('pointermove',190,132);assert(drawer.trackEl.classes.has('is-swiping'),'follows finger');
assert(drawer.trackEl.style.transform.includes('-54px'),'drag translates from peek');
assert(drawer.drawerEl.style['--drawer-wood-x']==='-80px','wood follows finger one to one');
assert(drawer.drawerEl.classes.has('is-carousel-swiping'),'wood moves without easing during drag');
pointer('pointerup',140,132);assert(drawer.pageIndex===1,'swipe on cubby advances');
assert(!placements && !drawer.previewTile,'swipe neither previews nor places');
assert(drawer.drawerEl.style['--drawer-wood-x']===(-drawer.carouselMetrics.pageWidth)+'px','wood settles with next page');
assert(!drawer.drawerEl.classes.has('is-carousel-swiping'),'wood easing restored after drag');
assert(drawer.pageEls[0].inert && !drawer.pageEls[1].inert,'off-page cubbies inert');
assert(drawer.pipEls[1].attrs['aria-current']==='true','active pip updates');
pointer('pointerdown',380,130,drawer.drawerEl);pointer('pointerup',380,130);
assert(drawer.pageIndex===1,'right edge of last page does not advance');
assert(drawer.drawerEl.style['--drawer-wood-x']===(-drawer.carouselMetrics.pageWidth)+'px','grain stays aligned');
pointer('pointerdown',140,130,drawer.drawerEl);
pointer('pointermove',270,131);pointer('pointerup',270,131);
assert(drawer.pageIndex===0,'right swipe returns');
assert(drawer.drawerEl.style['--drawer-wood-x']==='0px','wood returns to original alignment');
pointer('pointerdown',380,130,drawer.drawerEl);pointer('pointerup',380,130);
assert(drawer.pageIndex===1,'tap next peek advances');
pointer('pointerdown',5,130,drawer.drawerEl);pointer('pointerup',5,130);
assert(drawer.pageIndex===0,'tap previous peek returns');
drawer.advancePage();
assert(drawer.pageIndex===1 && drawer.drawerEl.style['--drawer-wood-x']===(-drawer.carouselMetrics.pageWidth)+'px' && drawer.pipEls[1].attrs['aria-current']==='true','tutorial advances with synchronized wood and pips');
drawer.advancePage();
assert(drawer.pageIndex===0 && drawer.drawerEl.style['--drawer-wood-x']==='0px','replayed tutorial can turn back from last page');
pointer('pointerdown',260,130,tile,true);pointer('pointermove',190,130);pointer('pointercancel',190,130);
assert(drawer.pageIndex===0&&!drawer.trackEl.classes.has('is-swiping'),'canceled gesture settles');
pointer('pointerdown',100,130,tile,true);pointer('pointerup',100,130);
assert(drawer.previewTile===tile&&!placements,'first tap still previews');
pointer('pointerdown',100,130,tile,true);pointer('pointerup',100,130);
assert(placements===1,'second tap still places');
pointer('pointerdown',100,130,tile,true);pointer('pointermove',101,175);pointer('pointerup',101,175);
assert(placements===2&&drawer.pageIndex===0,'downward drag still places');
drawer.navButtons=[{},{}];drawer.desktopMedia={matches:true};
drawer.carouselMetrics=drawerMetrics(1240,850,56,true);
drawer._goToPage(0);
assert(drawer.navButtons[0].disabled && !drawer.navButtons[1].disabled,'desktop arrow boundary at first page');
for(let i=0;i<3;i++)drawer.drawerEl.fire('wheel',{deltaX:5,deltaY:6,deltaMode:0,preventDefault(){}});
assert(drawer.pageIndex===1 && !drawer.navButtons[0].disabled && drawer.navButtons[1].disabled,'desktop horizontal wheel advances and arrow state follows');
assert(drawer.trackEl.style.transform==='translate3d(-1240px,0,0)','desktop next page aligns without any peek');
drawer.drawerEl.fire('wheel',{deltaX:-90,deltaY:0,deltaMode:0,preventDefault(){}});
assert(drawer.pageIndex===1,'one wheel gesture does not turn twice');
drawer._goToPage(99);assert(drawer.pageIndex===pages.length-1,'clamps at last page');
drawer._goToPage(-5);assert(drawer.pageIndex===0,'clamps at first page');
drawer.isOpen=false;
drawer.handleEl.disabled=true;
pointer('pointerdown',100,20,drawer.handleEl);
pointer('pointermove',100,95,drawer.handleEl);
pointer('pointerup',100,95,drawer.handleEl);
assert(!drawer.isOpen,'locked guide handle cannot open with mouse or touch drag');
// Dragging into the return strip opens the correct page; drop keeps it open.
drawer.handleEl.disabled=false;drawer.drawerEl.offsetHeight=400;drawer.dropZoneEl=new Target();
drawer.open=function(){this.isOpen=true;};drawer.close=function(){this.isOpen=false;};
assert(!drawer.updatePutAwayDropZone(true,500,'zodiac')&&!drawer.isOpen,'arrow approach does not open from cloth');
assert(drawer.updatePutAwayDropZone(true,110,'zodiac')&&drawer.isOpen&&drawer.pageIndex===1,'return drag opens correct page');
assert(drawer.finishPutAwayDrag(300,{toolId:'zodiac'})&&drawer.isOpen,'drop anywhere in open drawer leaves it open');
drawer.close();drawer.updatePutAwayDropZone(true,100,'rws-1909');
drawer.updatePutAwayDropZone(true,500,'rws-1909');
assert(!drawer.isOpen&&!drawer.finishPutAwayDrag(500),'withdraw drag closes automatic drawer without returning');
drawer.updatePutAwayDropZone(true,100,'rws-1909');
assert(!drawer.finishPutAwayDrag(100,{cancelled:true})&&!drawer.isOpen,'cancel closes automatically opened drawer without returning');
drawer.open();drawer.updatePutAwayDropZone(true,200,'rws-1909');
assert(!drawer.finishPutAwayDrag(500)&&drawer.isOpen,'manually opened drawer survives drag away');
drawer.onTable.add('rws-1909');let returned=null;
drawer.onPutAwayTool=id=>{returned=id;};
drawer._activateItem(tile,{id:'rws-1909'});
assert(returned==='rws-1909'&&drawer.isOpen&&placements===2,'empty cubby returns through separate callback without placing or closing');
drawer.close();drawer.handleEl.disabled=true;
drawer.updatePutAwayDropZone(true,100,'rws-1909');
assert(!drawer.finishPutAwayDrag(100)&&!drawer.isOpen,'guide lock blocks drag return');
console.log('PASS: baseline two pages and balanced expanded catalog, historical five-column grid, max two rows, future growth, tabletop drop space, six viewport sizes, swipe/peek, pips, cancel, tap and drag compatibility.');
