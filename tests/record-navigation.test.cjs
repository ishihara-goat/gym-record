const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const els=new Map();
const navButtons=['record','review'].map(tab=>({dataset:{tab}}));
let confirms=0,confirmAnswer=false;
function selector(id) {
  const app=els.get('#app');
  if(id==='#return-today'&&!app?.innerHTML.includes('id="return-today"')) return null;
  if(id==='#previous'&&!app?.innerHTML.includes('id="previous"')) return null;
  if(id==='#first-import'&&!app?.innerHTML.includes('id="first-import"')) return null;
  if(!els.has(id)) els.set(id,{innerHTML:'',querySelectorAll:()=>id==='#nav'?navButtons:[],addEventListener(){}});
  return els.get(id);
}
const c=vm.createContext({document:{querySelector:selector},localStorage:{getItem:()=>null},window:{scrollTo(){}},console,confirm:()=>{confirms++;return confirmAnswer},globalAssert:assert});
for(const file of ['data.js','migration.js','muscle.js','app.js']){
  const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  vm.runInContext(file==='app.js'?src.replace(/\nrender\(\);\s*$/,''):src,c);
}
function run(js){return vm.runInContext(js,c)}
run(`const past='2025-01-02';data=[{date:past,items:[{name:'チェストプレス',sets:[{w:10,r:10,unit:'kg'}]}]}];openDay(today())`);
assert.equal(selector('#return-today'),null);
selector('#previous').onclick();
assert.equal(run('selectedDate'),'2025-01-02');
assert.ok(selector('#return-today'));
selector('#return-today').onclick();
assert.equal(run('selectedDate'),run('today()'));
assert.equal(selector('#return-today'),null);
selector('#previous').onclick();
navButtons[0].onclick();
assert.equal(run('selectedDate'),run('today()'));
run("openDay('2025-01-02');editing='チェストプレス'");
navButtons[0].onclick();
assert.equal(confirms,1);
assert.equal(run('selectedDate'),'2025-01-02');
confirmAnswer=true;
navButtons[0].onclick();
assert.equal(run('selectedDate'),run('today()'));
assert.equal(run('editing'),null);
assert.equal(run("data[0].items[0].sets[0].w"),10);
console.log('PASS: previous record, return today, active tab, unsaved-edit confirmation, record preservation');
