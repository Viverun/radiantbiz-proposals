// Fee totals, the reference number, and what Download asks for. Runs the page in jsdom
const {open}=require('./apptest.js'),fs=require('fs'),assert=require('assert'),R=n=>fs.readFileSync(__dirname+'/../t/any/'+n+'.txt','utf8');
const rows=a=>{const P=a.w.PS_PARSE;return P.fromEditor(a.$('editor')).filter(b=>b.k==='table').map(b=>b.rows.map(r=>r.map(c=>P.text(c.runs))))};
const diff=a=>[...a.$('diffList').children].map(x=>x.firstChild.textContent);
async function put(a,t){a.$('new').onclick();await a.settle();a.paste('',t);await a.settle()}
const row=(a,re)=>rows(a).flat().find(r=>re.test(r[0]));
(async()=>{const a=await open({}),Z=a.w.PS_TIDY,K=a.w.PS_TEMPLATE,P=a.w.PS_PARSE;
// one-time and yearly fees never share an unexplained total
await put(a,R('okafor'));console.log(rows(a),diff(a),a.checks());
assert(row(a,/^Subtotal, one-time/).includes('5,750'));assert(row(a,/^Subtotal, yearly/).includes('4,700'));assert(row(a,/^Total, first year/).includes('10,450'));
assert(row(a,/^Application fee/i).includes('One-time'));assert(diff(a).some(x=>/Application fee/i.test(x)&&/one-time/.test(x)));
assert(!diff(a).some(x=>/5,?750|4,?700/.test(x)),'sums made by the page are not reported as foreign');assert(!a.checks().some(x=>/add up/.test(x)));
// a changed price makes the sums wrong, and the page says so
a.$('editor').innerHTML=a.$('editor').innerHTML.replace('2,600','2,900');a.$('editor').dispatchEvent(new a.w.Event('input'));await a.settle();assert(a.checks().some(x=>/yearly/.test(x)&&/5,000/.test(x)),a.checks().join());
await put(a,R('monthly_total'));console.log(rows(a));assert(row(a,/^Total, first month/).includes('4,200'));assert(row(a,/^Subtotal, monthly/).includes('1,200'));
await put(a,R('aed_monthly'));console.log(rows(a));assert(row(a,/^Subtotal, one-time/).includes('1,500')&&row(a,/^Subtotal, monthly/).includes('2,000')&&row(a,/^Subtotal, quarterly/).includes('750')&&row(a,/^Total, first year/).includes('28,500'));
// a total that the notes don't give is worked out, and is not reported as a foreign figure
await put(a,R('no_total'));console.log(rows(a),diff(a));assert(row(a,/^Subtotal, one-time/).includes('28,750')&&row(a,/^Subtotal, yearly/).includes('12,700')&&row(a,/^Total, first year/).includes('41,450'));assert(!diff(a).some(x=>/28,?750|12,?700|41,?450/.test(x)),diff(a).join());assert(!a.checks().some(x=>/add|total|subtotal/i.test(x)&&!/asked for/.test(x)),a.checks().join());
// lines that can't simply be added get none
for(const t of ['Package A 5,000 USD one time\nPackage B 8,000 USD one time','Setup 5,000 USD one time\nVisa 950 USD each','Setup 5,000 USD one time\nLicence 9,000 AED per year','Search fee 20% of salary\nSetup 5,000 USD\nLicence 2,000 USD','Retainer 2,000 USD on signing\nSetup 5,000 USD one time','Setup 5,000 USD one time\nExtra day 700 USD']){await put(a,'Client: Omar Test\nServices: company setup\nFees\n'+t);assert(!row(a,/total/i),JSON.stringify(rows(a)))}
await put(a,'Client: Omar Test\nServices: company setup\nFees\nSetup 5,000 USD\nTranslation 700 USD');console.log(rows(a));assert(row(a,/^Total$/).includes('5,700'));
await put(a,R('aed_monthly'));
await put(a,R('vat_total'));console.log(rows(a),a.checks());assert(row(a,/^Total/).includes('12,600')&&!row(a,/^Subtotal/));assert(a.checks().some(x=>/one-time and yearly/.test(x)));
// a second sorting of the same text gives the same table
await put(a,R('okafor'));const t1=JSON.stringify(rows(a)),e=a.$('editor');e.insertAdjacentHTML('beforeend',' ');a.$('sort').onclick();await a.settle();assert.equal(JSON.stringify(rows(a)),t1);
// reference number, and the questions before the download
const ref=a.$('f-ref').value;assert(/^ENG-\d{4}-[A-Z0-9]{4}$/.test(ref),ref);assert(!diff(a).some(x=>x.includes(ref)||/2026/.test(x)));
a.w.saved=null;await a.$('save').onclick();if(!a.$('diff').hidden&&!a.w.saved&&a.$('ask').hidden)await [...a.$('notice').querySelectorAll('button')].at(-1).onclick();await new Promise(r=>setTimeout(r,300));
assert(!a.w.saved&&!a.$('ask').hidden,'asks first');assert(a.$('ask-address')&&!a.$('ask-email'));
a.$('ask-address').value='Villa 0, Sample Street, Lagos';await a.$('askGo').onclick();await new Promise(r=>setTimeout(r,1500));assert(a.w.saved&&a.$('f-address').value.startsWith('Villa 0')&&a.$('ask').hidden);
// nothing in square brackets is printed when a question is left open
for(const f of ['nofees','veryshort','exec_search']){await put(a,R(f));a.w.saved=null;a.w.eval('window.askTest=1');await a.$('save').onclick();if(!a.w.saved&&a.$('ask').hidden)await [...a.$('notice').querySelectorAll('button')].at(-1).onclick();await new Promise(r=>setTimeout(r,300));console.log(f,[...a.$('ask').querySelectorAll('input,textarea')].map(x=>x.id));
 if(!a.$('ask-client')||a.$('f-company').value);else a.$('ask-client').value='Test Client';await a.$('askSkip').onclick();for(let i=0;i<60&&!a.w.saved;i++)await new Promise(r=>setTimeout(r,50));assert(a.w.saved,f);fs.writeFileSync(__dirname+'/../out/'+f+'.pdf',Buffer.from(await a.w.saved.arrayBuffer()));
 const txt=require('child_process').execFileSync('pdftotext',['-layout',__dirname+'/../out/'+f+'.pdf','-']).toString().replace('[DD Month YYYY]','');assert(!/\[[A-Z+]/.test(txt),f+' '+(/\[.*/.exec(txt)||''));}
// a long list of bullets never turns the services above it into exclusions
await put(a,R('verylong'));{const o=K.parts(P.fromEditor(a.$('editor'))),t=x=>x.map(b=>P.text(b.runs||[])).join('|');console.log(t(o.B),'//',t(o.A).slice(0,500));assert(!/Name reservation|Articles/i.test(t(o.B))&&/Name reservation/i.test(t(o.A))&&/Service item 45/i.test(t(o.A)))}
// answers given in the panel reach the right sections
await put(a,R('nofees'));await a.$('save').onclick();if(a.$('ask').hidden)await [...a.$('notice').querySelectorAll('button')].at(-1).onclick();await new Promise(r=>setTimeout(r,300));a.$('ask-C').value='Foundation setup 6,000 USD one-time\nLicence 2,000 USD per year';await a.$('askGo').onclick();await new Promise(r=>setTimeout(r,1200));assert(rows(a).flat().some(r=>r.includes('6,000')),JSON.stringify(rows(a)));
// what the AI answers: words of the notes before a colon stay, "Price later." and "Your company is X" are not printed
{const list=(kind,...items)=>({kind,heading:'',blocks:[{type:'list',numbered:false,items}]}),ai=(n,...sections)=>{const r=Z.fromAi({title:'',client:{},prepared_by:{},sections,left_out:[],unclear:[]},'2026-12-31',R(n));return r.blocks.map(b=>P.text(b.runs||[])).join('\n')};
const x=ai('exec_search',list('scope','Interview candidates.'),list('payment','Retainer: USD 10,000 on signing.'),list('terms','Replacement search: free within 3 months if the person leaves.'));assert(/Replacement search: free/.test(x)&&/Retainer: USD 10,000/.test(x),x);
const o=ai('no_total',list('summary'),{kind:'summary',heading:'',blocks:[{type:'paragraph',text:'You would like a DIFC company to serve clients in the Gulf. We will handle the registration and the bank account, with documents in 1 week, registration in 3 weeks and the bank account in 5 weeks. The process is expected to take about 5 weeks.'}]},list('scope','Trade licence'),list('timeline','Documents in 1 week','Registration in 3 weeks','Bank account in 5 weeks'));assert(/handle the registration and the bank account\./.test(o)&&!/expected to take/.test(o)&&(o.match(/3 weeks/g)||[]).length===1,o);
const v=ai('exec_search',list('summary','We will present a shortlist in 5 weeks.'),list('scope','Interview candidates.'),list('deliverables','A shortlist of 5 candidates.'));assert(/shortlist of 5/.test(v),v);assert(!/Deliverables/i.test(ai('exec_search',list('scope','Present a shortlist of 5.'),list('deliverables','Shortlist of 5 candidates.'))));
const half=[{k:'p',runs:[{t:'You run a logistics software business and are based in Lagos. You want a holding company in DIFC to own your Nigerian and UK companies, and to bring in an investor next year. Bank introduction. Name reservation, articles, application to the registrar, registered office for a year. Tax advice, visas. 50% on signing, balance when licence is issued.'}]}];assert(Z.compare(R('okafor'),half,{},{ai:true,today:'2026-12-31'}).some(q=>/missing.*bank account in dubai/i.test(q.text)));
const y=ai('nofees',list('scope','File the application.'),{kind:'fees',heading:'',blocks:[{type:'paragraph',text:'Price later.'}]});assert(!/later/i.test(y)&&/File the application/.test(y),y);
const z=ai('chat',list('needs','Your company is Becker Robotics GmbH.','You need 3 visas.'),list('scope','Branch office'));assert(!/Your company is/.test(z)&&/3 visas/.test(z),z)}
assert(!a.errs.length,a.errs.join());console.log('FEES OK');process.exit()})().catch(e=>{console.error(e);process.exit(1)});
