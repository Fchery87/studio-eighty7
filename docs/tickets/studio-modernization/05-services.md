# 05: Carry the chosen service into Book

Status: done
Branch: ticket/05-services
Spec: [Studio modernization](../../specs/studio-modernization.md#interfaces)
Covers: AC-7, AC-8
Builds: Services.onBook, App.bookService, Contact focus, INV-3
Blocked by: none
Size: medium
Check: exit 0 at ed2dc51 (`npm run verify`)

## Goal
Turn CMS services into keyboard-accessible choices and focus the selected option in the existing inline form.

## Done when
- [x] AC-7 follow-up: confirmation stays visible until explicit activation; activating a service from confirmation reopens Book and focuses its matching checked choice.
  - Verified: `tests/services.browser.mjs` reproduced the missing focus before the fix. In isolated Brave at all three widths, focusing the row preserved confirmation; activating it again reopened the form with the matching radio checked and focused. Each run used one in-memory synthetic success response for setup, with no second submission or contact network traffic. Submission and data handling are unchanged.
- [x] AC-7: Given a service list, activating a row moves focus to the matching checked choice in Book. Changing the choice works and neither action submits the form.
  - Verified in headless Brave with local Vite and synthetic data: Tab, Enter and Space selected and focused the checked radio above the fold and below the sticky header, including repeat activation. ArrowLeft changed the choice. Zero submit events.
- [x] AC-8: Given loading, empty or failed services, show the corresponding status, keep Book reachable with Something else available, and offer Retry on failure. A successful retry restores rows.
  - Verified with pending, empty and malformed service responses. Each showed its status, #book link and Something else radio. Enter on Try again restored four rows.
- [x] Verify repeat activation, duplicate names, the reserved option, long labels and zero contact requests. Regression tests and `npm run verify` pass.
  - Verified: `node --test tests/services.test.mjs` passed 4/4; check above. Two Mixing rows shared one choice. Something else and a 90-character unbroken label selected correctly. Browser interception before navigation isolated all CMS and external resources. No contact requests, unexpected API/media calls or application console errors.

## Live UI and security checks
Reduced motion at 390, 820 and 1280px. Screenshot montage in local `node_modules/ui.jpg`; external fonts blocked, so exact Archivo rendering unverified. Accessibility tree inspected; no assistive speech or automated accessibility scanner used.

| Screen | Look | Contrast | Keyboard | Accessibility tree |
| --- | --- | --- | --- | --- |
| Services | Signal rows on walnut, stacked through 820px, no horizontal overflow | Bone 14.85:1, dust 6.25:1, amber 8.62:1 | Visible focus, activation and retry passed | Named Book buttons |
| Book choices | Wrapped labels, selected pill and visible ring | Bone 13.64:1, dust 5.74:1, amber 7.92:1 on panel | Focus and arrow navigation passed | Named radios with checked state |

Security pass: a CMS author could supply misleading titles or markup. React renders titles as text, `Services.tsx:36–37` uses non-submit buttons and `Contact.tsx:76` focuses by ref. No new secrets, unescaped input or exposure found. Auth, permissions, abuse controls, dependencies, configuration and audit trail unchanged and outside this selection-only change. Existing delivery and logging constraints still apply.

## Limits
- Don't touch: enquiry submission, delivery, personal fields, validation, logging, API, CMS data, playback or Hook Lab.
- How: Option C, `DESIGN.md` and Signal's service rows in `docs/prototypes/studio/signal.html` on walnut. Block upstream and proxy requests before navigation. Use synthetic fixtures only.
- Must match: `App.tsx`, `components/Services.tsx`, `components/Contact.tsx` and `Service` in `types.ts`. Preserve title-based selection and form payload.

## Notes
Check focus after render and sticky header clearance. Restrict changes to selection and display. Run `security-pass` if the change reaches the form boundary. Stop for plan approval if personal data handling needs to change.
