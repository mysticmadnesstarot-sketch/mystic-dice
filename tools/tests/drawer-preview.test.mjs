// Run with Node from repository root: node tools/tests/drawer-preview.test.mjs
// Deterministic event/timer harness: the real drawer controller, no browser needed.
import { TableDrawerController } from '../../public/table/drawer.js';
import { DrawerPreview, previewLayout, boxPreviewLayout } from '../../public/table/drawer-preview.js';
import { DRAWER_PREVIEWS } from '../../public/table/drawer-preview-data.js';
import { PREVIEW_ASSETS } from '../../public/table/drawer-preview-assets.js';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';

function assert(condition, label) { if (!condition) throw new Error(label); }
class Target {
  constructor() { this.events = {}; this.classList = { add(){}, remove(){} }; this.style = {}; }
  addEventListener(name, fn) { (this.events[name] ||= []).push(fn); }
  fire(name, e = {}) { for (const fn of this.events[name] || []) fn(e); }
  setAttribute() {}
  setPointerCapture() {}
  querySelector() { return null; }
}
let now = 0, nextTimer = 0;
const timers = new Map();
globalThis.setTimeout = (fn, delay) => { const id = ++nextTimer; timers.set(id, {fn, due:now+delay}); return id; };
globalThis.clearTimeout = id => timers.delete(id);
const advance = duration => {
  const end = now + duration;
  while (true) {
    const entry = [...timers].filter(([,t])=>t.due<=end).sort((a,b)=>a[1].due-b[1].due)[0];
    if (!entry) break;
    const [id,t] = entry; timers.delete(id); now=t.due; t.fn();
  }
  now=end;
};
function fixture(kind = 'deck', out = false) {
  globalThis.window = new Target();
  globalThis.document = new Target();
  const id = kind === 'dice-box' ? 'tarot' : 'rws-1909';
  const tile = new Target(), drawer = Object.create(TableDrawerController.prototype), placements = [];
  drawer.drawerEl = new Target(); drawer.scrimEl = new Target(); drawer.handleEl = new Target();
  drawer.isOpen=true; drawer.onTable=new Set(out ? [id] : []);
  drawer.getHeaderBottom=()=>56; drawer.onPlaceDeck=(...x)=>placements.push(x);
  const preview = { prepared:0, shown:0, open:false,
    prepare(){this.prepared++; return true;},
    show(){this.shown++;this.open=true;return true;},
    hide(){this.open=false;}
  };
  drawer.facePreview=preview;
  const other = new Target();
  drawer._bindItemInteractions(tile,{id,kind,dimensionsMm:kind === 'dice-box' ? {width:160,height:125} : {width:70,height:120}});
  drawer._bindItemInteractions(other,{id:'wirth-1889',kind:'deck',dimensionsMm:{width:70,height:120}});
  drawer._bindEvents();
  function pointer(type,x=100,y=100,target=window) {
    target.fire(type,{pointerId:1,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,button:0,
      target:{closest(){return null;}},preventDefault(){}});
  }
  return {drawer,preview,placements,down:()=>pointer('pointerdown',100,100,tile),
    move:(x,y)=>pointer('pointermove',x,y),up:(x=100,y=100)=>pointer('pointerup',x,y),
    cancel:()=>pointer('pointercancel'),tile,other,
    otherTap:()=>{pointer('pointerdown',100,100,other);pointer('pointerup');},
    outside:()=>pointer('pointerdown',100,100,drawer.drawerEl),
    scrim:()=>drawer.scrimEl.fire('click')};
}
{
  const f=fixture();f.down();assert(f.preview.prepared===1,'preload on down');
  advance(300);assert(!f.preview.open,'a slow tap is still a tap');
  f.up();assert(f.preview.open && f.placements.length===0,'first tap previews only');
  advance(5000);assert(f.preview.open,'persists after release');
  f.down();f.up();assert(!f.preview.open && f.placements.length===1,'second same tap opens');
}
{
  const f=fixture();let looked=0;f.drawer._lookAt=()=>{looked++;};
  f.down();advance(500);assert(looked===1,'press and hold looks at the deck');
  f.up();assert(!f.preview.open && !f.placements.length,'letting go of a hold is not a tap');
  f.down();f.move(100,130);advance(500);assert(looked===1,'dragging it out is not a hold');f.up(100,60);
  const box=fixture('dice-box');let boxed=0;box.drawer._lookAt=()=>{boxed++;};
  box.down();advance(500);assert(!boxed,'only decks have a look inside');box.up();
}
{
  const f=fixture();f.down();f.up();f.otherTap();
  assert(f.preview.open && f.drawer.previewTile===f.other && f.placements.length===0,'different cubby switches');
  f.otherTap();assert(f.placements[0][0]==='wirth-1889','second new cubby opens correct deck');
}
{
  const f=fixture();f.down();f.up();f.outside();
  assert(!f.preview.open && f.drawer.isOpen && !f.placements.length,'empty drawer tap dismisses only');
}
{
  const f=fixture();f.down();f.up();f.scrim();
  assert(!f.preview.open && f.drawer.isOpen,'scrim dismisses preview first');
  f.scrim();assert(!f.drawer.isOpen,'second outside tap closes drawer');
}
{
  const f=fixture();f.down();f.move(140,100);f.up(140,100);
  assert(!f.preview.shown && !f.placements.length,'horizontal scroll stays scroll');
}
{
  const f=fixture();f.down();f.up();f.down();f.move(110,100);f.move(100,100);f.up();
  assert(!f.preview.open && !f.placements.length,'movement cancels second tap even when finger returns');
}
{
  const f=fixture();f.down();f.move(100,140);f.up(100,140);
  assert(!f.preview.shown && f.placements[0][1].via==='drag','downward drag unchanged');
}
{
  const f=fixture();f.down();f.up();f.down();f.cancel();f.up();
  assert(!f.preview.open && !f.placements.length,'pointer cancellation cannot open');
}
{
  const f=fixture();f.down();f.up();window.fire('scroll');
  assert(!f.preview.open && !f.placements.length,'native scroll dismisses preview');
}
{
  const f=fixture();f.down();f.up();f.drawer.close();
  assert(!f.preview.open && !f.drawer.isOpen,'drawer close dismisses preview');
}
{
  const f=fixture('dice-box');f.down();f.up();
  assert(f.preview.prepared===1 && f.preview.open && f.placements.length===0,'first dice tap previews only');
  f.down();f.up();
  assert(!f.preview.open && f.placements.length===1 && f.placements[0][0]==='tarot','second dice tap opens casting');
}
{
  const f=fixture('dice-box');
  f.drawer.pageIndex=0;
  f.drawer.pageEls=[{querySelector:()=>f.tile}];
  assert(f.drawer.showDiceDemo() && f.preview.open && !f.placements.length,'onboarding opens the existing preview without placing a tool');
  assert(f.drawer.previewTile===f.tile,'demo uses existing preview state');
  f.drawer.dismissDiceDemo();
  assert(!f.preview.open && !f.drawer.previewTile && f.drawer.isOpen,'demo dismisses without closing the drawer');
  f.drawer.onTable.add('tarot');
  assert(!f.drawer.showDiceDemo() && !f.placements.length,'demo does not put away an active tool');
  f.drawer.onTable.clear();
  f.drawer.isOpen=false;
  assert(!f.drawer.showDiceDemo(),'closed drawer cannot preview');
}
{
  const f=fixture('dice-box');f.down();f.up();f.otherTap();
  assert(f.preview.open && f.drawer.previewTile===f.other && !f.placements.length,'box to card preview switches');
}
{
  const f=fixture('dice-box');f.down();f.move(100,140);f.up(100,140);
  assert(!f.preview.shown && f.placements[0][1].via==='drag','dice drag unchanged');
}
{
  const f=fixture('dice-box');f.down();f.move(140,100);f.up(140,100);
  assert(!f.preview.shown && !f.placements.length,'dice horizontal swipe stays swipe');
}
{
  const f=fixture('dice-box',true);f.down();f.up();
  assert(!f.preview.prepared && f.placements.length===1,'empty box cubby unchanged');
}
{
  const f=fixture('deck',true);f.down();f.up();
  assert(!f.preview.prepared && f.placements.length===1,'empty cubby unchanged');
}
{
  const f=fixture();const key={key:' ',repeat:false,preventDefault(){}};
  f.tile.fire('keydown',key);assert(f.preview.open && !f.placements.length,'keyboard previews');
  f.tile.fire('keydown',key);assert(!f.preview.open && f.placements.length===1,'keyboard second activation opens');
}
{
  const f=fixture();f.down();f.up();window.fire('keydown',{key:'Escape'});
  assert(!f.preview.open && f.drawer.isOpen,'Escape dismisses preview first');
}
for (const [id,data] of Object.entries(DRAWER_PREVIEWS)) {
  assert(data.faces.length===5 && new Set(data.faces).size===5,id+' five curated faces retained');
  for (const [width,height] of [[320,568],[390,844],[430,860],[844,390],[1024,768]]) {
    for (const [left,top] of [[8,64],[width-58,64],[8,height-110],[width/2-25,height/2-35],[width-58,height-110]]) {
      const rect={left,top,width:50,height:70,right:left+50,bottom:top+70};
      const l=previewLayout(rect,{width,height},data.aspect,data.tiles);
      assert(l.poses.length===(data.tiles?4:3),id+' correct preview count');
      assert(l.ax===left+25 && l.ay===top+35,id+' originates at actual deck');
      const rest=data.tiles?70*34.9/120:Math.min(70,50/data.aspect);
      assert(Math.abs(l.h-rest*(data.tiles?1.4:1.25))<1e-6,id+' modest growth');
      assert(Math.abs(l.initialScale*l.h-rest)<1e-6,id+' starts at resting size');
      assert(Math.abs(l.cy-l.ay)<=20,id+' stays at deck height');
      assert(l.labelY>=8&&l.labelY<=height-57,id+' label inside viewport');
      for(const q of l.poses){
        const t=q.angle*Math.PI/180,x0=l.ax+q.x,y0=l.ay+q.y;
        for(const [cx,cy] of [[-l.w/2,-l.h/2],[l.w/2,-l.h/2],[-l.w/2,l.h/2],[l.w/2,l.h/2]]){
          const x=x0+cx*Math.cos(t)-cy*Math.sin(t),y=y0+cx*Math.sin(t)+cy*Math.cos(t);
          assert(y>=-1&&y<=height+1,id+' on screen '+width+'x'+height);
          assert(x>=-1&&x<=width+1,id+' fan inside viewport '+width+'x'+height);
        }
      }
    }
  }
}
{
  const rect={left:180,top:300,width:50,height:70,right:230,bottom:370};
  const l=previewLayout(rect,{width:430,height:860},.5833,false,330,205);
  assert(Math.abs(l.h-70*1.25)<1e-6,'roomy fan grows 25%');
  assert(l.cx===205&&l.cy===330,'fan stays centered at deck with 5px lift');
  const l2=previewLayout(rect,{width:430,height:860},.5833,false,360,225);
  assert(l.cx===l2.cx&&l.cy===l2.cy,'tap position cannot move fan');
  assert(l.poses[0].angle<0&&l.poses[1].angle>0&&l.poses[2].angle===0,'centre face prominent');
}
// Box previews grow from the cubby and stay inside the phone/desktop viewport.
for (const [width,height] of [[320,568],[390,844],[430,860],[844,390],[1024,768]]) {
  for (const [left,top] of [[8,70],[width-108,70],[8,height-100],[width/2-50,height/2-40],[width-108,height-100]]) {
    const l=boxPreviewLayout({left,top,width:100,height:78.125},{width,height});
    assert(Math.abs(l.initialScale*l.h-78.125)<1e-6,'box starts at physical cubby size');
    assert(l.cx-l.w/2>=7.99 && l.cx+l.w/2<=width-7.99,'box fits horizontally');
    assert(l.cy-l.h/2>=7.99 && l.labelY<=height-51.99,'box and label fit vertically');
  }
}
// Exercise the real DOM-building/timing logic without a browser.
{
  class Element {
    constructor() {
      this.children=[];this.props={};this.classes=new Set();this.removed=false;
      this.classList={add:(s)=>this.classes.add(s),remove:(s)=>this.classes.delete(s)};
      this.style={setProperty:(k,v)=>this.props[k]=v};
    }
    setAttribute(){}
    appendChild(el){this.children.push(el);}
    cloneNode(){return new Element();}
    getContext(){return {clearRect(){},drawImage(){}};}
    remove(){this.removed=true;}
    getBoundingClientRect(){return {left:180,top:300,width:50,height:70,right:230,bottom:370};}
    closest(){return null;}
    querySelector(){return new Element();}
  }
  globalThis.document={createElement:()=>new Element(),body:new Element()};
  globalThis.Image=Element;
  globalThis.window={innerWidth:430,innerHeight:860};
  let ticks=0;
  Object.defineProperty(globalThis,'navigator',{configurable:true,value:{vibrate(){ticks++;}}});
  const tool=new Element(),tile={querySelector:()=>tool};
  const preview=new DrawerPreview();
  preview.prepare('rws-1909');
  assert(preview.show('rws-1909',tile,330),'real preview opens');
  const first=preview.el;
  const faces=first.children.slice(0,-1);
  assert(faces.length===3,'three face-up preview cards');
  assert(faces.every(card=>card.children[0].children.length===2),'each card has back and front');
  assert(first.children.at(-1).textContent.includes('1909'),'deck title and year restored');
  assert(first.children.at(-1).style.width===undefined,'preview title has no fixed inline width');
  assert(first.children.at(-1).style.left==='205px','title centered on deck using measured width');
  assert(tool.classes.has('is-preview-source'),'original back hidden during flip');
  advance(134);assert(ticks===0,'haptic waits for flip');
  advance(1);assert(ticks===1,'haptic as faces turn');
  preview.hide();assert(!preview.el,'return animation begins');
  advance(309);assert(!first.removed,'return completes before removing');
  advance(1);assert(first.removed&&!tool.classes.has('is-preview-source'),'return restores back');
  preview.show('celestial-tiles',tile,330);
  assert(preview.el.children.length===5,'four tiles plus label');
  preview.hide();advance(310);
  assert(ticks===1,'dismissed preview cancels pending haptic');
  const boxPreview=new DrawerPreview({getBoxArt:id=>({openCanvas:new Element(),glassCanvas:new Element()})});
  for (const id of ['arcane','tarot','zodiac']) {
    assert(boxPreview.show(id,tile),'actual box preview opens '+id);
    const el=boxPreview.el;
    assert(el.children[0].children.length===2,'open tray and acrylic lid are separate layers');
    assert(el.children[1].textContent.toLowerCase().includes(id),'correct box label');
    assert(tool.classes.has('is-preview-source'),'source box hidden');
    boxPreview.hide();advance(310);
    assert(el.removed&&!tool.classes.has('is-preview-source'),'box closes and source restored');
  }
}
console.log('PASS: gesture scenarios; every preview set, 5 viewports, 5 cubby positions; cubby-centered 125% scale, 3D sides, label/year, restored back; flip timing.');

