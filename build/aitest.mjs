// The AI step end to end with simulated OpenAI answers: the real server function, the real page in jsdom. No key and no network are used.
import {createRequire} from 'node:module';import assert from 'node:assert';import fs from 'node:fs';
const require=createRequire(import.meta.url),api=(await import(process.env.API||import.meta.dirname+'/../site/api/structure.js')).default,{SCHEMA,RULES}=await import(process.env.API||import.meta.dirname+'/../site/api/structure.js');
const {open}=require(import.meta.dirname+'/../build/apptest.js');const R=n=>fs.readFileSync(import.meta.dirname+'/../t/rough/'+n,'utf8');
const real=globalThis.fetch;let sent=[],reply;globalThis.fetch=async(u,o)=>{sent.push({u,o});return typeof reply==='function'?reply(u,o):reply};
const log=[];console.error=(...a)=>log.push(a.join(' '));const clog=console.log;
const J=(o,s=200)=>new Response(JSON.stringify(o),{status:s});
const done=(result,x={})=>J({status:'completed',output:[{type:'reasoning'},{type:'message',content:[{type:'output_text',text:typeof result==='string'?result:JSON.stringify(result)}]}],usage:{input_tokens:1,output_tokens:2},...x});
let ip=0;const post=(b,h={})=>api.fetch(new Request('https://p.test/api/structure',{method:'POST',headers:{origin:'https://p.test',host:'p.test','content-type':'application/json','x-real-ip':'t'+(++ip),...h},body:typeof b==='string'?b:JSON.stringify(b)}));
const st=async r=>{const j=await r.json();return [r.status,j.error,j.message]};
const T='Omar wants a company in DIFC for 4,500 USD please.';
// ---- server ----
delete process.env.OPENAI_API_KEY;delete process.env.OpenAI;
assert.deepEqual(await(await api.fetch(new Request('https://p.test/api/structure'))).json(),{ready:false,provider:'openai',gemini:false});
assert.equal((await post({text:T})).status,503);
process.env.OPENAI_API_KEY='sk-made-up';assert.deepEqual(await(await api.fetch(new Request('https://p.test/api/structure'))).json(),{ready:true,provider:'openai',gemini:false});delete process.env.OPENAI_API_KEY;process.env.OpenAI='sk-made-up';assert.deepEqual(await(await api.fetch(new Request('https://p.test/api/structure'))).json(),{ready:true,provider:'openai',gemini:false});
clog('other site',await st(await post({text:T},{origin:'https://evil.test'})),'no origin',await st(await post({text:T},{origin:''})));
clog('too long',await st(await post({text:'a '.repeat(31000)})),'huge',await st(await post({text:'a'.repeat(300000)},{'content-length':'300100'})),'bad json',await st(await post('{')),'empty',await st(await post({text:' '})),'PUT',(await api.fetch(new Request('https://p.test/api/structure',{method:'PUT'}))).status);
assert.equal(sent.length,0,'nothing reached OpenAI so far');
const ok={title:'t',client:{},prepared_by:{},sections:[{kind:'scope',heading:'Scope',blocks:[{type:'paragraph',text:'x'}]}],left_out:[],unclear:[]};
reply=()=>done(ok);let n=0;while((await post({text:T},{'x-real-ip':'heavy'})).status===200)n++;clog('calls allowed per hour',n,await st(await post({text:T},{'x-real-ip':'heavy'})));assert.equal(n,20);assert.equal(new Headers(sent.at(-1).o.headers).get('authorization'),'Bearer sk-made-up');
const q=sent.at(-1),b=JSON.parse(q.o.body);assert.equal(q.u,'https://api.openai.com/v1/responses');assert.equal(b.model,'gpt-5.4-2026-03-05');assert.equal(b.store,false);assert(b.text.format.strict);assert(!q.o.body.includes('sk-'));
process.env.OPENAI_MODEL='gpt-5.4';await post({text:T});assert.equal(JSON.parse(sent.at(-1).o.body).model,'gpt-5.4');delete process.env.OPENAI_MODEL;
for(const [name,rep] of Object.entries({'bad key':()=>J({error:{code:'invalid_api_key',message:'sk-made-up is wrong'}},401),'no credit':()=>J({error:{code:'insufficient_quota'}},429),'busy':()=>J({error:{code:'rate_limit_exceeded'}},429),'no model':()=>J({error:{code:'model_not_found'}},404),'down':()=>J({},500),'refusal':()=>J({status:'completed',output:[{type:'message',content:[{type:'refusal',refusal:'no'}]}]}),'cut off':()=>J({status:'incomplete',output:[]}),'not json':()=>done('{oops'),'nothing':()=>done({...ok,sections:[]}),'timeout':()=>{throw Object.assign(Error('x'),{name:'TimeoutError'})},'offline':()=>{throw Error('x')}})){reply=rep;const r=await st(await post({text:T}));clog(name,r);assert(r[0]>=400&&!/sk-/.test(r[2]))}
// GPT-5.4 first, mini as the backup: which models are asked, and what the person gets
{const seen=()=>sent.map(q=>JSON.parse(q.o.body).model.replace('-2026-03-05','').replace('-2026-03-17','')),only54=bad=>(u,o)=>JSON.parse(o.body).model.includes('mini')?done(ok):bad(),two=['gpt-5.4','gpt-5.4-mini'],P={text:T};const day0=Date.now;Date.now=()=>day0()-864e5;
sent=[];reply=()=>done(ok);assert.equal((await post(P)).status,200);assert.deepEqual(seen(),['gpt-5.4']);
for(const [n,bad] of Object.entries({busy:()=>J({error:{code:'rate_limit_exceeded'}},429),'no model':()=>J({error:{code:'model_not_found'}},404),down:()=>new Response('<html>',{status:503}),refusal:()=>J({status:'completed',output:[{type:'message',content:[{type:'refusal',refusal:'no'}]}]}),'cut off':()=>J({status:'incomplete',output:[]}),'not json':()=>done('{oops'),nothing:()=>done({...ok,sections:[]}),timeout:()=>{throw Object.assign(Error('x'),{name:'TimeoutError'})}})){sent=[];reply=only54(bad);const r=await post(P);assert.equal(r.status,200,n);assert.deepEqual(seen(),two,n)}
for(const [n,bad] of Object.entries({'bad key':()=>J({error:{code:'invalid_api_key'}},401),'no credit':()=>J({error:{code:'insufficient_quota'}},429)})){sent=[];reply=only54(bad);const r=await st(await post(P));assert(r[0]>=400);assert.deepEqual(seen(),['gpt-5.4'],n);clog('no second try:',n,r)}
sent=[];reply=()=>J({},500);clog('both down',await st(await post(P)),seen());assert.deepEqual(seen(),two);Date.now=day0}
assert(!log.join(' ').includes('Omar')&&!log.join(' ').includes('sk-'),'no text or key in the log');
// the daily limit, shared through the cache, then a new day
reply=()=>done(ok);let all=0;for(let i=0;i<70;i++){const x=await post({text:T});if(x.status===200)all++;else var stop=await st(x)}clog('daily limit',all,stop);assert(all<60&&stop[0]===429);
const now0=Date.now;let shift=864e5;Date.now=()=>now0()+shift;const nextDay=()=>shift+=864e5;
// schema: every object closed and fully required, as strict mode wants
(function walk(s){if(s.type==='object'){assert.equal(s.additionalProperties,false);assert.deepEqual(s.required,Object.keys(s.properties));Object.values(s.properties).forEach(walk)}if(s.items)walk(s.items);(s.anyOf||[]).forEach(walk)})(SCHEMA);
// ---- page ----
const toAi=(w,text)=>{const Z=w.PS_TIDY,P=w.PS_PARSE,r=Z.sort(text,'2026-12-30'),t=x=>P.text(x),sec=[];let li;for(const b of r.blocks){if(b.k==='h2'){sec.push({kind:Z.headKind(t(b.runs))||'other',heading:t(b.runs),blocks:[]});li=0;continue}const B=sec.at(-1).blocks;if(b.k==='li'){if(!li)B.push(li={type:'list',numbered:false,items:[]});li.items.push(t(b.runs));continue}li=0;B.push(b.k==='table'?{type:'table',columns:b.rows[0].map(c=>t(c.runs)),rows:b.rows.slice(1).map(x=>({style:x.length===1?'group':/^total/i.test(t(x[0].runs))?'total':'normal',cells:x.map(c=>t(c.runs))}))}:{type:b.k==='h3'?'subheading':'paragraph',text:t(b.runs)})}
  const f=r.fields;return {title:f.title||'',client:{name:f.client||'',company:f.company||'',email:f.email||'',phone:f.phone||''},prepared_by:{name:'',role:''},date:'',validity:f.valid||'',reference:'',sections:sec,left_out:[...r.left,...r.said],unclear:[]}};
