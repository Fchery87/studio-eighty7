# 05: Carry the chosen service into Book

Status: ready
Branch:
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-7, AC-8
Builds: Services.onBook, App.bookService, Contact focus, INV-3
Blocked by: none
Size: medium
Check:

## Goal
Turn CMS services into keyboard-accessible choices and focus the selected option in the existing inline form.

## Done when
- [ ] AC-7: Given a service list, activating a row moves focus to the matching checked choice in Book. Changing the choice works and neither action submits the form.
- [ ] AC-8: Given loading, empty or failed services, show the corresponding status, keep Book reachable with Something else available, and offer Retry on failure. A successful retry restores rows.
- [ ] Verify repeat activation, duplicate names, the reserved option, long labels and zero contact requests. Regression tests and `npm run verify` pass.

## Limits
- Don't touch: enquiry submission, delivery, personal fields, validation, logging, API, CMS data, playback or Hook Lab.
- How: Option C, `DESIGN.md` and Signal's service rows in `docs/prototypes/studio/signal.html` on walnut. Block upstream and proxy requests before navigation. Use synthetic fixtures only.
- Must match: `App.tsx`, `components/Services.tsx`, `components/Contact.tsx` and `Service` in `types.ts`. Preserve title-based selection and form payload.

## Notes
Check focus after render and sticky header clearance. Restrict changes to selection and display. Run `security-pass` if the change reaches the form boundary. Stop for plan approval if personal data handling needs to change.
