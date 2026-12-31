// The check box must not claim "every figure is in" once the text was edited after sorting
const {open}=require(__dirname+'/../build/apptest.js'),fs=require('fs'),assert=require('assert');
(async()=>{const a=await open({});a.$('new').onclick();await a.settle();a.paste('',fs.readFileSync(__dirname+'/../t/rough/1_notes.txt','utf8'));await a.settle();
assert(/^Checked: every/.test(a.$('diffHead').textContent));const e=a.$('editor');e.innerHTML=e.innerHTML.replace('4,500','4,700');e.dispatchEvent(new (a.w.Event)('input'));await a.settle();
console.log(a.$('diffHead').textContent,a.errs);assert(/^Nothing left to check\. The proposal still differs/.test(a.$('diffHead').textContent));console.log('HEAD OK');process.exit()})()
