// Run from repo root: node tools/tests/tutorial-drawer.test.mjs
import { readFileSync } from "node:fs";

function assert(c,m){if(!c)throw Error(m)}
const source = readFileSync(new URL('../../public/cards/app.js', import.meta.url), 'utf8');
const startup = source.slice(source.indexOf("  let requestedDeckId = 'rws-1909';"), source.indexOf('  function saveTableState'));
function initial(search, kv={}, guideStep='start') {
  const window={location:{search},localStorage:{getItem:k=>kv[k]||null}};
  class URLSearchParams{constructor(s){this.s=s}get(k){return this.s.match(new RegExp('[?&]'+k+'=([^&]+)'))?.[1]||null}}
  const ONE_TOOL=true, ALLOWED_DECK_IDS=new Set(['jtow-pocket','rws-1909']), TABLE_STATE_KEY='state', DECK_STORAGE_KEY='deck';
  return eval(startup+';({requestedDeckId,deckOnTable})');
}
assert(initial('').deckOnTable && initial('').requestedDeckId==='rws-1909','fresh guide starts on the 1909 deck');
assert(!initial('?set=tarot').deckOnTable,'dice deep link preserved');
assert(initial('?deck=rws-1909').requestedDeckId==='rws-1909','deck link preserved');
assert(!initial('',{state:'{"deckId":null}',mm_table_tools_v1:'{"live":null}'}).deckOnTable,'returning empty table preserved');
assert(initial('',{state:'{"deckId":"rws-1909"}',mm_table_tools_v1:'{"live":"rws-1909"}'},'done').requestedDeckId==='rws-1909','returning deck unchanged');
console.log('PASS: first visit, returning state, explicit links');

// The walkthrough plays itself (public/cards/demo.js): it starts clean, ends on Next/Skip, then the crow comes in.
{
  let guideStep='start', guideCardId=null, firstSit=true, deckOnTable=true, activeSpreadId='free', saved=0, sat=[], started=0, stopped=0;
  const timers=new Map(); let timerId=0;
  const setTimeout=(cb)=>{timers.set(++timerId,cb);return timerId};
  const run=()=>{for(const [id,cb] of [...timers]){timers.delete(id);cb()}};
  const model={upright:false,deckIds:['a','b'],tableIds:['a']};
  const sim={isInHand:true,isInspectingCard:true,setInspectedCard(){sim.isInspectingCard=false}};
  const actions={setViewMode(m){sim.isInHand=m==='in-hand'},gatherAll(){model.tableIds=[]},selectSpread(){}};
  const createDemo=()=>({start(){started++},stop(){stopped++}});
  const renderer={},stageEl={},centerSpot=()=>({x:0,y:0}),activeDeckId='rws-1909',tableDrawer={isOpen:false},wick={sit:k=>sat.push(k)};
  const getToolById=()=>({kind:'deck'}),placeTool=()=>{},clearGuideTimers=()=>{},updateOnboardingUi=()=>{},updateHud=()=>{},saveGuideDone=()=>{saved++},cardsOnTable=()=>model.tableIds.length,deckLoading=false;
  const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
  const api=eval('(()=>{'+cut('  // The walkthrough plays itself','  /** The end of it, or "Skip"')+cut('  function finishGuide()','  function updateOnboardingUi()').split('\n  function ')[0].replace(/^/,'')+';return {startGuide,finishGuide}})()');
  api.startGuide();
  assert(guideStep==='demo'&&started===1&&!sim.isInHand&&!sim.isInspectingCard&&!model.tableIds.length,'starts on a clear table');
  api.finishGuide();
  assert(guideStep==='done'&&stopped===1&&!model.upright&&!sat.length,'ends');run();
  assert(sat.join()==='welcome'&&!saved,'then the crow');
  firstSit=false;sat=[];api.startGuide();api.finishGuide();run();
  assert(saved===1&&!sat.length,'asked for again, it ends there');
  console.log('PASS: the walkthrough starts clean, ends, then the crow');
}
