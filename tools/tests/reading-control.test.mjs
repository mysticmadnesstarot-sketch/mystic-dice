import { readFileSync } from 'node:fs';
const source=readFileSync(new URL('../../public/cards/app.js',import.meta.url),'utf8');
const html=readFileSync(new URL('../../public/index.html',import.meta.url),'utf8');
function assert(c,m){if(!c)throw Error(m)}
assert(html.indexOf('id="fab-cluster"') < html.indexOf('id="btn-read"') &&
  html.indexOf('id="btn-read"') < html.indexOf('id="fab-slot-draw"'),'Read precedes Draw in bottom row');
let deckOnTable=true, guide=false, spreadFull=false, activeSpreadId='free';
const sim={isInHand:false,isInspectingCard:false}, model={tableIds:[]};
const isGuideActive=()=>guide;
const btnRead={classList:{toggle(){}}}, fabSlotRead={};
let fourColumns=false;
const fabCluster={classList:{toggle(k,value){assert(k==='has-reading','row state');fourColumns=value}}};
const update=()=>eval(source.slice(source.indexOf('    const canReadTable ='),source.indexOf('    if (!deckOnTable) {', source.indexOf('    const canReadTable ='))));
const expect=(visible)=>{update();assert(btnRead.hidden===!visible&&fabSlotRead.hidden===!visible&&fourColumns===visible,'button, slot, grid visibility match')};
expect(false);
model.tableIds=['a','b','c'];expect(true);
guide=true;expect(false);guide=false;
sim.isInHand=true;expect(false);sim.isInHand=false;
sim.isInspectingCard=true;expect(false);sim.isInspectingCard=false;
deckOnTable=false;expect(false);deckOnTable=true;
model.tableIds=['a'];spreadFull=true;activeSpreadId='single';expect(true);
console.log('PASS: reading control order, visibility and four-column row');
