import type {Data,Session,Subject} from './domain';

const names:Record<string,string>={ph:'Pharmacology',pa:'Pathology',mi:'Microbiology',fo:'Forensic Medicine',co:'Community Medicine',cl:'Clinical Posting',su:'General Surgery',me:'General Medicine',ob:'Obstetrics & Gynaecology',fa:'Family Adoption Program',yo:'Yoga & Sports'};
const clean=(s:string)=>s.toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]/g,'');
const aliases:Record<string,string>={gensurg:'su',generalsurgery:'su',genmed:'me',generalmedicine:'me',obgy:'ob',obstetricsandgynaecology:'ob',obstetricsandgynecology:'ob',clinicalposting:'cl',clinicalpostings:'cl',yogaandsports:'yo',familyadoptionprogram:'fa',familyadoptionprogramme:'fa'};
for(const [code,name] of Object.entries(names))aliases[clean(name)]=code;
const categories:Record<string,string>={theory:'t',lecture:'t',lectures:'t',practical:'p',practicals:'p',clinical:'c',clinicalposting:'c',aetcom:'a',other:'o'};
const categoryNames:Record<string,string>={t:'Theory',p:'Practical',c:'Clinical',a:'AETCOM',o:'Other'};
export type TimetableMatch={key:string;name:string;category:string};

/** Match both subject and attendance category; never merge theory with AETCOM. */
export function timetableMatch(s:Pick<Subject,'name'|'category'>):TimetableMatch|null {
 let name=clean(s.name);let category=categories[clean(s.category)];
 // Combined PDF labels are also accepted, e.g. AETCOM Pathology or Pathology Practical.
 for(const token of ['aetcom','practicals','practical','theory','lectures','lecture']){
  if(name.startsWith(token)){name=name.slice(token.length);category=categories[token];break;}
  if(name.endsWith(token)){name=name.slice(0,-token.length);category=categories[token];break;}
 }
 const code=aliases[name];if(!code)return null;
 if(code==='cl')category='c';else if(['fa','yo'].includes(code))category='o';
 const allowed=['ph','pa','mi'].includes(code)?['t','p','a']:code==='cl'?['c']:['fa','yo'].includes(code)?['o']:['t'];
 if(!category||!allowed.includes(category))return null;
 return {key:`${code}-${category}`,name:names[code],category:categoryNames[category]};
}

/** PDF session IDs stay stable when a deleted category is re-added with a new ID. */
export function bindTimetableRows(subjects:Subject[],rows:Session[]):Session[]{
 return rows.flatMap(row=>{
  const direct=subjects.find(s=>s.id===row.subjectId);
  const matches=subjects.filter(s=>timetableMatch(s)?.key===row.subjectId);
  // Older backups may contain an added copy of a built-in category. Prefer
  // that custom category for unmarked PDF slots; saved attendance wins later.
  const matched=[...matches].reverse().find(s=>s.id!==row.subjectId)??direct??matches[0];
  return matched?[{...row,subjectId:matched.id}]:[];
 });
}

/** Upgrade previously added custom subjects without changing marked attendance. */
export function migrateTimetableLinks(data:Data,pdfRows:(date:string)=>Session[]):Data {
 if(data.timetableLinkVersion===1)return data;
 let next:Data={...data,timetableLinkVersion:1,subjects:data.subjects.map(s=>{
  const match=timetableMatch(s);return match?{...s,category:match.category}:s;
 })};
 const rebind=(row:Session)=>{
  if(row.status!=='unmarked'||!row.id.startsWith('pdf-'))return row;
  const original=pdfRows(row.date).find(r=>r.id===row.id);
  const bound=original&&bindTimetableRows(next.subjects,[original])[0];
  return bound?{...row,subjectId:bound.subjectId}:row;
 };
 next={...next,records:next.records.map(rebind),overrides:Object.fromEntries(Object.entries(next.overrides).map(([day,rows])=>[day,rows.map(rebind)]))};
 for(const subject of next.subjects){
  const match=timetableMatch(subject);
  if(match&&subject.id!==match.key)next=addSubjectTimetableRows(next,subject,pdfRows);
 }
 return next;
}

export function findTimetableDuplicate(subjects:Subject[],subject:Subject):Subject|undefined {
 const match=timetableMatch(subject);
 return subjects.find(s=>s.id!==subject.id&&(match?timetableMatch(s)?.key===match.key:clean(s.name)===clean(subject.name)&&clean(s.category)===clean(subject.category)));
}

/** Restore only this newly enabled category on already saved date overrides. */
export function addSubjectTimetableRows(data:Data,subject:Subject,pdfRows:(date:string)=>Session[]):Data {
 const match=timetableMatch(subject);if(!match)return data;
 const overrides={...data.overrides};
 for(const [date,rows] of Object.entries(overrides)){
  if(date<data.start||date>data.end||data.holidays.some(h=>date>=h.start&&date<=h.end))continue;
  const occupied=new Set([...rows,...data.records.filter(r=>r.date===date)].map(r=>r.id));
  const additions=pdfRows(date).filter(r=>r.subjectId===match.key&&!occupied.has(r.id)).map(r=>({...r,subjectId:subject.id}));
  if(additions.length)overrides[date]=[...rows,...additions].sort((a,b)=>a.time.localeCompare(b.time));
 }
 return {...data,overrides};
}
