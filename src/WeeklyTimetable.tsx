import type {Data} from './domain';
import {addDays,dateObj} from './domain';
import {schedule} from './seed';
import {formatDate} from './ui';
export function WeeklyTimetable({data,date,onDay}:{data:Data;date:string;onDay:(date:string)=>void}){
 const start=addDays(date,-((dateObj(date).getDay()+6)%7));
 return <section className="panel pad"><h2>Your weekly timetable</h2><p>{formatDate(start)} – {formatDate(addDays(start,6))}. Select a day to add an extra class, cancel a class, correct its hours, or reschedule it. Save day schedule to keep changes.</p><div className="weekly-timetable">{Array.from({length:7},(_,i)=>{const day=addDays(start,i);const sessions=schedule(data,day);const holidays=data.holidays.filter(h=>day>=h.start&&day<=h.end);return <article className="weekly-timetable-day" key={day}><h3>{formatDate(day,{weekday:'long',day:'numeric',month:'short'})}</h3>{holidays.map(h=><p key={h.id}>{h.name}</p>)}{sessions.length?<ul>{sessions.map(s=>{const subject=data.subjects.find(x=>x.id===s.subjectId);return <li key={s.id}><strong>{s.time||'Time not set'}</strong><span>{subject?.name} · {subject?.category}</span><small>{s.units}h · {s.status}</small></li>;})}</ul>:<p>No scheduled classes.</p>}<button className="secondary" onClick={()=>onDay(day)}>Change classes</button></article>;})}</div></section>;
}
