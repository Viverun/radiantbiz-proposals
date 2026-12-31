// Minifies app/app.js and app/tidy.js into the deploy folder; tidy.js goes in four parts that build.mjs joins again
const {minify}=require('terser'),fs=require('fs'),A=__dirname+'/../app/',S=__dirname+'/../site/src/',o={compress:true,mangle:true,format:{max_line_len:300}};
(async()=>{fs.writeFileSync(S+'app.js',(await minify(fs.readFileSync(A+'app.js','utf8'),o)).code);
const t=(await minify(fs.readFileSync(A+'tidy.js','utf8'),o)).code,L=t.split('\n'),parts=[''];for(const [i,l] of L.entries()){const x=l+(i<L.length-1?'\n':'');if(parts.at(-1).length>t.length/4&&parts.length<4)parts.push('');parts[parts.length-1]+=x}
if(parts.join('')!==t)throw 1;parts.forEach((p,i)=>fs.writeFileSync(S+'tidy/'+(i+1)+'.txt',p));// ai.js is joined to tidy.js by build.mjs, so the live page needs no tag for it
fs.writeFileSync(S+'ai.js',(await minify(fs.readFileSync(A+'ai.js','utf8'),o)).code);
for(const f of ['template','layout','sample','parse','runs','fees','points','names'])fs.writeFileSync(S+f+'.js',(await minify(fs.readFileSync(A+f+'.js','utf8'),o)).code);
for(const f of ['index.html','style.css']){const t=fs.readFileSync(A+f,'utf8').replace('<script src="ai.js"></script>\n','');if(t!==fs.readFileSync(S+f,'utf8')){fs.writeFileSync(S+f,t);console.log('copied',f)}}
for(const f of ['cover-art','pictures'])fs.copyFileSync(A+f+'.js',S+f+'.js'); // the cover picture, already as small as it gets
console.log(parts.map(p=>p.length))})();
