export type Status = 'unmarked'|'present'|'absent'|'cancelled';
export type Subject = {id:string;name:string;category:string;unit:string;planned:number|null;threshold:number|null;baselineDate:string;conducted:number;attended:number;needsHourReview?:boolean};
export type Session = {id:string;subjectId:string;date:string;time:string;units:number;status:Status;source:string};
export type Rule = {id:string;subjectId:string;day:number;time:string;units:number;from:string;to:string};
export type Holiday = {id:string;start:string;end:string;name:string;kind:'holiday'|'assessment';source:string};
export type Plan = {id:string;date:string;assumption:string;sessions:{subjectId:string;units:number}[]};
export type Data = {version:1;countingVersion?:2;timetableLinkVersion?:1;onboarded:boolean;name:string;batch:string;start:string;end:string;dark:boolean;subjects:Subject[];records:Session[];rules:Rule[];holidays:Holiday[];plans:Plan[];overrides:Record<string,Session[]>;scheduleReviewed:boolean};
export const today = () => {const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export const dateObj=(s:string)=>new Date(s+'T12:00:00');
export const addDays=(s:string,n:number)=>{const d=dateObj(s);d.setDate(d.getDate()+n);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
export const uid=()=>crypto.randomUUID();
export const pct=(n:number|null)=>n===null?'Not available yet':`${Number(n.toFixed(2))}%`;
export function calculate(p:number|null,a:number,c:number,t:number|null){
 const current=c>0?a/c*100:null;
 const valid=p!==null&&p>0&&c<=p&&t!==null&&t>0&&t<=100;
 const b=t===null?null:Math.round(t*10000),den=1000000;
 const remaining=p===null?null:Math.max(0,p-c);
 const required=valid?Math.ceil(b!*p!/den):null;
 const must=required===null?null:Math.max(0,required-a);
 const achievable=valid?must!<=remaining!:null;
 const miss=achievable?remaining!-must!:valid?0:null;
 const consecutive=valid&&c>0?Math.min(remaining!,Math.max(0,Math.floor((a*den-b!*c)/b!))):null;
 const recovery=t===null||c===0?null:a*den>=b!*c?0:b===den?Infinity:Math.max(0,Math.ceil((b!*c-a*den)/(den-b!)));
 return {current,valid,remaining,required,must,achievable,miss,consecutive,recovery,best:valid?(a+remaining!)/p!*100:null,overflow:p!==null&&c>p};
}
export function totals(s:Subject,records:Session[]){let a=s.attended,c=s.conducted;for(const r of records){if(r.subjectId!==s.id||r.date<=s.baselineDate)continue;if(r.status==='present'){a+=r.units;c+=r.units;}if(r.status==='absent')c+=r.units;}return {a,c,m:c-a,...calculate(s.needsHourReview?null:s.planned,a,c,s.threshold),overflow:s.planned!==null&&c>s.planned};}

/** One attendance unit is one teaching hour. Timetable times use 24-hour notation. */
export function durationHours(time:string):number|null {
 const match=time.match(/^\s*(\d{1,2}):(\d{2})\s*(?:[–—-]|to)\s*(\d{1,2}):(\d{2})\s*$/i);
 if(!match)return null;
 const [,h1,m1,h2,m2]=match.map(Number);
 if(h1>23||h2>23||m1>59||m2>59)return null;
 const hours=((h2*60+m2)-(h1*60+m1))/60;
 return hours>0&&Number.isInteger(hours)?hours:null;
}

/** Keep saved status, but let a corrected hour quantity replace the old value. */
export function updateRecordedHours(records:Session[],draft:Session[]):Session[]{
 const edited=new Map(draft.map(r=>[r.id,r]));
 return records.map(r=>{const edit=edited.get(r.id);return edit?{...r,units:edit.units,time:edit.time}:r;});
}
export function validateSubject(s:Subject){if(!s.name.trim()||!s.category.trim()||!s.unit.trim())throw Error('Enter a subject, category, and attendance unit.');if(!Number.isInteger(s.attended)||!Number.isInteger(s.conducted)||s.attended<0||s.conducted<0||s.attended>s.conducted)throw Error('Baseline values must be whole numbers, with attended no greater than conducted.');if(s.conducted>0&&!isDate(s.baselineDate))throw Error('Choose the date covered by your baseline.');if(s.baselineDate&&(!isDate(s.baselineDate)||s.baselineDate>today()))throw Error('The baseline date must be a valid date no later than today.');if(s.planned!==null&&(!Number.isInteger(s.planned)||s.planned<=0||s.conducted>s.planned))throw Error('Planned total must be a positive whole number, at least as large as your baseline.');if(s.threshold!==null&&(!Number.isFinite(s.threshold)||s.threshold<=0||s.threshold>100||Math.abs(Math.round(s.threshold*10000)-s.threshold*10000)>0.000001))throw Error('Requirement must be greater than 0 and at most 100%, with up to four decimal places.');}
export const isDate=(v:unknown):v is string=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(dateObj(v).getTime())&&dateObj(v).toISOString().slice(0,10)===v;
export function validateData(x:unknown):asserts x is Data {
 if(!x||typeof x!=='object')throw Error('This is not a MedTrack backup.');const d=x as Data;
 if(d.version!==1||typeof d.onboarded!=='boolean'||typeof d.dark!=='boolean'||typeof d.scheduleReviewed!=='boolean'||typeof d.name!=='string'||typeof d.batch!=='string'||!isDate(d.start)||!isDate(d.end)||d.start>d.end||!Array.isArray(d.subjects)||!Array.isArray(d.records)||!Array.isArray(d.holidays)||!Array.isArray(d.rules)||!Array.isArray(d.plans)||!d.overrides||typeof d.overrides!=='object'||Array.isArray(d.overrides))throw Error('Backup has missing or invalid fields.');
 const ids=new Set<string>();for(const s of d.subjects){if(typeof s.id!=='string'||ids.has(s.id)||typeof s.name!=='string'||typeof s.category!=='string'||typeof s.unit!=='string'||typeof s.baselineDate!=='string'||(s.planned!==null&&typeof s.planned!=='number')||(s.threshold!==null&&typeof s.threshold!=='number'))throw Error('Invalid subject.');ids.add(s.id);validateSubject(s);}
 const checkSession=(r:Session)=>{if(!r||!ids.has(r.subjectId)||typeof r.id!=='string'||!isDate(r.date)||typeof r.time!=='string'||typeof r.source!=='string'||!Number.isInteger(r.units)||r.units<=0||!['present','absent','cancelled','unmarked'].includes(r.status))throw Error('Invalid attendance session.');};
 const seen=new Set<string>();for(const r of d.records){checkSession(r);if(seen.has(r.id))throw Error('Duplicate attendance records.');seen.add(r.id);const s=d.subjects.find(s=>s.id===r.subjectId)!;if(r.date<=s.baselineDate||r.date>today()||r.date<d.start||r.date>d.end)throw Error('Attendance records conflict with the baseline or academic dates.');}
 for(const [date,ss] of Object.entries(d.overrides)){if(!isDate(date)||!Array.isArray(ss))throw Error('Invalid day override.');ss.forEach(checkSession);if(ss.some(s=>s.date!==date)||new Set(ss.map(s=>s.id)).size!==ss.length)throw Error('Invalid day override dates or IDs.');}
 for(const h of d.holidays)if(!h||typeof h.id!=='string'||!isDate(h.start)||!isDate(h.end)||h.start>h.end||typeof h.name!=='string'||!['holiday','assessment'].includes(h.kind)||typeof h.source!=='string')throw Error('Invalid holiday.');
 for(const r of d.rules)if(!r||typeof r.id!=='string'||!ids.has(r.subjectId)||!Number.isInteger(r.day)||r.day<0||r.day>6||typeof r.time!=='string'||!Number.isInteger(r.units)||r.units<1||!isDate(r.from)||!isDate(r.to)||r.from>r.to)throw Error('Invalid timetable rule.');
 for(const p of d.plans)if(!p||typeof p.id!=='string'||!isDate(p.date)||typeof p.assumption!=='string'||!Array.isArray(p.sessions)||p.sessions.some(s=>!ids.has(s.subjectId)||!Number.isInteger(s.units)||s.units<0))throw Error('Invalid day-off plan.');
}
export function upsertRecords(records:Session[],entries:Session[]){const map=new Map(records.map(r=>[r.id,r]));entries.forEach(r=>map.set(r.id,r));return [...map.values()];}
