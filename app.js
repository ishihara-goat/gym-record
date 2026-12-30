const $=s=>document.querySelector(s), app=$('#app'), KEY='gym-log-v1';
const today=()=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tokyo',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const attr=esc, fmt=x=>String(Number(x)), dateLabel=d=>d.replace(/^\d{4}-/,'').replace('-','/');
try{migrateLegacyWorkout(localStorage,KEY)}catch(e){console.warn("旧記録の移行:",e)}
let data;try{data=JSON.parse(localStorage.getItem(KEY))||[]}catch{data=[]}
let musclePeriod=30, selectedArea='', muscleSort='body', muscleDetail=false;
try{if(localStorage.getItem(KEY+'-muscle-sort')==='frequency')muscleSort='frequency';muscleDetail=localStorage.getItem(KEY+'-muscle-detail')==='true'}catch{}
let tab='add', recordDate=null, analysisMonth=today().slice(0,7), selectedDate=today(), group='すべて', query='', editing=null, sets=[], selectedUnit='kg', historyMonth='', graphName='シーテッドレッグプレス', graphQuery='', calendarMonth=today().slice(0,7);
const names=()=>[...new Set([...Object.values(GROUPS).flat().filter(n=>n!=='メモ'),...data.flatMap(d=>d.items.map(i=>i.name)).filter(n=>n!=='メモ')])];
const sorted=()=>[...data].sort((a,b)=>b.date.localeCompare(a.date));
const sessions=()=>sorted().filter(d=>d.items.length);
const itemOn=(date,name)=>data.find(d=>d.date===date)?.items.find(i=>i.name===name);
const latest=(name,before)=>sorted().filter(d=>!before||d.date<before).map(d=>({date:d.date,item:d.items.find(i=>i.name===name)})).find(x=>x.item);
const weights=item=>(item?.sets||[]).filter(s=>s.unit==='kg'&&Number.isFinite(s.w)).map(s=>s.w);
const peak=item=>weights(item).length?Math.max(...weights(item)):null;
const persist=()=>{try{localStorage.setItem(KEY,JSON.stringify(data));return true}catch{toast('保存できません。空き容量をご確認ください');return false}};
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),2300)}
const icons={home:'<path d="M3 10 12 3l9 7v10h-6v-6H9v6H3z"/>',record:'<path d="M12 5v14M5 12h14"/><rect x="2.5" y="2.5" width="19" height="19" rx="5"/>',history:'<rect x="4" y="4" width="16" height="17" rx="2"/><path d="M8 2v4m8-4v4M4 9h16m-12 4h8m-8 4h5"/>',stats:'<path d="M4 20h16M7 16v-5m5 5V7m5 9V3"/>'};
function show(t){tab=t;editing=null;render();window.scrollTo({top:0,behavior:'instant'})}
function openDay(date){selectedDate=date;query='';group='すべて';show('add')}
function openRecords(){recordDate=null;show('record')}
function openRecordDay(date){recordDate=date;selectedDate=date;calendarMonth=date.slice(0,7);show('record')}
function nav(){
  $('#nav').innerHTML=[['add','追加'],['record','記録'],['analysis','分析']].map(([k,l])=>'<button type="button" data-tab="'+k+'" class="'+(tab===k?'on':'')+'" '+(tab===k?'aria-current="page"':'')+'><svg viewBox="0 0 24 24" aria-hidden="true">'+icons[k==='add'?'record':k==='record'?'history':'stats']+'</svg>'+l+'</button>').join('');
  $('#nav').querySelectorAll('button').forEach(b=>b.onclick=()=>{const next=b.dataset.tab;if(next===tab&&!editing&&(next==='add'?selectedDate===today():next==='record'?!recordDate:true))return;if(editing&&!confirm('未保存の変更を破棄しますか？'))return;if(next==='add')openDay(today());else if(next==='record')openRecords();else show(next)});
}
function setText(s){return s.w==null?esc(s.note||'不明'):esc(fmt(s.w))+(s.unit==='kg'?'':esc(s.unit))+(s.r!=null?' × '+s.r:'')+(s.max?' MAX':'')+(s.note?'（'+esc(s.note)+'）':'')}
function pills(item){return '<div class="pills">'+(item.sets||[]).map(s=>'<span class="pill">'+setText(s)+'</span>').join('')+'</div>'}
function exerciseRow(item,date,click=false){let pk=peak(item);return '<div class="exercise"><div class="row spread"><div><h3>'+esc(item.name)+'</h3><small>'+item.sets.length+' セット'+(date?' · '+dateLabel(date):'')+'</small></div>'+(pk!=null?'<div class="weight">'+fmt(pk)+' <small>kg</small></div>':'')+'</div>'+pills(item)+(click?'<button class="link" data-edit="'+attr(item.name)+'">この種目を記録</button>':'')+'</div>'}
function counts(year){return Array.from({length:12},(_,i)=>sessions().filter(d=>d.date.startsWith(year+'-'+String(i+1).padStart(2,'0'))).length)}
function bars(year){let c=counts(year), max=Math.max(...c,1);return '<div class="bar-chart" aria-label="'+year+'年の月別トレーニング日数">'+c.map((n,i)=>'<div class="bar-item"><span>'+n+'</span><div class="bar '+(today().startsWith(year+'-'+String(i+1).padStart(2,'0'))?'current':'')+'" style="height:'+Math.max(3,n/max*92)+'px"></div><span>'+(i+1)+'月</span></div>').join('')+'</div>'}
function calendar(month,selected=null){let [y,m]=month.split('-').map(Number), start=new Date(y,m-1,1).getDay(), n=new Date(y,m,0).getDate();let items=['日','月','火','水','木','金','土'].map(x=>'<div class="day blank">'+x+'</div>');for(let i=0;i<start;i++)items.push('<div class="day blank"></div>');for(let i=1;i<=n;i++){let d=month+'-'+String(i).padStart(2,'0'),hit=itemDate(d);items.push('<button class="day '+(hit?'hit ':'')+(d===today()?'today ':'')+(d===selected?'selected-day':'')+'" data-date="'+d+'" '+(selected!==null?'aria-label="'+d+'" aria-pressed="'+String(d===selected)+'"':'')+' style="border:0">'+i+'</button>')}return '<div class="week-grid">'+items.join('')+'</div>'}
function itemDate(d){return data.some(x=>x.date===d&&x.items.length)}
function changeMonth(delta){let [y,m]=calendarMonth.split('-').map(Number), d=new Date(y,m-1+delta,1);calendarMonth=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');render()}
const searchKey=value=>String(value??'').normalize('NFKC').toLowerCase().replace(/[\u3041-\u3096]/g,c=>String.fromCharCode(c.charCodeAt(0)+0x60)).trim();
function exerciseListHTML(){
  const term=searchKey(query);
  const list=names().filter(n=>(group==='すべて'||(GROUPS[group]||[]).includes(n))&&searchKey(n).includes(term));
  const prev=sorted().find(d=>d.date<selectedDate), current=data.find(d=>d.date===selectedDate);
  const priority=new Set([...(current?.items||[]).map(i=>i.name),...(prev?.items||[]).map(i=>i.name)]);
  list.sort((a,b)=>Number(priority.has(b))-Number(priority.has(a)));
  return list.map(n=>{let p=latest(n,selectedDate),current=itemOn(selectedDate,n);return '<button class="list-btn" data-edit="'+attr(n)+'"><span><b>'+esc(n)+'</b><small style="display:block;margin-top:4px">'+(p?'前回 '+dateLabel(p.date)+' · '+(peak(p.item)!=null?fmt(peak(p.item))+' kg':p.item.sets.length+' セット'):'前回記録なし')+'</small></span><span class="accent">'+(current?'編集':'＋')+'</span></button>'}).join('')+(list.length?'':'<div class="empty">一致する種目がありません</div>');
}
function selectEntryDate(date){
  if(date<today())openRecordDay(date);
  else{selectedDate=date;render()}
}
function bindEntryDate(){
  const dialog=$('#entry-date-dialog');
  let month=selectedDate.slice(0,7);
  const choose=date=>{dialog.close();selectEntryDate(date)};
  const paint=()=>{
    const [year,m]=month.split('-').map(Number), nowYear=Number(today().slice(0,4));
    const years=[...new Set([year,nowYear,...Array.from({length:11},(_,i)=>nowYear-5+i),...sessions().map(d=>Number(d.date.slice(0,4)))])].sort((a,b)=>b-a);
    dialog.innerHTML='<div class="row spread"><h2 id="picker-title">日付を選択</h2><button type="button" class="link" id="picker-close">閉じる</button></div><div class="date-month-controls"><button type="button" class="ghost picker-arrow" id="picker-prev" aria-label="前の月">‹</button><select id="picker-year" aria-label="年">'+years.map(y=>'<option value="'+y+'" '+(y===year?'selected':'')+'>'+y+'年</option>').join('')+'</select><select id="picker-month" aria-label="月">'+Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'" '+(i+1===m?'selected':'')+'>'+(i+1)+'月</option>').join('')+'</select><button type="button" class="ghost picker-arrow" id="picker-next" aria-label="次の月">›</button></div>'+calendar(month,selectedDate)+'<div class="date-dialog-footer"><button type="button" class="primary full" id="picker-today">今日</button><label class="native-date-option"><span>端末標準で選ぶ</span><input type="date" id="picker-native" aria-label="端末標準で日付を選択" value="'+attr(selectedDate)+'"></label></div>';
    const jump=(y,n)=>{month=String(y).padStart(4,'0')+'-'+String(n).padStart(2,'0');paint()};
    const move=delta=>{const d=new Date(year,m-1+delta,1);jump(d.getFullYear(),d.getMonth()+1)};
    $('#picker-prev').onclick=()=>move(-1);
    $('#picker-next').onclick=()=>move(1);
    $('#picker-year').onchange=e=>jump(Number(e.target.value),m);
    $('#picker-month').onchange=e=>jump(year,Number(e.target.value));
    $('#picker-close').onclick=()=>dialog.close();
    $('#picker-today').onclick=()=>choose(today());
    $('#picker-native').onchange=e=>choose(e.target.value||today());
    dialog.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>choose(b.dataset.date));
  };
  $('#date').onclick=()=>{month=selectedDate.slice(0,7);paint();dialog.showModal()};
}
function addRecord(){if(editing)return editor();let current=data.find(d=>d.date===selectedDate);app.innerHTML='<div class="row spread"><h1>トレーニング追加</h1></div><button type="button" class="date-wrap" id="date" aria-label="記録日 '+attr(selectedDate)+'" aria-haspopup="dialog"><span class="date-display">'+esc(selectedDate)+'</span><svg class="date-icon" viewBox="0 0 24 24" aria-hidden="true">'+icons.history+'</svg></button><dialog class="date-dialog" id="entry-date-dialog" aria-labelledby="picker-title"></dialog>'+(selectedDate!==today()?'<div class="record-today"><button type="button" class="link" id="return-today">今日に戻る</button></div>':'')+(!sessions().length?'<div class="row record-meta"><button class="link" id="first-import">過去の記録を読み込む</button></div>':'')+'<div class="card"><div class="row spread"><h3>この日の記録</h3><span class="tag">'+(current?.items.length||0)+' 種目</span></div>'+(current?.items.length?current.items.map(i=>'<button class="list-btn" data-edit="'+attr(i.name)+'"><span>'+esc(i.name)+'<small style="display:block">'+i.sets.length+' セット</small></span><span class="accent">編集</span></button>').join(''):'<p class="sub">種目を選んで記録しよう。</p>')+'</div>'+(selectedDate===today()?suggestionsHTML():'')+'<h2>種目を選択</h2><input class="search" type="text" id="search" aria-label="種目名で検索" autocomplete="off" enterkeyhint="search" placeholder="種目名で検索" value="'+attr(query)+'"><div class="tabs">'+['すべて',...Object.keys(GROUPS).filter(x=>x!=='その他')].map(g=>'<button class="chip '+(g===group?'on':'')+'" data-group="'+attr(g)+'">'+g+'</button>').join('')+'</div><div class="card compact" id="exercise-list">'+exerciseListHTML()+'</div><button class="secondary full" id="new">＋ 新しい種目</button>';
  bindEntryDate();
  if($('#return-today'))$('#return-today').onclick=()=>openDay(today());
  if($('#first-import'))$('#first-import').onclick=()=>show('settings');
  app.querySelectorAll('[data-muscle-exercise]').forEach(b=>b.onclick=()=>{
    openExercise(b.dataset.muscleExercise);if(parentArea(selectedArea)!==b.dataset.muscleArea)selectedArea=b.dataset.muscleArea;render();
  });
  const search=$('#search'), results=$('#exercise-list');
  let composing=false;
  const refreshResults=()=>{results.innerHTML=exerciseListHTML()};
  const applySearch=()=>{query=search.value;refreshResults()};
  search.addEventListener('compositionstart',()=>{composing=true});
  search.addEventListener('compositionend',()=>{composing=false;applySearch()});
  search.addEventListener('input',e=>{if(!composing&&!e.isComposing)applySearch()});
  app.querySelectorAll('[data-group]').forEach(b=>{
    b.setAttribute('aria-pressed',String(b.dataset.group===group));
    b.onclick=()=>{group=b.dataset.group;app.querySelectorAll('[data-group]').forEach(g=>{g.classList.toggle('on',g.dataset.group===group);g.setAttribute('aria-pressed',String(g.dataset.group===group))});refreshResults()};
  });
  results.onclick=e=>{const b=e.target.closest('[data-edit]');if(b&&results.contains(b))openExercise(b.dataset.edit)};
  app.querySelectorAll('[data-edit]').forEach(b=>{if(!results.contains(b))b.onclick=()=>openExercise(b.dataset.edit)});
  $('#new').onclick=()=>{let n=prompt('種目名を入力');if(n?.trim())openExercise(n.trim())};
}
function openExercise(n){editing=n;let cur=itemOn(selectedDate,n),p=latest(n,selectedDate)?.item;selectedArea=muscleDetailArea(cur||p||{name:n})||'';let initial=cur?.sets||p?.sets||[];selectedUnit=initial.find(s=>['kg','lb','min','floor','回'].includes(s.unit))?.unit||(GROUPS['有酸素'].includes(n)?(n==='階段'?'floor':'min'):'kg');sets=initial.length?initial.map(s=>({...s,max:cur?!!s.max:false,r:cur?s.r:null,note:cur?s.note:undefined,legacy:cur?s.legacy:undefined})):Array.from({length:3},()=>({w:null,r:null,max:false,unit:selectedUnit}));render();window.scrollTo(0,0)}
function recommendation(p){if(!p)return '初回は無理のない軽い負荷から、フォームを確認してください。';let kg=p.sets.filter(s=>s.unit==='kg'&&Number.isFinite(s.w));if(!kg.length)return '前回と同じ条件から始め、無理なく調整してください。';let first=kg[0], max=Math.max(...kg.map(s=>s.w));let msg='前回の最初のセット '+fmt(first.w)+' kg を目安に開始。';if(kg.some(s=>s.max))msg+=' MAXの記録があるので、まずは同じか軽めの負荷で。';else if(kg.every(s=>s.r!=null&&s.r>=10))msg+=' 余裕がありフォームが安定していれば次の小さな段階を試す選択肢も。';else msg+=' 回数や余裕が確認できたら、無理なく負荷を調整。';return msg+' 前回最大 '+fmt(max)+' kg。'}
function guideHTML(name){
  const g=Object.hasOwn(EXERCISE_GUIDES,name)?EXERCISE_GUIDES[name]:GENERIC_GUIDE;
  const links=[...new Set([...g.sources,'general'])].map(key=>{const [title,url]=GUIDE_SOURCES[key];return '<a href="'+attr(url)+'" target="_blank" rel="noopener noreferrer">'+esc(title)+'</a>'}).join(' · ');
  return '<details class="guide"><summary><span>コツ・注意事項</span><span class="guide-action"><span class="guide-open-label">開く</span><span class="guide-close-label">閉じる</span><span class="guide-expand" aria-hidden="true"></span></span></summary><div class="guide-body">'+(g.target?'<p class="guide-target"><small>主に鍛える部位</small><span class="guide-target-name">'+esc(g.target)+'</span></p>':'')+'<dl><dt>セット前</dt><dd>'+esc(g.setup)+'</dd><dt>フォーム</dt><dd>'+esc(g.form)+'</dd><dt>注意事項</dt><dd>'+esc(g.caution)+'</dd></dl><p class="guide-safety">共通：反動を使わず、呼吸を止め続けない。痛みや異常があれば中止し、機器の説明板を優先してください。</p><p class="guide-sources">参考：'+links+'</p></div></details>';
}
function areaEditor(name){
  if(name==='メモ'||GROUPS['有酸素'].includes(name))return '';
  return '<label class="area-editor"><span>集計する部位</span><select id="muscle-area" aria-label="集計する部位"><option value="">未分類</option>'+MUSCLE_BODY_ORDER.map(parent=>{const children=MUSCLE_DETAIL_ORDER.filter(area=>parentArea(area)===parent);return '<optgroup label="'+parent+'">'+[...children,...(children.includes(parent)?[]:[parent])].map(area=>'<option value="'+area+'" '+(selectedArea===area?'selected':'')+'>'+area+(area===parent&&!children.includes(parent)?'（詳細未設定）':'')+'</option>').join('')+'</optgroup>'}).join('')+'</select></label>';
}
function editor(){let prev=latest(editing,selectedDate),cur=itemOn(selectedDate,editing);app.innerHTML='<button class="link" id="back">‹ '+(tab==='record'?'この日の記録':'種目一覧')+'</button><div class="sub">'+selectedDate+'</div><h1>'+esc(editing)+'</h1>'+areaEditor(editing)+(tab==='add'?guideHTML(editing)+'<div class="card"><div class="row spread"><h3>前回の記録</h3><small>'+(prev?prev.date:'なし')+'</small></div>'+(prev?pills(prev.item):'<p class="sub">この種目は初回です。</p>')+'<div class="hint" style="margin-top:13px">'+recommendation(prev?.item)+'</div></div>'+entryTrendHTML(editing,selectedDate):'')+'<div class="card"><div class="row spread"><h2 style="margin:0">'+(tab==='record'?'記録したセット':'今回のセット')+'</h2><select id="unit" aria-label="単位">'+['kg','lb','min','floor','回','?'].map(u=>'<option '+(selectedUnit===u?'selected':'')+'>'+u+'</option>').join('')+'</select></div><div class="set-row sub"><span>#</span><span>負荷</span><span>回数</span><span>MAX</span><span></span></div><div id="set-list"></div><div class="actions"><button class="secondary" id="add">＋ セット</button><button class="ghost" id="rep10">全て10回</button></div><p class="sub">MAXにチェックすると、そのセットを限界として記録。回数は未入力でも保存できます。</p><button class="primary full" id="save">セットを保存</button>'+(cur?'<button class="link danger" id="delete">この種目の記録を削除</button>':'')+'</div>';
if($('#muscle-area'))$('#muscle-area').onchange=e=>{selectedArea=e.target.value};
$('#back').onclick=()=>{if(confirm('未保存の変更を破棄して戻りますか？')){editing=null;render()}};$('#unit').onchange=e=>{selectedUnit=e.target.value;sets.forEach(s=>s.unit=selectedUnit);drawSets()};$('#add').onclick=()=>{let s=sets.at(-1);sets.push({w:s?.w??null,r:null,max:false,unit:selectedUnit});drawSets()};$('#rep10').onclick=()=>{sets.forEach(s=>s.r=10);drawSets()};$('#save').onclick=()=>{let valid=sets.filter(s=>s.w!==null&&Number.isFinite(s.w)&&s.w>=0);if(!valid.length){toast('負荷を1セット以上入力してください');return}if(sets.some(s=>s.r!=null&&(!Number.isInteger(s.r)||s.r<1))){toast('回数は1以上の整数にしてください');return}let day=data.find(d=>d.date===selectedDate);if(!day){day={date:selectedDate,items:[]};data.push(day)}let idx=day.items.findIndex(i=>i.name===editing);let item={name:editing,sets:valid.map(s=>({...s})),...(editing==='メモ'||GROUPS['有酸素'].includes(editing)?{}:{area:selectedArea})};if(idx<0)day.items.push(item);else day.items[idx]=item;if(persist()){editing=null;render();toast('記録を保存しました')}};if(cur)$('#delete').onclick=()=>{if(confirm('この種目の記録を削除しますか？')){let d=data.find(x=>x.date===selectedDate);d.items=d.items.filter(i=>i.name!==editing);data=data.filter(d=>d.items.length);if(persist()){editing=null;render();toast('削除しました')}}};drawSets()}
function drawSets(){$('#set-list').innerHTML=sets.map((s,i)=>'<div class="set-row"><span class="sub">'+(i+1)+'</span><input type="number" min="0" step="any" inputmode="decimal" value="'+(s.w??'')+'" placeholder="'+esc(s.unit||selectedUnit)+'" aria-label="セット'+(i+1)+' 負荷" data-i="'+i+'" data-f="w"><input type="number" min="1" step="1" inputmode="numeric" value="'+(s.r??'')+'" placeholder="—" aria-label="セット'+(i+1)+' 回数" data-i="'+i+'" data-f="r"><input type="checkbox" '+(s.max?'checked':'')+' aria-label="セット'+(i+1)+' MAX" data-i="'+i+'" data-f="max"><button class="remove" data-remove="'+i+'" aria-label="セット削除">×</button></div>').join('');$('#set-list').querySelectorAll('input').forEach(el=>el.oninput=()=>{let s=sets[Number(el.dataset.i)], f=el.dataset.f;s[f]=f==='max'?el.checked:el.value===''?null:Number(el.value)});$('#set-list').querySelectorAll('[data-remove]').forEach(el=>el.onclick=()=>{sets.splice(Number(el.dataset.remove),1);drawSets()})}
function historyHTML(){
  const ds=sessions().filter(d=>!historyMonth||d.date.startsWith(historyMonth));
  return '<div class="row spread"><h2 style="margin:0">トレーニング履歴</h2><select id="month-filter" aria-label="履歴の期間"><option value="">すべての期間</option>'+[...new Set(sessions().map(d=>d.date.slice(0,7)))].map(m=>'<option value="'+m+'" '+(historyMonth===m?'selected':'')+'>'+m+'</option>').join('')+'</select></div><p class="sub">'+ds.length+' 日の記録</p><div id="history-list">'+(ds.length?ds.map(d=>'<details class="history-entry"><summary class="history-title">'+d.date+' <small> · '+d.items.length+' 種目</small></summary><div class="detail">'+d.items.map(x=>exerciseRow(x)).join('')+'<button class="primary full" style="margin-top:15px" data-day="'+d.date+'">この日の記録を編集</button></div></details>').join(''):'<p class="empty">まだ記録がありません</p>')+'</div>';
}
function chart(name,before=null){let pts=sorted().filter(d=>!before||d.date<before).reverse().map(d=>({date:d.date,v:peak(d.items.find(i=>i.name===name))})).filter(p=>p.v!==null);if(!pts.length)return '<div class="empty">比較できるkg記録がありません</div>';let min=Math.max(0,Math.floor(Math.min(...pts.map(p=>p.v))/5)*5-5),max=Math.ceil(Math.max(...pts.map(p=>p.v))/5)*5+5, x=i=>42+(pts.length===1?125:i/(pts.length-1)*250),y=v=>140-(v-min)/(max-min)*112;let poly=pts.map((p,i)=>x(i)+','+y(p.v)).join(' ');return '<svg class="chart" viewBox="0 0 320 170" role="img" aria-label="'+esc(name)+'の最大重量推移">'+[0,.25,.5,.75,1].map(t=>{let v=min+(max-min)*t;return '<path d="M42 '+y(v)+'H300" stroke="#dedede"/><text x="35" y="'+(y(v)+4)+'" text-anchor="end" fill="#676767" font-size="10">'+Number(v.toFixed(1))+'</text>'}).join('')+'<polyline fill="none" stroke="#1949d8" stroke-width="3" stroke-linejoin="round" points="'+poly+'"/>'+pts.map((p,i)=>'<circle cx="'+x(i)+'" cy="'+y(p.v)+'" r="4" fill="#1949d8"><title>'+p.date+': '+p.v+' kg</title></circle>').join('')+'<text x="42" y="160" fill="#676767" font-size="11">'+dateLabel(pts[0].date)+'</text><text x="300" y="160" text-anchor="end" fill="#676767" font-size="11">'+dateLabel(pts.at(-1).date)+'</text></svg><div class="row spread"><div><small>最初</small><div class="weight">'+pts[0].v+' <small>kg</small></div></div><div><small>直近</small><div class="weight">'+pts.at(-1).v+' <small>kg</small></div></div><div><small>差</small><div class="weight accent">'+(pts.at(-1).v-pts[0].v>0?'+':'')+Number((pts.at(-1).v-pts[0].v).toFixed(2))+' <small>kg</small></div></div></div>'}
function entryTrendHTML(name,date){
  if(!data.some(d=>d.date<date&&peak(d.items.find(i=>i.name===name))!==null))return '';
  return '<section class="card entry-trend"><h2>最大重量の推移</h2>'+chart(name,date)+'</section>';
}
function graphMatches(value=graphQuery){
  const term=searchKey(value);
  return names().filter(n=>searchKey(n).includes(term)).sort((a,b)=>searchKey(a).localeCompare(searchKey(b),'ja'));
}
function graphSelection(){
  const matches=graphMatches();
  if(matches.length&&!matches.includes(graphName))graphName=matches[0];
  return matches;
}
function graphOptions(matches){
  return matches.length?matches.map(n=>'<option value="'+attr(n)+'" '+(n===graphName?'selected':'')+'>'+esc(n)+'</option>').join(''):'<option value="">一致する種目がありません</option>';
}
function graphResult(matches){
  return matches.length?chart(graphName):'<div class="empty">一致する種目がありません</div>';
}
function graphHTML(){
  const matches=graphSelection();
  return '<div class="card"><h2>最大重量の推移</h2><input class="search graph-search" type="search" id="graph-search" aria-label="最大重量の種目名で検索" autocomplete="off" enterkeyhint="search" placeholder="種目名で検索" value="'+attr(graphQuery)+'"><select class="full" id="graph" aria-label="グラフの種目" '+(matches.length?'':'disabled')+'>'+graphOptions(matches)+'</select><p class="sub">kg記録（同じ機器の記録を比較する場合の目安）</p><div id="graph-chart">'+graphResult(matches)+'</div></div>';
}
function bindGraph(){
  const input=$('#graph-search'),select=$('#graph'),result=$('#graph-chart');
  let composing=false;
  const refresh=()=>{
    graphQuery=input.value;
    const matches=graphSelection();
    select.innerHTML=graphOptions(matches);
    select.disabled=!matches.length;
    result.innerHTML=graphResult(matches);
  };
  input.addEventListener('compositionstart',()=>{composing=true});
  input.addEventListener('compositionend',()=>{composing=false;refresh()});
  input.addEventListener('input',e=>{if(!composing&&!e.isComposing)refresh()});
  select.onchange=()=>{graphName=select.value;result.innerHTML=graphResult(graphMatches())};
}
function muscleGap(row){
  return row.gap===null?'記録なし':row.gap===0?'今日':row.gap+'日前';
}
function muscleHTML(){
  const stats=muscleStats(data,today(),musclePeriod,muscleDetail);
  const max=Math.max(1,...stats.rows.map(r=>r.sets));
  const counted=stats.rows.filter(r=>!r.area.endsWith("（詳細未設定）"));
  const covered=counted.filter(r=>r.days>0).length;
  const rows=sortMuscleRows(stats.rows,muscleSort,muscleDetail).map(r=>'<div class="muscle-row"><div class="row spread"><strong>'+r.area+'</strong><span class="muscle-last '+(r.gap!==null&&r.gap>=7?'muscle-overdue':'')+'">'+muscleGap(r)+'</span></div><div class="muscle-line"><div class="muscle-track" aria-hidden="true"><div class="muscle-fill" style="width:'+(r.sets/max*100)+'%"></div></div><span>'+r.sets+' <small>セット</small></span></div><small>'+r.days+' 日実施</small></div>').join('');
  return '<section class="card muscle-section"><div class="row spread"><h2 style="margin:0">部位別の統計</h2><select id="muscle-period" aria-label="部位別統計の期間">'+[7,30,90].map(n=>'<option value="'+n+'" '+(musclePeriod===n?'selected':'')+'>直近'+n+'日</option>').join('')+'</select></div><label class="row spread muscle-sort"><span class="sub">分類</span><select id="muscle-detail" aria-label="部位別統計の分類"><option value="broad" '+(!muscleDetail?'selected':'')+'>大分類</option><option value="detail" '+(muscleDetail?'selected':'')+'>詳細分類</option></select></label><p class="sub">鍛えた部位 '+covered+' / '+counted.length+' · 主な部位別の実施日数・セット数</p><label class="row spread muscle-sort"><span class="sub">並び順</span><select id="muscle-sort" aria-label="部位別統計の並び順"><option value="body" '+(muscleSort==='body'?'selected':'')+'>体の上から順</option><option value="frequency" '+(muscleSort==='frequency'?'selected':'')+'>頻度順</option></select></label>'+rows+(stats.unclassified.length?'<p class="sub">未分類：'+stats.unclassified.map(esc).join('、')+'。各種目の編集画面で部位を設定できます。</p>':'')+'</section>';
}
function suggestionsHTML(){
  const stats=muscleStats(data,today(),7);
  const suggestions=muscleSuggestions(stats);
  const list=suggestions.map(r=>{
    const exercises=[...new Set([...r.exercises,...MUSCLE_CATALOG[r.area]])].slice(0,3);
    return '<div class="muscle-suggestion"><div class="row spread"><strong>'+r.area+'</strong><span class="muscle-last">'+muscleGap(r)+'</span></div><div class="muscle-options">'+exercises.map(n=>'<button class="muscle-option" data-muscle-exercise="'+attr(n)+'" data-muscle-area="'+attr(r.area)+'">'+esc(n)+'</button>').join('')+'</div></div>';
  }).join('');
  return '<section class="card muscle-section training-suggestions"><h2>次のトレーニング候補</h2>'+(!stats.recorded?'<p class="sub">筋トレを記録すると、最近記録していない部位を提案します。</p>':suggestions.length?'<p class="sub">7日以上記録のない部位（未記録を含む）。</p>'+list+'<p class="sub">記録をもとにした候補です。体調や回復状況に合わせて選んでください。</p>':'<p class="sub">全ての部位に直近7日間の記録があります。</p>')+'</section>';
}
function recordDayHTML(){
  const day=sessions().find(d=>d.date===recordDate);
  return '<button class="link" id="back-records">‹ 記録一覧</button><h1>'+esc(recordDate)+'</h1><div class="row spread"><h2 style="margin:0">この日の記録</h2><span class="tag">'+(day?.items.length||0)+' 種目</span></div>'+
    (day?.items.length?day.items.map(item=>'<div class="record-item">'+exerciseRow(item)+'<button class="link record-edit" data-record-edit="'+attr(item.name)+'">編集</button></div>').join(''):'<p class="empty">この日の記録はありません</p>')+
    '<button class="secondary full record-add" id="add-on-day">＋ この日に種目を追加</button>';
}
function record(){
  if(editing)return editor();
  if(recordDate){
    app.innerHTML=recordDayHTML();
    $('#back-records').onclick=openRecords;
    $('#add-on-day').onclick=()=>openDay(recordDate);
    app.querySelectorAll('[data-record-edit]').forEach(b=>b.onclick=()=>openExercise(b.dataset.recordEdit));
    return;
  }
  const total=sessions().filter(d=>d.date.startsWith(calendarMonth)).length;
  app.innerHTML='<h1>記録</h1><div class="card record-calendar"><div class="row spread"><button class="ghost control" id="prev-month" aria-label="前の月">‹</button><h2 style="margin:0">'+calendarMonth.replace('-','年 ')+'月</h2><button class="ghost control" id="next-month" aria-label="次の月">›</button></div>'+calendar(calendarMonth)+'<div class="row spread"><small>青い下線：記録がある日</small><span class="tag">'+total+' 日</span></div></div><div class="card" id="history-section">'+historyHTML()+'</div>';
  $('#prev-month').onclick=()=>changeMonth(-1);
  $('#next-month').onclick=()=>changeMonth(1);
  app.querySelectorAll('[data-date]').forEach(b=>b.onclick=()=>openRecordDay(b.dataset.date));
  const bindHistory=()=>{
    $('#month-filter').onchange=e=>{historyMonth=e.target.value;$('#history-section').innerHTML=historyHTML();bindHistory()};
    $('#history-section').querySelectorAll('[data-day]').forEach(b=>b.onclick=()=>openRecordDay(b.dataset.day))
  };
  bindHistory();
}
function analysis(){
  const yr=analysisMonth.slice(0,4),ds=sessions(),total=ds.filter(d=>d.date.startsWith(analysisMonth)).length,annual=ds.filter(d=>d.date.startsWith(yr)).length;
  const months=[...new Set([today().slice(0,7),analysisMonth,...ds.map(d=>d.date.slice(0,7))])].sort().reverse();
  app.innerHTML='<h1>分析</h1><div class="card analysis-frequency"><h2>'+yr+'年の月別頻度</h2>'+bars(yr)+'</div><label class="row spread analysis-period"><span class="sub">月・年の集計対象</span><select id="analysis-month" aria-label="分析対象月">'+months.map(m=>'<option value="'+attr(m)+'" '+(m===analysisMonth?'selected':'')+'>'+esc(m.replace('-','年 ')+'月')+'</option>').join('')+'</select></label><div class="metrics review-metrics"><div class="metric"><small>'+Number(analysisMonth.slice(5))+'月のジム</small><strong>'+total+' <small>日</small></strong></div><div class="metric"><small>'+yr+'年のジム</small><strong>'+annual+' <small>日</small></strong></div></div>'+muscleHTML()+graphHTML()+'<details class="card"><summary class="history-title">種目ごとの実施頻度</summary><div class="detail">'+(names().map(n=>({n,c:ds.filter(d=>d.items.some(i=>i.name===n)).length})).filter(x=>x.c).sort((a,b)=>b.c-a.c).map(x=>'<div class="exercise row spread"><span>'+esc(x.n)+'</span><strong>'+x.c+' 日</strong></div>').join('')||'<p class="empty">まだ記録がありません</p>')+'</div></details>';
  $('#muscle-period').onchange=e=>{musclePeriod=Number(e.target.value);render()};
  $('#muscle-detail').onchange=e=>{muscleDetail=e.target.value==='detail';try{localStorage.setItem(KEY+'-muscle-detail',String(muscleDetail))}catch{}render();$('#muscle-detail').focus()};
  $('#muscle-sort').onchange=e=>{
    muscleSort=e.target.value==='frequency'?'frequency':'body';
    try{localStorage.setItem(KEY+'-muscle-sort',muscleSort)}catch{}
    render();
    $('#muscle-sort').focus();
  };

  $('#analysis-month').onchange=e=>{analysisMonth=e.target.value;render()};
  bindGraph();
}
function settings(){app.innerHTML='<h1>設定・バックアップ</h1><div class="card"><h2>記録データ</h2><p class="sub">記録はこの端末内だけに保存され、サーバーには送信されません。ホーム画面アプリとSafariでは保存領域が異なる場合があります。端末変更やデータ削除に備えてバックアップしてください。</p><button class="primary full" id="export">バックアップを保存（JSON）</button><button class="secondary full" style="margin-top:10px" id="import">バックアップを読み込む</button><input type="file" accept=".json,application/json" id="file" hidden><p class="sub">初期データがある場合はファイルを選択してください。読み込むと現在のデータを置き換えます。</p></div>';$('#export').onclick=()=>{let blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='gym-log-'+today()+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)};$('#import').onclick=()=>$('#file').click();$('#file').onchange=async e=>{try{let d=JSON.parse(await e.target.files[0].text());if(!Array.isArray(d)||!d.every(x=>/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Array.isArray(x.items)&&x.items.every(i=>typeof i.name==='string'&&Array.isArray(i.sets)&&i.sets.every(s=>s&&typeof s.unit==='string'&&(s.w===null||Number.isFinite(s.w))))))throw Error();if(!data.length||confirm('現在のデータをバックアップの内容で置き換えますか？')){data=d;if(persist()){toast('読み込みました');openDay(today())}}}catch{toast('読み込めないファイルです')}}}
function render(){nav();({add:addRecord,record,analysis,settings}[tab]||addRecord)()}
render();
