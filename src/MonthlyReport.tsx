import {useState} from 'react';
import type {Data} from './domain';
import {today} from './domain';
import {monthlyRows,reportPercent} from './attendanceReportData';

export async function createMonthlyPdf(data:Data,month:string){
 const [{jsPDF},{default:autoTable}]=await Promise.all([import('jspdf'),import('jspdf-autotable')]);
 const pdf=new jsPDF(); const rows=monthlyRows(data,month);
 pdf.setFontSize(20);pdf.text('MedTrack | Monthly attendance',14,20);
 pdf.setFontSize(11);pdf.text(`Month: ${month} | Overall figures through month-end`,14,30);
 const name=pdf.splitTextToSize(`Student: ${data.name||'Student'} | ${data.batch||''}`,180);pdf.text(name,14,38);
 const y=42+name.length*5;
 autoTable(pdf,{startY:y,head:[['Subject / category','Month hours\nAttended / held','Month %','Overall hours\nAttended / held','Overall %']],body:rows.map(r=>[`${r.name}\n${r.category}`,`${r.monthly.a} / ${r.monthly.c}${r.partial?' *':''}`,r.partial?'Unavailable *':reportPercent(r.monthly.a,r.monthly.c),r.baselineAfter?'Unavailable *':`${r.overall.a} / ${r.overall.c}`,r.baselineAfter?'Unavailable *':reportPercent(r.overall.a,r.overall.c)]),styles:{fontSize:9,cellPadding:3,overflow:'linebreak'},headStyles:{fillColor:[32,90,81]},columnStyles:{0:{cellWidth:57}},margin:{bottom:42},didDrawPage:()=>{pdf.setFontSize(8);pdf.setTextColor(90);pdf.text(['Based on saved attendance; unmarked and cancelled classes are excluded.','* Baseline totals cannot be split by month. Monthly hours show dated records only.','Overall figures are unavailable when the baseline is later than the selected month.','Current month is a report to date. Personal tracker; verify with college records.'],14,263);pdf.setTextColor(0);}});
 return pdf;
}
export function MonthlyReport({data}:{data:Data}){
 const [month,setMonth]=useState(today().slice(0,7));const [busy,setBusy]=useState(false);const [error,setError]=useState('');
 const valid=/^\d{4}-(0[1-9]|1[0-2])$/.test(month);const rows=valid?monthlyRows(data,month):[];
 return <section className="panel pad"><h2>Monthly attendance report</h2><p>Choose a month to download every subject’s monthly percentage and overall attendance through that month. Current-month figures are to date.</p><div className="button-group"><label>Report month <input type="month" value={month} min={data.start.slice(0,7)} max={today().slice(0,7)} onChange={e=>setMonth(e.target.value)}/></label><button className="primary" disabled={busy||!valid||month>today().slice(0,7)} onClick={async()=>{setBusy(true);setError('');try{const pdf=await createMonthlyPdf(data,month);pdf.save(`MedTrack-attendance-${month}.pdf`);}catch{setError('Could not create the PDF. Please try again.');}finally{setBusy(false);}}}>{busy?'Preparing PDF…':'Download monthly PDF'}</button></div>{error&&<p role="alert">{error}</p>}<div className="table-wrap"><table><thead><tr><th>Subject / category</th><th>Month attended / held</th><th>Month %</th><th>Overall %</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}><td>{r.name}<small>{r.category}</small></td><td>{r.monthly.a} / {r.monthly.c}h{r.partial?' *':''}</td><td>{r.partial?'Unavailable *':reportPercent(r.monthly.a,r.monthly.c)}</td><td>{r.baselineAfter?'Unavailable *':reportPercent(r.overall.a,r.overall.c)}</td></tr>)}</tbody></table></div><p className="muted">Only saved present/absent hours count. * Starting baseline totals cannot be split into monthly attendance; those monthly percentages are unavailable.</p></section>;
}
