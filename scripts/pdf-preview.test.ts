import {it,expect} from 'vitest';
import {mkdirSync,writeFileSync} from 'node:fs';
import {initialData} from '../src/seed';
import {createMonthlyPdf} from '../src/MonthlyReport';
it('renders a downloadable monthly PDF',async()=>{const data=initialData();data.name='Sample student';const pdf=await createMonthlyPdf(data,'2026-11');mkdirSync('tmp/pdfs',{recursive:true});writeFileSync('tmp/pdfs/monthly-preview.pdf',Buffer.from(pdf.output('arraybuffer')));expect(pdf.getNumberOfPages()).toBeGreaterThan(0);});
