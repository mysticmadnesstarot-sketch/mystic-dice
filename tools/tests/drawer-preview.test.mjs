// Run with Node from repository root: node tools/tests/drawer-preview.test.mjs
// Deterministic event/timer harness: the real drawer controller, no browser needed.
import { TableDrawerController } from '../../public/table/drawer.js';
import { HOLD_MS, previewLayout } from '../../public/table/drawer-preview.js';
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
  drawer._bindItemInteractions(tile,{id:'rws-1909',kind,dimensionsMm:{width:70,height:120}});
  function pointer(type,x=100,y=100,target=window) {
    target.fire(type,{pointerId:1,pointerType:'touch',isPrimary:true,clientX:x,clientY:y,button:0,
      target:{closest(){return null;}},preventDefault(){}});
  }
  return {drawer,preview,placements,down:()=>pointer('pointerdown',100,100,tile),
    move:(x,y)=>pointer('pointermove',x,y),up:(x=100,y=100)=>pointer('pointerup',x,y),
    cancel:()=>pointer('pointercancel'),tile};
}
{
  const f=fixture(); f.down(); assert(f.preview.prepared===1,'preload on pointerdown');
  advance(HOLD_MS-1);assert(!f.preview.open,'no premature fan');
  advance(1);assert(f.preview.open,'hold opens fan'); f.up();
  assert(!f.preview.open && f.placements.length===0,'release after hold only dismisses');
}
{
  const f=fixture();f.down();advance(80);f.up();advance(HOLD_MS);
  assert(f.placements.length===1 && !f.preview.shown,'quick tap unchanged');
}
{
  const f=fixture();f.down();f.move(140,100);advance(HOLD_MS);f.up(140,100);
  assert(f.preview.shown===0 && f.placements.length===0,'horizontal motion cancels hold and tap');
}
{
  const f=fixture();f.down();f.move(100,140);advance(HOLD_MS);f.up(100,140);
  assert(f.preview.shown===0 && f.placements[0][1].via==='drag','downward drag unchanged');
}
{
  const f=fixture();f.down();advance(HOLD_MS);f.move(100,140);assert(!f.preview.open,'moving after fan dismisses');
  f.up(100,140);assert(f.placements.length===0,'moving after preview cannot drop a deck');
}
{
  const f=fixture();f.down();advance(100);f.cancel();advance(HOLD_MS);f.up();
  assert(!f.preview.shown && f.placements.length===0,'pointer cancellation clears hold');
}
{
  const f=fixture();f.down();advance(100);f.drawer.close();advance(HOLD_MS);f.up();
  assert(!f.preview.shown && f.placements.length===0,'closing drawer cancels pending hold');
}
{
  const f=fixture();f.down();advance(HOLD_MS);f.drawer.cancelPreviewGesture();f.up();
  assert(!f.preview.open && f.placements.length===0,'scroll/interruption cancels open hold');
}
{
  const f=fixture('dice-box');f.down();advance(HOLD_MS);f.up();
  assert(!f.preview.prepared && f.placements.length===1,'dice box unchanged');
}
{
  const f=fixture('deck',true);f.down();advance(HOLD_MS);f.up();
  assert(!f.preview.prepared && f.placements.length===1,'empty cubby unchanged');
}
{
  const f=fixture();f.tile.fire('keydown',{key:' ',shiftKey:true,repeat:false,preventDefault(){}});
  assert(f.preview.open,'keyboard shows preview');
  f.tile.fire('keyup',{key:' ',preventDefault(){}});
  assert(!f.preview.open && f.placements.length===0,'keyboard release dismisses');
}
for (const [id,data] of Object.entries(DRAWER_PREVIEWS)) {
  assert(data.faces.length===5 && new Set(data.faces).size===5,id+' five different faces');
  for (const [width,height] of [[320,568],[390,844],[844,390],[1024,768]]) {
    for (const [left,top] of [[8,64],[width-58,64],[8,height-110],[width/2-25,height/2-35],[width-58,height-110]]) {
      const l=previewLayout({left,top,width:50,height:70,bottom:top+70},{width,height},data.aspect,data.tiles);
      for(const q of l.poses){
        const a=Math.abs(q.angle*Math.PI/180);
        const x=l.ax+q.x,y=l.ay+q.y;
        const halfW=(l.w*Math.cos(a)+l.h*Math.sin(a))/2;
        const halfH=(l.h*Math.cos(a)+l.w*Math.sin(a))/2;
        assert(x-halfW>=0 && x+halfW<=width+1 && y-halfH>=0 && y+halfH<=height+1,id+' viewport '+width+'x'+height);
      }
    }
  }
}
console.log('PASS: 11 gesture scenarios; all 13 preview sets, 4 viewports, 5 cubby positions.');
