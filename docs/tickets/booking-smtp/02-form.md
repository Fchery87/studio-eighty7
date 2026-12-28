# 02: Protect booking drafts and explain delivery status

Status: done
Branch: ticket/booking-form
Spec: [Booking SMTP](../../specs/booking-smtp.md#design)
Covers: AC-4, AC-5
Builds: Contact, service client, INV-3
Blocked by: none
Size: medium
Check: exit 0 at 7d787b3 (`npm run verify`)

## Goal
Keep the draft available on failure and confirm explicit acceptance. Inherit the existing Contact screen, service radio focus, tokens and DESIGN.md.

## Done when
- [x] AC-4: Given invalid input or a pending submit, prevent invalid or duplicate requests. A valid submission preserves message line breaks and service selection. While awaiting a result, show progress and protect the pending draft.
  - Verified: browser test at 390 and 1280px confirms whitespace-only message rejected with no request, multiline message sent intact with Mixing, repeated submit while pending makes one POST, and fields, radios and service rows disabled with Sending announcement until settled. Empty optional service stays omitted. Unit timeout verifies one aborted request without retry.
- [x] AC-5: On failure, invalid response or timeout preserve the draft, announce a safe error and offer direct email. Only an explicit successful response clears the submitted draft and announces acceptance without promising a confirmed session. A new enquiry remains possible.
  - Verified: browser test returns uncertain 502, definite 503 and malformed success 200; each preserves name/email/newlines and service, displays fixed safe message with mailto fallback, never renders untrusted text. Only 200 with success true clears fields/service and shows Enquiry received with not-yet-confirmed wording; Send another restores form and service rows. Node tests cover 200/201/400/429/500/502/503, invalid JSON, network reject, timeout abort. UI screenshot inspected at both widths in local `/tmp/opencode/form-shots/`.
- [x] Verify keyboard, repeat requests, failure recovery and confirmation in offline Chrome at 390 and 1280px. Existing browser journey and npm run verify pass.
  - Verified: booking.mjs and journey.mjs pass offline after rebasing onto ticket 01, with zero unexpected calls or console errors. Combined verify passes all 31 tests (10 frontend preverify, 11 player, 10 server), frontend TypeScript and both builds. Exact Archivo rendering remains unverified with external fonts blocked. No live email was sent or stored.

## Limits
- Don't touch: server or package manifests, live services, SMTP credentials, persistent storage, unrelated screens or production.
- How: synthetic form responses only. Retain the browser harness default that fails on unexpected contact calls. No auto retries. Preserve current booking service focus and repeat activation.
- Must match: existing API shape and agreed status handling. Use services for client HTTP. Keep announcements accessible and never render untrusted provider text.

## Notes
Run the new browser coverage separately. Tests in tests/*.test.mjs run in preverify. No external provider traffic.
