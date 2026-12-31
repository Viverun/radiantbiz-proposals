// arr.js files... : how each text falls into sections 2 a), 2 b) and 3
const {open}=require(__dirname+'/../build/apptest.js'),fs=require('fs');
(async()=>{const a=await open({}),P=a.w.PS_PARSE;for(const f of process.argv.slice(2)){a.$('new').onclick();await a.settle();const t=fs.readFileSync(f,'utf8');f.endsWith('html')?a.paste(t,process.env.PLAIN||''):a.paste('',t);await a.settle();
console.log('=====',f,a.$('count').textContent,'|',a.$('notice').textContent.slice(0,120));console.log(JSON.stringify(Object.fromEntries([...a.w.document.querySelectorAll('[id^=f-]')].map(i=>[i.id.slice(2),i.value]).filter(x=>x[1]))));
const d=new a.w.DOMParser().parseFromString(a.$('editor').innerHTML,'text/html');for(const b of P.fromEditor(d.body))console.log({h2:'## ',h3:'### ',p:'   ',li:'   - ',break:'---'}[b.k]||'',b.k==='table'?b.rows.map(r=>'   | '+r.map(c=>P.text(c.runs)).join(' | ')).slice(0,+process.env.R||4).join('\n'):b.runs?(b.runs.every(r=>r.b)?'*':'')+P.text(b.runs).slice(0,+process.env.W||110):'');
console.log('DIFF',a.$('diffHead').textContent);for(const x of a.$('diffList').children)console.log('  >',x.textContent.slice(0,330));console.log('CHECKS',a.checks())}process.exit()})()
