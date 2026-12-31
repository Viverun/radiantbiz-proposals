const {open}=require(__dirname+'/../build/apptest.js'),fs=require('fs');
(async()=>{for(const f of process.argv.slice(2)){const a=await open({});a.$('new').onclick();await a.settle();const t=fs.readFileSync(f,'utf8');f.endsWith('.html')?a.paste(t):a.paste('',t);await a.settle();
console.log('=====',f,'|',a.$('notice').textContent,'|',a.$('count').textContent,a.$('f-title').value,'|',a.$('f-client').value,'|',a.$('f-company').value,'|',a.$('f-valid').value,a.checks());console.log(a.$('diffHead').textContent,[...a.$('diffList').children].map(x=>x.textContent),a.errs)}process.exit()})()
