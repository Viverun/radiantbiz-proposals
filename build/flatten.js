const {JSDOM}=require('jsdom'),fs=require('fs');const w=new JSDOM('').window;global.window=w;global.DOMParser=w.DOMParser;
for(const f of ['brand','parse','tidy','sample'])require(__dirname+'/../app/'+f+'.js');
const P=w.PS_PARSE,x=w.PS_SAMPLES.full({date:'2026-12-31',valid:'2027-01-14',validText:'January 14, 2027',stamp:'31122026'}),d=new w.DOMParser().parseFromString(x.html,'text/html'),b=P.fromEditor(d.body),T=b=>P.text(b.runs);
let o=['proposal for '+x.f.client+', '+x.f.company,x.f.email,x.f.phone,''];
for(const k of b){if(k.k==='h2')o.push('',T(k).toLowerCase().replace(/^\d+\.\s*/,''));else if(k.k==='h3')o.push(T(k)+':');else if(k.k==='table')o.push(...k.rows.map(r=>r.map(c=>P.text(c.runs)).join('\t').replace(/\t+$/,'')));else if(k.runs)o.push(T(k))}
fs.writeFileSync(__dirname+'/../t/rough/7_sample_as_notes.txt',o.join('\n'));console.log(o.join('\n').slice(0,9000));