async function run(file,change=x=>x,{rep}={}){nextDay();
  const a=await open({http:true});a.$('new').onclick();await a.settle();a.paste('',R(file));await a.settle();await new Promise(r=>setTimeout(r,30));
  assert(!a.$('sortAi').hidden,'AI button shows');assert(/OpenAI/.test(a.$('private').textContent));
  reply=rep||((u,o)=>{const masked=JSON.parse(o.body).input[0].content;assert(!/@/.test(masked),'email left out');a.masked=masked;return done(change(toAi(a.w,masked)))});
  await a.$('sortAi').onclick();if(!/unchanged|again/.test(a.$('notice').textContent))await a.settle();
  a.diff=[...a.$('diffList').children].map(x=>x.firstChild.textContent);return a}
let a=await run('1_notes.txt');clog('\nAI notes',a.$('notice').textContent,a.$('f-client').value,a.$('f-email').value,a.$('f-phone').value,a.$('f-valid').value,a.$('diffHead').textContent,a.diff,a.checks());assert(a.diff.length===2&&/reads like notes/.test(a.diff[0])&&/how often "Registrar application"/.test(a.diff[1]));for(let i=0;i<2;i++)a.$('diffList').querySelector('button').onclick();assert(a.$('diff').classList.contains('ok')&&/^Checked: every/.test(a.$('diffHead').textContent));assert.equal(a.$('f-email').value,'omar@blueharbour.example');assert(/EMAIL_1/.test(a.masked)&&/PHONE_1/.test(a.masked));
a.$('notice').querySelector('button').onclick();await a.settle();
for(const f of ['2_paragraph.txt','3_whatsapp.txt','4_wrongtotal.txt','5_long.txt','7_sample_as_notes.txt','a_email.txt','b_caps.txt','c_short.txt']){const a=await run(f);clog('AI',f,a.$('count').textContent,a.diff,a.checks())}
// an AI that makes things up, drops things or changes them
a=await run('1_notes.txt',x=>{const s=JSON.stringify(x).replace('4,500','5,400').replace('Name reservation','Free lifetime tax consulting and guaranteed licence approval').replace('"Licence","Annual","2,100"','"Licence","Annual","2,600"').replace('Mr Omar Siddiq"','Mr Omar Sadiq"');const y=JSON.parse(s);y.date='5 March 2027';y.sections.at(-1).blocks.push({type:'paragraph',text:'We give a full refund within 90 days if you are unhappy.'});y.unclear=['The licence price appears twice.'];return y});
clog('\nMade-up answer:',a.$('diffHead').textContent);a.diff.forEach(x=>clog(' -',x));for(const w of ['4500','5,400','90','2100','lifetime','Sadiq','NOTE'])assert(a.diff.some(x=>x.toLowerCase().includes(w.toLowerCase().replace('note','note from'))),w);
assert.equal(a.$('f-date').value==="2027-03-05",false);await a.$('save').onclick();clog('download held:',a.$('notice').textContent,a.w.savedName);assert(!a.w.savedName);[...a.$('notice').querySelectorAll('button')].at(-1).onclick();await new Promise(r=>setTimeout(r,300));assert(!a.$('ask').hidden&&!a.w.savedName);await a.$('askSkip').onclick();assert(a.w.savedName);
// swapped prices: both figures exist in the text, so only their place gives it away
a=await run('1_notes.txt',x=>JSON.parse(JSON.stringify(x).replace('"1,250"','"@"').replace('"2,600"','"1,250"').replace('"@"','"2,600"')));clog('\nSwapped prices',a.diff);assert(a.diff.length>=2);
// failures leave the text alone
for(const [n,o] of Object.entries({'no credit':{rep:()=>J({error:{code:'insufficient_quota'}},429)},'odd answer':{rep:()=>done({sections:[{kind:'x',heading:7,blocks:[{type:'table',columns:['a'],rows:null},{type:'zzz'},null&&0]}],unclear:null})}})){a=await run('1_notes.txt',undefined,o);clog(n,'|',a.$('notice').textContent);assert(/sorted without AI|unchanged/.test(a.$('notice').textContent));assert(/Name reservation/.test(a.$('editor').textContent))}
// text in the notes that tries to run code or markup
a=await run('1_notes.txt',x=>{x.sections[0].blocks.push({type:'paragraph',text:'<img src=x onerror=alert(1)><script>1</script>'});x.title='<b>t</b>';return x});assert(!a.$('editor').querySelector('img,script'));
// size of what is sent, for the price
const {getEncoding}=require('js-tiktoken');const enc=getEncoding('o200k_base'),k=s=>enc.encode(s).length,fixed=k(RULES)+k(JSON.stringify(SCHEMA));clog('\nfixed tokens',fixed);
for(const f of ['1_notes.txt','2_paragraph.txt','5_long.txt','7_sample_as_notes.txt']){const t=R(f),i=k(t)+fixed,o=k(JSON.stringify(toAi(a.w,t)));clog(f,'in',i,'out',o,'mini $'+(i*.75e-6+o*4.5e-6).toFixed(4),'5.4 $'+(i*2.5e-6+o*15e-6).toFixed(4))}
// ---- Gemini: same rules and shape, names masked before anything is sent ----
process.env.GEMINI_API_KEY='gm-made-up';nextDay();
const gdone=x=>J({status:'completed',steps:[{type:'thought'},{type:'model_output',content:[{type:'text',text:JSON.stringify(x)}]}],usage:{total_input_tokens:5,total_output_tokens:6,total_thought_tokens:7}});
assert.deepEqual(await(await api.fetch(new Request('https://p.test/api/structure'))).json(),{ready:true,provider:'openai',gemini:true});
reply=()=>gdone(ok);assert.equal((await post({text:T,provider:'gemini'})).status,200);{const q=sent.at(-1),b=JSON.parse(q.o.body);assert.equal(q.u,'https://generativelanguage.googleapis.com/v1beta/interactions');assert.equal(b.model,'gemini-helium');assert.equal(b.store,false);assert.equal(b.system_instruction,RULES);assert.equal(new Headers(q.o.headers).get('x-goog-api-key'),'gm-made-up');assert(!q.o.body.includes('gm-made-up'))}
for(const [n,r] of Object.entries({'day limit':()=>J({error:{code:429,status:'RESOURCE_EXHAUSTED',details:[{quotaId:'GenerateRequestsPerDayPerProjectPerModel-FreeTier'}]}},429),'minute limit':()=>J({error:{code:429}},429),'bad key':()=>J({error:{code:403}},403),'schema':()=>J([{error:{code:400,status:'INVALID_ARGUMENT'}}],400)})){reply=r;clog('gemini',n,await st(await post({text:T,provider:'gemini'})))}
async function grun(file,rep){nextDay();const a=await open({http:true,query:'?ai=gemini'});a.$('new').onclick();await a.settle();a.paste('',R(file));await a.settle();await new Promise(r=>setTimeout(r,30));assert(/Google Gemini/.test(a.$('private').textContent));
  reply=rep||((u,o)=>{a.sent=JSON.parse(o.body).input;return gdone(toAi(a.w,a.sent))});const s0=a.$('editor').innerHTML;await a.$('sortAi').onclick();await a.settle();a.diff=[...a.$('diffList').children].map(x=>x.firstChild.textContent);return a}
{const a=await grun('5_long.txt');clog('Gemini',a.$('notice').textContent,a.$('f-client').value,a.$('f-company').value,a.diff);assert(!/ferreira|meridian|lucas|@/i.test(a.sent),'masked');assert(!/(PERSON|COMPANY|EMAIL|PHONE)_/.test(a.$('editor').textContent+a.$('f-client').value+a.$('f-company').value+a.$('f-title').value))}
{const a=await grun('1_notes.txt',()=>J({error:{code:429,details:[{quotaId:'PerDay'}]}},429));clog('Gemini full',a.$('notice').textContent,a.$('editor').querySelectorAll('h2').length);assert(/finished/.test(a.$('notice').textContent)&&a.$('editor').querySelectorAll('h2').length===3&&a.$('editor').querySelectorAll('h3').length>5)}
clog('AI TESTS OK');process.exit(0);
