import {describe,it,expect} from 'vitest';
import {calculate,totals,validateData,validateSubject,upsertRecords} from './domain';
import type {Session} from './domain';
import {initialData,pdfSchedule,schedule} from './seed';
describe('fixed total calculations',()=>{
 it('matches the 200-unit example',()=>{expect(calculate(200,120,140,75)).toMatchObject({remaining:60,required:150,must:30,miss:30,achievable:true});});
 it('identifies impossible final target and best possible attendance',()=>{expect(calculate(100,40,70,75)).toMatchObject({remaining:30,must:35,miss:0,achievable:false,best:70});});
 it('meets the exact threshold at the end',()=>{expect(calculate(100,75,100,75)).toMatchObject({remaining:0,must:0,miss:0,achievable:true,current:75});});
 it('keeps immediate skips separate from final-course allowance',()=>{expect(calculate(100,30,32,75)).toMatchObject({current:93.75,consecutive:8,miss:23});});
 it('calculates recovery',()=>{expect(calculate(100,6,10,75).recovery).toBe(6);});
 it('handles no conducted units without a fake percentage',()=>{expect(calculate(100,0,0,75)).toMatchObject({current:null,consecutive:null,must:75,miss:25});});
 it('handles 100 percent after any absence',()=>{expect(calculate(100,6,10,100)).toMatchObject({recovery:Infinity,achievable:false});});
 it('hides projections when configuration is missing or inconsistent',()=>{expect(calculate(null,6,10,75).miss).toBeNull();expect(calculate(100,6,10,null).miss).toBeNull();expect(calculate(9,6,10,75)).toMatchObject({overflow:true,valid:false,miss:null});});
 it('uses exact integer threshold boundaries',()=>{expect(calculate(100,0,0,7).required).toBe(7);expect(calculate(10000,0,0,33.33).required).toBe(3333);expect(calculate(100,30,40,75).consecutive).toBe(0);});
 it('recalculates after total changes',()=>{expect(calculate(200,120,140,75).miss).toBe(30);expect(calculate(160,120,140,75).miss).toBe(20);});
 it('matches brute force skip and recovery checks over boundary cases',()=>{for(const threshold of [50,66.67,75,80,99.99,100])for(let c=1;c<=30;c++)for(let a=0;a<=c;a++){const t=calculate(50,a,c,threshold);let skip=0;while(skip<50-c&&a*1000000>=Math.round(threshold*10000)*(c+skip+1))skip++;expect(t.consecutive).toBe(skip);if(t.recovery!==null&&Number.isFinite(t.recovery)){expect((a+t.recovery)*1000000).toBeGreaterThanOrEqual(Math.round(threshold*10000)*(c+t.recovery));if(t.recovery>0)expect((a+t.recovery-1)*1000000).toBeLessThan(Math.round(threshold*10000)*(c+t.recovery-1));}}});
});
describe('attendance data integrity',()=>{
 const make=(patch:Partial<Session>={}):Session=>({id:'a',subjectId:'ph-t',date:'2026-11-02',time:'08:00',units:1,status:'present',source:'Test',...patch});
 it('ignores cancelled and unmarked, supports multiple units and sessions',()=>{const s=initialData().subjects[0];const rs=[make(),make({id:'b',units:2,status:'absent'}),make({id:'c',units:4,status:'cancelled'}),make({id:'d',units:9,status:'unmarked'})];expect(totals(s,rs)).toMatchObject({a:1,c:3,m:2});});
 it('updates records rather than adding duplicates',()=>{const rs=upsertRecords([make()],[make({status:'absent'})]);expect(rs).toHaveLength(1);expect(rs[0].status).toBe('absent');});
 it('does not double count baseline-covered records',()=>{const s={...initialData().subjects[0],attended:10,conducted:12,baselineDate:'2026-11-02'};expect(totals(s,[make(),make({id:'b',date:'2026-11-03',units:2})])).toMatchObject({a:12,c:14});});
 it('roundtrips backups and rejects invalid nested data',()=>{const d=initialData();expect(()=>validateData(JSON.parse(JSON.stringify(d)))).not.toThrow();d.records=[make({units:-1})];expect(()=>validateData(d)).toThrow();});
 it('rejects overlapping baselines on import',()=>{const d=initialData();d.subjects[0].baselineDate='2026-11-02';d.records=[make()];expect(()=>validateData(d)).toThrow(/baseline/);});
 it('validates totals, thresholds, and baseline inputs',()=>{const s=initialData().subjects[0];expect(()=>validateSubject({...s,planned:0})).toThrow();expect(()=>validateSubject({...s,threshold:0})).toThrow();expect(()=>validateSubject({...s,attended:2,conducted:1})).toThrow();});
 it('keeps planned days off separate from attendance',()=>{const d=initialData();d.plans=[{id:'p',date:'2027-01-01',assumption:'direct',sessions:[{subjectId:'ph-t',units:2}]}];expect(totals(d.subjects[0],d.records).c).toBe(0);});
 it('applies holidays and date-specific schedule changes',()=>{expect(pdfSchedule('2026-11-07')).toEqual([]);expect(pdfSchedule('2027-01-15')).toEqual([]);expect(pdfSchedule('2027-02-03')).toEqual([]);expect(pdfSchedule('2026-11-20').filter(x=>x.subjectId==='ph-p')).toHaveLength(2);expect(pdfSchedule('2027-06-21')[0].subjectId).toBe('mi-t');expect(pdfSchedule('2026-11-13').at(-1)?.subjectId).toBe('fa-o');});
 it('allows a day override and preserves already saved records',()=>{const d=initialData();d.overrides['2026-11-07']=[make({date:'2026-11-07',status:'unmarked'})];expect(schedule(d,'2026-11-07')).toHaveLength(1);d.records=[make({date:'2026-11-07'})];expect(schedule(d,'2026-11-07')[0].status).toBe('present');});
});
