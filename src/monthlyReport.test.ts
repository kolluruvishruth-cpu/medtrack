import {it,expect} from 'vitest';
import {initialData} from './seed';
import {monthlyRows} from './attendanceReportData';
it('separates monthly records from cumulative baseline and excludes later records',()=>{
 const data=initialData();const s=data.subjects[0];data.subjects=[{...s,baselineDate:'2026-10-31',attended:8,conducted:10}];
 data.records=[{id:'a',subjectId:s.id,date:'2026-11-02',time:'',source:'manual',units:2,status:'present'},{id:'b',subjectId:s.id,date:'2026-11-03',time:'',source:'manual',units:1,status:'absent'},{id:'c',subjectId:s.id,date:'2026-12-01',time:'',source:'manual',units:4,status:'present'}];
 const r=monthlyRows(data,'2026-11')[0];expect(r.monthly).toEqual({a:2,c:3});expect(r.overall).toEqual({a:10,c:13});expect(r.partial).toBe(false);
 expect(monthlyRows(data,'2026-10')[0].partial).toBe(true);expect(monthlyRows(data,'2026-09')[0].baselineAfter).toBe(true);
});
