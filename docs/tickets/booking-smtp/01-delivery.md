# 01: Deliver validated enquiries privately via SMTP

Status: done
Branch: ticket/booking-delivery
Spec: [Booking SMTP](../../specs/booking-smtp.md#design)
Covers: AC-1, AC-2, AC-3
Builds: POST /api/contact, SMTP transport, INV-1, INV-2
Blocked by: none
Size: medium
Check: exit 0 at 6c44670 (`npm run verify`)

## Goal
Replace the stub in server/index.ts with a validated endpoint and authenticated delivery to one configured inbox. Document setup in server/README.md.

## Done when
- [x] AC-1: Given a valid enquiry, POST /api/contact returns 200 with success true only after authenticated SMTP accepts the fixed studio recipient. The plain text includes name, email, optional service and multiline message; Reply-To is the validated artist email.
  - Verified: server/tests/contact.test.mjs asserts response stays pending until acceptance, fixed recipient, reply-to, normalization, caller routing ignored and only explicit acceptance succeeds. Local TLS SMTP simulator on 465 and 587 confirmed authenticated handoff.
- [x] AC-2: Given invalid or malformed input, missing configuration, SMTP rejection or timeout, the API reports failure without logging or returning personal data, IPs, provider errors or credentials. Invalid input sends nothing and the existing three-per-hour IP limit still applies.
  - Verified: invalid, oversized, malformed, missing config, definite rejection, uncertain disconnect and timeout tests pass. Rate limit remains three. Simulator checks captured process logs omit synthetic sender, recipient name, message, password and IP. Request logger no longer prints IPs; contact errors never log fields.
- [x] AC-3: Concurrent and recently accepted copies of one enquiry on one running server cause one SMTP handoff. A definitive failure permits a fresh attempt. No enquiry is written to disk.
  - Verified: unit tests coalesce concurrent and five-minute copies, expire entries, permit retry after definite rejection and hold ambiguous results. Simulator received one DATA handoff for three simultaneous and one subsequent duplicate. In-memory map only.
- [x] Run isolated Node tests in npm run verify and check TLS config, privacy, duplicates, failure recovery and fixed recipient.
  - Verified: npm run verify passes 28 tests (10 preverify, 11 player, 10 contact), frontend type check and both builds. 587 required STARTTLS then authenticated; 465 implicit TLS authenticated. `requireTLS`, `forceAuth`, single-mailbox validation, certificate validation, bounded timeouts and disabled file/URL access tested. Simulator confirmed authenticated handoff after review fixes. Source test initially failed pending implementation; existing partial test ran once path corrected. No live email was sent.

## Limits
- Don't touch: frontend, live mail, deployment, actual secrets, environment files, storage or Hook Lab logic.
- How: test first with injected synthetic SMTP. Document setup and rollback without printing credentials. Pin server-only nodemailer 11.4.1 (official github.com/nodemailer/nodemailer, MIT-0, built-in types, no runtime dependencies, npm advisory check returned none; recent release, one active maintainer).
- Must match: spec's JSON contract, Express and server Zod, existing limits. No external sends.

## Notes
The browser runs against synthetic responses independently. Only the server ticket owns the root verification script and server package manifests.
