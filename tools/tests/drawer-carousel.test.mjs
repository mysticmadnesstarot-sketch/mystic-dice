// Run from repo root: node tools/tests/drawer-carousel.test.mjs
import { TableDrawerController, planShelf, categoryOf, drawerMetrics, drawerColumnWidth } from '../../public/table/drawer.js';
import { TABLE_TOOLS } from '../../public/table/tools.js';
function assert(value,message){if(!value)throw Error(message);}
const pages=planShelf(TABLE_TOOLS,{todayId:'game-of-hope-1799'});
assert(pages.map(p=>p.category).join()==='tools','one unified drawer page: Tools');
const toolsPage=pages[0];
const withBundles=planShelf(TABLE_TOOLS,{todayId:'game-of-hope-1799',bundles:[{name:'Test bundle',cents:999,decks:['rws-1909','marseille-dodal']}]});
assert(withBundles.map(p=>p.category).join()==='tools,bundles','optional Bundles page when active');
const starred=planShelf(TABLE_TOOLS,{favoriteIds:['rws-1909','zodiac','gone'],recentIds:['zodiac','rws-1909']})[0];
assert(starred.label==='Favorites' && starred.favorites.map(t=>t.id).join()==='zodiac,rws-1909','favorites that exist, most recently used first');
const listed=pages.flatMap(p=>p.flat());
assert(listed.length===TABLE_TOOLS.length && new Set(listed.map(t=>t.id)).size===TABLE_TOOLS.length,'every tool is listed once');
assert(toolsPage.sections.map(s=>s.name).join()==='Tarot,Dice & Casting,Ritual,Lenormand,Fortune telling,Oracle,Mats,Astrology','unified sections in order');
assert(toolsPage.sections.find(s=>s.id==='dice').rows.length===2,'dice boxes and casting sets share Dice & Casting');
assert(toolsPage.sections.find(s=>s.id==='ritual').rows[0].filter(t=>t.id!=='twelve-nights').length===2,'the two candles sit in Ritual, beside a season’s object when one is on');
assert(toolsPage.sections.find(s=>s.id==='astrology').rows[0].length===3,'the three sky tools share a row');
const desktopPages=planShelf(TABLE_TOOLS,{todayId:'game-of-hope-1799',desktop:true});
assert(toolsPage.featured.id==='game-of-hope-1799' && toolsPage.label==='Start here' && toolsPage.favorites.length>1,'new visitors get starters where favorites go');
const expanded=[...TABLE_TOOLS,...Array.from({length:28},(_,i)=>({id:'future'+i,kind:'deck'}))];
assert(planShelf(expanded).flatMap(p=>p.flat()).length===expanded.length,'library growth preserves all items');
for(const [w,h,rows] of [[320,568,pages],[390,844,pages],[680,900,pages],[1000,850,desktopPages],[1240,850,desktopPages]]){
  const {pageWidth,scale,gutter}=drawerMetrics(w,h,56,true);
  assert(pageWidth===w&&gutter>=20,'desktop slide fills clip with arrow gutter '+w);
  for(const row of rows.flat()){
    const gap=Math.max(4,Math.min(12,scale*12));
    const need=row.reduce((sum,t)=>sum+(Math.max(86,t.dimensionsMm.width)*scale+8),0)+gap*(row.length-1);
    assert(need<=pageWidth-2*gutter+.01,'compact desktop row fits '+w+': '+need);
    const column=drawerColumnWidth(rows,{pageWidth,scale,gutter});
    assert(column>=need-.01 && column<=pageWidth-2*gutter,'every row fits the shared column '+w);
  }
}
for(const [w,h] of [[320,568],[375,667],[390,844],[430,860],[680,900],[680,390]]){
  const {pageWidth,scale}=drawerMetrics(w,h);
  assert(pageWidth===w,'each tab has the drawer to itself');
  assert(480*scale+24+8+10<=pageWidth+0.01,'dice boxes fit within page '+w);
  assert(70*scale+8 <= (pageWidth-26)/5 + .01,'five historical wells fit '+w);
  assert(440*scale+66 <= pageWidth+.01,'mixed row fits '+w);
  assert(390*scale+42 <= pageWidth+.01,'deck and two boxes fit '+w);
  // Grid min tracks keep the first box close enough to the next slide edge.
  const rowSpace=pageWidth-10-4*4;
  const boxWidth=160*scale+8;
  const cardWidth=70*scale+8;
  const firstTrack=Math.max(boxWidth, rowSpace/5);
  assert(scale>0 && scale<=.9,'valid scale');
    const estimatedDropSpace=h-56-(2*125*scale+(h<=480?140:206+(w<=360?24:0)));
  assert(estimatedDropSpace>=64,'tabletop drop space remains at '+w+'x'+h);
}
class Target {
  constructor(){this.events={};this.attrs={};this.style={setProperty:(k,v)=>this.style[k]=v};this.classes=new Set();this.classList={add:k=>this.classes.add(k),remove:k=>this.classes.delete(k),toggle:(k,v)=>v?this.classes.add(k):this.classes.delete(k),contains:k=>this.classes.has(k)};}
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
const two=[Object.assign([[{id:'rws-1909'}]],{category:'cards'}),Object.assign([[{id:'zodiac'}]],{category:'tools'})];
drawer.pages=two;drawer.pageEls=two.map(()=>new Target());drawer.pipEls=two.map(p=>Object.assign(new Target(),{tabCategory:p.category}));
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
// Sideways does nothing here: only the tab names change tabs
pointer('pointerdown',270,130,tile,true);pointer('pointermove',190,132);pointer('pointerup',90,132);
assert(drawer.pageIndex===0 && !placements && !drawer.previewTile && drawer.trackEl.style.transform==='translate3d(0px,0,0)','a sideways swipe leaves the tab, the page and the tools where they are');
pointer('pointerdown',380,130,drawer.drawerEl);pointer('pointerup',380,130);
assert(drawer.pageIndex===0,'a tap at the edge changes nothing');
// Up and down scrolls the list, however the finger drifts
Object.assign(drawer.pageEls[0],{scrollHeight:900,clientHeight:300,scrollTop:0});
globalThis.requestAnimationFrame=()=>0;
pointer('pointerdown',200,300,drawer.drawerEl);pointer('pointermove',215,286);pointer('pointermove',290,150);
assert(drawer.pageEls[0].scrollTop===150 && drawer.trackEl.style.transform==='translate3d(0px,0,0)','the list scrolls with no sideways drift');
pointer('pointerup',290,150);
drawer.drawerEl.fire('wheel',{deltaX:80,deltaY:40,deltaMode:0,preventDefault(){}});
assert(drawer.pageEls[0].scrollTop===190 && drawer.pageIndex===0,'a wheel scrolls and never changes tabs');
drawer.pageEls[0].scrollTop=0;
drawer._goToPage(1);
assert(drawer.pageIndex===1 && drawer.trackEl.style.transform===`translate3d(${-drawer.carouselMetrics.pageWidth}px,0,0)` && drawer.drawerEl.style['--drawer-wood-x']===(-drawer.carouselMetrics.pageWidth)+'px' && drawer.pipEls[1].attrs['aria-current']==='true','a tab name moves the page, the wood and the marker');
assert(drawer.pageEls[0].inert && !drawer.pageEls[1].inert,'tools on the other tab are out of reach');
drawer._goToPage(0);
pointer('pointerdown',100,130,tile,true);pointer('pointerup',100,130);
assert(drawer.previewTile===tile&&!placements,'first tap still previews');
pointer('pointerdown',100,130,tile,true);pointer('pointerup',100,130);
assert(placements===1,'second tap still places');
pointer('pointerdown',100,130,tile,true);pointer('pointermove',101,175);pointer('pointerup',101,175);
assert(placements===2&&drawer.pageIndex===0,'downward drag still places');
drawer._goToPage(99);assert(drawer.pageIndex===two.length-1,'clamps at last page');
drawer._goToPage(-5);assert(drawer.pageIndex===0,'clamps at first page');
drawer.isOpen=false;
drawer.handleEl.disabled=true;
pointer('pointerdown',100,20,drawer.handleEl);
pointer('pointermove',100,95,drawer.handleEl);
pointer('pointerup',100,95,drawer.handleEl);
assert(!drawer.isOpen,'locked guide handle cannot open with mouse or touch drag');
// Putting a tool away never opens the drawer; an open drawer still takes it back on the right page.
drawer.handleEl.disabled=false;drawer.drawerEl.offsetHeight=400;drawer.dropZoneEl=new Target();
drawer.open=function(){this.isOpen=true;};drawer.close=function(){this.isOpen=false;};
assert(!drawer.updatePutAwayDropZone(true,500,'zodiac')&&!drawer.isOpen,'dragging over the cloth is not a put-away');
assert(drawer.updatePutAwayDropZone(true,50,'zodiac')&&!drawer.isOpen,'arming the top strip leaves the drawer shut');
assert(drawer.finishPutAwayDrag(50,{toolId:'zodiac'})&&!drawer.isOpen,'dropping there puts it away with the drawer shut');
assert(!drawer.finishPutAwayDrag(50,{cancelled:true})&&!drawer.isOpen,'cancel does not put away');
drawer.open();
assert(drawer.finishPutAwayDrag(300,{toolId:'zodiac'})&&drawer.isOpen&&drawer.pageIndex===1,'drop anywhere in the open drawer returns it to its page');
assert(!drawer.finishPutAwayDrag(500)&&drawer.isOpen,'manually opened drawer survives drag away');
drawer.onTable.add('rws-1909');let returned=null;
drawer.onPutAwayTool=id=>{returned=id;};
drawer._activateItem(tile,{id:'rws-1909'});
assert(returned==='rws-1909'&&drawer.isOpen&&placements===2,'empty cubby returns through separate callback without placing or closing');
drawer.close();drawer.handleEl.disabled=true;
drawer.updatePutAwayDropZone(true,100,'rws-1909');
assert(!drawer.finishPutAwayDrag(100)&&!drawer.isOpen,'guide lock blocks drag return');
console.log('PASS: unified Tools drawer, optional Bundles, featured and favorites, all sections, six viewport sizes, tabs by name only, scrolling, tap and drag.');
