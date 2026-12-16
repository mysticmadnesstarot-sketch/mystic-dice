import assert from 'node:assert/strict';
import {onRequest} from '../functions/api/reading.js';
const kv=new Map(),env={STORE:{get:async k=>kv.get(k)??null,put:async(k,v)=>{kv.set(k,v)}},ANTHROPIC_API_KEY:'mock'};
const realDate=Date; let offset=0;
globalThis.Date=class extends realDate {constructor(...a){super(...(a.length?a:[realDate.now()+offset]))} static now(){return realDate.now()+offset;}};
globalThis.fetch=async ()=>Response.json({content:[{text:JSON.stringify({summary:'Test reading',sections:{center:'Test'},marks:[]})}]});
const ip='192.0.2.1';
async function req(method='GET',body,ipAddr=ip,e=env,host='cast.mysticmadnesstarot.com'){const r=await onRequest({env:e,request:new Request('https://'+host+'/api/reading',{method,headers:{'CF-Connecting-IP':ipAddr,'content-type':'application/json'},...(body?{body:JSON.stringify(body)}:{})})});return {status:r.status,...await r.json()};}
const cast={sections:[{id:'center',title:'Center',plain:'Test'}]};const claim=(email,optin=false)=>({action:'claim-welcome-bonus',email,optin});
assert.deepEqual(await req(),{status:200,limit:3,left:3,bonusEligible:false,owner:false});
assert.equal((await req('POST',claim('reader@example.com'))).status,409);
for(let i=2;i>=0;i--){const r=await req('POST',cast);assert.equal(r.left,i);assert.equal(r.mode,'ai');}
assert.equal((await req()).bonusEligible,true);
assert.equal((await req('POST',claim('invalid'))).status,400);
const prior={email:'reader@example.com',first:'2026-01-01',optin:false,photos:2};kv.set('emails:reader@example.com',JSON.stringify(prior));
let r=await req('POST',claim('Reader@Example.COM'));assert.equal(r.left,3);assert.equal(r.limit,6);assert.equal(r.claimed,true);const saved=JSON.parse(kv.get('emails:reader@example.com'));assert.equal(saved.optin,false);assert.equal(saved.photos,2);assert.equal(saved.first,prior.first);assert.ok(saved.bonusClaimedAt);
assert.equal((await req()).left,3);assert.equal((await req('POST',claim('reader@example.com'))).left,3);
for(let i=2;i>=0;i--){r=await req('POST',cast);assert.equal(r.left,i);}
assert.equal((await req()).bonusEligible,false);assert.equal((await req('POST',claim('other@example.com'))).status,409);assert.equal((await req('POST',cast)).reason,'limit');
offset=86400000;assert.equal((await req()).limit,3);for(let i=0;i<3;i++)await req('POST',cast);
assert.equal((await req('POST',claim('reader@example.com'))).alreadyClaimed,true);
r=await req('POST',claim('new@example.com',true));assert.equal(r.left,3);assert.equal(JSON.parse(kv.get('emails:new@example.com')).optin,true);
assert.equal((await req('GET',undefined,ip,{})).status,503);
assert.equal((await req('GET',undefined,ip,env,'test-preview.mystic-dice.pages.dev')).left,3);
console.log('PASS: daily limit, eligibility, valid email, repeat claims, six-reading maximum, next-day reset, email reuse, opt-in, photo metadata, no-store errors, preview isolation.');
const ownerEnv={...env,OWNER_RESET_KEY:'test-only-long-random-owner-key-123456789',OWNER_RESET_EMAIL:'mysticmadnesstarot@gmail.com'};
const callOwner=async(body,cookie='',origin='https://cast.mysticmadnesstarot.com')=>{const res=await onRequest({env:ownerEnv,request:new Request('https://cast.mysticmadnesstarot.com/api/reading',{method:'POST',headers:{'CF-Connecting-IP':ip,'content-type':'application/json','Cookie':cookie,Origin:origin},body:JSON.stringify(body)})});return {status:res.status,cookie:res.headers.get('set-cookie'),...await res.json()}};
assert.equal((await callOwner({action:'owner-reset'})).status,403);
assert.equal((await callOwner({action:'owner-unlock',email:'mysticmadnesstarot@gmail.com',passcode:'wrong'})).status,403);
assert.equal((await callOwner({action:'owner-unlock',email:'other@example.com',passcode:ownerEnv.OWNER_RESET_KEY})).status,403);
const auth=await callOwner({action:'owner-unlock',email:'MYSTICMADNESSTAROT@gmail.com',passcode:ownerEnv.OWNER_RESET_KEY});assert.equal(auth.owner,true);assert.ok(auth.cookie.includes('HttpOnly'));const cookie=auth.cookie.split(';')[0];
assert.equal((await callOwner({action:'owner-reset'},cookie,'https://other.example')).status,403);
assert.equal((await callOwner({action:'owner-reset'},cookie+'0')).status,403);
assert.equal((await callOwner({action:'owner-reset'},cookie)).left,3);
assert.equal((await req()).left,3); // public bucket still has its three bonus readings; owner reset did not alter it
const ownerCast=await callOwner(cast,cookie);assert.equal(ownerCast.left,2);
assert.equal((await callOwner({action:'owner-reset'},cookie)).left,3);
const rr=await onRequest({env:ownerEnv,request:new Request('https://cast.mysticmadnesstarot.com/api/reading',{headers:{'CF-Connecting-IP':ip,'Cookie':cookie}})});assert.equal((await rr.json()).owner,true);
offset+=31*86400000;assert.equal((await callOwner({action:'owner-reset'},cookie)).status,403);
console.log('PASS: owner code + email authentication, signed HttpOnly cookie, reset authorization, cross-origin denial, tampered-cookie denial, expiry.');
