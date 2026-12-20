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
let desktopInput=false, guideStep='setcard', guideReady=false, timerId=0, timers=new Map(), opens=0, closes=0, advances=0, finished=0;
const setTimeout=(cb,ms)=>{const id=++timerId;timers.set(id,{cb,ms});return id};
const clearTimeout=id=>timers.delete(id);
const tick=()=>{const [id,v]=timers.entries().next().value;timers.delete(id);v.cb();return v.ms};
const cls=()=>{const classes=new Set();return {add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}};
const node=()=>({style:{},inert:false,classList:cls(),getBoundingClientRect:()=>({left:20,top:10,width:100,height:25,bottom:35}),addEventListener(){},contains(target){return target===this},focus(){this.focused=true}});
const label=node(), ring=node(), hand=node(), skip=node(), next=node(), nav={contains:target=>target===skip||target===next};
const overlay={...node(),querySelector:s=>({'.tour-ring':ring,'.tour-hand':hand,'.tour-label':label,'.tour-skip':skip,'.tour-next':next,'.tour-navigation':nav}[s])};
const header=node(),stageEl=node(),drawerEl={...node(),offsetHeight:360},alreadyInert={...node(),inert:true};
const document={querySelector:()=>node(),createElement:()=>overlay,activeElement:header,body:{children:[header,stageEl,drawerEl,alreadyInert],appendChild(el){this.children.push(el)}}};
const listeners=new Map();
const getComputedStyle=()=>({visibility:'visible'}),window={innerWidth:390,innerHeight:844,addEventListener(type,fn){listeners.set(type,fn)},removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type)}};
const blocked=(type,target,key)=>{let stopped=false,prevented=false;listeners.get(type)?.({type,target,key,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}});return stopped&&prevented};
const tableDrawer={drawerEl,isOpen:false,open(){this.isOpen=true;opens++},close(){this.isOpen=false;closes++},advancePage(){assert(this.isOpen,"page changes while open");advances++}};
const guideJumperId='jumper', model={getCard:id=>({id})};
let currentTray=null, menuEvents=[];
function setOpenTray(menu){currentTray=menu;menuEvents.push(menu)}
function updateHud(){} function updateOnboardingUi(){} function finishGuide(){guideStep='done';finished++;stopGuideTour()}
const tour = source.slice(source.indexOf('  function startArrangeGuide()'), source.indexOf('  function notifyCardTurnedFaceUpForGuide'));
// Execute the actual closure with a fake clock and DOM, no WebGL required.
const {startGuideTour, stopGuideTour, isHidden} = eval('(()=>{' + tour + ';return {startGuideTour, stopGuideTour, isHidden:()=>tourEl.hidden}})()');

