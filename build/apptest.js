// Runs the real page in jsdom (no browser is available here): paste, fields, checks, undo, download, photos, saved draft, hosted save
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs'),assert=require('assert');
const APP=process.env.APP||__dirname+'/../app/';
async function open({claude,storage={},mode='multi',http,query=''}={}){
  const vc=new VirtualConsole();const errs=[];vc.on('jsdomError',e=>errs.push(e.message.slice(0,200)));vc.on('error',(...a)=>errs.push(a.map(x=>x&&x.stack||x).join(' ').slice(0,900)));
  const file=http?__dirname+'/../out/standalone.html':mode==='single'?process.env.SINGLE:APP+'index.html';
  const d=await JSDOM.fromFile(file,{runScripts:'dangerously',resources:'usable',url:http?'https://p.test/index.html'+query:'file://'+file,virtualConsole:vc,pretendToBeVisual:true,beforeParse(w){
    if(http)w.fetch=async(u,o={})=>(await import(process.env.API||__dirname+'/../site/api/structure.js')).default.fetch(new Request('https://p.test/'+u,{method:o.method||'GET',headers:{...(o.headers||{}),origin:'https://p.test',host:'p.test','x-real-ip':'page'+Math.random()},body:o.body}));w.AbortSignal=AbortSignal;w.structuredClone=structuredClone;w.Blob=Blob;w.ReadableStream=ReadableStream;w.TextDecoder=TextDecoder;w.TextEncoder=TextEncoder;w.Uint8Array=Uint8Array;w.ArrayBuffer=ArrayBuffer;
    const mem=new Map(Object.entries(storage));Object.defineProperty(w,'localStorage',{value:{getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k),mem}});
    w.document.execCommand=(c,_,v)=>{(w.execs=w.execs||[]).push([c,v]);return true};if(claude)w.claude=claude;
    w.HTMLElement.prototype.innerText=undefined;Object.defineProperty(w.HTMLElement.prototype,'innerText',{get(){return this.textContent}});
    w.HTMLCanvasElement.prototype.getContext=()=>({});w.URL.createObjectURL=b=>{w.saved=b;return 'blob:x'};w.URL.revokeObjectURL=()=>{};
    w.HTMLAnchorElement.prototype.click=function(){w.savedName=this.download};
    let lib;Object.defineProperty(w,'pdfjsLib',{get:()=>lib,set(v){lib={GlobalWorkerOptions:{},version:v.version,getDocument:o=>({promise:v.getDocument(o).promise.then(doc=>({numPages:doc.numPages,destroy:()=>{},getPage:async i=>{const p=await doc.getPage(i);return {getViewport:x=>p.getViewport(x),render:()=>({promise:p.getOperatorList().then(()=>{})})}}}))})}},configurable:true});
  }});
  const w=d.window,$=i=>w.document.getElementById(i);
  const settle=async()=>{const r0=w.document.body.dataset.ready;for(let i=0;i<150;i++){await new Promise(r=>setTimeout(r,60));if(w.document.body.dataset.ready&&w.document.body.dataset.ready!==r0&&!$('state').textContent)return}throw Error('no settle: '+$('state').textContent+' '+errs.join('\n'))};
  await settle();
  const paste=(html,plain='')=>{const e=new w.Event('paste',{bubbles:true,cancelable:true});e.clipboardData={getData:t=>t==='text/html'?html:plain};$('editor').dispatchEvent(e)};
  return {w,$,settle,paste,errs,sheets:()=>$('sheets').children.length,checks:()=>[...$('checks').children].map(x=>x.textContent)};
}
if(require.main!==module)module.exports={open};else (async()=>{
  const mode=process.env.SINGLE?'single':'multi';
  let a=await open({mode});
  console.log('sample',a.$('count').textContent,a.sheets(),a.checks(),a.errs);assert(a.sheets()===9&&a.$('editor').innerHTML===''&&a.$('notice').hidden&&a.$('sampleNote').hidden&&!a.$('f-client').value&&a.$('f-date').value);
  a.w.document.querySelector('[data-load=full]').onclick();await a.settle();assert(a.sheets()===11&&!a.checks().length&&!a.w.localStorage.mem.get('ps-draft-3'));
  assert(!a.$('sampleNote').hidden);for(const [k,n] of [['short',9],['blank',9],['full',11]]){a.w.document.querySelector('[data-load='+k+']').onclick();await a.settle();console.log(k,a.sheets(),a.$('notice').textContent,a.checks());assert(a.sheets()===n)}
  a.$('new').onclick();await a.settle();console.log('new',a.$('count').textContent,a.checks(),a.$('f-consultant').value,a.$('f-client').value,a.$('o-slots').checked);assert(a.$('f-client').value==='');
  a.$('notice').querySelector('button').onclick();await a.settle();console.log('undo',a.$('count').textContent,a.$('f-client').value);assert(a.sheets()===11);
  a.$('new').onclick();await a.settle();
  a.paste(fs.readFileSync(__dirname+'/../t/word.html','utf8'));await a.settle();
  console.log('paste',a.$('notice').textContent,'|',a.$('count').textContent,a.$('f-title').value,'|',a.$('f-valid').value,a.checks());assert(a.$('f-client').value==='Mr. Omar Siddiq');
  a.$('f-valid').value='2027-03-01';a.$('editor').insertAdjacentHTML('beforeend','<p>Valid until 16 January 2027. Fee [amount] 中</p>');a.$('editor').dispatchEvent(new a.w.Event('input'));await a.settle();console.log(a.checks());assert(a.checks().length===4);
  await a.$('save').onclick();assert(!a.w.saved&&!a.$('ask').hidden&&a.$('ask-address'));a.$('askSkip').onclick();for(let i=0;i<50&&!a.w.saved;i++)await new Promise(r=>setTimeout(r,100));console.log('download',a.w.savedName,a.w.saved.size,Buffer.from(await a.w.saved.arrayBuffer()).subarray(0,8).toString());assert(a.w.savedName.endsWith('.pdf'));
  const draft=a.w.localStorage.mem.get('ps-draft-3');
  let b=await open({mode,storage:{'ps-draft-3':draft}});assert(b.$('editor').innerHTML===''&&!b.$('f-client').value);console.log(b.$('notice').textContent);b.w.document.querySelector('[data-load=full]').onclick();await b.settle();assert(b.w.localStorage.mem.get('ps-draft-3')===draft);b.$('new').onclick();await b.settle();assert(!b.w.localStorage.mem.get('ps-draft-3'));b=await open({mode,storage:{'ps-draft-3':draft}});b.$('notice').querySelector('button').onclick();await b.settle();console.log('reload keeps',b.$('f-client').value,b.$('count').textContent,b.errs);assert(b.$('f-client').value==='Mr. Omar Siddiq');
  const evil=JSON.stringify({v:1,html:'<p onclick="x()">hi</p><img src=x onerror="window.pwn=1"><script>window.pwn=2</script><a href="javascript:1">l</a>',f:{client:'<b>x</b>'}});
  let c=await open({mode,storage:{'ps-draft-3':evil}});c.$('notice').querySelector('button').onclick();await c.settle();console.log('clean',c.$('editor').innerHTML,c.w.pwn);assert(!/on\w+=|script|javascript/.test(c.$('editor').innerHTML));
  for(const x of [{v:1,sample:'full',html:'<p>x</p>',f:{client:'Mr. Adrian Keller'}},{v:1,sample:'blank',html:'<p>x</p>',f:{}}]){const o=await open({mode,storage:{'ps-draft-3':JSON.stringify(x)}});assert(o.$('editor').innerHTML===''&&o.$('notice').hidden&&!o.$('f-client').value)}console.log('old sample drafts ignored');
  {const o=await open({mode});o.paste('',"Client: Mr. Peter Lang, Lang Trading Ltd, email peter.lang@example.com, phone +971 50 000 0001. He wants a DIFC holding company. We will reserve the name, prepare the articles and file the application. Not included: tax advice and visas. Setup fee USD 3,000, licence USD 1,200 per year. 50% on signing, the rest when the licence is issued.");await o.settle();const t=o.$('editor').textContent;console.log('one line',o.$('f-client').value,'|',o.$('f-company').value,'|',o.$('diffHead').textContent,[...o.$('diffList').children].map(x=>x.textContent),t);assert(o.$('f-client').value==='Mr. Peter Lang'&&o.$('f-company').value==='Lang Trading Ltd'&&/3,000/.test(t)&&/1,200/.test(t)&&/Reserve the name/.test(t)&&/50% on signing/.test(t)&&/[Tt]ax advice/.test(t))}
  let got;const cl={use:async n=>n==='downloads'?{save:async r=>{got=r;return{status:'saved'}}}:null};
  let d=await open({mode,claude:cl});await d.$('save').onclick();assert(!got&&/Paste or type/.test(d.$('notice').textContent));const short=async x=>{x.w.document.querySelector('[data-load=short]').onclick();await x.settle()};await short(d);await d.$('save').onclick();console.log('hosted',got.filename,got.data.size,d.$('notice').textContent);assert(got.data.size>5e4);
  let e=await open({mode,claude:{use:async()=>null}});await short(e);await e.$('save').onclick();console.log('guest:',e.$('notice').textContent);
  let f=await open({mode,claude:{use:async()=>({save:async()=>{throw{code:'declined'}}})}});await short(f);await f.$('save').onclick();console.log('declined:',f.$('notice').textContent,f.$('save').disabled);
  console.log('ALL OK',[a,b,c,d,e,f].flatMap(x=>x.errs));process.exit(0);
})().catch(e=>{console.error('FAIL',e);process.exit(1)});
