import type {Data} from './domain';
export function monthlyRows(data:Data,month:string){
 if(!/^\d{4}-(0[1-9]|1[0-2])$/.test(month))throw Error('Choose a valid month.');
 const start=`${month}-01`;const [year,m]=month.split('-').map(Number);
 const end=`${month}-${new Date(year,m,0).getDate()}`;
 return data.subjects.map(s=>{
  const actual=data.records.filter(r=>r.subjectId===s.id&&r.date>s.baselineDate&&r.date<=end);
  const sum=(rs:typeof actual)=>({a:rs.filter(r=>r.status==='present').reduce((n,r)=>n+r.units,0),c:rs.filter(r=>r.status==='present'||r.status==='absent').reduce((n,r)=>n+r.units,0)});
  const monthly=sum(actual.filter(r=>r.date>=start));const overall=sum(actual);
  const baselineAfter=s.conducted>0&&s.baselineDate>end;
  if(!baselineAfter){overall.a+=s.attended;overall.c+=s.conducted;}
  return {name:s.name,category:s.category,monthly,overall,partial:s.conducted>0&&s.baselineDate>=start,baselineAfter};
 });
}
export function reportPercent(a:number,c:number){return c?`${(a/c*100).toFixed(1)}%`:'No records';}
