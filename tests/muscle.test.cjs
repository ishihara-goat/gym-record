const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const context = vm.createContext({ console });
for (const file of ['data.js','muscle.js']) vm.runInContext(fs.readFileSync(path.join(__dirname,'..',file),'utf8'), context);
vm.runInContext(`
const assert = globalAssert;
const set = {w:20,r:10,unit:'kg'};
const records = [
  {date:'2026-12-28',items:[{name:'チェストプレス',sets:[set,set]},{name:'ペクトラル',sets:[set]},{name:'マルチプレス',sets:[set]},{name:'サイクル',sets:[set]},{name:'メモ',sets:[set]}]},
  {date:'2026-12-21',items:[{name:'シーテッドレッグプレス',sets:[set,set]}]},
  {date:'2026-11-18',items:[{name:'ラットプルダウン',sets:[set]}]},
  {date:'2026-12-29',items:[{name:'デルトイド',sets:[set]}]},
  {date:'2026-12-27',items:[{name:'独自種目',area:'腕',sets:[set]}]},
  {date:'2026-12-26',items:[{name:'デルトイド',area:'',sets:[set]}]},
  {date:'2026-12-25',items:[{name:'アブドミナル',sets:[]}]}
];
const s = muscleStats(records,'2026-12-28',30);
const r = area=>s.rows.find(row=>row.area===area);
assert.equal(r('胸').sets,3);
assert.equal(r('胸').days,1);
assert.equal(r('胸').gap,0);
assert.equal(r('背中').gap,40);
assert.equal(r('背中').sets,0);
assert.equal(r('脚').gap,7);
assert.equal(r('脚').days,1);
assert.equal(r('肩').gap,null);
assert.equal(r('腕').sets,1);
assert.equal(r('体幹').gap,null);
assert.equal(s.unclassified.join(','),'マルチプレス,デルトイド');
assert.equal(muscleSuggestions(s)[0].area,'背中');
assert.equal(muscleSuggestions(s)[1].area,'脚');
assert.equal(muscleStats(records,'2026-12-28',7).rows.find(r=>r.area==='脚').sets,0);
assert.equal(muscleStats(records,'2026-12-28',90).rows.find(r=>r.area==='背中').sets,1);
assert.equal(muscleStats([],'2026-12-28',30).recorded,false);
assert.equal(muscleArea({name:'ベンチプレス'}),'胸');
assert.equal(muscleArea({name:'ベンチプレス',area:'肩'}),'肩');
assert.equal(muscleArea({name:'ベンチプレス',area:''}),null);
assert.equal(dayNumber('2026-02-30'),NaN);
assert.equal(sortMuscleRows(s.rows,'body').map(r=>r.area).join(','),'肩,胸,背中,腕,体幹,脚');
assert.equal(sortMuscleRows(s.rows,'frequency').map(r=>r.area).join(','),'胸,脚,腕,肩,背中,体幹');
assert.equal(s.rows[0].area,'胸'); // sort does not mutate the source rows
const differing = [{area:'肩',days:1,sets:30},{area:'胸',days:3,sets:3},{area:'背中',days:3,sets:4}];
assert.equal(sortMuscleRows(differing,'frequency').map(r=>r.area).join(','),'背中,胸,肩');
assert.equal(sortMuscleRows(differing,'unknown').map(r=>r.area).join(','),'肩,胸,背中');
const detailRecords=[{date:'2026-12-28',items:[
  {name:'ローワーバック',area:'背中',sets:[set]},
  {name:'ラットプルダウン',sets:[set,set]},
  {name:'ロータリートーソ',area:'体幹',sets:[set]},
  {name:'シーテッドレッグプレス',area:'脚',sets:[set,set]},
  {name:'アブダクション',sets:[set]},
  {name:'独自種目',area:'脚',sets:[set]},
  {name:'カーフレイズ',area:'ふくらはぎ',sets:[set]},
  {name:'チェストプレス',area:'肩',sets:[set]}
]}];
const snapshot=JSON.stringify(detailRecords);
const broad=muscleStats(detailRecords,'2026-12-28',30);
const fine=muscleStats(detailRecords,'2026-12-28',30,true);
const f=area=>fine.rows.find(row=>row.area===area);
assert.equal(f('腰').sets,1);
assert.equal(f('背中（上・中部）').sets,2);
assert.equal(f('側筋').sets,1);
assert.equal(f('太もも前面').sets,2);
assert.equal(f('お尻').sets,1);
assert.equal(f('脚（詳細未設定）').sets,1);
assert.equal(f('ふくらはぎ').sets,1);
assert.equal(f('肩').sets,1);
assert.equal(broad.rows.find(r=>r.area==='脚').days,1);
assert.equal(broad.rows.find(r=>r.area==='脚').sets,5);
assert.equal(fine.rows.reduce((sum,r)=>sum+r.sets,0),broad.rows.reduce((sum,r)=>sum+r.sets,0));
assert.equal(sortMuscleRows(fine.rows,'body',true)[0].area,'肩');
assert.equal(muscleDetailArea({name:'ローワーバック',area:'肩'}),'肩');
assert.equal(muscleDetailArea({name:'ローワーバック',area:'背中（上・中部）'}),'背中（上・中部）');
assert.equal(JSON.stringify(detailRecords),snapshot);
console.log('PASS: sorting, primary areas, set and day counts, period boundaries, latest dates, suggestions, custom areas, empty and invalid data');
`,Object.assign(context,{globalAssert:assert}));
