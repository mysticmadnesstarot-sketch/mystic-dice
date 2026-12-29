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
let decksShown=0, scrolls=[], previews=0, previewOpen=false, dicePages=0;
let desktopInput=false, guideStep='setcard', timerId=0, timers=new Map(), opens=0, closes=0, advances=0, finished=0;
const setTimeout=(cb,ms)=>{const id=++timerId;timers.set(id,{cb,ms});return id};
const clearTimeout=id=>timers.delete(id);
const tick=()=>{const [id,v]=timers.entries().next().value;timers.delete(id);v.cb();return v.ms};
const cls=()=>{const classes=new Set();return {add:k=>classes.add(k),remove:k=>classes.delete(k),contains:k=>classes.has(k)}};
const node=()=>({style:{},inert:false,classList:cls(),getBoundingClientRect:()=>({left:20,top:10,width:100,height:25,bottom:35}),addEventListener(){},contains(target){return target===this},focus(){this.focused=true}});
const label=node(), tip=node(), ring=node(), hand=node(), skip=node(), next=node();
const overlay={...node(),querySelector:s=>({'.tour-ring':ring,'.tour-hand':hand,'.tour-label':label,'.tour-tip':tip,'.tour-skip':skip,'.tour-next':next}[s])};
const header=node(),stageEl=node(),drawerEl={...node(),offsetHeight:360},alreadyInert={...node(),inert:true};
const document={querySelector:()=>node(),createElement:()=>overlay,activeElement:header,body:{children:[header,stageEl,drawerEl,alreadyInert],appendChild(el){this.children.push(el)}}};
const listeners=new Map();
const getComputedStyle=()=>({visibility:'visible'}),window={innerWidth:390,innerHeight:844,addEventListener(type,fn){listeners.set(type,fn)},removeEventListener(type,fn){if(listeners.get(type)===fn)listeners.delete(type)}};
const blocked=(type,target,key)=>{let stopped=false,prevented=false;listeners.get(type)?.({type,target,key,stopImmediatePropagation(){stopped=true},preventDefault(){prevented=true}});return stopped&&prevented};
const tableDrawer={drawerEl,isOpen:false,open(){this.isOpen=true;opens++},close(){this.isOpen=false;previewOpen=false;closes++},showDicePage(){dicePages++},showTodayPage(){},showDecksPage(){decksShown++},scrollDecks(to,ms,done){scrolls.push(to);done()},visibleDiceBounds(){return {left:40,top:180,width:300,height:130}},showDiceDemo(){assert(this.isOpen,"preview requires open drawer");previewOpen=true;previews++;return true},dismissDiceDemo(){previewOpen=false},advancePage(){assert(this.isOpen,"page changes while open");advances++}};
const guideJumperId='jumper', model={getCard:id=>({id})};
let currentTray=null, menuEvents=[];
function setOpenTray(menu){currentTray=menu;menuEvents.push(menu)}
function updateHud(){} function updateOnboardingUi(){} function finishGuide(){guideStep='done';finished++;stopGuideTour()}
const tour = source.slice(source.indexOf('  function startArrangeGuide()'), source.indexOf('  function notifyCardTurnedFaceUpForGuide'));
// Execute the actual closure with a fake clock and DOM, no WebGL required.
const {startGuideTour, stopGuideTour, notifyGatheredForGuide, isHidden} = eval('(()=>{' + tour + ';return {startGuideTour, stopGuideTour, notifyGatheredForGuide, isHidden:()=>tourEl.hidden}})()');

