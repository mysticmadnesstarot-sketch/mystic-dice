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

// The walkthrough itself, with the app's real functions and a fake clock: each step waits for its own move.
{
  let guideStep='start', guideCardId=null, guideShuffles=0, guideDeckMoveStart=null, shuffleAdvanceTimer=null, meaningOpenTimer=null;
  let firstSit=true, deckOnTable=true, pointerDownOnCanvas=false, activeSpreadId='free', saved=0, sat=[], deckMoves=0, desktopInput=false;
  const timers=new Map(); let timerId=0;
  const setTimeout=(cb,ms)=>{timers.set(++timerId,cb);return timerId}, clearTimeout=id=>timers.delete(id);
  const run=()=>{for(const [id,cb] of [...timers]){timers.delete(id);cb()}};
  const cards={a:{id:'a',faceUp:false,reversed:true},b:{id:'b',faceUp:false,reversed:true}};
  const model={shuffleCount:0,deckIds:['a','b'],tableIds:[],getCard:id=>cards[id],upright:false};
  let home={x:0,y:0};
  const sim={isInHand:false,isInspectingCard:false,shuffleAnim:{liveScrubEnergy:0},getDeckHome:()=>({...home}),setDeckHome:(x,y)=>{home={x,y}},setDeckDrawerDrag(){},setInspectedCard(){sim.isInspectingCard=false}};
  const canvas={getBoundingClientRect:()=>({top:0})};
  const renderer={isPortrait:true,resetCamera(){},screenToTable:(x,y)=>({x:x/100,y:y/100})}, audio={playDeckPickOrSet(){},playCardLand(){}};
  const actions={setViewMode(m){sim.isInHand=m==='in-hand'},gatherAll(){model.tableIds=[]},selectSpread(){}};
  const wick={sit:k=>sat.push(k)}, activeDeckId='rws', centerSpot=()=>({x:0,y:0}), clampToCloth=(_,x,y)=>({x,y});
  const tableDrawer={isOpen:false,updatePutAwayDropZone(){},isInPutAwayZone:y=>y<10,finishPutAwayDrag(){throw Error('must not put the lesson deck away')}};
  const placeTool=()=>{},putAwayTool=()=>{},saveTools=()=>{},cardsOnTable=()=>model.tableIds.length,updateOnboardingUi=()=>{},saveGuideDone=()=>{saved++};
  const cut=(a,b)=>source.slice(source.indexOf(a),source.indexOf(b));
  const code=cut('  function clearGuideTimers()','  function isGuideActive()')+cut('  const guideShuffled =','  function notifyCardDrawnForGuide(')+cut('  function guideTo(step)','  let openTray = null;')
    +cut('  function guideWords()','  function updateOnboardingUi()')+cut('  const SHUFFLES =','  function nudgeGuide()');
  let api; const guideTo=(x)=>api.guideTo(x); const updateHud=()=>{ if(guideStep!=='done') api.guideWatch(); };
  api=eval('(()=>{'+code+';return {guideWatch,guideTo,startGuide,finishGuide,notifyCardTurnedFaceUpForGuide,guideWords,guideAllows,scheduleAdvanceAfterShuffle}})()');
  const deck=eval('({'+cut('    beginDeckMove(clientX','    onDeckDrawerDragMove(').replace(/canMoveTableCard[\s\S]*$/,'')+'})');
  const said=[]; const at=(step,m)=>{assert(guideStep===step,`${m}: ${guideStep}`);said.push(api.guideWords().join(' '))};

  api.startGuide(); at('arrange-deck','moving the deck is first');
  assert(model.upright&&!cards.a.reversed,'its one card comes out the right way up');
  assert(api.guideAllows('beginDeckMove',[])&&!api.guideAllows('drawTopCard',[]),'only the move being taught works');
  deck.beginDeckMove(100,100);deck.endDeckMove(101,101);at('arrange-deck','a hold without a move does not count');
  deck.beginDeckMove(100,300);deck.endDeckMove(100,0);at('shuffle','then the shuffle');assert(home.y===1.65,'slid too far up, it rests below the header');
  api.scheduleAdvanceAfterShuffle();run();at('shuffle','waits for a real shuffle');
  sim.isInHand=true;model.shuffleCount++;pointerDownOnCanvas=true;updateHud();run();at('shuffle','and for them to stop');
  pointerDownOnCanvas=false;run();at('setdown','a deck in hand is set down');
  assert(api.guideAllows('gentleShuffle',[]),'they may keep shuffling');
  sim.isInHand=false;updateHud();at('draw','then Draw');
  assert(api.guideAllows('drawTopCard',[])&&!api.guideAllows('gatherAll',[]),'and only Draw');
  model.tableIds=['a'];guideCardId='a';api.guideTo('turn');at('turn','then turning it');
  assert(api.guideAllows('flipCard',['a'])&&!api.guideAllows('flipCard',['b']),'that card');
  api.notifyCardTurnedFaceUpForGuide({id:'a',faceUp:true});at('meaning','then its meaning');
  sim.isInspectingCard=true;guideStep='setcard';updateHud();at('setcard','reads as long as they like');
  sim.isInspectingCard=false;updateHud();at('gather','then Gather');
  model.tableIds=[];updateHud();assert(guideStep==='gather','a moment to see them go back');run();
  assert(guideStep==='done'&&!model.upright&&!sat.length,'done');run();
  assert(sat.join()==='welcome','and only then the crow');
  assert(said.every((t)=>!/\b(I|I’m|I’ll|me|my)\b/.test(t)),'the walkthrough is the app talking, never "I"');

  // Skipping from anywhere leaves a clear table
  for (const step of ['arrange-deck','shuffle','setdown','draw','turn','meaning','setcard','gather']) {
    api.startGuide();model.tableIds=['a'];sim.isInHand=true;sim.isInspectingCard=true;guideStep=step;api.finishGuide();
    assert(guideStep==='done'&&!model.tableIds.length&&!sim.isInHand&&!sim.isInspectingCard&&!model.upright,'skip from '+step);run();
  }
  assert(!saved,'a first visit is only marked done once the crow has said hello');
  firstSit=false;sat=[];api.startGuide();api.finishGuide();run();
  assert(saved===1&&!sat.length,'asked for again, it ends there');
  console.log('PASS: the walkthrough step by step, stray moves ignored, skip cleanup, then the crow');
}
