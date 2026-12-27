// Convert the previous gym-record localStorage format once, without deleting it.
const LEGACY_NAMES = {'Multi-Press':'マルチプレス','Dual Multi-Press':'デュアルマルチプレス','Pectoral':'ペクトラル','Lat Pull Down':'ラットプルダウン','Vertical Row':'バーティカルロー','Lower Back':'ローワーバック','lower back':'ローワーバック','Row / Seated Row':'シーテッドロー','Row':'シーテッドロー','Seated Row':'シーテッドロー','Back Extension':'バックエクステンション','Deltoid':'デルトイド','Leg Extension':'レッグエクステンション','Seated Leg Press':'シーテッドレッグプレス','Seated Leg Curl':'シーテッドレッグカール','Adduction':'アダクション','Abduction':'アブダクション','Abdominal':'アブドミナル','Torso Rotation':'ロータリートーソ','Situp Bench':'腹筋ベンチ','Cycling':'サイクル','Running':'ランニング'};
function migrateLegacyWorkout(storage, key) {
  if (storage.getItem(key) !== null) return;
  const raw = storage.getItem('workout');
  if (!raw) return;
  const old = JSON.parse(raw);
  if (!Array.isArray(old)) return;
  const u = storage.getItem('unit');
  const weightUnit = u === null ? 'kg' : ['kg','lb'].includes(u) ? u : '?';
  const days = new Map();
  for (const entry of old) {
    if (!entry || typeof entry.name !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(entry.date || '') || !Array.isArray(entry.sets)) continue;
    const date = entry.date.slice(0,10), name = Object.hasOwn(LEGACY_NAMES,entry.name) ? LEGACY_NAMES[entry.name] : entry.name;
    const converted = [];
    for (const s of entry.sets) {
      if (!s || typeof s !== 'object') continue;
      const note = typeof s.comment === 'string' ? s.comment : '';
      if ('duration' in s || 'distance' in s || 'level' in s) {
        const parts = [s.distance ? `${s.distance} km` : '', s.level ? `Lv.${s.level}` : '', note].filter(Boolean).join(' / ');
        converted.push({w:Number.isFinite(s.duration) && s.duration > 0 ? s.duration : 0,unit:'min',r:null,max:false,note:parts,legacy:s});
      } else if (Number.isFinite(s.weight)) {
        converted.push({w:s.weight,unit:weightUnit,r:Number.isInteger(s.reps)&&s.reps>0?s.reps:null,max:!!s.isMax,note,legacy:s});
      }
    }
    if (!converted.length) continue;
    if (!days.has(date)) days.set(date,{date,items:[]});
    const items=days.get(date).items;
    let item=items.find(i=>i.name===name);
    if (!item) {item={name,sets:[]};items.push(item);}
    item.sets.push(...converted);
  }
  if (days.size) storage.setItem(key,JSON.stringify([...days.values()]));
}