startGuideTour();
assert(header.inert && stageEl.inert && drawerEl.inert && skip.focused && overlay.classList.contains('is-final-locked'),'lock starts at settings callout');
assert(blocked('pointerdown',header) && blocked('click',header) && blocked('keydown',header,'g'),'settings/table taps and shortcuts blocked');
assert(!blocked('click',skip) && !blocked('keydown',skip,'Enter') && !blocked('click',next),'navigation remains accessible');
assert(next.disabled,'Next waits for drawer demonstration');
tick();
assert(!tableDrawer.isOpen && drawerEl.inert,'pointer calls out drawer before opening, still locked');
assert(tick()===950 && tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer automatically opens, interaction locked');
assert(tick()===1600 && tableDrawer.isOpen && advances===1,'carousel advances while open');
assert(tick()===2400 && !tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer closes but controls remain locked until completion');
assert(guideStep==='tour' && !next.disabled && finished===0 && !isHidden() && !timers.size,'drawer waits for explicit Next');
next.onclick();
assert(guideStep==='arrange-card' && isHidden(),'Next returns to hands-on card lesson');
startGuideTour(true);
assert(label.style.opacity==='0' && ring.style.opacity==='1','first control circled without text');
assert(header.inert && blocked('click',header),'menu tour blocks accidental taps');
for (const menu of ['spreads','actions','gather']) {
  assert(tick()===550 && currentTray===menu,'opens '+menu);
  assert(tick()===1250 && currentTray===null,'closes '+menu);
  assert(tick()===240,'next menu or tip');
}
assert(menuEvents.join(',')==='spreads,,actions,,gather,','menus shown once in order');
assert(label.textContent==='Press and hold these buttons for more options.' && label.style.opacity==='1' && ring.style.opacity==='0','tip follows all menus');
assert(tick()===2400 && finished===0 && label.textContent==='That’s everything. Enjoy your reading.' && label.style.top==='45%','centered farewell');
assert(header.inert && blocked('click',header),'farewell remains locked until completion');
assert(!next.disabled && next.textContent==='Finish' && !timers.size && finished===0,'farewell waits for explicit Finish');
next.onclick();
assert(finished===1 && isHidden() && !timers.size,'guide completes on Finish');
assert(!header.inert && !stageEl.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size,'completion restores original control availability');
startGuideTour(); for(let i=0;i<2;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size,'skip while drawer is open cleans up');
assert(advances===1,'skip before swipe cancels pending page change');
startGuideTour(); for(let i=0;i<3;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size && advances===2,'skip after swipe closes cleanly');
startGuideTour(); tick(); finishGuide();
assert(!tableDrawer.isOpen && !timers.size && opens===3 && closes===3,'skip before drawer opens cancels pending reveal');
startGuideTour();  finishGuide();
assert(!header.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size && !timers.size,'skip during settings restores input and removes listeners');
startGuideTour(true); finishGuide();
assert(!header.inert && !listeners.size && !timers.size && isHidden(),'skip during final spotlight restores input');
startGuideTour(true); tick(); finishGuide();
assert(currentTray===null && !header.inert && !listeners.size && !timers.size && isHidden(),'skip during open menu closes it and restores input');
startGuideTour(true); for(let i=0;i<10;i++) tick(); finishGuide();
assert(!header.inert && !listeners.size && !timers.size && isHidden(),'skip during farewell restores input');
console.log('PASS: first visit, returning state, explicit links, timed reveal, arrangement transition, final spotlight, centered farewell, skip cleanup');

// Exercise the real app action callbacks in isolation; no substitute tutorial-only drag.
{
  let guideStep='arrange-card', guideJumperId='jumper', guideDeckMoveStart=null, ready=false;
  let home={x:0,y:0}, carried=false;
  const stageEl={classList:{contains:()=>guideStep!=='done'}};
  const bodies=new Map([['jumper',{tableX:0,tableY:0}]]);
  const sim={bodies,getDeckHome:()=>({...home}),setDeckHome:(x,y)=>{home={x,y}},setDeckDrawerDrag:active=>{carried=active}};
  const audio={playDeckPickOrSet(){},playCardLand(){}};
  const tableDrawer={updatePutAwayDropZone(){},isInPutAwayZone:y=>y<10};
  const renderer={screenToTable:(x,y)=>({x:x/100,y:y/100})};
  const activeDeckId='deck',clampToCloth=(_,x,y)=>({x,y});
  const putAwayTool=()=>{throw Error('Must not put away tutorial deck')};
  const updateHud=()=>{},updateOnboardingUi=()=>{},saveTools=()=>{};
  const markGuideReady=()=>{ready=true};
  const methods=source.slice(source.indexOf('    beginDeckMove(clientX'),source.indexOf('    onDeckDrawerDragMove('));
  const callbacks=eval('({'+methods+'})');
  assert(callbacks.canMoveTableCard('jumper')&&!callbacks.canMoveTableCard('other')&&!callbacks.canReturnTableCard(),'only lesson card draggable, return disabled');
  callbacks.onTableCardMoved('jumper',0,0);
  assert(guideStep==='arrange-card','no movement does not count');
  bodies.get('jumper').tableX=1;
  callbacks.onTableCardMoved('jumper',0,0);
  assert(guideStep==='arrange-card'&&ready,'real placed card waits for Next');
  guideStep='arrange-deck';ready=false;
  callbacks.beginDeckMove(100,100);callbacks.endDeckMove(101,101);
  assert(!ready&&!carried&&home.x===0,'hold without moving does not count');
  callbacks.beginDeckMove(100,100);callbacks.endDeckMove(100,0);
  assert(!ready&&!carried&&home.x===0,'put-away zone does not count');
  callbacks.beginDeckMove(100,100);callbacks.moveDeck(180,180);callbacks.endDeckMove(180,180);
  assert(ready&&!carried&&home.x===1.8,'placed deck waits for Next before closing spotlight');
  guideStep='done';
  assert(callbacks.canReturnTableCard()&&callbacks.canMoveTableCard('other'),'normal gestures restored');
  console.log('PASS: real arrangement callbacks, movement thresholds, no put-away, normal gestures restored');
}

// Real Next controller: every step is independently traversable with or without a gesture.
{
  let guideStep='pickup',guideReady=false,guideJumperId=null,guideStrokes=0,pointerDownOnCanvas=false;
  let mode='table',card=null,inspected=null,tour=null,updates=0,draws=0,flips=0,rotates=0;
  const model={
    jumperAirIds:[],getCard:()=>card,shuffleDeck(){},
    drawTopCard(){draws++;return card={id:'jumper',faceUp:false,reversed:false,tableRotation:0}},
    flipCard(){flips++;card.faceUp=!card.faceUp},
    rotateCard(){rotates++;card.reversed=false}
  };
  const sim={get isInHand(){return mode==='in-hand'},get isInspectingCard(){return inspected!==null},
    setViewMode(v){mode=v},placeDrawnCard(){},triggerFlipAnimation(){},triggerTableSpinAnimation(){},setInspectedCard(id){inspected=id}};
  const clearGuideTimers=()=>{},updateOnboardingUi=()=>{},updateHud=()=>updates++,closeCardMeaning=()=>{};
  const finishGuide=()=>{throw Error('unexpected finish')},startGuideTour=final=>{tour=final?'menus':'drawer';guideStep='tour'};
  const code=source.slice(source.indexOf('  function markGuideReady()'),source.indexOf('  function finishGuide()'));
  const {advanceGuide,guideWatch}=eval('(()=>{'+code+';return {advanceGuide,guideWatch}})()');
  mode='in-hand';guideWatch();
  assert(guideStep==='pickup'&&guideReady,'gesture completion waits');
  advanceGuide();assert(guideStep==='shuffle'&&!guideReady,'Next starts shuffle');
  advanceGuide();assert(guideStep==='setdown'&&draws===1&&card.reversed,'skipping shuffle creates one reversed learning card');
  advanceGuide();assert(guideStep==='turn'&&mode==='table','Next sets deck down');
  advanceGuide();assert(guideStep==='unreverse'&&flips===1,'Next reveals card');
  advanceGuide();assert(guideStep==='meaning'&&rotates===1,'Next turns upright');
  advanceGuide();assert(guideStep==='setcard'&&inspected==='jumper','Next opens meaning');
  advanceGuide();assert(tour==='drawer'&&inspected===null,'Next closes meaning and begins drawer');
  guideStep='arrange-card';advanceGuide();assert(guideStep==='arrange-deck','Next may skip card movement');
  guideStep='arrange-deck';advanceGuide();assert(tour==='menus','Next demonstrates menus');
  guideStep='shuffle';model.jumperAirIds=['jumper'];advanceGuide();
  assert(guideStep==='shuffle'&&draws===1,'cannot advance while jumper is airborne');
  model.jumperAirIds=[];pointerDownOnCanvas=true;advanceGuide();
  assert(guideStep==='shuffle','cannot advance during active gesture');
  console.log('PASS: reader-paced progression, skip-safe table state, airborne and pointer guards');
}