// Only displayed faces are requested, warm uses low priority, and repeat taps reuse them.
{
  const requests = [];
  globalThis.Image = class {
    set src(url) { requests.push(url); this.url = url; }
    decode() { return Promise.resolve(); }
  };
  const p = new DrawerPreview();
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { connection: { saveData: true } } });
  p.warm(['rws-1909']);
  assert(requests.length === 0, 'no background warming on data saver');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: {} });
  p.warm(['rws-1909', 'arcane']);
  assert(requests.length === 3, 'warm only three displayed faces; no dice requests');
  assert(p.cache.get('rws-1909').every(i => i.fetchPriority === 'low'), 'background low priority');
  p.prepare('rws-1909');
  assert(requests.length === 3 && p.cache.get('rws-1909').every(i => i.fetchPriority === 'high'), 'tap reuses and promotes requests');
  p.prepare('celestial-tiles');
  assert(requests.length === 7, 'four tile faces, no unseen fifth face');
  for (const [id, data] of Object.entries(DRAWER_PREVIEWS)) {
    for (const index of data.tiles ? [0,1,2,3] : [2,4,0]) {
      const url = PREVIEW_ASSETS[data.faces[index]];
      assert(url?.startsWith('/table/previews/'), id + ' has a derivative for each displayed face');
      const bytes = readFileSync(new URL('../../public' + url, import.meta.url));
      const hash = createHash('sha256').update(bytes).digest('hex').slice(0,16);
      assert(url.endsWith('.' + hash + '.webp'), id + ' immutable URL matches asset bytes');
    }
  }
}
console.log('PASS: preview-only requests, priorities, data saver, immutable asset integrity.');