startGuideTour();
assert(header.inert && stageEl.inert && drawerEl.inert && skip.focused && overlay.classList.contains('is-final-locked'),'lock starts at settings callout');
assert(blocked('pointerdown',header) && blocked('click',header) && blocked('keydown',header,'g'),'settings/table taps and shortcuts blocked');
assert(!blocked('click',skip) && !blocked('keydown',skip,'Enter') && !blocked('click',next),'navigation remains accessible');
assert(overlay.innerHTML.includes('<div class="tour-tip"><div class="tour-label" role="status"></div><button type="button" class="tour-next">Next</button></div>'),'Next belongs to tip wrapper');
assert(!next.disabled && !timers.size,'settings waits for Next');next.onclick();
assert(next.disabled,'drawer demo temporarily hides Next');
assert(!tableDrawer.isOpen && drawerEl.inert,'pointer calls out drawer before opening, still locked');
assert(tick()===950 && tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer automatically opens, interaction locked');
assert(dicePages===1 && tick()===550 && ring.classList.contains('is-box-spotlight'),'dice row spotlight after drawer settles');
assert(tick()===1350 && previewOpen && previews===1 && tip.style.opacity==='0','real box preview opens without leaving drawer');
assert(blocked('click',drawerEl) && next.disabled,'no interaction during dice preview');
assert(tick()===2100 && !previewOpen,'lid preview closes before swiping');
assert(tick()===350 && tableDrawer.isOpen && advances===1 && tip.style.opacity==='1','carousel advances after preview closes');
assert(tick()===2400 && !tableDrawer.isOpen && tableDrawer.drawerEl.inert,'drawer closes but controls remain locked until completion');
assert(guideStep==='tour' && !next.disabled && finished===0 && !isHidden() && !timers.size,'drawer waits for reader');
next.onclick();
assert(guideStep==='arrange-card' && isHidden(),'Next returns to hands-on card lesson');
startGuideTour(true);
assert(tip.style.opacity==='0' && ring.style.opacity==='1','first control circled without text');
assert(header.inert && blocked('click',header),'menu tour blocks accidental taps');
for (const menu of ['spreads','actions','gather']) {
  assert(tick()===550 && currentTray===menu,'opens '+menu);
  assert(tick()===1250 && currentTray===null,'closes '+menu);
  assert(tick()===240,'next menu or tip');
}
assert(menuEvents.join(',')==='spreads,,actions,,gather,','menus shown once in order');
assert(label.textContent==='Press and hold these buttons for more options.' && tip.style.opacity==='1' && ring.style.opacity==='0','tip follows all menus');
assert(!next.disabled && !timers.size && finished===0,'tip waits for Next');next.onclick();
assert(guideStep==='gather' && isHidden() && !header.inert,'controls free for the gather step');
notifyGatheredForGuide(); tick();
assert(guideStep==='tour' && tableDrawer.isOpen && header.inert && next.disabled,'deck tour opens the drawer, locked');
assert(tick()===900 && decksShown===1,'slides over to the decks');
assert(tick()===700 && scrolls.join()==='end','scrolls down the decks');
assert(tick()===600 && scrolls.join()==='end,start','then back up');
assert(label.textContent==='You can use up to 3 decks at a time.' && !next.disabled,'deck limit told');next.onclick();
assert(!tableDrawer.isOpen && label.textContent==='That’s everything. Enjoy your reading.' && tip.style.top==='45%','centered farewell');
assert(header.inert && blocked('click',header),'farewell remains locked until completion');
assert(!next.disabled && next.textContent==='Finish' && !timers.size && finished===0,'farewell waits for Finish');next.onclick();
assert(finished===1 && isHidden() && !timers.size,'guide completes');
assert(!header.inert && !stageEl.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size,'completion restores original control availability');
startGuideTour(); next.onclick(); tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size,'skip while drawer is open cleans up');
assert(advances===1,'skip before swipe cancels pending page change');
startGuideTour(); next.onclick(); for(let i=0;i<5;i++) tick(); finishGuide();
assert(!tableDrawer.isOpen && !tableDrawer.drawerEl.inert && !timers.size && advances===2,'skip after swipe closes cleanly');
startGuideTour(); next.onclick(); finishGuide();
assert(!tableDrawer.isOpen && !timers.size && opens===4 && closes===4,'skip before drawer opens cancels pending reveal');
startGuideTour(); next.onclick(); for(let i=0;i<3;i++) tick();
assert(previewOpen,'preview is open for skip test'); finishGuide();
assert(!previewOpen && !tableDrawer.isOpen && !timers.size && !ring.classList.contains('is-box-spotlight'),'skip during preview removes it and spotlight');
startGuideTour();  finishGuide();
assert(!header.inert && !drawerEl.inert && alreadyInert.inert && !listeners.size && !timers.size,'skip during settings restores input and removes listeners');
startGuideTour(true); finishGuide();
assert(!header.inert && !listeners.size && !timers.size && isHidden(),'skip during final spotlight restores input');
startGuideTour(true); tick(); finishGuide();
assert(currentTray===null && !header.inert && !listeners.size && !timers.size && isHidden(),'skip during open menu closes it and restores input');
startGuideTour(true); for(let i=0;i<9;i++) tick(); next.onclick(); finishGuide();
assert(!header.inert && !listeners.size && !timers.size && isHidden(),'skip during farewell restores input');
console.log('PASS: first visit, returning state, explicit links, timed reveal, arrangement transition, final spotlight, centered farewell, skip cleanup');

// Exercise the real app action callbacks in isolation; no substitute tutorial-only drag.
{
  let guideStep='arrange-card', guideJumperId='jumper', guideDeckMoveStart=null, finalCalls=0;
  let wick=null, deckMoves=0;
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
  const startGuideTour=final=>{assert(final,'finish call should spotlight bottom controls');finalCalls++};
  const methods=source.slice(source.indexOf('    beginDeckMove(clientX'),source.indexOf('    onDeckDrawerDragMove('));
  const callbacks=eval('({'+methods+'})');
  assert(callbacks.canMoveTableCard('jumper')&&!callbacks.canMoveTableCard('other')&&!callbacks.canReturnTableCard(),'only lesson card draggable, return disabled');
  callbacks.onTableCardMoved('jumper',0,0);
  assert(guideStep==='arrange-card','no movement does not count');
  bodies.get('jumper').tableX=1;
  callbacks.onTableCardMoved('jumper',0,0);
  assert(guideStep==='arrange-deck'&&!callbacks.canMoveTableCard('jumper'),'real placed card advances to deck');
  callbacks.beginDeckMove(100,100);callbacks.endDeckMove(101,101);
  assert(!finalCalls&&!carried&&home.x===0,'hold without moving does not count');
  callbacks.beginDeckMove(100,100);callbacks.endDeckMove(100,0);
  assert(!finalCalls&&!carried&&home.x===0,'put-away zone does not count');
  callbacks.beginDeckMove(100,100);callbacks.moveDeck(180,180);callbacks.endDeckMove(180,180);
  assert(finalCalls===1&&!carried&&home.x===1.8,'placed deck opens closing spotlight');
  guideStep='done';
  assert(callbacks.canReturnTableCard()&&callbacks.canMoveTableCard('other'),'normal gestures restored');
  console.log('PASS: real arrangement callbacks, movement thresholds, no put-away, normal gestures restored');
}
