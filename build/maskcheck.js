// What the Gemini route would send: the made-up client, company and contacts must be gone, and come back whole
const {JSDOM}=require('jsdom'),fs=require('fs');const w=new JSDOM('').window;global.window=w;global.DOMParser=w.DOMParser;for(const f of ['parse','tidy','ai'])eval(fs.readFileSync(__dirname+'/../app/'+f+'.js','utf8'));
const Z=w.PS_TIDY;let bad=0;for(const f of process.argv.slice(2)){const s=fs.readFileSync(f,'utf8'),t=Z.clean(s).text,own=Z.sort(s,'2026-12-30').fields,h=Z.hide(s,Z.names(s,own));
 const back=Z.show({x:h.text},h.map).x;if(back!==s){bad++;let i=0;while(back[i]===s[i])i++;console.log('NOT RESTORED',f,JSON.stringify(s.slice(i-15,i+25)),JSON.stringify(back.slice(i-15,i+25)))}
 const ws=[...(own.client||'').split(/\s+/),...(own.company||'').split(/\s+/).slice(0,1)].map(x=>x.replace(/\W/g,'')).filter(x=>x.length>2&&!/^(Mr|Mrs|Ms|Dr|bin|the|Client|DIFC)$/i.test(x));const left=ws.filter(x=>new RegExp('\\b'+x+'\\b','i').test(h.text));if(left.length||/@/.test(h.text)){bad++;}
 console.log(f.split('/').pop(),JSON.stringify(own.client),JSON.stringify(own.company),'left:',left.join()||'-','|',h.map.map(x=>x.join('=')).join('; '))}
console.log(bad?'PROBLEMS '+bad:'MASK OK');
