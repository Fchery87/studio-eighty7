# Autopilot report: 2026-12-27 — booking via SMTP

Build: booking-smtp tickets 01–02 on `integration/booking-smtp`, plan `4a411e4`, final `a6ee6d2`.
Stopped because: all tickets in this local run merged. No remote, main, PR or deployment changes. The owner explicitly approved both local merges for personal-data changes.

## Merged

| Ticket | PR | Squash commit | Branch deleted |
|---|---|---|---|
| 01 SMTP delivery and privacy | Local only | `bad5be6` | Yes |
| 02 Draft recovery and confirmation | Local only | `d2d5f8a` | Yes |

## Skipped, stopped or left open

- Live SMTP mailbox delivery: not configured or tested in this run. It needs real mailbox settings and a synthetic live check before release. No live email was sent.
- Auto-retry queue and persistent idempotency: intentionally out of scope. Ambiguous timeouts preserve the draft and warn before resending.

## Spec and follow-ups

- [Booking SMTP](../specs/booking-smtp.md): built, `trace.sh built` reports `no gaps: 5 criteria traced`. Both tickets `done`.
- Nodemailer 11.4.1 vetted: official `github.com/nodemailer/nodemailer`, MIT-0, built-in types, no runtime dependencies, npm bulk advisory query returned no advisory for the pinned version. Added server-only with exact lockfile entry.
- Earlier modernization tickets 01–06 remain complete on `integration/studio-modernization`; not merged with this branch.

## Unsure about

- Physical inbox delivery, SMTP provider-specific policies, real credentials and production reverse-proxy IP rate limiting are unverified.
- Form browser checks cover 390 and 1280px in headless Chrome with synthetic responses; exact external font rendering and screen-reader speech remain unverified.
- Independent reviews approved both tickets. After the final form review, two low-risk suggestions were applied: own-property allowlist check and parsing inside the submission try block. Combined checks passed locally; no separate final re-review was requested.

## Checks that ran

- `npm run verify` on final integration: 31 tests passed (10 frontend preverify, 11 player, 10 server contact); frontend TypeScript, server compilation and frontend production build passed.
- Local authenticated TLS SMTP simulator on 465 (implicit TLS) and 587 (STARTTLS) verified fixed recipient, Reply-To, multiline body, authenticated handoff, single DATA for concurrent/recent duplicates and private server logs. Temporary harness was outside the repo.
- `node tests/browser/booking.mjs` passed with synthetic contact responses, including pending locks, uncertain/definitive failure draft preservation, direct email fallback, malformed success and acceptance reset.
- `node tests/browser/journey.mjs` passed at 390, 820 and 1280px with zero unexpected contact requests. No hosted CI ran.
- Review fixes: forced SMTP AUTH, strict single-mailbox parsing, stronger pending/concurrency/default-rate-limit tests, owned field allowlist.

## What I need from you

Set the actual SMTP values in your ignored `server/.env` using `server/.env.example`, then verify with a synthetic message that your studio inbox receives it. Review the local integration branch and decide whether to publish it. Nothing was pushed or deployed.
