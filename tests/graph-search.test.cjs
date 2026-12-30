const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const elements = new Map();
const selector = id => {
  if (!elements.has(id)) elements.set(id,{innerHTML:'',value:'',disabled:false,events:{},addEventListener(type,fn){this.events[type]=fn}});
  return elements.get(id);
};
const c = vm.createContext({console,document:{querySelector:selector},localStorage:{getItem:()=>null},globalAssert:assert});
for(const file of ['data.js','migration.js','muscle.js','app.js']) {
  const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  vm.runInContext(file==='app.js'?src.replace(/\nrender\(\);\s*$/,''):src,c);
}
vm.runInContext(`
const assert=globalAssert;
data=[{date:'2026-12-28',items:[{name:'レッグカール',sets:[{w:25,unit:'kg',r:10}]},{name:'独自 "種目"',sets:[]}]}];
assert.equal(graphMatches('れっぐかーる').join(','),'シーテッドレッグカール,レッグカール');
assert.equal(graphMatches('ﾁｪｽﾄ').join(','),'チェストプレス');
assert.equal(graphMatches('存在しない種目').length,0);
assert.equal(graphMatches('独自').join(','),'独自 "種目"');
assert.ok(graphMatches('').indexOf('アームカール')<graphMatches('').indexOf('チェストプレス'));
assert.ok(graphHTML().includes('id="graph-search"'));
graphQuery='独自';assert.ok(graphHTML().includes('独自 &quot;種目&quot;'));
graphQuery='';bindGraph();
const input=$('#graph-search'), select=$('#graph'), result=$('#graph-chart');
input.value='れっぐかーる'; input.events.compositionstart(); input.events.input({isComposing:true});
assert.equal(graphQuery,''); input.events.compositionend();
assert.equal(graphQuery,'れっぐかーる');
assert.ok(select.innerHTML.includes('シーテッドレッグカール'));
assert.equal(select.disabled,false);
select.value='レッグカール';select.onchange();
assert.equal(graphName,'レッグカール');assert.ok(result.innerHTML.includes('レッグカールの最大重量推移'));
input.value='存在しない';input.events.input({});
assert.equal(select.disabled,true);assert.ok(result.innerHTML.includes('一致する種目がありません'));
input.value='';input.events.input({});
assert.equal(select.disabled,false);assert.equal(graphName,'レッグカール');
assert.ok(entryTrendHTML('レッグカール','2026-12-29').includes('2026-12-28: 25 kg'));
assert.equal(entryTrendHTML('レッグカール','2026-12-28'),'');
assert.equal(entryTrendHTML('独自 "種目"','2026-12-29'),'');
data.push({date:'2026-12-30',items:[{name:'レッグカール',sets:[{w:35,unit:'kg',r:10}]}]});
assert.ok(!entryTrendHTML('レッグカール','2026-12-29').includes('2026-12-30'));
assert.ok(chart('レッグカール').includes('2026-12-30: 35 kg'));
console.log('PASS: Japanese search, sort, custom names, IME, select, chart update, no results, clearing');
`,c);
