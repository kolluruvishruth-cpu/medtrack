# MedTrack

Your attendance, under control. An independent personal attendance tracker for a second-year MBBS student. React, TypeScript, Vite, Tailwind CSS, Framer Motion, and Lucide React. No backend, login, college portal connection, or database account.

## Run locally

Requires Node.js 22.12+ (Node 24 recommended).

```sh
npm ci
npm run dev
npm test
npm run build
npm run preview
```

## Deploy to Vercel

Import the source folder as a Vercel project or run `npx vercel --prod` from this directory after signing in to your Vercel account. Select the Vite framework, `npm run build`, and output directory `dist`. No environment variables are needed. The app uses in-page navigation, so it needs no route rewrites. Production is a static client app.

## Source structure

- `src/domain.ts`: typed storage schema, validation, record upserts, date helpers, precision-safe calculations.
- `src/seed.ts`: visually transcribed dated timetable, academic events, subjects, schedule resolution.
- `src/App.tsx`: navigation, browser persistence, undo, dashboard, appearance.
- `src/Subjects.tsx`: attendance category cards, editor, baseline and detail calculations.
- `src/Attendance.tsx`: daily attendance, quantities, extra classes, cancellations, rescheduling.
- `src/Calendar.tsx`: month/week calendar, holidays, dated overrides, weekly class rules.
- `src/Planner.tsx`: saved personal day-off plans, intervening-class assumptions, what-if calculator.
- `src/History.tsx`: dated history, filters, editing/deletion, attendance analytics.
- `src/Settings.tsx`: four-step onboarding, source review, profile, import/export, reset.
- `src/ui.tsx`: shared native dialog, form, field, and empty-state components.
- `src/styles.css`: responsive layout, light/dark themes, locally drawn SVG illustration styling.
- `src/domain.test.ts`: calculation and data-integrity regression tests.
- `docs/PDF-REVIEW.md`: verified source details, decisions, and unresolved college rules.

## Daily use and configuration

1. Complete onboarding. Check the profile, academic dates, source review, and category rules. Unknown totals and requirements may remain empty; final projections stay unavailable until both are configured.
2. Attendance is measured in teaching hours throughout the app. In Settings, edit each subject/category: name, fixed planned hours, required percentage, optional baseline conducted/attended hours, and baseline date. Requirements can be set in bulk during setup, with no assumed default percentage.
3. A baseline covers dates through and including its date. Daily records must be later. Moving a baseline over existing records is blocked; adjust those records first. Baselines never create dated history.
4. Use Mark Attendance to record present, absent, cancelled, or unmarked classes. A 14:00–16:00 practical starts as 2 hours, and a 09:00–12:00 clinical posting starts as 3 hours. Edit hours for partial or exceptional classes. Present/absent totals sum hours, not rows. Cancelled and unmarked entries add zero hours. Editing a saved session reuses its stable ID. Saving a corrected day schedule updates previously recorded hour quantities while preserving their attendance status.
5. Calendar shows the exact-date PDF schedule. Select a day and choose View / edit day to add extra sessions, change units, remove a session, or reschedule it. Save day schedule to persist changes without recording attendance. Extra classes work on holidays and Sundays.
6. Add/edit/delete holidays or assessment blocks in Calendar. Add weekly classes with an effective date range. Weekly additions supplement the PDF; they do not replace it. Use a day override to replace a specific day's schedule. Saved actual attendance is preserved independently of later schedule changes.
7. Plan a day off previews missed units and saves a personal plan without creating an absent record. Direct projection adds no intervening classes. The other assumption attends scheduled sessions from tomorrow through the day before the selected date. Attendance unit and schedule changes make projections estimates. The calculator limits future units to the fixed remaining total.
8. Export JSON backups regularly. Import validates nested schema, IDs, units, baseline overlap, dates, and thresholds, then asks for confirmation before replacement. Reset also asks for confirmation. Undo restores the immediately preceding successful app change while the app remains open.

### Adding a subject that already appears in the PDF

Subjects link to PDF classes by name and attendance category, even when the subject has a new internal ID. For example, enter `Pathology` with category `AETCOM`, or enter `AETCOM Pathology` as the name; the editor shows the detected timetable match and infers the AETCOM category. Case, punctuation, and extra spaces are ignored. Theory and practical/AETCOM records stay separate. Dated classes appear automatically in both Calendar and Mark Attendance throughout the academic period, including past dates. On dates with an existing saved day schedule, only matching missing classes for the newly enabled category are added; other entries, attendance statuses, manually corrected hours, and holidays stay intact. Dates covered by a starting baseline remain protected against double counting.

If the same timetable category is already tracked, the editor offers to open it instead of creating duplicate attendance. Previously added custom copies in older browser data are linked automatically on upgrade; existing marked records retain their owner and status. An upgrade backup is saved under `medtrack-before-timetable-link-v1`. Unknown subjects do not get an invented timetable: add their weekly or dated classes in Calendar.

## Storage and privacy

All student records are stored under `medtrack-v1` in localStorage on the current browser and origin. The production site and localhost have separate data. Clearing browser data may remove attendance. There is no automatic sync across devices or browsers. Export JSON from Settings and import it on another device when needed. Do not rely on private/incognito storage for long-term records. If storage is full or blocked, the app reports a failed save and keeps current state unchanged. If existing data is unreadable, a recovery download is available before further changes.

The hours update adds `countingVersion: 2` without changing the storage key or public URL. Legacy one-unit blocks with readable time ranges are converted to their duration exactly once; explicit quantities of 2 or more are preserved. Old recurring entries and personal plans are upgraded where their time range is known. Before the first upgrade, the original JSON is copied to `medtrack-before-hours-v1`. Numeric planned totals and aggregate baselines are never multiplied because their original session lengths are unknown. Subjects previously measured as sessions with a baseline or planned total ask for hour review; final-course projections stay unavailable until the subject is reviewed and saved. Old backups are upgraded on import, and current hourly backups retain manual partial-hour-count overrides unchanged (whole teaching hours only).

No college portal is contacted and no credentials are requested. No student data is sent to an application server. Verify official attendance and eligibility separately with the college.

## Calculation rules

For fixed total P, attended A, conducted C, and percentage R, required units are `ceil(R × P / 100)`. Must attend is `max(0, required − A)`. Remaining is `P − C`. Can miss by end is `remaining − must attend`, shown only with valid configuration and clamped to zero when impossible. If must-attend exceeds remaining, the target is explicitly unreachable and best possible final percentage is shown.

Thresholds use integer arithmetic at four decimal places in percentage notation to avoid floating-point ceil/floor boundary errors. Consecutive immediate skips and current recovery are calculated separately. A 100% requirement after an absence cannot be recovered. No conducted units means no current percentage. Recorded conducted units exceeding the fixed total suppress projections and ask for correction.

## Assets and accessibility

The stethoscope and heartbeat illustration are local SVG/CSS, with no external image/font dependency. System fonts are used. Native form controls, semantic buttons, visible focus styles, native modal focus trapping, reduced-motion support, and responsive mobile navigation are included. There is no service worker; network access is needed to initially load or reload the hosted app.
