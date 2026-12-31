const {JSDOM}=require('jsdom');const fs=require('fs');
const w=new JSDOM('<body></body>',{runScripts:'outside-only'}).window;
for(const f of ['parse','tidy','ai','template'])w.eval(fs.readFileSync(__dirname+'/../app/'+f+'.js','utf8'));
const K=w.PS_TEMPLATE,Z=w.PS_TIDY,t=fs.readFileSync(__dirname+'/../t/rough/5_long.txt','utf8');
const li=(...items)=>({type:'list',numbered:false,items});
const a={title:'',client:{name:'Mr. Lucas Ferreira',company:'Meridian Crest Group',position:'',email:'',phone:'',address:''},prepared_by:{},date:'',validity:'45 days',reference:'',left_out:[],unclear:['The fees table has 4 cells in each row, but the notes provide only 3 columns.','The total 90,300 is given twice.'],
sections:[{kind:'scope',heading:'Scope',blocks:[li('Regional office setup: Choose the right legal form for the office','Reserve the company name')]},{kind:'terms',heading:'Terms',blocks:[li('Invoices: Invoices are due within 14 days.','Authority costs: Authority costs are paid in advance because we settle them for the group.','Extra work: Extra work starts only after a written estimate has been approved.','Day rate for extra work: 1,100 USD.','Confidentiality: Both sides keep information private during the project and for 3 years after it ends.','Notice: Either side can end the agreement with 30 days written notice.','Termination: Work done up to that date is paid and all finished documents are handed over.','No guarantee: We cannot guarantee a decision or a processing time of the authority or the banks.')]}]};
const r=Z.fromAi(a,'2026-12-30',t),g=K.arrange(r.blocks);
console.log(r.notes,g.cut.map(c=>c.n+' '+c.text));console.log(g.blocks.filter(b=>b.k==='li').map(b=>b.runs.map(x=>x.t).join('')));
const d=Z.compare(t,g.blocks,r.fields,{ai:true,whole:true,today:'2026-12-30',left:g.cut.map(c=>c.text)});
console.log(d.map(x=>x.text).filter(x=>/private|30 days|estimate|guarantee|Work done/i.test(x)));
