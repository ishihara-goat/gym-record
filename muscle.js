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
const sortMuscleRows = (rows, mode='body') => {
  const bodyRank = area => {
    const rank=MUSCLE_BODY_ORDER.indexOf(area);
    return rank<0?MUSCLE_BODY_ORDER.length:rank;
  };
  return [...rows].sort((a,b)=>(mode==='frequency'?(b.days-a.days || b.sets-a.sets):0) || bodyRank(a.area)-bodyRank(b.area));
};
const isMuscleArea = area => MUSCLE_AREAS.includes(area);
const muscleArea = item => {
  if (!item || item.name === 'メモ') return null;
  if (Object.hasOwn(item,'area')) return isMuscleArea(item.area)?item.area:null;
  return MUSCLE_AREAS.find(area => MUSCLE_CATALOG[area].includes(item.name)) || null;
};
const dayNumber = date => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const t = Date.parse(date+'T00:00:00Z');
  return Number.isFinite(t) && new Date(t).toISOString().slice(0,10) === date ? t/86400000 : NaN;
};
const muscleStats = (records, asOf, period) => {
  const end = dayNumber(asOf);
  const rows = MUSCLE_AREAS.map(area => ({area, dates:new Set(), sets:0, last:null, gap:null, exercises:new Set()}));
  const byArea = new Map(rows.map(row=>[row.area,row]));
  const unclassified = new Set();
  let recorded = false;
  for (const day of records) {
    const offset = end-dayNumber(day.date);
    if (!Number.isFinite(offset) || offset<0) continue;
    for (const item of day.items || []) {
      if (!item || item.name==='メモ' || GROUPS['有酸素'].includes(item.name) || !Array.isArray(item.sets) || !item.sets.length) continue;
      recorded = true;
      const area=muscleArea(item);
      if (!area) { if(offset<period) unclassified.add(item.name); continue; }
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
