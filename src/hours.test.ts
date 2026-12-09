import {describe,it,expect} from 'vitest';
import {durationHours,totals,upsertRecords,updateRecordedHours,validateData} from './domain';
import {initialData,pdfSchedule,schedule} from './seed';
import {migrateToHours} from './migration';

describe('hour-based attendance',()=>{
 it('reads the actual timetable durations',()=>{
  expect(durationHours('14:00–16:00')).toBe(2);
  expect(durationHours('09:00–12:00')).toBe(3);
  expect(durationHours('08:00-09:00')).toBe(1);
  expect(durationHours('14:00 to 16:00')).toBe(2);
  expect(durationHours('24:00–25:00')).toBeNull();
  expect(durationHours('16:00–14:00')).toBeNull();
  expect(durationHours('extra class')).toBeNull();
 });
 it('prefills a Microbiology practical as 2 hours and clinical posting as 3',()=>{
  const rows=pdfSchedule('2026-11-17');
  expect(rows.find(r=>r.subjectId==='mi-p')?.units).toBe(2);
  expect(rows.find(r=>r.subjectId==='cl-c')?.units).toBe(3);
  expect(rows.find(r=>r.subjectId==='pa-t')?.units).toBe(1);
  expect(rows.reduce((n,r)=>n+r.units,0)).toBe(7);
 });
 it('counts attended and missed Microbiology hours, not number of sessions',()=>{
  const data=initialData();const subject={...data.subjects.find(s=>s.id==='mi-p')!,planned:100,threshold:75};
  const row=pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!;
  expect(totals(subject,[{...row,status:'present'}])).toMatchObject({a:2,c:2,m:0,remaining:98,must:73});
  expect(totals(subject,[{...row,status:'absent'}])).toMatchObject({a:0,c:2,m:2});
  expect(totals(subject,[{...row,status:'cancelled'}])).toMatchObject({a:0,c:0,m:0});
 });
 it('preserves edited hours when saving the day schedule for an existing record',()=>{
  const row={...pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!,units:1,status:'present' as const};
  const next=updateRecordedHours([row],[{...row,units:2,status:'unmarked'}]);
  expect(next).toHaveLength(1);expect(next[0]).toMatchObject({units:2,status:'present'});
  expect(totals(initialData().subjects.find(s=>s.id==='mi-p')!,next)).toMatchObject({a:2,c:2});
 });
 it('saved edits survive schedule resolution and a backup/reload roundtrip',()=>{
  const data=initialData();const row=pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!;
  data.records=upsertRecords([{...row,units:1,status:'present'}],[{...row,units:2,status:'present'}]);
  data.overrides[row.date]=[{...row,units:2}];
  const reloaded=JSON.parse(JSON.stringify(data));validateData(reloaded);
  expect(schedule(reloaded,row.date).find(r=>r.id===row.id)?.units).toBe(2);
  expect(totals(reloaded.subjects.find(s=>s.id==='mi-p')!,reloaded.records).a).toBe(2);
 });
 it('upgrades old 1-session blocks once, retaining explicit 2-hour entries',()=>{
  const legacy=initialData();delete legacy.countingVersion;
  legacy.subjects=legacy.subjects.map(s=>({...s,unit:'session'}));
  const row=pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!;
  legacy.records=[{...row,units:1,status:'present'},{...row,id:'manual',units:2,status:'absent'}];
  legacy.overrides[row.date]=[{...row,units:1}];
  legacy.rules=[{id:'r',subjectId:'mi-p',day:2,time:'14:00–16:00',units:1,from:legacy.start,to:legacy.end}];
  legacy.plans=[{id:'p',date:row.date,assumption:'direct',sessions:[{subjectId:'mi-p',units:1}]}];
  const upgraded=migrateToHours(legacy);validateData(upgraded);
  expect(upgraded.records.map(r=>r.units)).toEqual([2,2]);
  expect(upgraded.overrides[row.date][0].units).toBe(2);
  expect(upgraded.rules[0].units).toBe(2);expect(upgraded.plans[0].sessions[0].units).toBe(2);
  expect(migrateToHours(upgraded)).toBe(upgraded);
  expect(legacy.records[0].units).toBe(1);
 });
 it('keeps unknown legacy baseline/totals intact and asks for hour review',()=>{
  const legacy=initialData();delete legacy.countingVersion;
  legacy.subjects[0]={...legacy.subjects[0],unit:'session',planned:200,threshold:75,attended:120,conducted:140,baselineDate:'2026-11-01'};
  const upgraded=migrateToHours(legacy);const s=upgraded.subjects[0];
  expect(s).toMatchObject({unit:'hour',planned:200,attended:120,conducted:140,needsHourReview:true});
  expect(totals(s,[]).miss).toBeNull();
  expect(totals({...s,needsHourReview:false},[]).miss).toBe(30);
 });
 it('does not reconvert saved hourly data when importing a current backup',()=>{
  const d=initialData();const row=pdfSchedule('2026-11-17').find(r=>r.subjectId==='mi-p')!;
  d.records=[{...row,units:1,status:'present'}];
  expect(migrateToHours(d).records[0].units).toBe(1);
 });
});
