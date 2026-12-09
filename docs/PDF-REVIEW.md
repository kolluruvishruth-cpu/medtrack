# Timetable source review

Source supplied by the user: **Revised New Curriculam Time Table for Second MBBS (2nd MBBS) 2025-26 Batch.pdf**, 13 scanned pages. All pages were rendered and visually inspected. The PDF contains no extractable text layer.

## Verified information

- Institution: Great Eastern Medical School & Hospital, Ragolu, Srikakulam.
- Heading: 2025 batch (II year); new curriculum timetable **26 October 2026 through 30 September 2027**.
- Teaching is generally Monday–Saturday; Sundays have blank rows. The app uses the dated timetable rather than extrapolating a single recurring week.
- Morning lecture: 08:00–09:00; clinical posting weekdays 09:00–12:00; noon lecture 12:00–13:00; lunch 13:00–14:00; afternoon practical columns 14:00–15:00 and 15:00–16:00, often merged into a two-hour block.
- Subjects/activities read: Pharmacology, Pathology, Microbiology, Forensic Medicine, Community Medicine, Clinical Posting, General Surgery (Gen. surg.), General Medicine (Gen.Med), OBGY, AETCOM by subject, Family Adoption Program, Yoga & Sports.
- From 27 March 2027 the Saturday 09:00–12:00 slots show General Surgery, General Medicine, and OBGY instead of the earlier basic-subject lecture slots.
- Date-specific variations, AETCOM allocations, and Family Adoption Program replacements are represented in `src/seed.ts`.

## Holidays and non-routine periods

| Dates | Printed event | Pages |
|---|---|---|
| 7 Nov 2026 | Diwali | 1 |
| 25 Dec 2026 | Christmas | 3 |
| 11–18 Jan 2027 | Pongal vacation, continued across page break | 3–4 |
| 26 Jan 2027 | Republic Day | 4 |
| 1–6 Feb 2027 | First internal assessment | 4 |
| 7 Apr 2027 | Ugadi | 7 |
| 1 May 2027 | May Day | 7 |
| 3–8 May 2027 | Second internal theory, across page break | 7–8 |
| 10–15 May 2027 | Second internal practical | 8 |
| 17–29 May 2027, followed by Sunday 30 May | Summer holidays | 8 |
| 23–28 Aug 2027 | Third internal theory, across page break | 11–12 |
| 30 Aug–4 Sep 2027 | Third internal practical | 12 |

Summer closure is represented through Sunday 30 May; no classes are generated that Sunday. The app does not add other public holidays not printed in the document. Assessment blocks are events, not holidays or automatically counted classes.

## Needs manual verification

- Official fixed annual attendance totals for every subject and category. A timetable listing is not treated as an official attendance-unit total.
- Required attendance percentages by category. No 75% or other requirement is assumed.
- **Confirmed by the user after initial release:** attendance is counted in teaching hours. Timetable durations now set the hour quantities: 08:00–09:00 = 1 hour, 14:00–16:00 = 2 hours, and 09:00–12:00 = 3 hours. Separately printed one-hour cells remain separate entries. Lunch and cancelled/unmarked classes do not count. Manual hour corrections remain editable.
- Clinical departments, rotating clinical groups, and batch-specific differences. The document labels weekday blocks only as Clinical Posting; the app does not invent department allocations.
- Whether AETCOM, Family Adoption Program, and Yoga & Sports need their own attendance targets or should be merged into a department's assessment. They start as separate editable categories.
- Whether exam attendance counts toward any fixed total. Assessment periods contain no generated attendance sessions.
- Any subsequent timetable revisions and OCR/visual transcription corrections. The user can edit exact days and dates in Calendar.
- Baseline personal attendance, student nickname, and group are not present in the PDF.

The file's name mentions 2025–26, while the heading and rows consistently specify October 2026–September 2027. The application follows the dates printed inside the document and calls out the discrepancy in setup review.

The example screenshot is used only as a functional reference for subject cards, present/absent counts, percentages, and skip values. Its colors, student details, branding, portal behavior, and academic subjects are not used.
