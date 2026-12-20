// Run from repo root: node tools/tests/tutorial-drawer.test.mjs
import { readFileSync } from "node:fs";

function assert(c,m){if(!c)throw Error(m)}
const source = readFileSync(new URL('../../public/cards/app.js', import.meta.url), 'utf8');
const startup = source.slice(source.indexOf("  let requestedDeckId = 'jtow-pocket';"), source.indexOf('  function saveTableState'));
function initial(search, kv={}, guideStep='start') {
  const window={location:{search},localStorage:{getItem:k=>kv[k]||null}};
  class URLSearchParams{constructor(s){this.s=s}get(k){return this.s.match(new RegExp('[?&]'+k+'=([^&]+)'))?.[1]||null}}
  const ONE_TOOL=true, ALLOWED_DECK_IDS=new Set(['jtow-pocket','rws-1909']), TABLE_STATE_KEY='state', DECK_STORAGE_KEY='deck';
  return eval(startup+';({requestedDeckId,deckOnTable})');
}
assert(initial('').deckOnTable && initial('').requestedDeckId==='jtow-pocket','fresh guide starts Pocket');
assert(!initial('?set=tarot').deckOnTable,'dice deep link preserved');
assert(initial('?deck=rws-1909').requestedDeckId==='rws-1909','deck link preserved');
assert(!initial('',{state:'{"deckId":null}',mm_table_tools_v1:'{"live":null}'}).deckOnTable,'returning empty table preserved');
assert(initial('',{state:'{"deckId":"rws-1909"}',mm_table_tools_v1:'{"live":"rws-1909"}'},'done').requestedDeckId==='rws-1909','returning deck unchanged');
let guideStep='setcard', timerId=0, timers=new Map(), opens=0, closes=0, advances=0, finished=0;
const setTimeout=(cb,ms)=>{const id=++timerId;timers.set(id,{cb,ms});return id};
const clearTimeout=id=>timers.delete(id);
const tick=()=>{const [id,v]=timers.entries().next().value;timers.delete(id);v.cb();return v.ms};
const cls=()=>({add(){},remove(){}});
const node=()=>({style:{},classList:cls(),getBoundingClientRect:()=>({left:20,top:10,width:100,height:25,bottom:35}),addEventListener(){}});
const label=node(), ring=node(), hand=node(), skip=node();
const overlay={...node(),querySelector:s=>({'.tour-ring':ring,'.tour-hand':hand,'.tour-label':label,'.tour-skip':skip}[s])};
const document={querySelector:()=>node(),createElement:()=>overlay,body:{appendChild(){}}};
const getComputedStyle=()=>({visibility:'visible'}),window={innerWidth:390,innerHeight:844},stageEl=node();
const tableDrawer={drawerEl:{offsetHeight:360,inert:false},isOpen:false,open(){this.isOpen=true;opens++},close(){this.isOpen=false;closes++},advancePage(){assert(this.isOpen,"page changes while open");advances++}};
function updateOnboardingUi(){} function finishGuide(){guideStep='done';finished++;stopGuideTour()}
const tour = source.slice(source.indexOf('  let tourTimer = null;'), source.indexOf('  function notifyCardTurnedFaceUpForGuide'));
// Execute the actual closure with a fake clock and DOM, no WebGL required.
const {startGuideTour, stopGuideTour, isHidden} = eval('(()=>{' + tour + ';return {startGuideTour, stopGuideTour, isHidden:()=>tourEl.hidden}})()');

startGuideTour(); for(let i=0;i<5;i++) tick();
assert(!tableDrawer.isOpen,'pointer calls out drawer before opening');
assert(tick()===950 && tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer automatically opens, interaction locked');
assert(tick()===1600 && tableDrawer.isOpen && advances===1,'carousel advances while open');
assert(tick()===2400 && !tableDrawer.isOpen && !tableDrawer.drawerEl.inert,'drawer automatically closes and restores interaction');
assert(tick()===2200 && finished===1 && isHidden() && !timers.size,'guide completes');
startGuideTour(); for(let i=0;i<6;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size,'skip while drawer is open cleans up');
assert(advances===1,'skip before swipe cancels pending page change');
startGuideTour(); for(let i=0;i<7;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size && advances===2,'skip after swipe closes cleanly');
startGuideTour(); for(let i=0;i<5;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !timers.size && opens===3 && closes===3,'skip before drawer opens cancels pending reveal');
console.log('PASS: first visit, returning state, explicit links, timed reveal, skip before/during reveal');
