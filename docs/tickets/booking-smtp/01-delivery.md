# 01: Deliver validated enquiries privately via SMTP

Status: ready
Branch:
Spec: [Booking SMTP](../../specs/booking-smtp.md#design)
Covers: AC-1, AC-2, AC-3
Builds: POST /api/contact, SMTP transport, INV-1, INV-2
Blocked by: none
Size: medium
Check:

## Goal
Replace the stub in server/index.ts with a validated endpoint and authenticated delivery to one configured inbox. Document setup in server/README.md.

## Done when
- [ ] AC-1: Given a valid enquiry, POST /api/contact returns 200 with success true only after authenticated SMTP accepts the fixed studio recipient. The plain text includes name, email, optional service and multiline message; Reply-To is the validated artist email.
- [ ] AC-2: Given invalid or malformed input, missing configuration, SMTP rejection or timeout, the API reports failure without logging or returning personal data, IPs, provider errors or credentials. Invalid input sends nothing and the existing three-per-hour IP limit still applies.
- [ ] AC-3: Concurrent and recently accepted copies of one enquiry on one running server cause one SMTP handoff. A definitive failure permits a fresh attempt. No enquiry is written to disk.
- [ ] Run isolated Node tests in npm run verify and check TLS config, privacy, duplicates, failure recovery and fixed recipient.

## Limits
- Don't touch: frontend, live mail, deployment, actual secrets, environment files, storage or Hook Lab logic.
- How: test first with injected synthetic SMTP. Document setup and rollback without printing credentials. Pin server-only nodemailer 11.4.1 (official github.com/nodemailer/nodemailer, MIT-0, built-in types, no runtime dependencies, npm advisory check returned none; recent release, one active maintainer).
- Must match: spec's JSON contract, Express and server Zod, existing limits. No external sends.

## Notes
The browser runs against synthetic responses independently. Only the server ticket owns the root verification script and server package manifests.
