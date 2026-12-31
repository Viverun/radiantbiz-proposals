// node make.js <out.pdf> [full|short|blank|file.txt|file.html] [json {fields, photos, slots, dump}] : what the page prints for this text
const {JSDOM}=require('jsdom'),fs=require('fs');
const w=new JSDOM('<div id=e></div>').window;global.window=w;global.DOMParser=w.DOMParser;global.PDFDocument=require(__dirname+'/../app/vendor/pdfkit.standalone.js');
for(const f of ['fonts','cover-art','pictures','brand','parse','tidy','ai','template','runs','fees','points','names','layout','sample'])require(__dirname+'/../app/'+f+'.js');
const P=w.PS_PARSE,Z=w.PS_TIDY,K=w.PS_TEMPLATE,[,,out,src='full',o='{}']=process.argv,opt=JSON.parse(o);
const D={date:'2026-12-31',valid:'2027-01-14',validText:'14 January 2027',stamp:'31122026'};
(async()=>{let html,fields,cut=[],gaps=[];
if(w.PS_SAMPLES[src]){const q=w.PS_SAMPLES[src](D);html=q.html;fields=q.f}else{const s=fs.readFileSync(src,'utf8'),r=K.holds(s)>3?K.read(s,D.date):Z.sort(s,D.date),x=K.arrange(r.blocks);fields={date:D.date,...r.fields};html=P.toHtml(x.blocks);cut=x.cut;gaps=x.gaps}
const e=w.document.getElementById('e');e.innerHTML=html;const blocks=P.fromEditor(e);{const h2=P.toHtml(blocks);if(h2!==html){let i=0;while(h2[i]===html[i])i++;console.log('ROUNDTRIP DIFF',JSON.stringify(html.slice(i-30,i+30)),JSON.stringify(h2.slice(i-30,i+30)))}}
if(opt.dump)console.log(JSON.stringify(fields)),blocks.forEach(b=>console.log(b.k,b.lvl??'',b.runs?b.runs.map(r=>(r.b?'*':'')+r.t).join('|').slice(0,150):b.rows&&b.rows.map(r=>r.map(c=>P.text(c.runs)).join(' | ')).join('\n   ')));
for(const c of cut)console.log('CUT',c.name,'::',c.text.slice(0,140));
const photos=Object.fromEntries(Object.entries(opt.photos||{}).map(([k,v])=>[k,'data:image/jpeg;base64,'+fs.readFileSync(v,'base64')]));
const t0=Date.now(),r=await w.PS_LAYOUT.build({fields:{...fields,...opt.fields},blocks,photos,slots:!!opt.slots,final:!!opt.final});
fs.writeFileSync(out,Buffer.from(await r.blob.arrayBuffer()));console.log(out,{pages:r.pages,missing:r.missing,gaps:r.gaps,fs:r.fs,split:(()=>{const m=new Map();for(const o of r.flow)if(o.a&&o.a.sec){const q=m.get(o.a.sec)||{n:o.a.sec.n,p:new Set(),h:0};q.p.add(o.page);q.h+=o.a.h+(o.a.gap||0);m.set(o.a.sec,q)}return[...m.values()].filter(q=>q.p.size>1).map(q=>q.n+':'+Math.round(q.h)).join(' ')})(),secs:(l=>l.join(' '))(r.flow.filter(o=>o.a&&o.a.k==='h2').map(o=>(o.a.num||'E')+'@'+(o.page+3))),lastY:Math.round(r.lastY),squeeze:r.squeeze,ms:Date.now()-t0,kb:r.blob.size>>10,lacks:gaps.join('')})})()
