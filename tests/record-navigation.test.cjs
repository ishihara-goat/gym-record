const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const els=new Map();
const navButtons=['add','record','analysis'].map(tab=>({dataset:{tab}}));
let confirms=0,confirmAnswer=false;
const storage=new Map();
const sampleDay='2025-01-02';
const historyButton={dataset:{day:sampleDay}};
const calendarButton={dataset:{date:sampleDay}};
const editButton={dataset:{recordEdit:'チェストプレス'}};
const suggestionButton={dataset:{muscleExercise:'チェストプレス',muscleArea:'胸'}};
let pickerButtons=[];
function selector(id) {
  const app=els.get('#app');
  if(id.startsWith('#')&&['#return-today','#previous','#first-import','#muscle-area'].includes(id)&&!app?.innerHTML.includes('id="'+id.slice(1)+'"'))return null;
  if(!els.has(id)) els.set(id,{innerHTML:'',value:'',open:false,showModal(){this.open=true},close(){this.open=false},focus(){},classList:{add(){},remove(){}},querySelectorAll(q){
    if(id==='#entry-date-dialog'&&q==='[data-date]'){pickerButtons=[...this.innerHTML.matchAll(/data-date="([^"]+)"/g)].map(m=>({dataset:{date:m[1]}}));return pickerButtons;}
    if(id==='#nav')return navButtons;
    if(id==='#history-section'&&q==='[data-day]')return [historyButton];
    if(id==='#app'&&q==='[data-date]'&&this.innerHTML.includes('id="history-section"'))return [calendarButton];
    if(id==='#app'&&q==='[data-muscle-exercise]'&&this.innerHTML.includes('data-muscle-exercise='))return [suggestionButton];
    if(id==='#app'&&q==='[data-record-edit]'&&this.innerHTML.includes('data-record-edit='))return [editButton];
    return [];
  },addEventListener(){}});
  return els.get(id);
}
const c=vm.createContext({document:{querySelector:selector},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},window:{scrollTo(){}},console,confirm:()=>{confirms++;return confirmAnswer},setTimeout:()=>0,clearTimeout(){},globalAssert:assert});
for(const file of ['data.js','migration.js','muscle.js','app.js']){
  const src=fs.readFileSync(path.join(__dirname,'..',file),'utf8');
  vm.runInContext(file==='app.js'?src.replace(/\nrender\(\);\s*$/,''):src,c);
}
function run(js){return vm.runInContext(js,c)}
run(`const past='2025-01-02';data=[{date:past,items:[{name:'チェストプレス',sets:[{w:10,r:10,unit:'kg'}]}]}];openDay(today())`);
assert.equal(run('tab'),'add');
assert.match(selector('#nav').innerHTML,/追加.*記録.*分析/);
assert.equal(selector('#previous'),null);assert.equal(selector('#return-today'),null);
assert.match(selector('#app').innerHTML,/トレーニング追加/);
const addHTML=selector('#app').innerHTML;
assert.ok(addHTML.indexOf('この日の記録')<addHTML.indexOf('次のトレーニング候補'));
assert.ok(addHTML.indexOf('次のトレーニング候補')<addHTML.indexOf('種目を選択'));
suggestionButton.onclick();assert.equal(run('editing'),'チェストプレス');assert.equal(run('selectedArea'),'胸');
const entryHTML=selector('#app').innerHTML;
assert.match(entryHTML,/class="card entry-trend"/);
assert.ok(entryHTML.indexOf('前回の記録')<entryHTML.indexOf('最大重量の推移'));
assert.ok(entryHTML.indexOf('最大重量の推移')<entryHTML.indexOf('今回のセット'));
assert.ok(!run("entryTrendHTML('チェストプレス',past)")); // no history before this date
assert.ok(!run("entryTrendHTML('デルトイド',today())")); // no comparable kg records
run("openDay(today())");
// Choosing a past date in Add opens that day's detail in Record, even if no session exists.
function pickDate(date){
  selector('#date').onclick();
  assert.equal(selector('#entry-date-dialog').open,true);
  const [y,m]=date.split('-').map(Number);
  selector('#picker-year').onchange({target:{value:String(y)}});
  selector('#picker-month').onchange({target:{value:String(m)}});
  const button=pickerButtons.find(b=>b.dataset.date===date);
  assert.ok(button);button.onclick();assert.equal(selector('#entry-date-dialog').open,false);
}
pickDate(sampleDay);
assert.equal(run('tab'),'record');assert.equal(run('recordDate'),sampleDay);assert.equal(run('calendarMonth'),'2025-01');
assert.match(selector('#app').innerHTML,/チェストプレス/);
navButtons[0].onclick();assert.equal(run('tab'),'add');assert.equal(run('selectedDate'),run('today()'));
pickDate('2025-01-03');
assert.equal(run('tab'),'record');assert.equal(run('recordDate'),'2025-01-03');
assert.match(selector('#app').innerHTML,/この日の記録はありません/);
navButtons[0].onclick();
selector('#date').onclick();
assert.match(selector('#entry-date-dialog').innerHTML,/id="picker-today">今日/);
assert.match(selector('#entry-date-dialog').innerHTML,/端末標準で選ぶ.*type="date"/);
selector('#picker-native').onchange({target:{value:sampleDay}});
assert.equal(run('tab'),'record');assert.equal(run('recordDate'),sampleDay);
navButtons[0].onclick();selector('#date').onclick();
selector('#picker-prev').onclick();
selector('#picker-today').onclick();
assert.equal(run('tab'),'add');assert.equal(run('selectedDate'),run('today()'));
navButtons[1].onclick();assert.equal(run('tab'),'record');
assert.match(selector('#app').innerHTML,/トレーニング履歴/);
assert.doesNotMatch(selector('#app').innerHTML,/最大重量の推移|部位別の統計/);
calendarButton.onclick();assert.equal(run('recordDate'),sampleDay);assert.equal(run('selectedDate'),sampleDay);
assert.match(selector('#app').innerHTML,/チェストプレス/);
editButton.onclick();assert.equal(run('tab'),'record');assert.equal(run('editing'),'チェストプレス');
assert.match(selector('#app').innerHTML,/この日の記録/);
assert.match(selector('#app').innerHTML,/記録したセット/);
assert.doesNotMatch(selector('#app').innerHTML,/コツ・注意事項|前回の記録|最大重量の推移/);
navButtons[0].onclick();assert.equal(confirms,1);assert.equal(run('tab'),'record');
confirmAnswer=true;
run("sets[0].w=12");selector('#save').onclick();
assert.equal(run('tab'),'record');assert.equal(run('editing'),null);assert.equal(run('data[0].items[0].sets[0].w'),12);
assert.match(selector('#app').innerHTML,/この日の記録/);
selector('#back-records').onclick();assert.equal(run('recordDate'),null);historyButton.onclick();
assert.equal(run('recordDate'),sampleDay);
selector('#add-on-day').onclick();assert.equal(run('tab'),'add');assert.equal(run('selectedDate'),sampleDay);
assert.doesNotMatch(selector('#app').innerHTML,/次のトレーニング候補/);
navButtons[0].onclick();assert.equal(run('selectedDate'),run('today()'));
navButtons[2].onclick();assert.equal(run('tab'),'analysis');
assert.match(selector('#app').innerHTML,/部位別の統計/);assert.match(selector('#app').innerHTML,/最大重量の推移/);
const html=selector('#app').innerHTML;
const sections=['年の月別頻度','id="analysis-month"','review-metrics','部位別の統計','最大重量の推移','種目ごとの実施頻度'];
assert.ok(sections.every((section,i)=>html.includes(section)&&(i===0||html.indexOf(sections[i-1])<html.indexOf(section))));
assert.match(html,/<h1>分析<\/h1><div class="card analysis-frequency"><h2>\d{4}年の月別頻度/);
selector('#analysis-month').onchange({target:{value:'2025-01'}});
assert.match(selector('#app').innerHTML,/2025年の月別頻度/);
assert.doesNotMatch(selector('#app').innerHTML,/トレーニング履歴|id="history-section"|次のトレーニング候補/);
assert.equal(run("data[0].items[0].sets[0].w"),12);
selector('#muscle-detail').onchange({target:{value:'detail'}});
assert.equal(run('muscleDetail'),true);
assert.match(selector('#app').innerHTML,/側筋/);
assert.match(selector('#app').innerHTML,/太もも前面/);
selector('#muscle-detail').onchange({target:{value:'broad'}});
assert.equal(run('muscleDetail'),false);
assert.doesNotMatch(selector('#app').innerHTML,/太もも前面/);
console.log('PASS: three tabs, date selection, history detail, historical editing, unsaved guard, adding on past day, analytics separation, data preservation');
