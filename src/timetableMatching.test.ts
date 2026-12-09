import {describe,it,expect} from 'vitest';
import {timetableMatch,bindTimetableRows,findTimetableDuplicate,addSubjectTimetableRows,migrateTimetableLinks} from './timetableMatching';
import {initialData,pdfSchedule,schedule} from './seed';
import {totals,upsertRecords,validateData} from './domain';
import type {Subject} from './domain';
const make=(name='AETCOM Pathology',category='Theory'):Subject=>({id:'new-category',name,category,unit:'hour',planned:null,threshold:null,baselineDate:'',conducted:0,attended:0});
describe('name-based timetable matching',()=>{
 it('matches subject and category with whitespace and case differences',()=>{
  expect(timetableMatch(make(' pathology ',' AETCOM '))?.key).toBe('pa-a');
  expect(timetableMatch(make('Microbiology','Practical'))?.key).toBe('mi-p');
 });
 it('infers AETCOM from combined labels in either order',()=>{
  expect(timetableMatch(make())).toMatchObject({key:'pa-a',category:'AETCOM'});
  expect(timetableMatch(make('Pathology AETCOM'))?.key).toBe('pa-a');
 });
 it('supports printed abbreviations without inventing unknown subjects',()=>{
  expect(timetableMatch(make('Gen. Med'))?.key).toBe('me-t');
  expect(timetableMatch(make('OBGY'))?.key).toBe('ob-t');
  expect(timetableMatch(make('Python'))).toBeNull();
 });
 it('does not put theory sessions in an AETCOM category',()=>{
  const rows=bindTimetableRows([make()],pdfSchedule('2026-12-03'));
  expect(rows).toHaveLength(1);expect(rows[0]).toMatchObject({subjectId:'new-category',time:'15:00–16:00',units:1});
 });
 it('includes backdated and future classes after re-adding a deleted category',()=>{
  const d=initialData();d.subjects=d.subjects.filter(s=>s.id!=='pa-a');
  d.subjects.push(make());
  expect(schedule(d,'2026-12-03').filter(r=>r.subjectId==='new-category')).toHaveLength(1);
  expect(schedule(d,'2027-09-30').filter(r=>r.subjectId==='new-category')).toHaveLength(1);
  expect(schedule(d,'2026-11-19').filter(r=>r.subjectId==='new-category')).toHaveLength(0);
 });
 it('links Microbiology practicals using a new ID and retains two hours',()=>{
  const d=initialData();d.subjects=d.subjects.filter(s=>s.id!=='mi-p');d.subjects.push(make('Microbiology','Practical'));
  expect(schedule(d,'2026-11-17').find(r=>r.subjectId==='new-category')).toMatchObject({time:'14:00–16:00',units:2});
 });
 it('restores new subject sessions to previously saved day schedules',()=>{
  let d=initialData();d.subjects=d.subjects.filter(s=>s.id!=='mi-p');
  d.overrides['2026-11-17']=schedule(d,'2026-11-17');
  const saved={...d.overrides['2026-11-17'][0],status:'present' as const};d.records=[saved];
  const subject=make('Microbiology','Practical');d.subjects.push(subject);d=addSubjectTimetableRows(d,subject,pdfSchedule);
  expect(schedule(d,'2026-11-17').find(r=>r.subjectId===subject.id)?.units).toBe(2);
  expect(d.records).toEqual([saved]);
  expect(schedule(d,'2026-11-17').find(r=>r.id===saved.id)?.status).toBe('present');
 });
 it('does not duplicate sessions when attaching twice or overwrite hour corrections',()=>{
  let d=initialData();d.subjects=[make('Microbiology','Practical')];d.overrides['2026-11-17']=[];
  d=addSubjectTimetableRows(d,d.subjects[0],pdfSchedule);d.overrides['2026-11-17'][0].units=1;
  d=addSubjectTimetableRows(d,d.subjects[0],pdfSchedule);
  expect(d.overrides['2026-11-17']).toHaveLength(1);expect(d.overrides['2026-11-17'][0].units).toBe(1);
 });
 it('preserves holiday and explicit unrelated day overrides',()=>{
  let d=initialData();d.subjects=[make('Microbiology','Practical')];d.overrides['2026-11-17']=[];
  d.holidays.push({id:'custom',start:'2026-11-17',end:'2026-11-17',name:'Holiday',kind:'holiday',source:'Test'});
  d=addSubjectTimetableRows(d,d.subjects[0],pdfSchedule);expect(d.overrides['2026-11-17']).toEqual([]);
 });
 it('detects duplicate timetable categories, keeping theory separate',()=>{
  const d=initialData();expect(findTimetableDuplicate(d.subjects,make())?.id).toBe('pa-a');
  expect(findTimetableDuplicate(d.subjects.filter(s=>s.id!=='pa-a'),make())).toBeUndefined();
 });
 it('saves back attendance under the new subject and survives backup/reload',()=>{
  const d=initialData();d.subjects=[make('Microbiology','Practical')];
  const session=schedule(d,'2026-11-17')[0];d.records=upsertRecords(d.records,[{...session,status:'present'}]);
  const reloaded=JSON.parse(JSON.stringify(d));validateData(reloaded);
  expect(schedule(reloaded,'2026-11-17')[0].status).toBe('present');
  expect(totals(reloaded.subjects[0],reloaded.records)).toMatchObject({a:2,c:2});
 });
 it('repairs previously added categories and old saved days only once',()=>{
  const d=initialData();delete d.timetableLinkVersion;
  d.subjects.push(make('Microbiology AETCOM'));d.overrides['2026-11-19']=[];
  const fixed=migrateTimetableLinks(d,pdfSchedule);validateData(fixed);
  expect(fixed.subjects.at(-1)?.category).toBe('AETCOM');
  expect(schedule(fixed,'2026-11-19').find(r=>r.subjectId==='new-category')).toMatchObject({time:'15:00–16:00',units:1});
  expect(migrateTimetableLinks(fixed,pdfSchedule)).toBe(fixed);
  expect(d.overrides['2026-11-19']).toEqual([]);
 });
 it('reattaches unmarked PDF entries but preserves marked records and explicit hours',()=>{
  const d=initialData();delete d.timetableLinkVersion;d.subjects.push(make('Microbiology','Practical'));
  const row=pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!;
  d.records=[{...row,units:1}];d.overrides[row.date]=[{...row,units:1}];
  let fixed=migrateTimetableLinks(d,pdfSchedule);
  expect(fixed.records[0]).toMatchObject({subjectId:'new-category',units:1});
  d.records=[{...row,status:'present'}];fixed=migrateTimetableLinks(d,pdfSchedule);
  expect(fixed.records[0]).toMatchObject({subjectId:'mi-p',status:'present',units:2});
  expect(schedule(fixed,row.date).filter(r=>r.id===row.id)).toHaveLength(1);
 });
});
