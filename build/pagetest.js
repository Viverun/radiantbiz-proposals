// No page is left half empty: every sample text is laid out, and each page of the agreement must reach close to its foot
const {execFile}=require('child_process'),fs=require('fs'),path=require('path'),os=require('os'),T=__dirname+'/../t';
const list=['full','short','blank'];for(const d of fs.readdirSync(T))if(fs.statSync(path.join(T,d)).isDirectory())for(const f of fs.readdirSync(path.join(T,d)))if(/\.(txt|html)$/.test(f))list.push(path.join(T,d,f));
let bad=0,tall=0,n=0,i=0;const dir=fs.mkdtempSync(path.join(os.tmpdir(),'pg-'));
const next=()=>{if(i>=list.length)return;const f=list[i],id=i++;execFile('node',[__dirname+'/make.js',path.join(dir,id+'.pdf'),f,'{"final":true}'],(e,o,er)=>{n++;const g=(/gaps: \[([^\]]*)\]/.exec(o)||[])[1],last=+(/lastY: (\d+)/.exec(o)||[])[1],ms=(/ms: (\d+)/.exec(o)||[])[1],p=(/pages: (\d+)/.exec(o)||[])[1],a=(g||'').split(',').map(Number);
 const torn=((/split: '([^']*)'/.exec(o)||[])[1]||'').split(' ').filter(x=>x&&+x.split(':')[1]<640);if(/split: '.+'/.test(o))tall++;
 if(e||torn.length||Math.max(...a)>60||Math.min(...a)<-12||last<690||last>762){bad++;console.log(path.relative(T,f).padEnd(34),p,'pages, left over',g,'last page to',last,torn.length?'section torn '+torn:'',e?String(er).split('\n').slice(0,5).join(' '):'')}else if(process.argv[2])console.log('ok',path.relative(T,f),p,g,last,ms);
 if(n===list.length){fs.rmSync(dir,{recursive:true});console.log(bad?`${bad} of ${n} pages sets need a look`:`PAGES OK ${n}, no section torn, ${tall} with a section longer than a page`);process.exit(bad?1:0)}next()})};
for(let k=0;k<4;k++)next();
