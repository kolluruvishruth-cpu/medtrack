import type {Data,Session} from './domain';
import {durationHours} from './domain';
import {pdfSchedule} from './seed';

/** Idempotent upgrade. Explicit multi-hour entries are never multiplied again. */
export function migrateToHours(data:Data):Data {
 if(data.countingVersion===2)return data;
 const convert=(r:Session):Session=>{
  const duration=durationHours(r.time);
  return {...r,units:r.units===1&&duration!==null?duration:r.units,source:r.source.startsWith('PDF')?'PDF · counted in hours':r.source};
 };
 return {...data,countingVersion:2,
  subjects:data.subjects.map(s=>({...s,unit:'hour',needsHourReview:s.needsHourReview||(!/^hours?$/i.test(s.unit)&&(s.conducted>0||s.planned!==null))})),
  records:data.records.map(convert),
  overrides:Object.fromEntries(Object.entries(data.overrides).map(([day,rows])=>[day,rows.map(convert)])),
  rules:data.rules.map(r=>({...r,units:r.units===1?(durationHours(r.time)??1):r.units})),
  plans:data.plans.map(p=>{
   // Old plans list one item per session. Upgrade only an unambiguous match to
   // the dated schedule. Preserve adjusted quantities and explicit multi-hours.
   const rows=data.overrides[p.date]??pdfSchedule(p.date);
   const used=new Set<string>();
   return {...p,sessions:p.sessions.map(s=>{
    const row=rows.find(r=>r.subjectId===s.subjectId&&!used.has(r.id));
    if(row){used.add(row.id);return {...s,units:s.units===1?(durationHours(row.time)??1):s.units};}
    return {...s};
   })};
  })
 };
}
