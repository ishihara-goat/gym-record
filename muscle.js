// A set is attributed only to its recorded primary area; no secondary-muscle double counting.
const MUSCLE_CATALOG = {
  '胸': ['ペクトラル','チェストプレス','マルチプレス（フラット）','インクラインプレス','ベンチプレス'],
  '背中': GROUPS['背中'],
  '肩': ['デルトイド','ショルダープレス'],
  '腕': GROUPS['腕'] || [],
  '脚': GROUPS['脚'],
  '体幹': GROUPS['体幹']
};
const MUSCLE_AREAS = Object.keys(MUSCLE_CATALOG);
// Stable visual order, independent of the exercise catalog and recommendation ranking.
const MUSCLE_BODY_ORDER = ['肩','胸','背中','腕','体幹','脚'];
// Detailed areas roll up into exactly one broad area.
const MUSCLE_DETAIL_CATALOG = {
  '肩':MUSCLE_CATALOG['肩'],
  '胸':MUSCLE_CATALOG['胸'],
  '背中（上・中部）':['ラットプルダウン','バーティカルロー','シーテッドロー'],
  '腕':MUSCLE_CATALOG['腕'],
  '腹筋':['アブドミナル','腹筋ベンチ'],
  '側筋':['ロータリートーソ'],
  '腰':['ローワーバック','バックエクステンション'],
  'お尻':['アブダクション'],
  '太もも前面':['シーテッドレッグプレス','レッグエクステンション'],
  '太もも裏面':['レッグカール','シーテッドレッグカール'],
  '太もも内側':['アダクション'],
  'ふくらはぎ':['カーフレイズ']
};
const DETAIL_PARENT = {'肩':'肩','胸':'胸','背中（上・中部）':'背中','腕':'腕','腹筋':'体幹','側筋':'体幹','腰':'背中','お尻':'脚','太もも前面':'脚','太もも裏面':'脚','太もも内側':'脚','ふくらはぎ':'脚'};
const MUSCLE_DETAIL_ORDER=Object.keys(MUSCLE_DETAIL_CATALOG);
const SPLIT_AREAS=['背中','体幹','脚'];
const EXTRA_DETAIL_ORDER=SPLIT_AREAS.map(area=>area+'（詳細未設定）');
const sortMuscleRows = (rows, mode='body', detail=false) => {
  const order=detail?[...MUSCLE_DETAIL_ORDER,...EXTRA_DETAIL_ORDER]:MUSCLE_BODY_ORDER;
  const bodyRank = area => {
    const rank=order.indexOf(area);
    return rank<0?order.length:rank;
  };
  return [...rows].sort((a,b)=>(mode==='frequency'?(b.days-a.days || b.sets-a.sets):0) || bodyRank(a.area)-bodyRank(b.area));
};
const isMuscleArea = area => MUSCLE_AREAS.includes(area)||Object.hasOwn(DETAIL_PARENT,area);
const parentArea = area => Object.hasOwn(DETAIL_PARENT,area)?DETAIL_PARENT[area]:MUSCLE_AREAS.includes(area)?area:null;
const inferredDetail = name => MUSCLE_DETAIL_ORDER.find(area=>MUSCLE_DETAIL_CATALOG[area].includes(name))||null;
const muscleDetailArea = item => {
  if (!item || item.name==='メモ' || GROUPS['有酸素'].includes(item.name)) return null;
  const inferred=inferredDetail(item.name);
  if (!Object.hasOwn(item,'area')) return inferred;
  if (!isMuscleArea(item.area)) return null;
  // Refine historical broad assignments only when the inferred detail agrees.
  if (SPLIT_AREAS.includes(item.area)&&inferred&&parentArea(inferred)===item.area) return inferred;
  return item.area;
};
const muscleArea = item => parentArea(muscleDetailArea(item));
const detailStatArea = item => {
  const area=muscleDetailArea(item);
  return SPLIT_AREAS.includes(area)?area+'（詳細未設定）':area;
};
const dayNumber = date => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const t = Date.parse(date+'T00:00:00Z');
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === date ? t/86400000 : NaN;
};
const muscleStats = (records, asOf, period, detail=false) => {
  const end = dayNumber(asOf);
  const makeRow=area=>({area, dates:new Set(), sets:0, last:null, gap:null, exercises:new Set()});
  const rows = (detail?MUSCLE_DETAIL_ORDER:MUSCLE_AREAS).map(makeRow);
  const byArea = new Map(rows.map(row=>[row.area,row]));
  const unclassified = new Set();
  let recorded = false;
  for (const day of records) {
    const offset = end-dayNumber(day.date);
    if (!Number.isFinite(offset) || offset<0) continue;
    for (const item of day.items || []) {
      if (!item || item.name==='メモ' || GROUPS['有酸素'].includes(item.name) || !Array.isArray(item.sets) || !item.sets.length) continue;
      recorded = true;
      const area=detail?detailStatArea(item):muscleArea(item);
      if (!area) { if(offset<period) unclassified.add(item.name); continue; }
      if(!byArea.has(area)){const extra=makeRow(area);rows.push(extra);byArea.set(area,extra)}
      const row=byArea.get(area);
      if (row.gap===null || offset<row.gap) { row.gap=offset; row.last=day.date; }
      if (offset<period) { row.dates.add(day.date); row.sets+=item.sets.length; }
      row.exercises.add(item.name);
    }
  }
  return {rows:rows.map(row=>({...row,days:row.dates.size})), unclassified:[...unclassified], recorded};
};
const muscleSuggestions = (stats, threshold=7) => stats.rows
  .filter(row=>row.gap===null || row.gap>=threshold)
  .sort((a,b)=>(b.gap??-1)-(a.gap??-1) || a.sets-b.sets)
  .slice(0,3);
