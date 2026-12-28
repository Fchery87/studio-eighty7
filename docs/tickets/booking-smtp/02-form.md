# 02: Protect booking drafts and explain delivery status

Status: ready
Branch:
Spec: [Booking SMTP](../../specs/booking-smtp.md#design)
Covers: AC-4, AC-5
Builds: Contact, service client, INV-3
Blocked by: none
Size: medium
Check:

## Goal
Keep the draft available on failure and confirm explicit acceptance. Inherit the existing Contact screen, service radio focus, tokens and DESIGN.md.

## Done when
- [ ] AC-4: Given invalid input or a pending submit, prevent invalid or duplicate requests. A valid submission preserves message line breaks and service selection. While awaiting a result, show progress and protect the pending draft.
- [ ] AC-5: On failure, invalid response or timeout preserve the draft, announce a safe error and offer direct email. Only an explicit successful response clears the submitted draft and announces acceptance without promising a confirmed session. A new enquiry remains possible.
- [ ] Verify keyboard, repeat requests, failure recovery and confirmation in offline Chrome at 390 and 1280px. Existing browser journey and npm run verify pass.

## Limits
- Don't touch: server or package manifests, live services, SMTP credentials, persistent storage, unrelated screens or production.
- How: synthetic form responses only. Retain the browser harness default that fails on unexpected contact calls. No auto retries. Preserve current booking service focus and repeat activation.
- Must match: existing API shape and agreed status handling. Use services for client HTTP. Keep announcements accessible and never render untrusted provider text.

## Notes
Run the new browser coverage separately. Tests in tests/*.test.mjs run in preverify. No external provider traffic.
