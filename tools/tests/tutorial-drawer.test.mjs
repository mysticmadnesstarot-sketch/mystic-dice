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
const cls=()=>{const classes=new Set();return {add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}};
const node=()=>({style:{},inert:false,classList:cls(),getBoundingClientRect:()=>({left:20,top:10,width:100,height:25,bottom:35}),addEventListener(){},contains(target){return target===this},focus(){this.focused=true}});
const label=node(), ring=node(), hand=node(), skip=node();
const overlay={...node(),querySelector:s=>({'.tour-ring':ring,'.tour-hand':hand,'.tour-label':label,'.tour-skip':skip}[s])};
const header=node(),stageEl=node(),drawerEl={...node(),offsetHeight:360},alreadyInert={...node(),inert:true};
const document={querySelector:()=>node(),createElement:()=>overlay,activeElement:header,body:{children:[header,stageEl,drawerEl,alreadyInert],appendChild(el){this.children.push(el)}}};
const listeners=new Map();
const getComputedStyle=()=>({visibility:'visible'}),window={innerWidth:390,innerHeight:844,addEventListener(type,fn){listeners.set(type,fn)},removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type)}};
const blocked=(type,target,key)=>{let stopped=false,prevented=false;listeners.get(type)?.({type,target,key,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}});return stopped&&prevented};
const tableDrawer={drawerEl,isOpen:false,open(){this.isOpen=true;opens++},close(){this.isOpen=false;closes++},advancePage(){assert(this.isOpen,"page changes while open");advances++}};
function updateOnboardingUi(){} function finishGuide(){guideStep='done';finished++;stopGuideTour()}
const tour = source.slice(source.indexOf('  let tourTimer = null;'), source.indexOf('  function notifyCardTurnedFaceUpForGuide'));
// Execute the actual closure with a fake clock and DOM, no WebGL required.
const {startGuideTour, stopGuideTour, isHidden} = eval('(()=>{' + tour + ';return {startGuideTour, stopGuideTour, isHidden:()=>tourEl.hidden}})()');

startGuideTour(); for(let i=0;i<4;i++) tick();
assert(header.inert && stageEl.inert && drawerEl.inert && skip.focused && overlay.classList.contains('is-final-locked'),'lock starts at settings callout');
assert(blocked('pointerdown',header) && blocked('click',header) && blocked('keydown',header,'g'),'settings/table taps and shortcuts blocked');
assert(!blocked('click',skip) && !blocked('keydown',skip,'Enter'),'Skip remains accessible');
tick();
assert(!tableDrawer.isOpen && drawerEl.inert,'pointer calls out drawer before opening, still locked');
assert(tick()===950 && tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer automatically opens, interaction locked');
assert(tick()===1600 && tableDrawer.isOpen && advances===1,'carousel advances while open');
assert(tick()===2400 && !tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer closes but controls remain locked until completion');
assert(tick()===2200 && finished===1 && isHidden() && !timers.size,'guide completes');
assert(!header.inert && !stageEl.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size,'completion restores original control availability');
startGuideTour(); for(let i=0;i<6;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size,'skip while drawer is open cleans up');
assert(advances===1,'skip before swipe cancels pending page change');
startGuideTour(); for(let i=0;i<7;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size && advances===2,'skip after swipe closes cleanly');
startGuideTour(); for(let i=0;i<5;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !timers.size && opens===3 && closes===3,'skip before drawer opens cancels pending reveal');
startGuideTour(); for(let i=0;i<4;i++) tick(); finishGuide();
assert(!header.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size && !timers.size,'skip during settings restores input and removes listeners');
console.log('PASS: first visit, returning state, explicit links, timed reveal, skip before/during reveal');
