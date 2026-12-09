import type {Data,Holiday,Session,Subject} from './domain';
import {addDays,dateObj,durationHours} from './domain';
import {bindTimetableRows} from './timetableMatching';
const names:Record<string,string>={ph:'Pharmacology',pa:'Pathology',mi:'Microbiology',fo:'Forensic Medicine',co:'Community Medicine',cl:'Clinical Posting',su:'General Surgery',me:'General Medicine',ob:'Obstetrics & Gynaecology',fa:'Family Adoption Program',yo:'Yoga & Sports'};
const cats:Record<string,string>={t:'Theory',p:'Practical',a:'AETCOM',c:'Clinical',o:'Other'};
export const subjectKey=(code:string,cat:string)=>`${code}-${cat}`;
export const seedSubjects:Subject[]=Object.entries(names).flatMap(([code,name])=>(['ph','pa','mi'].includes(code)?['t','p','a']:code==='cl'?['c']:['fa','yo'].includes(code)?['o']:['t']).map(cat=>({id:subjectKey(code,cat),name,category:cats[cat],unit:'hour',planned:null,threshold:null,baselineDate:'',attended:0,conducted:0})));
const h=(start:string,end:string,name:string,kind:'holiday'|'assessment'='holiday'):Holiday=>({id:`pdf-${start}`,start,end,name,kind,source:'PDF · visually verified'});
export const seedHolidays=[h('2026-11-07','2026-11-07','Diwali'),h('2026-12-25','2026-12-25','Christmas'),h('2027-01-11','2027-01-18','Pongal vacation'),h('2027-01-26','2027-01-26','Republic Day'),h('2027-02-01','2027-02-06','First internal assessment','assessment'),h('2027-04-07','2027-04-07','Ugadi'),h('2027-05-01','2027-05-01','May Day'),h('2027-05-03','2027-05-08','Second internal theory','assessment'),h('2027-05-10','2027-05-15','Second internal practical','assessment'),h('2027-05-17','2027-05-30','Summer holidays'),h('2027-08-23','2027-08-28','Third internal theory','assessment'),h('2027-08-30','2027-09-04','Third internal practical','assessment')];
// Transcribed dated schedule. Each attendance unit is one teaching hour.
export function pdfSchedule(date:string):Session[]{
 if(date<'2026-10-26'||date>'2027-09-30'||seedHolidays.some(h=>date>=h.start&&date<=h.end))return [];
 const day=dateObj(date).getDay();if(day===0)return [];const items:[string,string,string][]=[];
 const push=(code:string,cat:string,time:string)=>items.push([code,cat,time]);
 if(day===6){push('co','t','08:00–09:00');if(date<'2027-03-27'){
 const swap=['2026-11-28','2026-12-19','2027-03-06','2027-03-13','2027-03-20'].includes(date);push('mi','t','09:00–10:00');push(swap?'pa':'ph','t','10:00–11:00');push(swap?'ph':'pa','t','11:00–12:00');
 }else{push('su','t','09:00–10:00');push('me','t','10:00–11:00');push('ob','t','11:00–12:00');}
 push(date<'2027-04-10'?'ph':'mi','t','12:00–13:00');push(date==='2027-01-30'?'mi':'pa','p','14:00–15:00');push('yo','o','15:00–16:00');
 }else{
 let morning=day===1?(date<'2027-02-22'?'ph':date<'2027-06-21'?'pa':'mi'):day===2?(date<'2027-02-22'?'pa':date<'2027-06-21'?'ph':'pa'):day===4?(date<'2027-06-24'?'mi':'ph'):day===5?'pa':'mi';
 let noon=day===1?(date<'2027-06-07'?'fo':'ph'):day===2?'pa':day===3?'mi':day===4?'ph':date<'2027-03-19'?'fo':'mi';
 if(date==='2027-06-21')noon='ph';if(date==='2027-06-24')noon='ph';
 push(morning,'t','08:00–09:00');push('cl','c','09:00–12:00');push(noon,'t','12:00–13:00');
 const fap=['2026-11-13','2026-12-18','2027-01-29','2027-03-05','2027-04-16','2027-04-23','2027-06-04','2027-06-18'];
 if(fap.includes(date))push('fa','o','14:00–16:00');
 else if(day===1||day===2||day===3)push(day===1?'pa':day===2?'mi':'ph','p','14:00–16:00');
 else if(day===4){push('pa','p','14:00–15:00');const aet:Record<string,string>={'2026-10-29':'ph','2026-11-05':'ph','2026-11-12':'ph','2026-11-19':'mi','2026-11-26':'ph','2026-12-03':'pa','2026-12-10':'ph','2026-12-17':'pa','2026-12-24':'ph','2026-12-31':'ph','2027-01-07':'mi','2027-01-21':'pa','2027-01-28':'mi','2027-02-11':'pa','2027-02-18':'mi','2027-02-25':'pa','2027-03-04':'pa','2027-03-11':'mi','2027-03-18':'pa','2027-03-25':'mi','2027-04-01':'pa','2027-04-08':'pa','2027-04-15':'mi','2027-04-22':'pa','2027-04-29':'mi','2027-06-03':'mi','2027-06-10':'mi','2027-06-17':'pa','2027-06-24':'mi','2027-07-01':'ph','2027-07-08':'ph','2027-07-15':'ph','2027-07-22':'pa','2027-07-29':'ph','2027-09-09':'pa','2027-09-16':'pa','2027-09-23':'pa','2027-09-30':'pa'};push(aet[date]||'ph',aet[date]?'a':'p','15:00–16:00');
 }else{push('ph','p','14:00–15:00');const other:Record<string,string>={'2026-11-06':'mi','2027-03-12':'pa','2027-04-09':'pa','2027-06-25':'mi','2027-07-16':'mi'};push(other[date]||'ph','p','15:00–16:00');}
 }
 return items.map(([code,cat,time],i)=>({id:`pdf-${date}-${i}`,subjectId:subjectKey(code,cat),date,time,units:durationHours(time)??1,status:'unmarked',source:'PDF · counted in hours'}));
}
export function initialData():Data{return {version:1,countingVersion:2,timetableLinkVersion:1,onboarded:false,name:'',batch:'2025 batch · II year',start:'2026-10-26',end:'2027-09-30',dark:false,subjects:structuredClone(seedSubjects),records:[],rules:[],holidays:structuredClone(seedHolidays),plans:[],overrides:{},scheduleReviewed:false};}
export function schedule(d:Data,date:string):Session[]{
 const saved=d.records.filter(r=>r.date===date);if(date<d.start||date>d.end)return saved;
 let base=d.overrides[date]??(d.holidays.some(h=>date>=h.start&&date<=h.end)?[]:[...bindTimetableRows(d.subjects,pdfSchedule(date)),...d.rules.filter(r=>r.day===dateObj(date).getDay()&&date>=r.from&&date<=r.to).map(r=>({id:`rule-${r.id}-${date}`,subjectId:r.subjectId,date,time:r.time,units:r.units,status:'unmarked' as const,source:'Your weekly timetable'}))]);
 const map=new Map(base.filter(r=>d.subjects.some(s=>s.id===r.subjectId)).map(r=>[r.id,r]));saved.forEach(r=>map.set(r.id,r));return [...map.values()].sort((a,b)=>a.time.localeCompare(b.time));
}
export function datesBetween(from:string,to:string){const out:string[]=[];for(let s=from;s<=to;s=addDays(s,1)){out.push(s);if(out.length>3660)break;}return out;}
