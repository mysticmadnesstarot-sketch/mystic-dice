// Run with Node from repository root: node tools/tests/drawer-preview.test.mjs
// Deterministic event/timer harness: the real drawer controller, no browser needed.
import { TableDrawerController } from '../../public/table/drawer.js';
import { DrawerPreview, previewLayout } from '../../public/table/drawer-preview.js';
import { DRAWER_PREVIEWS } from '../../public/table/drawer-preview-data.js';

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
  const tile = new Target(), drawer = Object.create(TableDrawerController.prototype), placements = [];
  drawer.drawerEl = new Target(); drawer.scrimEl = new Target(); drawer.handleEl = new Target();
  drawer.isOpen=true; drawer.onTable=new Set(out ? ['rws-1909'] : []);
  drawer.getHeaderBottom=()=>56; drawer.onPlaceDeck=(...x)=>placements.push(x);
  const preview = { prepared:0, shown:0, open:false,
    prepare(){this.prepared++; return true;},
    show(){this.shown++;this.open=true;return true;},
    hide(){this.open=false;}
  };
  drawer.facePreview=preview;
  const other = new Target();
  drawer._bindItemInteractions(tile,{id:'rws-1909',kind,dimensionsMm:{width:70,height:120}});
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
  advance(500);assert(!f.preview.open,'stationary hold does not open');
  f.up();assert(f.preview.open && f.placements.length===0,'first tap previews only');
  advance(5000);assert(f.preview.open,'persists after release');
  f.down();f.up();assert(!f.preview.open && f.placements.length===1,'second same tap opens');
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
  assert(!f.preview.prepared && f.placements.length===1,'dice box direct tap unchanged');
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
  assert(data.faces.length===5 && new Set(data.faces).size===5,id+' five different faces');
  for (const [width,height] of [[320,568],[390,844],[430,860],[844,390],[1024,768]]) {
    for (const [left,top] of [[8,64],[width-58,64],[8,height-110],[width/2-25,height/2-35],[width-58,height-110]]) {
      const rect={left,top,width:50,height:70,bottom:top+70};
      const l=previewLayout(rect,{width,height},data.aspect,data.tiles);
      assert(l.poses.length===(data.tiles?4:5),id+' correct preview count');
      assert(l.lip<=top && l.lip<=l.ceiling,id+' reveal starts behind deck');
      assert(l.ax===left+25 && l.ay===top+35,id+' originates at actual deck');
      assert(l.h<=Math.min(70,50/data.aspect)*1.66+1e-6,id+' respects 166% cap');
      assert(Math.abs(l.initialScale*l.h-Math.min(70,50/data.aspect))<1e-6,id+' starts at resting size');
      for(const q of l.poses){
        const a=Math.abs(q.angle*Math.PI/180);
        const x=l.ax+q.x,y=l.ay+q.y;
        const halfW=(l.w*Math.cos(a)+l.h*Math.sin(a))/2;
        const halfH=(l.h*Math.cos(a)+l.w*Math.sin(a))/2;
        assert(x-halfW>=0 && x+halfW<=width+1 && y-halfH>=0 && y+halfH<=height+1,id+' viewport '+width+'x'+height);
        assert(y+halfH<=top+35-3+1e-6,id+' fan entirely above anchor');
      }
    }
  }
}
{
  const rect={left:180,top:300,width:50,height:70};
  const l=previewLayout(rect,{width:390,height:844},.5833,false,310);
  assert(Math.abs(l.h-70*1.66)<1e-6,'roomy fan grows exactly 66%');
  assert(l.cx===l.ax,'roomy fan stays centred on deck');
  for (const q of l.poses) {
    const angle=Math.abs(q.angle*Math.PI/180);
    const bottom=l.ay+q.y+(l.h*Math.cos(angle)+l.w*Math.sin(angle))/2;
    assert(bottom<=307+1e-6,'fan stays above actual tap, not just deck centre');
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
    remove(){this.removed=true;}
    getBoundingClientRect(){return {left:180,top:300,width:50,height:70};}
    closest(){return null;}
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
  const wrappers=first.children.slice(1);
  assert(wrappers.length===5,'five card reveal layers');
  wrappers.forEach((wrapper,i)=>{
    assert(wrapper.props['--preview-delay']===i*45+'ms','individual stagger');
    assert(wrapper.props['--preview-return-delay']===(4-i)*15+'ms','reverse order');
    assert(wrapper.children.length===1,'one face per reveal layer');
  });
  advance(44);assert(ticks===0,'haptic waits for first reveal');
  advance(1);assert(ticks===1,'haptic on emergence');
  preview.hide();assert(!preview.el && first.classes.has('is-closing'),'return animation begins');
  advance(214);assert(!first.removed,'return completes before removing');
  advance(1);assert(first.removed,'return cleans up');
  preview.show('celestial-tiles',tile,330);
  assert(preview.el.children.length===5,'four tile layers plus status');
  preview.hide();advance(215);
  assert(ticks===1,'dismissed preview cancels pending haptic');
}
console.log('PASS: 14 gesture scenarios; 13 preview sets, 5 viewports, 5 cubby positions; exact 166% scale, above-tap bounds, real reveal layers and timing.');
