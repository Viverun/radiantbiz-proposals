// aisim.js <notes.txt> <answer.json> <out.pdf> : what the page makes of an AI answer, without the network
const {JSDOM}=require('jsdom'),fs=require('fs');const w=new JSDOM('<div id=e></div>').window;global.window=w;global.DOMParser=w.DOMParser;global.PDFDocument=require('../app/vendor/pdfkit.standalone.js');
for(const f of ['fonts','cover-art','pictures','brand','parse','tidy','ai','template','runs','fees','points','names','layout'])require('../app/'+f+'.js');
const [,,n,j,out]=process.argv,Z=w.PS_TIDY,K=w.PS_TEMPLATE,P=w.PS_PARSE,src=fs.readFileSync(n,'utf8'),day='2026-12-31',r=Z.fromAi(JSON.parse(fs.readFileSync(j,'utf8')),day,src),x=K.arrange(r.blocks);
for(const b of x.blocks)console.log({h2:'## ',h3:'### ',li:'   - '}[b.k]||'   ',b.k==='table'?b.rows.map(r=>r.map(c=>P.text(c.runs)).join(' | ')).join('\n    '):P.text(b.runs||[]));
console.log('UNSAID',x.unsaid,'CHECK',Z.compare(src,x.blocks,r.fields,{ai:true,today:day,left:[...r.left,...r.said]}).map(q=>q.text),Z.sums(x.blocks));
w.PS_LAYOUT.build({fields:{date:day,ref:'ENG-2026-TEST',...r.fields},blocks:x.blocks,final:true}).then(async p=>{fs.writeFileSync(out,Buffer.from(await p.blob.arrayBuffer()));console.log(p.pages,'pages')});
